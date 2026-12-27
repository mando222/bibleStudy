import { readFileSync } from 'node:fs'
import { basename, extname } from 'node:path'
import { embed } from './provider'
import {
  addChunks,
  addChunkVectors,
  anyBibleIndexed,
  chunksWithoutVectors,
  resetVectors,
  searchChunks,
  searchChunkWords,
  upsertDocument,
  vectorsStale
} from './vectors'
import type { AiDoc } from '../../shared/types'

async function extractText(path: string): Promise<string> {
  const ext = extname(path).toLowerCase()
  if (ext === '.pdf') {
    const { PDFParse } = await import('pdf-parse')
    const parser = new PDFParse({ data: readFileSync(path) })
    try {
      const result = await parser.getText()
      return result.pages.map(page => page.text).join('\n\n')
    } finally {
      await parser.destroy()
    }
  }
  // .txt / .md / .markdown / .csv / other plain text
  return readFileSync(path, 'utf8')
}

/** Chunk text into ~900-char passages on paragraph boundaries, with light overlap. */
function chunkText(text: string, size = 900, overlap = 150): string[] {
  const clean = text.replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
  const paras = clean.split(/\n\n+/)
  const chunks: string[] = []
  let cur = ''
  for (const p of paras) {
    if (cur && (cur + '\n\n' + p).length > size) {
      chunks.push(cur.trim())
      cur = cur.slice(-overlap) + '\n\n' + p
    } else {
      cur = cur ? cur + '\n\n' + p : p
    }
  }
  if (cur.trim()) chunks.push(cur.trim())

  const out: string[] = []
  for (const c of chunks) {
    if (c.length <= size * 1.6) out.push(c)
    else for (let i = 0; i < c.length; i += size) out.push(c.slice(i, i + size))
  }
  return out.filter((c) => c.trim().length > 0)
}

export async function importDocument(path: string): Promise<AiDoc> {
  const text = await extractText(path)
  const chunks = chunkText(text)
  if (!chunks.length) throw new Error('No readable text found in that file.')

  const id = `doc_${Date.now()}`
  const name = basename(path)
  upsertDocument(id, name)
  addChunks(id, chunks)
  // The document is usable by its words straight away. Search by meaning is a bonus, so a server
  // without a search model, or one that fails here, doesn't stop the import.
  await embedDocuments().catch(() => undefined)
  return { id, name, chunks: chunks.length, active: true, addedAt: Date.now() }
}

let queue: Promise<void> = Promise.resolve()

/**
 * Give every document passage a vector from the current search model. Vectors from another model are
 * replaced, unless that would also discard an indexed Bible: only `replaceIndex` allows that.
 */
export function embedDocuments(replaceIndex = false): Promise<void> {
  const run = async (): Promise<void> => {
    if (vectorsStale()) {
      if (anyBibleIndexed() && !replaceIndex) return
      if (!(await embed(['test'])).length) return // keep the old vectors until a new model has answered
      resetVectors()
    }
    const todo = chunksWithoutVectors()
    for (let i = 0; i < todo.length; i += 16) {
      const batch = todo.slice(i, i + 16)
      const vectors = await embed(batch.map((c) => c.text))
      if (!vectors.length) return
      addChunkVectors(batch.map((c, j) => ({ id: c.id, embedding: vectors[j] })))
    }
  }
  const result = queue.then(run)
  queue = result.catch(() => undefined)
  return result
}

/** Passages from active documents, by the question's words and, with a search model, by meaning. */
export function retrieveDocs(
  words: string[],
  questionVector?: number[],
  k = 5
): { text: string; source: string }[] {
  const byWord = searchChunkWords(words, k)
  const byMeaning = questionVector ? searchChunks(questionVector, k) : []
  const seen = new Set<string>()
  return [...byWord.slice(0, 2), ...byMeaning, ...byWord.slice(2)]
    .filter((c) => !seen.has(c.text) && !!seen.add(c.text))
    .slice(0, k)
}
