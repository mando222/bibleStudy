import { studyProfile } from '../studyProfile'
import { DatabaseSync } from 'node:sqlite'
import * as sqliteVec from 'sqlite-vec'
import { app } from 'electron'
import { join, sep } from 'node:path'
import { embedModelId } from './provider'
import type { AiDoc } from '../../shared/types'

// A separate ai.sqlite (userData) holds the RAG document store + vector index.
let db: DatabaseSync | null = null

/** In a packaged app the loadable extension is unpacked from the asar; point at that copy. */
export function vecLoadablePath(): string {
  const p = sqliteVec.getLoadablePath()
  return p.includes(`app.asar.unpacked${sep}`)
    ? p
    : p.replace(`app.asar${sep}`, `app.asar.unpacked${sep}`)
}

export function aiDb(): DatabaseSync {
  if (db) return db
  db = new DatabaseSync(join(studyProfile().root, 'ai.sqlite'), { allowExtension: true })
  db.loadExtension(vecLoadablePath())
  db.exec(`
    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1,
      chunks INTEGER NOT NULL DEFAULT 0, added_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS chunks (
      id INTEGER PRIMARY KEY AUTOINCREMENT, doc_id TEXT NOT NULL, ordinal INTEGER NOT NULL, text TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_chunks_doc ON chunks (doc_id);
    CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
  `)
  return db
}

function metaGet(key: string): string | undefined {
  return (aiDb().prepare('SELECT value FROM meta WHERE key=?').get(key) as { value: string } | undefined)
    ?.value
}
function metaSet(key: string, value: string): void {
  aiDb().prepare('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)').run(key, value)
}

const hasTable = (name: string): boolean =>
  !!aiDb().prepare('SELECT name FROM sqlite_master WHERE name=?').get(name)

/** True when the stored index was built by the model we're about to query with. */
function indexModelMatches(): boolean {
  const cur = metaGet('embed_model')
  return cur != null && cur === embedModelId()
}

/** True when the stored vectors came from another model and can't be compared with new ones. */
export function vectorsStale(): boolean {
  return metaGet('embed_model') != null && !indexModelMatches()
}

/**
 * Drop every vector so another model can start clean. One model's vectors are kept at a time, and
 * models differ in vector length, so the tables go too. Document text stays and can be embedded again.
 */
export function resetVectors(): void {
  aiDb().exec(`
    BEGIN;
    DROP TABLE IF EXISTS chunk_vec;
    DROP TABLE IF EXISTS bible_vec;
    DROP TABLE IF EXISTS bible_meta;
    DELETE FROM meta WHERE key IN ('dim','embed_model');
    COMMIT;
  `)
}

function ensureVecTable(dim: number): void {
  const d = aiDb()
  const model = embedModelId()
  const curDim = metaGet('dim')
  const curModel = metaGet('embed_model')
  if (!curDim) {
    metaSet('dim', String(dim))
    metaSet('embed_model', model)
  } else {
    if (Number(curDim) !== dim)
      throw new Error('The search model’s output changed. Rebuild the index.')
    // A different model of the same dimension produces incomparable vectors — refuse silently-wrong writes.
    if (curModel && curModel !== model)
      throw new Error('The search model changed. Rebuild the index.')
    if (!curModel) metaSet('embed_model', model)
  }
  d.exec(`CREATE VIRTUAL TABLE IF NOT EXISTS chunk_vec USING vec0(embedding float[${dim}])`)
}

export function upsertDocument(id: string, name: string): void {
  aiDb()
    .prepare('INSERT OR REPLACE INTO documents (id, name, active, chunks, added_at) VALUES (?,?,1,0,?)')
    .run(id, name, Date.now())
}

export function addChunks(docId: string, texts: string[]): void {
  const d = aiDb()
  const insert = d.prepare('INSERT INTO chunks (doc_id, ordinal, text) VALUES (?,?,?)')
  d.exec('BEGIN')
  texts.forEach((text, i) => insert.run(docId, i, text))
  d.prepare('UPDATE documents SET chunks = ? WHERE id = ?').run(texts.length, docId)
  d.exec('COMMIT')
}

export function chunksWithoutVectors(): { id: number; text: string }[] {
  const missing = hasTable('chunk_vec') ? 'WHERE id NOT IN (SELECT rowid FROM chunk_vec)' : ''
  return aiDb().prepare(`SELECT id, text FROM chunks ${missing} ORDER BY id`).all() as { id: number; text: string }[]
}

export function addChunkVectors(items: { id: number; embedding: number[] }[]): void {
  if (!items.length) return
  ensureVecTable(items[0].embedding.length)
  const d = aiDb()
  // A document removed while the server was working must not leave a vector behind.
  const insert = d.prepare('INSERT INTO chunk_vec (rowid, embedding) SELECT id, ? FROM chunks WHERE id = ?')
  d.exec('BEGIN')
  for (const { id, embedding } of items) insert.run(JSON.stringify(embedding), id)
  d.exec('COMMIT')
}

/** Passages of ACTIVE documents that contain at least half of the question's words, best first. */
export function searchChunkWords(words: string[], k = 5): { text: string; source: string }[] {
  if (!words.length) return []
  const score = words.map(() => '(instr(lower(c.text), ?) > 0)').join(' + ')
  return aiDb()
    .prepare(
      `SELECT text, source FROM (SELECT c.id, c.text AS text, d.name AS source, ${score} AS score
         FROM chunks c JOIN documents d ON d.id = c.doc_id WHERE d.active = 1)
       WHERE score >= ? ORDER BY score DESC, id LIMIT ?`
    )
    .all(...words, Math.ceil(words.length / 2), k) as { text: string; source: string }[]
}

/** KNN over ACTIVE documents' chunks. Returns nothing when another model made the vectors. */
export function searchChunks(queryEmbedding: number[], k = 5): { text: string; source: string }[] {
  const d = aiDb()
  const hasVec = d.prepare("SELECT name FROM sqlite_master WHERE name='chunk_vec'").get()
  if (!hasVec || !indexModelMatches()) return []
  let near: { rowid: number; distance: number }[]
  try {
    near = d
      .prepare('SELECT rowid, distance FROM chunk_vec WHERE embedding MATCH ? ORDER BY distance LIMIT ?')
      .all(JSON.stringify(queryEmbedding), k * 5) as { rowid: number; distance: number }[]
  } catch {
    return [] // e.g. a dimension mismatch — fall back to keyword retrieval
  }
  const getChunk = d.prepare(
    'SELECT c.text AS text, dd.name AS name, dd.active AS active FROM chunks c JOIN documents dd ON dd.id = c.doc_id WHERE c.id = ?'
  )
  const out: { text: string; source: string }[] = []
  for (const n of near) {
    const c = getChunk.get(n.rowid) as { text: string; name: string; active: number } | undefined
    if (c && c.active) {
      out.push({ text: c.text, source: c.name })
      if (out.length >= k) break
    }
  }
  return out
}

// ---- Bible semantic index (embed verses of a translation for hybrid retrieval) ----

function ensureBibleVec(dim: number): void {
  ensureVecTable(dim)
  const d = aiDb()
  d.exec(`CREATE VIRTUAL TABLE IF NOT EXISTS bible_vec USING vec0(embedding float[${dim}])`)
  d.exec(
    `CREATE TABLE IF NOT EXISTS bible_meta (rowid INTEGER PRIMARY KEY AUTOINCREMENT, translation TEXT, book TEXT, chapter INTEGER, verse INTEGER, text TEXT)`
  )
  d.exec('CREATE INDEX IF NOT EXISTS idx_bible_meta ON bible_meta (translation, book, chapter, verse)')
}

export function hasBibleIndex(translation: string): boolean {
  const d = aiDb()
  if (!d.prepare("SELECT name FROM sqlite_master WHERE name='bible_meta'").get()) return false
  return (
    (d.prepare('SELECT COUNT(*) n FROM bible_meta WHERE translation = ?').get(translation) as {
      n: number
    }).n > 0
  )
}

export function indexedCount(translation: string): number {
  const d = aiDb()
  if (!d.prepare("SELECT name FROM sqlite_master WHERE name='bible_meta'").get()) return 0
  return (d.prepare('SELECT COUNT(*) n FROM bible_meta WHERE translation = ?').get(translation) as {
    n: number
  }).n
}

/** True when a translation is indexed but by a different embedding model (needs a rebuild). */
export function bibleIndexStale(translation: string): boolean {
  return indexedCount(translation) > 0 && !indexModelMatches()
}

/** True when verses of any translation are indexed. */
export function anyBibleIndexed(): boolean {
  return hasTable('bible_meta') && !!aiDb().prepare('SELECT 1 FROM bible_meta LIMIT 1').get()
}

export function indexedVerseKeys(translation: string): Set<string> {
  const d = aiDb()
  if (!d.prepare("SELECT name FROM sqlite_master WHERE name='bible_meta'").get()) return new Set()
  const rows = d
    .prepare('SELECT book, chapter, verse FROM bible_meta WHERE translation = ?')
    .all(translation) as { book: string; chapter: number; verse: number }[]
  return new Set(rows.map((r) => `${r.book}:${r.chapter}:${r.verse}`))
}

export function addBibleVerses(
  translation: string,
  items: { book: string; chapter: number; verse: number; text: string; embedding: number[] }[]
): void {
  if (!items.length) return
  ensureBibleVec(items[0].embedding.length)
  const d = aiDb()
  const insMeta = d.prepare(
    'INSERT INTO bible_meta (translation, book, chapter, verse, text) VALUES (?,?,?,?,?)'
  )
  const insVec = d.prepare('INSERT INTO bible_vec (rowid, embedding) VALUES (?, ?)')
  d.exec('BEGIN')
  for (const it of items) {
    const info = insMeta.run(translation, it.book, it.chapter, it.verse, it.text)
    insVec.run(BigInt(info.lastInsertRowid), JSON.stringify(it.embedding))
  }
  d.exec('COMMIT')
}

export function searchBible(
  translation: string,
  queryEmbedding: number[],
  k = 8
): { book: string; chapter: number; verse: number; text: string }[] {
  const d = aiDb()
  if (!d.prepare("SELECT name FROM sqlite_master WHERE name='bible_vec'").get()) return []
  if (!indexModelMatches()) return [] // built by a different model → skip semantic, use FTS
  let near: { rowid: number; distance: number }[]
  try {
    near = d
      .prepare('SELECT rowid, distance FROM bible_vec WHERE embedding MATCH ? ORDER BY distance LIMIT ?')
      .all(JSON.stringify(queryEmbedding), k * 4) as { rowid: number; distance: number }[]
  } catch {
    return []
  }
  const get = d.prepare(
    'SELECT translation, book, chapter, verse, text FROM bible_meta WHERE rowid = ?'
  )
  const out: { book: string; chapter: number; verse: number; text: string }[] = []
  for (const n of near) {
    const m = get.get(n.rowid) as
      | { translation: string; book: string; chapter: number; verse: number; text: string }
      | undefined
    if (m && m.translation === translation) {
      out.push({ book: m.book, chapter: m.chapter, verse: m.verse, text: m.text })
      if (out.length >= k) break
    }
  }
  return out
}

export function listDocuments(): AiDoc[] {
  const rows = aiDb()
    .prepare('SELECT id, name, chunks, active, added_at FROM documents ORDER BY added_at DESC')
    .all() as Record<string, unknown>[]
  return rows.map((r) => ({
    id: r.id as string,
    name: r.name as string,
    chunks: r.chunks as number,
    active: !!r.active,
    addedAt: r.added_at as number
  }))
}

export function setDocumentActive(id: string, active: boolean): void {
  aiDb().prepare('UPDATE documents SET active = ? WHERE id = ?').run(active ? 1 : 0, id)
}

export function deleteDocument(id: string): void {
  const d = aiDb()
  const ids = (d.prepare('SELECT id FROM chunks WHERE doc_id = ?').all(id) as { id: number }[]).map(
    (r) => r.id
  )
  d.exec('BEGIN')
  const hasVec = d.prepare("SELECT name FROM sqlite_master WHERE name='chunk_vec'").get()
  if (hasVec) {
    const delVec = d.prepare('DELETE FROM chunk_vec WHERE rowid = ?')
    for (const cid of ids) delVec.run(BigInt(cid))
  }
  d.prepare('DELETE FROM chunks WHERE doc_id = ?').run(id)
  d.prepare('DELETE FROM documents WHERE id = ?').run(id)
  d.exec('COMMIT')
}
