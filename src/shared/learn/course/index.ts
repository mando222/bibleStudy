import type { VerseToken } from '../../types'
import { BOOK_BY_ID } from '../../books'
import type { CourseDay } from './types'
import { days01to08 } from './days01to08'
import { days09to18 } from './days09to18'
import { days19to30 } from './days19to30'

export type { CourseDay, CourseNote } from './types'

export const GREEK_COURSE: CourseDay[] = [...days01to08, ...days09to18, ...days19to30]

export const COURSE_PARTS = [
  { title: 'John 1:1–18', from: 1, to: 8 },
  { title: 'From John 1, 3, 14 and 15', from: 9, to: 18 },
  { title: 'All of 1 John', from: 19, to: 30 }
]

export interface CourseWord {
  /** Strong's number, or the bare Greek form where the source text gives none. */
  id: string
  lemma: string
  gloss: string
  day: number
  /** False for names and rare words that are only explained during the reading. */
  taught: boolean
}

export interface CourseLine {
  day: number
  /** Position among all the lines of its day. */
  index: number
  ref: string
  start: number
  count: number
  english: string
  say?: string
}

/** Greek letters only, without accents, breathings, punctuation or the final-sigma shape. */
export const bareGreek = (text: string): string =>
  text.normalize('NFD').replace(/\P{L}/gu, '').toLowerCase().replace(/ς/g, 'σ')

const readWord = (entry: string, day: number, taught: boolean): CourseWord => {
  const [id, lemma, gloss] = entry.split('|')
  return { id: id || bareGreek(lemma), lemma, gloss, day, taught }
}

export const taughtWords = (day: CourseDay): CourseWord[] => day.words.map((w) => readWord(w, day.day, true))
export const metWords = (day: CourseDay): CourseWord[] => (day.met ?? []).map((w) => readWord(w, day.day, false))

export const COURSE_WORDS = new Map(
  GREEK_COURSE.flatMap((day) => [...taughtWords(day), ...metWords(day)]).map((word) => [word.id, word])
)

// In the interlinear data `lemma` is the word as it stands in the Greek text.
export const greekOf = (token: VerseToken): string => token.lemma ?? token.surface
export const courseWord = (token: VerseToken): CourseWord | undefined =>
  COURSE_WORDS.get(token.strongs ?? bareGreek(greekOf(token)))

export function courseLines(day: CourseDay): CourseLine[] {
  const lines: CourseLine[] = []
  for (const [ref, entries] of Object.entries(day.lines)) {
    let start = 0
    entries.forEach((entry, i) => {
      const space = entry.indexOf(' ')
      const count = Number(entry.slice(0, space))
      lines.push({
        day: day.day, index: lines.length, ref, start, count,
        english: entry.slice(space + 1), say: day.say?.[ref]?.[i]
      })
      start += count
    })
  }
  return lines
}

/** "John 1:2–3", or "1 John 3:21–4:6" when the reading crosses into another chapter. */
export function passageName(day: CourseDay): string {
  const refs = Object.keys(day.lines)
  const [book, chapter, verse] = refs[0].split('.')
  const [, lastChapter, lastVerse] = refs[refs.length - 1].split('.')
  const end = lastChapter !== chapter ? `–${lastChapter}:${lastVerse}` : lastVerse !== verse ? `–${lastVerse}` : ''
  return `${BOOK_BY_ID[book]?.name ?? book} ${chapter}:${verse}${end}`
}

const WHO: Record<string, string> = {
  '1S': 'I', '2S': 'you (one person)', '3S': 'he, she or it',
  '1P': 'we', '2P': 'you (more than one)', '3P': 'they'
}
const WHEN: Record<string, string> = {
  P: 'present', I: 'went on in the past', F: 'future', A: 'past', R: 'done, and still true', L: 'already done by then'
}
const JOB: Record<string, string> = {
  N: '“acting” form', G: '“of” form', D: '“to” or “in” form', A: '“acted on” form', V: '“spoken to” form'
}

/** The form of a word in the course's own plain terms, from the source text's parsing code. */
export function describeForm(morph: string | null): string {
  const verb = /^V-2?([PIFARL])([A-Z])([ISMNP])(?:-(\w+))?/.exec(morph ?? '')
  const parts: (string | undefined)[] = []
  let ending = ''
  if (verb) {
    const [, tense, voice, mood, rest = ''] = verb
    if (mood === 'P') { parts.push('describes someone, like “-ing”'); ending = rest }
    else if (mood === 'N') parts.push('“to …” form')
    else if (mood === 'M') parts.push('command', WHO[rest])
    else if (mood === 'S') parts.push(WHO[rest], 'might, or should')
    else parts.push(WHO[rest], WHEN[tense])
    if (voice === 'P') parts.push('done to them')
  } else {
    // Personal words give the person first: P-1GS. Possessives also name the owner: S-1SGSN.
    ending = /^[A-Z]-(?:\d[SP](?=[NGDAV][SP]))?\d?([NGDAV][SP])/.exec(morph ?? '')?.[1] ?? ''
  }
  if (JOB[ending[0]]) parts.push(JOB[ending[0]], ending[1] === 'P' ? 'more than one' : undefined)
  return parts.filter(Boolean).join(' · ')
}

export interface CourseQuestion {
  prompt: string
  answer: string
  choices: string[]
  /** Set when the question asks for the meaning of a word. */
  word?: CourseWord
  /** Set when the question asks for the meaning of a line of the reading. */
  line?: CourseLine
}

/** Repeatable random numbers, so a question keeps its order while it is on the screen. */
function randomFrom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function shuffled<T>(items: T[], random: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const SAME_IDEA: Record<string, string> = { speak: 'say', whole: 'all', every: 'all', servant: 'slave' }
/** The ideas in a meaning, so that a wrong choice is never also right. */
function ideas(gloss: string): string[] {
  return gloss.toLowerCase().replace(/\bto (?=[a-z])/g, '').split(/[^a-z’]+/)
    .filter((w) => w && !['a', 'an', 'the', 'be', 'of', 'past'].includes(w)).map((w) => SAME_IDEA[w] ?? w)
}

function wordQuestion(word: CourseWord, day: number, random: () => number): CourseQuestion {
  const own = new Set(ideas(word.gloss))
  const wrong = new Set(shuffled([...COURSE_WORDS.values()], random)
    .filter((w) => w.taught && w.day <= day && w.gloss !== word.gloss && !ideas(w.gloss).some((idea) => own.has(idea)))
    .map((w) => w.gloss))
  return {
    prompt: `What does ${word.lemma} mean?`, answer: word.gloss, word,
    choices: shuffled([word.gloss, ...[...wrong].slice(0, 3)], random)
  }
}

function lineQuestion(line: CourseLine, pool: CourseLine[], random: () => number): CourseQuestion {
  const plain = (text: string) => text.toLowerCase().replace(/[^a-z’ ]/g, '')
  const own = plain(line.english)
  const wrong = new Set(shuffled(pool, random)
    .filter((l) => !own.includes(plain(l.english)) && !plain(l.english).includes(own))
    .sort((a, b) => Math.abs(a.count - line.count) - Math.abs(b.count - line.count))
    .map((l) => l.english))
  return {
    prompt: 'What does this line say?', answer: line.english, line,
    choices: shuffled([line.english, ...[...wrong].slice(0, 3)], random)
  }
}

export const isProgressCheck = (day: number): boolean => day % 5 === 0

/** The day's own questions, then some made from its words and lines. Every fifth day also looks back. */
export function courseQuestions(day: CourseDay, attempt = 0): CourseQuestion[] {
  const random = randomFrom(day.day * 1000 + attempt)
  const earlier = GREEK_COURSE.filter((d) => d.day < day.day)
  const lines = courseLines(day)
  const fullLines = (from: CourseLine[]) => from.filter((line) => line.count >= 3)
  const linePool = [...lines, ...(earlier.length ? courseLines(earlier[earlier.length - 1]) : [])]

  const questions: CourseQuestion[] = day.check.map(([prompt, answer, ...wrong]) => ({
    prompt, answer, choices: shuffled([answer, ...wrong], random)
  }))
  for (const word of shuffled(taughtWords(day), random).slice(0, 2)) questions.push(wordQuestion(word, day.day, random))
  for (const line of shuffled(fullLines(lines), random).slice(0, 2)) questions.push(lineQuestion(line, linePool, random))
  if (isProgressCheck(day.day)) {
    const recent = earlier.filter((d) => d.day > day.day - 5)
    for (const word of shuffled(recent.flatMap(taughtWords), random).slice(0, 4)) questions.push(wordQuestion(word, day.day, random))
    const old = recent.flatMap(courseLines)
    for (const line of shuffled(fullLines(old), random).slice(0, 2)) questions.push(lineQuestion(line, old, random))
  }
  return questions
}
