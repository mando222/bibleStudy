import { bibleDb, listTranslations, retrieveByKeywords } from '../db/bible'
import { getImportedPassage, listImported } from '../db/user'
import { readPassage } from '../db/passage'
import { citationLabel, namedPassages, type ScripturePassage } from '../../shared/refs'
import { BOOK_BY_ID } from '../../shared/books'
import { chatTurn, embed } from './provider'
import { retrieveDocs } from './documents'
import { retrieveGuide } from './appGuide'
import { inEdition, planLookup } from './lookup'
import { hasBibleIndex, searchBible } from './vectors'
import { buildSystemPrompt } from './prompts'
import type { ChatMessage, ChatCitation } from '../../shared/types'

const STOP = new Set(
  (
    'the a an of to in on at and or but is are was were be been being this that these those it its ' +
    'he him his she her they them their you your we our us i me my what where when who whom how why which ' +
    'do does did done use used using term word say said about there here with without for from as by not ' +
    'no yes can could would should shall may might into out over under again'
  ).split(/\s+/)
)

function keywords(q: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const w of q.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/)) {
    if (w.length > 2 && !STOP.has(w) && !seen.has(w)) {
      seen.add(w)
      out.push(w)
    }
  }
  return out.slice(0, 6)
}

const citeKey = (c: ChatCitation): string =>
  c.source ? `doc:${c.source}:${c.text.slice(0, 48)}` : `${c.translation ?? ''}:${c.book}:${c.chapter}:${c.verse}:${c.endVerse ?? c.verse}`

/**
 * Hybrid Bible retrieval: keyword (FTS) always; semantic (embeddings) when the index exists.
 * The ranked lists are merged with reciprocal-rank fusion so the best of each rises. Pass a
 * precomputed query vector to avoid embedding the question a second time, and any words the
 * translation is likely to use where the question says something else.
 */
export async function retrieveBible(
  question: string,
  translation: string,
  qvec?: number[],
  otherWords: string[] = []
): Promise<ChatCitation[]> {
  const [fts, others] = [keywords(question), otherWords].map((words): ChatCitation[] =>
    retrieveByKeywords(translation, words, 8).map((h) => ({
      translation,
      book: h.book,
      bookName: h.bookName,
      chapter: h.chapter,
      verse: h.verse,
      text: h.snippet
    }))
  )
  let sem: ChatCitation[] = []
  try {
    if (qvec && hasBibleIndex(translation)) {
      sem = searchBible(translation, qvec, 8).map((m) => ({
        translation,
        book: m.book,
        bookName: BOOK_BY_ID[m.book]?.name ?? m.book,
        chapter: m.chapter,
        verse: m.verse,
        text: m.text
      }))
    }
  } catch {
    /* semantic retrieval unavailable */
  }
  return fuse([sem, others, fts]).slice(0, 10)
}

/** Reciprocal-rank fusion of several ranked citation lists (dedup by verse/doc key). */
function fuse(lists: ChatCitation[][], k = 60): ChatCitation[] {
  const score = new Map<string, number>()
  const byKey = new Map<string, ChatCitation>()
  for (const list of lists) {
    list.forEach((c, rank) => {
      const key = citeKey(c)
      score.set(key, (score.get(key) ?? 0) + 1 / (k + rank))
      if (!byKey.has(key)) byKey.set(key, c)
    })
  }
  return [...byKey.keys()]
    .sort((a, b) => (score.get(b) ?? 0) - (score.get(a) ?? 0))
    .map((key) => byKey.get(key) as ChatCitation)
}

/** Dedup + budget the assembled context so it can't overflow the model's window. */
function assembleContext(cites: ChatCitation[], maxChars = 6000, seen = new Set<string>()): ChatCitation[] {
  const out: ChatCitation[] = []
  let used = 0
  for (const c of cites) {
    const key = citeKey(c)
    if (seen.has(key)) continue
    if (out.length && used + c.text.length > maxChars) break
    seen.add(key)
    out.push(c)
    used += c.text.length
  }
  return out
}

function passageInEdition(translation: string, ref: ScripturePassage): ChatCitation[] {
  if (translation.startsWith('imp_')) return getImportedPassage(translation, ref)
  const db = bibleDb()
  return db ? readPassage(db, 'verses', translation, ref) : []
}

function editionName(translation: string): string {
  const known = translation.startsWith('imp_') ? listImported() : listTranslations()
  return known.find((t) => t.id === translation)?.name ?? translation
}

// Older saved turns could contain a custom display word under a Bible reference.
// Validate a selected excerpt against the named edition every time it is cited.
function publishedSelection(selection: ChatCitation, fallback?: string): ChatCitation[] {
  if (selection.source) return [selection]
  const translation = selection.translation ?? fallback
  if (!translation || !BOOK_BY_ID[selection.book]) return []
  const { book, chapter, verse, endVerse } = selection
  const rows = passageInEdition(translation, {
    book, chapter, lastChapter: chapter, firstVerse: verse, lastVerse: endVerse ?? verse
  })
  if (rows.length && selection.text.length && rows.map(row => row.text).join(' ').includes(selection.text)) {
    return [{ ...selection, translation, bookName: BOOK_BY_ID[book].name }]
  }
  return rows
}

/** Stream a grounded answer: yields citations first, then content tokens. */
export async function* answer(
  messages: ChatMessage[],
  grounding: { translation: string } | null,
  extraContext: ChatCitation[] = [],
  activeContext?: string,
  signal?: AbortSignal
): AsyncGenerator<{ token?: string; citations?: ChatCitation[] }> {
  const priorTurns = messages.slice(0, -1).filter((m) => m.role !== 'system')
  const lastUser =
    messages[messages.length - 1]?.role === 'user'
      ? messages[messages.length - 1].content
      : ([...messages].reverse().find((m) => m.role === 'user')?.content ?? '')

  // App-guide sections when the question is about using the app; user documents; Scripture.
  const guideCites: ChatCitation[] = (lastUser ? retrieveGuide(lastUser) : []).map((h) => ({
    book: '',
    bookName: h.source,
    chapter: 0,
    verse: 0,
    text: h.text,
    source: h.source
  }))
  const explicit = grounding ? namedPassages(lastUser) : []
  const readerReference = lastUser.match(/\b(?:this|current|selected|open)\s+(verse|chapter|passage|text)\b/i)
  if (grounding && !explicit.length && !extraContext.length && activeContext && readerReference) {
    const current = namedPassages(activeContext)[0]
    if (current) {
      explicit.push(readerReference[1].toLowerCase() === 'chapter'
        ? { book: current.book, chapter: current.chapter, lastChapter: current.chapter }
        : current)
    }
  }
  // A question naming a passage gets that translation's actual text, including verse ranges.
  // Missing verses in a partial edition stay missing; ranked hits must not impersonate them.
  const passages = grounding ? explicit.map(ref => passageInEdition(grounding.translation, ref)) : []
  const referenced = passages.flat()
  const selections = extraContext.flatMap(item => publishedSelection(item, grounding?.translation))
  // Embed the question once and reuse it for both document and Scripture retrieval. A question that
  // names no passage also needs somewhere to look.
  const search = grounding && lastUser && !explicit.length ? grounding.translation : null
  const [qvec, lookup] = await Promise.all([
    lastUser ? embed([lastUser], 'query', signal).then((v) => v[0], () => undefined) : undefined,
    search
      ? planLookup(lastUser, priorTurns, [
          `Translation: ${editionName(search)}`,
          activeContext?.trim() ?? '',
          selections.length ? `Selected text: ${selections.slice(0, 3).map(c => `${citationLabel(c)} ${c.text}`).join(' ').slice(0, 600)}` : ''
        ], signal)
      : { passages: [], words: [], notBible: false }
  ])
  const docCites: ChatCitation[] = (lastUser ? retrieveDocs(keywords(lastUser), qvec) : []).map((h) => ({
    book: '',
    bookName: h.source,
    chapter: 0,
    verse: 0,
    text: h.text,
    source: h.source
  }))
  const used = new Set<string>()
  const attached = assembleContext([...referenced, ...selections, ...guideCites, ...docCites], 6000, used)
  // Long documents must not crowd out Scripture, nor one long passage the others.
  const room = Math.max(3000, 6000 - attached.reduce((sum, c) => sum + c.text.length, 0))
  const found = search
    ? lookup.passages
        .map(ref => inEdition(ref, search))
        .flatMap(ref => ref ? [passageInEdition(search, ref)] : [])
        .filter(rows => rows.length)
    : []
  // Chance word matches only distract from help with the app or the reader's own documents.
  const elsewhere = lookup.notBible && guideCites.length + docCites.length > 0
  const bibleCites = search && !elsewhere ? await retrieveBible(lastUser, search, qvec, lookup.words) : []
  const citations = [...attached, ...assembleContext(
    [...found.flatMap(rows => assembleContext(rows, room / found.length)), ...bibleCites], room, used
  )]
  yield { citations }

  const blocks: string[] = []
  for (const [index, rows] of passages.entries()) {
    if (rows.length) continue
    const { book, chapter, firstVerse } = explicit[index]
    const start = `${BOOK_BY_ID[book].name} ${chapter}${firstVerse == null ? '' : ':' + firstVerse}`
    blocks.push(`The requested passage starting at ${start} is unavailable in the selected translation. Tell the reader.`)
  }
  const included = new Set(citations.map(citeKey))
  if (referenced.some(c => !included.has(citeKey(c)))) {
    blocks.push('The provided text covers only part of the requested passages. Tell the reader which part is covered.')
  }
  if (activeContext?.trim()) blocks.push(`Reader's current context:\n${activeContext.trim()}`)
  if (citations.length)
    blocks.push(
      'Context passages:\n' +
        citations
          .map((c) =>
            c.source
              ? `[${c.source}] ${c.text}`
              : `(${citationLabel(c)}) ${c.text}`
          )
          .join('\n')
    )
  const userPrompt = blocks.length ? `${blocks.join('\n\n')}\n\nQuestion: ${lastUser}` : lastUser
  const system = buildSystemPrompt({ grounded: !!grounding })

  for await (const tok of chatTurn({ system, priorTurns, userPrompt, signal })) yield { token: tok }
}
