import { mapChapter, mapPassage } from '../../shared/passageMapping'
import { namedPassages, type ScripturePassage } from '../../shared/refs'
import type { ChatMessage } from '../../shared/types'
import instructions from './prompts/lookup.md?raw'
import { chatTurn } from './provider'

/** Where to look for an answer: passages in KJV numbering, and words the translation may use. */
export interface Lookup {
  passages: ScripturePassage[]
  words: string[]
  /** The model answered in the form asked for, but left it empty: the Bible isn't the place to look. */
  notBible?: boolean
}

/**
 * Ask the model where the Bible speaks to a question. "Worry" isn't a word in the KJV, and "why did
 * he do that?" names nothing at all, so the question's own words can't find those verses. Only the
 * references are used: the text always comes from the reader's own translation.
 */
export async function planLookup(
  question: string,
  priorTurns: ChatMessage[],
  about: string[],
  signal?: AbortSignal
): Promise<Lookup> {
  const talk = priorTurns
    .slice(-4)
    .map((m) => `${m.role === 'user' ? 'Reader' : 'Assistant'}: ${m.content.slice(0, 1500)}`)
    .join('\n')
  const userPrompt = [...about, talk && `Conversation so far:\n${talk}`, `Latest question: ${question}`]
    .filter(Boolean)
    .join('\n\n')
  // A slow server shouldn't hold up the answer for long.
  const timeout = AbortSignal.timeout(20_000)
  let reply = ''
  try {
    for await (const part of chatTurn({
      system: instructions.trim(),
      priorTurns: [],
      userPrompt,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout
    })) {
      reply += part
      if (reply.length > 1500) break // it is answering instead of choosing
    }
  } catch {
    signal?.throwIfAborted()
  }
  const found = readLookup(reply)
  return found.passages.length || found.notBible ? found : { ...found, passages: earlierPassages(question, priorTurns) }
}

const WORDS_LINE = /^\W*words?\W*:(.*)$/im

export function readLookup(reply: string): Lookup {
  const words = (WORDS_LINE.exec(reply)?.[1] ?? '')
    .split(/[,;]/)
    .map((w) => w.replace(/[^\p{L}\p{M}\p{N}\s'’-]/gu, '').trim())
    .filter((w) => /\p{L}{2}/u.test(w) && w.length <= 40 && !/^(none|n\/?a)$/i.test(w))
  const passages: ScripturePassage[] = []
  for (const ref of namedPassages(reply.replace(WORDS_LINE, '')).slice(0, 5)) {
    // Models often list overlapping ranges. Read them once, in order.
    const same = passages.find(
      (p) =>
        p.book === ref.book && p.chapter === ref.chapter && p.lastChapter === p.chapter && ref.lastChapter === ref.chapter &&
        (p.firstVerse ?? 1) <= (ref.lastVerse ?? Infinity) + 1 && (ref.firstVerse ?? 1) <= (p.lastVerse ?? Infinity) + 1
    )
    if (!same) passages.push({ ...ref })
    else if (same.firstVerse == null || ref.firstVerse == null) same.firstVerse = same.lastVerse = undefined
    else {
      same.firstVerse = Math.min(same.firstVerse, ref.firstVerse)
      same.lastVerse = Math.max(same.lastVerse!, ref.lastVerse!)
    }
  }
  if (!passages.length && !words.length && /^\W*passages?\W*:\W*$/im.test(reply)) return { passages, words, notBible: true }
  return { passages, words: words.slice(0, 6) }
}

/** Without a plan, a question such as "why did he weep?" is still about the last passage named. */
function earlierPassages(question: string, priorTurns: ChatMessage[]): ScripturePassage[] {
  if (!/\b(he|him|his|she|her|they|them|their|it|its|this|that|these|those)\b/i.test(question)) return []
  const asked = priorTurns.filter((m) => m.role === 'user').reverse()
  const named = asked.map((m) => namedPassages(m.content)).find((refs) => refs.length) ?? []
  return named.slice(0, 3).map((ref) =>
    ref.firstVerse == null
      ? ref
      : { ...ref, firstVerse: Math.max(1, ref.firstVerse - 5), lastVerse: ref.lastVerse! + 5 }
  )
}

/** The same passage in an edition that numbers some verses differently, or null if it has none. */
export function inEdition(ref: ScripturePassage, edition: string): ScripturePassage | null {
  if (edition.startsWith('imp_')) return ref // numbering unknown; most follow the KJV
  const { book, firstVerse } = ref
  if (firstVerse == null) {
    const start = mapChapter(ref, 'KJV', edition)
    return start && { ...start, lastChapter: start.chapter + ref.lastChapter - ref.chapter }
  }
  const start = mapPassage({ book, chapter: ref.chapter, verse: firstVerse }, 'KJV', edition)
  const end = mapPassage({ book, chapter: ref.lastChapter, verse: ref.lastVerse ?? firstVerse }, 'KJV', edition) ?? start
  return start && { book, chapter: start.chapter, firstVerse: start.verse, lastChapter: end!.chapter, lastVerse: end!.verse }
}
