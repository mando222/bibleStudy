import type { ReadingChapter } from '../../shared/types'
import { studyProfile } from '../studyProfile'
import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { join, basename } from 'node:path'
import { BOOKS, BOOK_BY_ID } from '../../shared/books'
import { schedule, newCard } from './srs'
import { readPassage } from './passage'
import type { ScripturePassage } from '../../shared/refs'
import { searchImportedText } from './search'
import htmlEntities from '../../shared/moduleText/htmlEntities.json'
import type { SearchQuery, SearchResponse } from '../../shared/types'
import type {
  ChapterRef,
  ChapterContent,
  Verse,
  VerseRef,
  Highlight,
  HighlightInput,
  HighlightColor,
  ImportedTranslation,
  Note,
  NoteInput,
  Translation,
  Bookmark,
  HistoryEntry,
  SrsCard,
  SrsStats
} from '../../shared/types'

let db: DatabaseSync | null = null

// Bump when the user schema changes, and add exactly one migration step per bump below.
export const USER_SCHEMA_VERSION = 2

/**
 * Evolve an existing user.sqlite in place across app updates, so notes/highlights/imports are
 * never lost or broken. The CREATE TABLE block above is the frozen v1 schema; every LATER change
 * must be an ALTER-style step here (never by editing that block), keyed by version so it runs once.
 */
function migrate(d: DatabaseSync): void {
  d.exec('CREATE TABLE IF NOT EXISTS user_meta (key TEXT PRIMARY KEY, value TEXT)')
  const row = d.prepare("SELECT value FROM user_meta WHERE key = 'schema_version'").get() as
    | { value: string }
    | undefined
  let v = row ? Number(row.value) : 0
  if (!Number.isInteger(v) || v < 0 || v > USER_SCHEMA_VERSION) {
    throw new Error('This study database uses an unsupported schema version.')
  }
  // steps[n] upgrades a v=n database to v=n+1 (non-destructively). v1 is the baseline (no-op).
  const steps: (() => void)[] = [
    () => {}, // 0 -> 1: baseline tables already created above
    // 1 -> 2: spaced-repetition cards, learn progress, bookmarks, reading history.
    () =>
      d.exec(`
        CREATE TABLE IF NOT EXISTS srs_cards (
          strongs       TEXT PRIMARY KEY,
          language      TEXT NOT NULL,
          ease          REAL NOT NULL DEFAULT 2.5,
          interval_days INTEGER NOT NULL DEFAULT 0,
          due_at        INTEGER NOT NULL DEFAULT 0,
          reps          INTEGER NOT NULL DEFAULT 0,
          lapses        INTEGER NOT NULL DEFAULT 0,
          last_grade    INTEGER,
          updated_at    INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_srs_due ON srs_cards (language, due_at);

        CREATE TABLE IF NOT EXISTS learn_progress (
          module     TEXT NOT NULL,
          key        TEXT NOT NULL,
          value      TEXT NOT NULL,
          updated_at INTEGER NOT NULL,
          PRIMARY KEY (module, key)
        );

        CREATE TABLE IF NOT EXISTS bookmarks (
          id         INTEGER PRIMARY KEY AUTOINCREMENT,
          name       TEXT NOT NULL,
          book       TEXT NOT NULL,
          chapter    INTEGER NOT NULL,
          verse      INTEGER NOT NULL DEFAULT 1,
          note       TEXT,
          created_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS reading_history (
          id         INTEGER PRIMARY KEY AUTOINCREMENT,
          book       TEXT NOT NULL,
          chapter    INTEGER NOT NULL,
          verse      INTEGER,
          visited_at INTEGER NOT NULL
        );
      `)
  ]
  while (v < USER_SCHEMA_VERSION) {
    steps[v]?.()
    v++
  }
  d.prepare("INSERT OR REPLACE INTO user_meta (key, value) VALUES ('schema_version', ?)").run(
    String(USER_SCHEMA_VERSION)
  )
}

/** Open (creating if needed) the writable user database in userData.
 *  Kept separate from bible.sqlite so app updates never touch user content. */
export function openUserDb(): void {
  if (db) return
  const path = join(studyProfile().root, 'user.sqlite')
  const connection = new DatabaseSync(path)
  try {
    connection.exec(`
    BEGIN;
    CREATE TABLE IF NOT EXISTS highlights (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      translation TEXT NOT NULL,
      book        TEXT NOT NULL,
      chapter     INTEGER NOT NULL,
      verse       INTEGER NOT NULL,
      start_token INTEGER,
      end_token   INTEGER,
      color       TEXT NOT NULL,
      created_at  INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_hl_loc ON highlights (translation, book, chapter);

    CREATE TABLE IF NOT EXISTS notes (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      book       TEXT NOT NULL,
      chapter    INTEGER NOT NULL,
      verse      INTEGER NOT NULL,
      body       TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_notes_loc ON notes (book, chapter);

    CREATE TABLE IF NOT EXISTS imported_translations (
      id        TEXT PRIMARY KEY,
      abbrev    TEXT NOT NULL,
      name      TEXT NOT NULL,
      direction TEXT NOT NULL DEFAULT 'ltr',
      added_at  INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS imported_verses (
      translation_id TEXT NOT NULL,
      book_id        TEXT NOT NULL,
      chapter        INTEGER NOT NULL,
      verse          INTEGER NOT NULL,
      text           TEXT NOT NULL,
      PRIMARY KEY (translation_id, book_id, chapter, verse)
    );
  `)
    migrate(connection)
    connection.exec('COMMIT')
    db = connection
  } catch (err) {
    connection.close() // Closing rolls back all uncommitted migration steps.
    throw err
  }
}

export function snapshotUserDatabase(path: string): void {
  required().prepare('VACUUM INTO ?').run(path)
}

function required(): DatabaseSync {
  if (!db) openUserDb()
  return db as DatabaseSync
}

function mapHighlight(r: Record<string, unknown>): Highlight {
  return {
    id: r.id as number,
    translation: r.translation as string,
    book: r.book as string,
    chapter: r.chapter as number,
    verse: r.verse as number,
    startToken: (r.start_token as number) ?? null,
    endToken: (r.end_token as number) ?? null,
    color: r.color as HighlightColor,
    createdAt: r.created_at as number
  }
}

function mapNote(r: Record<string, unknown>): Note {
  return {
    id: r.id as number,
    book: r.book as string,
    chapter: r.chapter as number,
    verse: r.verse as number,
    body: r.body as string,
    createdAt: r.created_at as number,
    updatedAt: r.updated_at as number
  }
}

export function listHighlights(ref: ChapterRef): Highlight[] {
  const rows = required()
    .prepare('SELECT * FROM highlights WHERE translation = ? AND book = ? AND chapter = ?')
    .all(ref.translation, ref.book, ref.chapter) as Record<string, unknown>[]
  return rows.map(mapHighlight)
}

export function saveHighlight(input: HighlightInput): Highlight {
  const d = required()
  // One verse-level highlight per verse+translation: replace any existing.
  if (input.startToken == null) {
    d.prepare(
      'DELETE FROM highlights WHERE translation = ? AND book = ? AND chapter = ? AND verse = ? AND start_token IS NULL'
    ).run(input.translation, input.book, input.chapter, input.verse)
  }
  const now = Date.now()
  const info = d
    .prepare(
      `INSERT INTO highlights (translation, book, chapter, verse, start_token, end_token, color, created_at)
       VALUES (?,?,?,?,?,?,?,?)`
    )
    .run(
      input.translation,
      input.book,
      input.chapter,
      input.verse,
      input.startToken,
      input.endToken,
      input.color,
      now
    )
  return { id: Number(info.lastInsertRowid), ...input, createdAt: now }
}

export function deleteHighlight(id: number): void {
  required().prepare('DELETE FROM highlights WHERE id = ?').run(id)
}

export function listNotes(ref: { book: string; chapter: number }): Note[] {
  const rows = required()
    .prepare('SELECT * FROM notes WHERE book = ? AND chapter = ? ORDER BY verse, id')
    .all(ref.book, ref.chapter) as Record<string, unknown>[]
  return rows.map(mapNote)
}

export function saveNote(input: NoteInput): Note {
  const d = required()
  const now = Date.now()
  if (input.id) {
    d.prepare('UPDATE notes SET body = ?, verse = ?, updated_at = ? WHERE id = ?').run(
      input.body,
      input.verse,
      now,
      input.id
    )
    return mapNote(d.prepare('SELECT * FROM notes WHERE id = ?').get(input.id) as Record<string, unknown>)
  }
  const info = d
    .prepare('INSERT INTO notes (book, chapter, verse, body, created_at, updated_at) VALUES (?,?,?,?,?,?)')
    .run(input.book, input.chapter, input.verse, input.body, now, now)
  return {
    id: Number(info.lastInsertRowid),
    book: input.book,
    chapter: input.chapter,
    verse: input.verse,
    body: input.body,
    createdAt: now,
    updatedAt: now
  }
}

export function deleteNote(id: number): void {
  required().prepare('DELETE FROM notes WHERE id = ?').run(id)
}

/** Every note, ordered canonically — for the Markdown export. */
export function listAllNotes(): Note[] {
  return (
    required().prepare('SELECT * FROM notes ORDER BY book, chapter, verse, id').all() as Record<
      string,
      unknown
    >[]
  ).map(mapNote)
}

/** Every highlight, ordered canonically — for the Markdown export. */
export function listAllHighlights(): Highlight[] {
  return (
    required()
      .prepare('SELECT * FROM highlights ORDER BY book, chapter, verse, id')
      .all() as Record<string, unknown>[]
  ).map(mapHighlight)
}

// ---- Imported translations (user-owned NKJV/NASB etc. from MySword/e-Sword) ----

// The same HTML5 named references (Python html.entities.html5) are bundled for Android.
function decodeEntity(entity: string, name: string, reference: string): string {
  if (Object.hasOwn(htmlEntities, name)) return htmlEntities[name as keyof typeof htmlEntities]
  const numeric = /^#(?:[xX]([0-9a-fA-F]+)|(\d+))$/.exec(name)
  if (numeric) {
    const cp = Number.parseInt(numeric[1] ?? numeric[2], numeric[1] ? 16 : 10)
    if ((cp === 9 || cp === 10 || cp === 13 || cp >= 32) && cp <= 0x10ffff &&
        !(cp >= 0x7f && cp <= 0x9f) && !(cp >= 0xd800 && cp <= 0xdfff)) return String.fromCodePoint(cp)
  }
  throw new Error(`Cannot read the character reference ${entity} at ${reference}.`)
}

// Windows-1252 differs from Unicode only in this range (curly quotes, dashes, the euro sign).
const cp1252 = '€\x81‚ƒ„…†‡ˆ‰Š‹Œ\x8dŽ\x8f\x90‘’“”•–—˜™š›œ\x9džŸ'
const rtfWords: Record<string, string> = {
  par: ' ', line: ' ', tab: ' ', sect: ' ', page: ' ', cell: ' ', row: ' ',
  emdash: '—', endash: '–', lquote: '‘', rquote: '’', ldblquote: '“', rdblquote: '”', bullet: '•'
}
const rtfNotText = new Set(['footnote', 'fonttbl', 'colortbl', 'stylesheet', 'info', 'pict'])

/** e-Sword .bblx modules store Rich Text. Keep the printed words and drop the formatting codes.
 * Android's ModuleMarkup.java follows the same rules; test/fixtures/imports/markup.json checks both. */
function rtfText(s: string): string {
  if (!/\\(?:[a-z]|'[0-9a-f]{2}|[\\{}~*_-])/i.test(s)) return s
  let out = ''
  let depth = 0
  let hidden = Infinity // group depth of a footnote or font table, whose content is not verse text
  let fallback = 1 // characters printed after \uN for readers without Unicode
  let skip = 0
  const add = (text: string): void => {
    const kept = [...text].slice(skip)
    skip = Math.max(0, skip - [...text].length)
    if (depth < hidden) out += kept.join('')
  }
  for (const [, hex, unicode, word, value, symbol, brace, text] of s.matchAll(
    /\\'([0-9a-fA-F]{2})|\\u(-?\d+) ?|\\([a-z]+)(-?\d+)? ?|\\([^a-z])|([{}])|([^\\{}]+)/g
  )) {
    if (hex) {
      const code = Number.parseInt(hex, 16)
      add(code >= 0x80 && code <= 0x9f ? cp1252[code - 0x80] : String.fromCharCode(code))
    } else if (unicode) {
      skip = 0
      add(String.fromCharCode(Number(unicode) & 0xffff))
      skip = fallback
    } else if (word) {
      if (word === 'uc') fallback = Math.max(0, Number(value ?? 1))
      else if (rtfNotText.has(word) && depth) hidden = Math.min(hidden, depth)
      else if (rtfWords[word]) add(rtfWords[word])
    } else if (symbol) {
      if (symbol === '*' && depth) hidden = Math.min(hidden, depth)
      else if (/[\\{}]/.test(symbol)) add(symbol)
      else if (symbol === '_') add('-')
      else if (/[~\s]/.test(symbol)) add(' ')
    } else if (brace) {
      skip = 0
      if (brace === '{') depth++
      else if (depth) {
        if (depth <= hidden) hidden = Infinity
        depth--
      }
    } else add(text)
  }
  return out
}

function moduleText(s: string, reference: string): string {
  return rtfText(s)
    // MySword/theWord paired tags close in a different letter case. Translators' notes (RF…Rf) and
    // section titles (TS…Ts) are printed around the verse, not part of it.
    .replace(/<RF(?:\s[^>]*)?>[\s\S]*?<Rf>/g, '')
    .replace(/<TS\d?(?:\s[^>]*)?>[\s\S]*?<Ts>/g, ' ')
    .replace(/<(?:C[ILM]|P[FI]\d*)>/g, ' ')
    // MySword/e-Sword tags whose CONTENT is metadata, not verse text
    // (<S>strong</S>, <m>morph</m>, <n>note</n>, <f>footnote</f>).
    .replace(/<(S|m|n|f)>[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/?(?:br|p|div)\b[^>]*>/gi, ' ')
    .replace(/<\/?[a-zA-Z][\w:-]*(?:\s[^<>]*)?\s*\/?>/g, '')
    .replace(/&(#\w*|[a-zA-Z][a-zA-Z0-9]*);/g, (entity, name: string) => decodeEntity(entity, name, reference))
    .replace(/\s+/g, ' ')
    .trim()
}

const removedImportKey = 'removed_import:'

/** The id a translation had before it was removed, so its highlights return with it. */
function removedImport(d: DatabaseSync, abbrev: string, name: string): string | undefined {
  const rows = d.prepare('SELECT key, value FROM user_meta WHERE substr(key, 1, ?) = ?')
    .all(removedImportKey.length, removedImportKey) as { key: string; value: string }[]
  return rows
    .map((row) => ({ id: row.key.slice(removedImportKey.length), ...JSON.parse(row.value) }))
    .filter((row) => row.abbrev === abbrev && row.name === name)
    .sort((a, b) => b.removedAt - a.removedAt)[0]?.id
}

/** Import a translation from a MySword/e-Sword SQLite module. Throws on unrecognized files. */
export function importFromSqlite(filePath: string): ImportedTranslation {
  const src = new DatabaseSync(filePath, { readOnly: true })
  try {
    const tables = (
      src.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[]
    ).map((t) => t.name)

    let table = ''
    let textCol = ''
    for (const t of tables) {
      const cols = (src.prepare(`PRAGMA table_info("${t}")`).all() as { name: string }[]).map((c) =>
        c.name.toLowerCase()
      )
      if (cols.includes('book') && cols.includes('chapter') && cols.includes('verse')) {
        textCol = cols.includes('scripture') ? 'Scripture' : cols.includes('text') ? 'text' : ''
        if (textCol) {
          table = t
          break
        }
      }
    }
    if (!table) {
      throw new Error('Unrecognized module: expected a Bible table with Book/Chapter/Verse/Scripture.')
    }

    let title = ''
    let abbrev = ''
    let rtl = false
    try {
      const d = src.prepare('SELECT * FROM Details LIMIT 1').get() as Record<string, unknown> | undefined
      if (d) {
        title = (d.Title as string) || (d.Description as string) || ''
        abbrev = (d.Abbreviation as string) || ''
        rtl = !!d.RightToLeft
      }
    } catch {
      /* no Details table */
    }
    const fallback = basename(filePath).replace(/\.[^.]+$/, '')
    title = title || fallback
    abbrev = (abbrev || fallback).slice(0, 8)

    const rows = src
      .prepare(`SELECT Book AS b, Chapter AS c, Verse AS v, ${textCol} AS s FROM "${table}"`)
      .iterate()

    const d = required()
    const removed = removedImport(d, abbrev, title)
    const id = removed ?? `imp_${randomUUID()}`
    d.exec('BEGIN')
    try {
      if (removed) d.prepare('DELETE FROM user_meta WHERE key = ?').run(removedImportKey + removed)
      d.prepare(
        'INSERT OR REPLACE INTO imported_translations (id, abbrev, name, direction, added_at) VALUES (?,?,?,?,?)'
      ).run(id, abbrev, title, rtl ? 'rtl' : 'ltr', Date.now())

      const ins = d.prepare(
        'INSERT OR REPLACE INTO imported_verses (translation_id, book_id, chapter, verse, text) VALUES (?,?,?,?,?)'
      )
      for (const r of rows) {
        const book = BOOKS[Number(r.b) - 1]?.id
        if (!book) continue
        const chapter = Number(r.c)
        const verse = Number(r.v)
        if (!Number.isSafeInteger(chapter) || chapter < 1 || !Number.isSafeInteger(verse) || verse < 1 || typeof r.s !== 'string') {
          throw new Error('Invalid verse in module. Check its chapter, verse number and text.')
        }
        const text = moduleText(r.s, `${book} ${chapter}:${verse}`)
        if (!text) continue
        ins.run(id, book, chapter, verse, text)
      }
      const count = Number(d.prepare('SELECT COUNT(*) AS n FROM imported_verses WHERE translation_id=?').get(id)?.n)
      if (!count) throw new Error('No readable verses found in this module.')
      d.exec('COMMIT')

      return { id, abbrev, name: title, direction: rtl ? 'rtl' : 'ltr', verseCount: count }
    } catch (err) {
      d.exec('ROLLBACK')
      throw err
    }
  } finally {
    src.close()
  }
}

export function listImported(): Translation[] {
  const rows = required()
    .prepare('SELECT id, abbrev, name, direction FROM imported_translations ORDER BY added_at')
    .all() as Record<string, unknown>[]
  return rows.map((r) => ({
    id: r.id as string,
    abbrev: r.abbrev as string,
    name: r.name as string,
    language: 'imported',
    direction: (r.direction as 'ltr' | 'rtl') ?? 'ltr',
    isOriginal: false,
    hasStrongs: false,
    license: 'User-imported',
    attribution: 'Imported from a module you supplied.'
  }))
}

export function isImported(id: string): boolean {
  return !!required().prepare('SELECT 1 FROM imported_translations WHERE id = ?').get(id)
}

export function getImportedPassage(translation: string, ref: ScripturePassage) {
  return readPassage(required(), 'imported_verses', translation, ref)
}

export function searchImported(q: SearchQuery): SearchResponse {
  return searchImportedText(required(), q)
}

export function importedChapters(edition: string): ReadingChapter[] {
  return required().prepare('SELECT book_id AS book, chapter, MIN(verse) AS firstVerse FROM imported_verses WHERE translation_id = ? GROUP BY book_id, chapter')
    .all(edition) as ReadingChapter[]
}

export function importedVerses(ref: ChapterRef): number[] {
  return required().prepare('SELECT verse FROM imported_verses WHERE translation_id=? AND book_id=? AND chapter=? ORDER BY verse')
    .all(ref.translation, ref.book, ref.chapter).map(row => Number(row.verse))
}

export function getImportedChapter(ref: ChapterRef): ChapterContent {
  const d = required()
  const meta = d
    .prepare('SELECT name, direction FROM imported_translations WHERE id = ?')
    .get(ref.translation) as { name: string; direction: string } | undefined
  const rows = d
    .prepare(
      'SELECT verse, text FROM imported_verses WHERE translation_id = ? AND book_id = ? AND chapter = ? ORDER BY verse'
    )
    .all(ref.translation, ref.book, ref.chapter) as { verse: number; text: string }[]
  return {
    translation: ref.translation,
    book: ref.book,
    chapter: ref.chapter,
    bookName: BOOK_BY_ID[ref.book]?.name ?? ref.book,
    direction: (meta?.direction as 'ltr' | 'rtl') ?? 'ltr',
    verses: rows.map((r) => ({ verse: r.verse, text: r.text, tokens: null }))
  }
}

export function getImportedComparisonVerse(ref: VerseRef): Verse | null {
  if (!Number.isSafeInteger(ref.verse) || ref.verse < 1) return null
  const row = required().prepare(
    'SELECT text FROM imported_verses WHERE translation_id = ? AND book_id = ? AND chapter = ? AND verse = ?'
  ).get(ref.translation, ref.book, ref.chapter, ref.verse)
  return row ? { verse: ref.verse, text: String(row.text), tokens: null } : null
}

export function deleteImported(id: string): void {
  const d = required()
  d.exec('BEGIN')
  try {
    // Highlights are the reader's own work. Keep them, and remember which translation they mark.
    const row = d.prepare(`SELECT abbrev, name FROM imported_translations
      WHERE id = ? AND EXISTS (SELECT 1 FROM highlights WHERE translation = ?)`).get(id, id)
    if (row) {
      d.prepare('INSERT OR REPLACE INTO user_meta (key, value) VALUES (?, ?)')
        .run(removedImportKey + id, JSON.stringify({ ...row, removedAt: Date.now() }))
    }
    d.prepare('DELETE FROM imported_verses WHERE translation_id = ?').run(id)
    d.prepare('DELETE FROM imported_translations WHERE id = ?').run(id)
    d.exec('COMMIT')
  } catch (err) {
    d.exec('ROLLBACK')
    throw err
  }
}

// ---- Bookmarks & reading history (v2) ----

function mapBookmark(r: Record<string, unknown>): Bookmark {
  return {
    id: r.id as number,
    name: r.name as string,
    book: r.book as string,
    chapter: r.chapter as number,
    verse: r.verse as number,
    note: (r.note as string) ?? null,
    createdAt: r.created_at as number
  }
}

export function listBookmarks(): Bookmark[] {
  return (
    required()
      .prepare('SELECT * FROM bookmarks ORDER BY created_at DESC')
      .all() as Record<string, unknown>[]
  ).map(mapBookmark)
}

export function addBookmark(input: {
  name: string
  book: string
  chapter: number
  verse?: number
  note?: string
}): Bookmark {
  const now = Date.now()
  const info = required()
    .prepare('INSERT INTO bookmarks (name, book, chapter, verse, note, created_at) VALUES (?,?,?,?,?,?)')
    .run(input.name, input.book, input.chapter, input.verse ?? 1, input.note ?? null, now)
  return {
    id: Number(info.lastInsertRowid),
    name: input.name,
    book: input.book,
    chapter: input.chapter,
    verse: input.verse ?? 1,
    note: input.note ?? null,
    createdAt: now
  }
}

export function deleteBookmark(id: number): void {
  required().prepare('DELETE FROM bookmarks WHERE id = ?').run(id)
}

/** Record a visited chapter, skipping a duplicate of the most recent entry; keep the last 200. */
export function addHistory(book: string, chapter: number, verse?: number): void {
  const d = required()
  const last = d
    .prepare('SELECT book, chapter FROM reading_history ORDER BY id DESC LIMIT 1')
    .get() as { book: string; chapter: number } | undefined
  if (last && last.book === book && last.chapter === chapter) return
  d.prepare('INSERT INTO reading_history (book, chapter, verse, visited_at) VALUES (?,?,?,?)').run(
    book,
    chapter,
    verse ?? null,
    Date.now()
  )
  d.exec(
    'DELETE FROM reading_history WHERE id NOT IN (SELECT id FROM reading_history ORDER BY id DESC LIMIT 200)'
  )
}

export function listHistory(limit = 50): HistoryEntry[] {
  return (
    required()
      .prepare('SELECT * FROM reading_history ORDER BY id DESC LIMIT ?')
      .all(limit) as Record<string, unknown>[]
  ).map((r) => ({
    id: r.id as number,
    book: r.book as string,
    chapter: r.chapter as number,
    verse: (r.verse as number) ?? null,
    visitedAt: r.visited_at as number
  }))
}

// ---- Learn: spaced repetition + progress (v2) ----

function mapCard(r: Record<string, unknown>): SrsCard {
  return {
    strongs: r.strongs as string,
    language: r.language as string,
    ease: r.ease as number,
    intervalDays: r.interval_days as number,
    dueAt: r.due_at as number,
    reps: r.reps as number,
    lapses: r.lapses as number,
    lastGrade: (r.last_grade as number) ?? null,
    updatedAt: r.updated_at as number
  }
}

export function getCard(strongs: string): SrsCard | null {
  const r = required().prepare('SELECT * FROM srs_cards WHERE strongs = ?').get(strongs) as
    | Record<string, unknown>
    | undefined
  return r ? mapCard(r) : null
}

/** Apply an SM-2 review to a card (creating it if new) and persist the result. */
export function reviewCard(strongs: string, language: string, grade: number): SrsCard {
  const next = schedule(getCard(strongs) ?? newCard(strongs, language), grade, Date.now())
  required()
    .prepare(
      `INSERT INTO srs_cards (strongs, language, ease, interval_days, due_at, reps, lapses, last_grade, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?)
       ON CONFLICT(strongs) DO UPDATE SET
         language=excluded.language, ease=excluded.ease, interval_days=excluded.interval_days,
         due_at=excluded.due_at, reps=excluded.reps, lapses=excluded.lapses,
         last_grade=excluded.last_grade, updated_at=excluded.updated_at`
    )
    .run(
      next.strongs,
      next.language,
      next.ease,
      next.intervalDays,
      next.dueAt,
      next.reps,
      next.lapses,
      next.lastGrade,
      next.updatedAt
    )
  return next
}

export function listDueCards(language: string, limit = 100): SrsCard[] {
  return (
    required()
      .prepare('SELECT * FROM srs_cards WHERE language = ? AND due_at <= ? ORDER BY due_at LIMIT ?')
      .all(language, Date.now(), limit) as Record<string, unknown>[]
  ).map(mapCard)
}

/** Every lemma that already has a card, so a study session can stop re-teaching known words. */
export function seenCards(language: string): string[] {
  return (
    required()
      .prepare('SELECT strongs FROM srs_cards WHERE language = ?')
      .all(language) as { strongs: string }[]
  ).map((r) => r.strongs)
}

export function srsStats(language: string): SrsStats {
  const d = required()
  const total = (
    d.prepare('SELECT COUNT(*) AS n FROM srs_cards WHERE language = ?').get(language) as { n: number }
  ).n
  const due = (
    d
      .prepare('SELECT COUNT(*) AS n FROM srs_cards WHERE language = ? AND due_at <= ?')
      .get(language, Date.now()) as { n: number }
  ).n
  const learned = (
    d.prepare('SELECT COUNT(*) AS n FROM srs_cards WHERE language = ? AND reps > 0').get(language) as {
      n: number
    }
  ).n
  return { total, due, learned }
}

export function getLearnProgress(module: string): Record<string, string> {
  const rows = required()
    .prepare('SELECT key, value FROM learn_progress WHERE module = ?')
    .all(module) as { key: string; value: string }[]
  const out: Record<string, string> = {}
  for (const r of rows) out[r.key] = r.value
  return out
}

export function setLearnProgress(module: string, key: string, value: string): void {
  required()
    .prepare(
      `INSERT INTO learn_progress (module, key, value, updated_at) VALUES (?,?,?,?)
       ON CONFLICT(module, key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`
    )
    .run(module, key, value, Date.now())
}
