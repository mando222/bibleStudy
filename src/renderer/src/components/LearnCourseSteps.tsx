import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import type { Verse, VerseToken } from '@shared/types'
import { GREEK_ALPHABET } from '@shared/learn/greekAlphabet'
import {
  COURSE_WORDS, GREEK_COURSE, courseLines, courseQuestions, courseWord, describeForm, greekOf, isProgressCheck, metWords,
  taughtWords, type CourseDay, type CourseLine, type CourseQuestion, type CourseWord
} from '@shared/learn/course'
import { BOOK_BY_ID } from '@shared/books'
import { useAppStore } from '@/store/useAppStore'
import { useStudyQuery } from '@/hooks/useStudyQuery'

/** What the learner said about a line: not looked at yet, knew it, or missed it. */
export type Mark = '.' | 'y' | 'n'
type Text = Map<string, VerseToken[]>

export interface CourseTools {
  save(key: string, value: string): void
  marks(day: number): Mark[]
  setMark(day: number, index: number, mark: Mark): void
  loadText(refs: string[]): Promise<Text>
  cardFailed(): void
}
interface StepProps { day: CourseDay; tools: CourseTools; onNext: () => void }

const MAIN_BUTTON = 'px-4 py-1.5 rounded-md bg-accent text-white text-sm hover:opacity-90 disabled:opacity-50'
const BUTTON = 'px-3 py-1 rounded-md border border-line text-sm text-ink hover:bg-elevated'

const Continue = ({ onNext, children = 'Continue' }: { onNext: () => void; children?: React.ReactNode }) =>
  <button onClick={onNext} className={`mt-6 ${MAIN_BUTTON}`}>{children}</button>

const Greek = ({ children, className = '' }: { children: React.ReactNode; className?: string }) =>
  <span lang="grc" className={`font-greek ${className}`}>{children}</span>

/** English prose with Greek words in it. */
function Mixed({ text }: { text: string }): JSX.Element {
  const parts = text.split(/([\u0370-\u03ff\u1f00-\u1fff][\u0370-\u03ff\u1f00-\u1fff᾽]*(?: [\u0370-\u03ff\u1f00-\u1fff][\u0370-\u03ff\u1f00-\u1fff᾽]*)*)/)
  return <>{parts.map((part, i) => i % 2 ? <Greek key={i}>{part}</Greek> : part)}</>
}

/** Loads the Greek a step needs. The text always comes from the bundled New Testament. */
function useText(tools: CourseTools, refs: string[]) {
  const key = refs.join(' ')
  return useStudyQuery(useCallback(() => tools.loadText(key ? key.split(' ') : []), [tools, key]))
}
const Loading = ({ query, what }: { query: ReturnType<typeof useStudyQuery>; what: string }): JSX.Element => query.error
  ? <p role="alert" className="text-sm">Could not load {what}. <button className="text-accent underline" onClick={query.retry}>Retry</button></p>
  : <p role="status" className="text-sm text-muted">Loading {what}…</p>

const lineTokens = (text: Text, line: CourseLine): VerseToken[] =>
  (text.get(line.ref) ?? []).slice(line.start, line.start + line.count)
const lineGreek = (text: Text, line: CourseLine): string => lineTokens(text, line).map(greekOf).join(' ')
const verseName = (ref: string): string => {
  const [book, chapter, verse] = ref.split('.')
  return `${BOOK_BY_ID[book]?.name ?? book} ${chapter}:${verse}`
}

/* ---- Warm up ---- */

const DUE_WORDS = 12
const RECENT_WORDS = 8
const MISSED_LINES = 6
type WarmItem = { word: CourseWord; review: boolean } | { line: CourseLine }

export function WarmUp({ day, tools, onNext }: StepProps): JSX.Element {
  const cards = useStudyQuery(useCallback(async () => {
    const [due, seen] = await Promise.all([window.api.listDueCards('greek', 500), window.api.seenCards('greek')])
    return { due: due.map((card) => card.strongs), seen: new Set(seen) }
  }, []))
  // Fixed when the step opens, so that answering a line does not reshuffle the rest.
  const missed = useMemo(() => GREEK_COURSE.slice(0, day.day - 1).flatMap((d) => {
    const marks = tools.marks(d.day)
    return courseLines(d).filter((line) => marks[line.index] === 'n')
  }).slice(0, MISSED_LINES), [day, tools])
  const text = useText(tools, missed.map((line) => line.ref))
  const [at, setAt] = useState(0)
  const [open, setOpen] = useState(false)

  const items = useMemo<WarmItem[]>(() => {
    if (!cards.data) return []
    const { due, seen } = cards.data
    const words = due.map((id) => COURSE_WORDS.get(id))
      .filter((w): w is CourseWord => !!w && w.taught && w.day < day.day).slice(0, DUE_WORDS)
    // Yesterday's words come back even when they are not due yet.
    const recent = taughtWords(GREEK_COURSE[day.day - 2]).filter((w) => !words.includes(w) && !words.some((x) => x.id === w.id))
      .slice(0, Math.max(0, RECENT_WORDS - words.length))
    return [
      ...words.map((word) => ({ word, review: true })),
      ...recent.map((word) => ({ word, review: !seen.has(word.id) })),
      ...missed.map((line) => ({ line }))
    ]
  }, [cards.data, day, missed])

  if (!cards.data) return <Loading query={cards} what="your reviews" />
  if (!text.data) return <Loading query={text} what="the Greek text" />

  const item = items[at]
  if (!item) {
    return <div><p role="status" className="text-sm text-ink">That is your warm-up done.</p><Continue onNext={onNext} /></div>
  }
  const answer = (knew: boolean): void => {
    if ('line' in item) tools.setMark(item.line.day, item.line.index, knew ? 'y' : 'n')
    // A word that is not due keeps its date unless it was forgotten.
    else if (item.review || !knew) window.api.reviewCard(item.word.id, 'greek', knew ? 4 : 0).catch(tools.cardFailed)
    setOpen(false)
    setAt((n) => n + 1)
  }
  return (
    <div>
      <p className="text-sm text-muted mb-3">
        {'line' in item ? `You missed this line in ${verseName(item.line.ref)}. Try it again.` : 'What does this word mean?'}
        {' '}({at + 1} of {items.length})
      </p>
      <div className="rounded-lg border border-line bg-panel p-6 text-center">
        <Greek className={`block text-ink ${'line' in item ? 'text-2xl' : 'text-3xl'}`}>
          {'line' in item ? lineGreek(text.data, item.line) : item.word.lemma}
        </Greek>
        <p className="mt-3 min-h-[1.75rem] text-lg text-accent" aria-live="polite">
          {open && ('line' in item ? item.line.english : item.word.gloss)}
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {open ? <>
            <button className={BUTTON} onClick={() => answer(false)}>Missed it</button>
            <button className={MAIN_BUTTON} onClick={() => answer(true)}>I knew it</button>
          </> : <button className={MAIN_BUTTON} onClick={() => setOpen(true)}>Show the English</button>}
        </div>
      </div>
      <button className="mt-4 text-sm text-muted underline hover:text-accent" onClick={onNext}>Skip the rest</button>
    </div>
  )
}

/* ---- Learn ---- */

export function Notes({ day, onNext }: StepProps): JSX.Element {
  const letters = (day.letters ?? '').split(' ').flatMap((l) => GREEK_ALPHABET.filter((x) => l && x.lower.split('/')[0] === l))
  return (
    <div>
      {letters.length > 0 && (
        <ul aria-label="New letters" className="mb-6 grid gap-2 [grid-template-columns:repeat(auto-fill,minmax(9rem,1fr))]">
          {letters.map((l) => (
            <li key={l.name} className="rounded-md border border-line bg-panel px-3 py-2">
              <Greek className="text-2xl text-ink">{l.upper} {l.lower.replace('/', ' ')}</Greek>
              <div className="text-sm text-ink">{l.name}</div>
              <div className="text-xs text-muted">{l.sound}</div>
            </li>
          ))}
        </ul>
      )}
      <div className="space-y-6">
        {day.notes.map((note, i) => (
          <section key={i} className="text-ink leading-relaxed">
            <p><Mixed text={note.text} /></p>
            {note.examples && (
              <dl className="mt-2 border-l-2 border-accent/40 pl-3 space-y-1">
                {note.examples.map(([greek, english]) => (
                  <div key={greek} className="flex flex-wrap gap-x-4">
                    <dt className="basis-56"><Greek className="text-lg">{greek}</Greek></dt>
                    <dd className="text-muted self-center">{english}</dd>
                  </div>
                ))}
              </dl>
            )}
            {note.table && (
              <table className="mt-2 text-left border-collapse">
                <thead><tr>{note.table[0].map((cell) => <th key={cell} scope="col" className="pr-8 py-1 text-xs font-semibold text-muted">{cell}</th>)}</tr></thead>
                <tbody>
                  {note.table.slice(1).map((row) => (
                    <tr key={row[0]} className="border-t border-line/60">
                      {row.map((cell, c) => <td key={c} className="pr-8 py-1"><Mixed text={cell} /></td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        ))}
      </div>
      <Continue onNext={onNext} />
    </div>
  )
}

/* ---- New words ---- */

export function NewWords({ day, tools, onNext }: StepProps): JSX.Element {
  const words = taughtWords(day)
  const met = metWords(day)
  const [covered, setCovered] = useState(false)
  const [shown, setShown] = useState<ReadonlySet<string>>(new Set())
  const [saving, setSaving] = useState(false)

  const learn = async (): Promise<void> => {
    setSaving(true)
    try {
      const seen = new Set(await window.api.seenCards('greek'))
      // Words already in the reviews keep the date they have.
      for (const word of words) if (!seen.has(word.id)) await window.api.reviewCard(word.id, 'greek', 4)
    } catch {
      tools.cardFailed()
    }
    onNext()
  }
  return (
    <div>
      <p className="text-ink">Read each word aloud, then cover the English and see which ones you remember. You do not have to know them perfectly. They will come back.</p>
      <button className={`mt-3 ${BUTTON}`} aria-pressed={covered} onClick={() => { setCovered((c) => !c); setShown(new Set()) }}>
        {covered ? 'Show the English' : 'Cover the English'}
      </button>
      <ul className="mt-3 border-t border-line/60">
        {words.map((word) => (
          <li key={word.id} className="flex items-center gap-4 border-b border-line/60 py-1.5">
            <Greek className="flex-1 text-xl text-ink">{word.lemma}</Greek>
            {covered && !shown.has(word.id)
              ? <button className="flex-1 text-left text-sm text-accent underline" onClick={() => setShown((s) => new Set(s).add(word.id))}
                  aria-label={`Show the meaning of ${word.lemma}`}>Show</button>
              : <span className="flex-1 text-ink">{word.gloss}</span>}
          </li>
        ))}
      </ul>
      {met.length > 0 && (
        <div className="mt-5 text-sm text-muted">
          <p>You will also meet these names and less common words. There is no need to learn them.</p>
          <p className="mt-1 leading-relaxed">
            {met.map((word, i) => <Fragment key={word.id}>{i > 0 && '; '}<Greek className="text-base text-ink">{word.lemma}</Greek> {word.gloss}</Fragment>)}
          </p>
        </div>
      )}
      <button disabled={saving} onClick={learn} className={`mt-6 ${MAIN_BUTTON}`}>Add to my reviews and continue</button>
      <p className="mt-2 text-xs text-muted">These words join your spaced reviews here and in Vocabulary.</p>
    </div>
  )
}

/* ---- Read ---- */

export function Read({ day, tools, onNext }: StepProps): JSX.Element {
  const lines = useMemo(() => courseLines(day), [day])
  const text = useText(tools, Object.keys(day.lines))
  const [marks, setMarks] = useState<Mark[]>(() => tools.marks(day.day))
  // Lines you already worked through stay open when you come back.
  const [open, setOpen] = useState<boolean[]>(() => marks.map((m) => m !== '.'))
  const [word, setWord] = useState<{ line: number; at: number } | null>(null)

  if (!text.data) return <Loading query={text} what="the Greek text" />
  const mark = (index: number, value: Mark): void => {
    tools.setMark(day.day, index, value)
    setMarks((all) => all.map((m, i) => (i === index ? value : m)))
  }
  const allOpen = open.every(Boolean)
  return (
    <div>
      <p className="text-ink">Read each line aloud and work out what it says. Then uncover the English and see how close you were. Select any Greek word for help.</p>
      <p className="mt-1 text-sm text-muted">Mark a line “Missed it” and it comes back in your next warm-up.</p>
      <button className={`mt-3 ${BUTTON}`} onClick={() => setOpen(open.map(() => !allOpen))}>
        {allOpen ? 'Cover all the English' : 'Show all the English'}
      </button>
      {Object.keys(day.lines).map((ref) => (
        <section key={ref} aria-label={verseName(ref)} className="mt-5">
          <h2 className="text-sm font-semibold text-muted">{verseName(ref)}</h2>
          {lines.filter((line) => line.ref === ref).map((line) => {
            const tokens = lineTokens(text.data!, line)
            const picked = word?.line === line.index ? tokens[word.at] : undefined
            return (
              <div key={line.index} className="border-b border-line/60 py-2">
                <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
                  <div className="flex-1 basis-72">
                    <p lang="grc" className="font-greek text-xl leading-relaxed text-ink">
                      {tokens.map((token, at) => {
                        const rare = !courseWord(token)?.taught
                        const on = word?.line === line.index && word.at === at
                        return <Fragment key={at}>{at > 0 && ' '}
                          <button aria-expanded={on} onClick={() => setWord(on ? null : { line: line.index, at })}
                            className={`rounded px-0.5 hover:bg-accent-soft ${on ? 'bg-accent-soft text-accent' : ''} ${rare ? 'underline decoration-dotted decoration-muted underline-offset-4' : ''}`}>
                            {greekOf(token)}
                          </button></Fragment>
                      })}
                    </p>
                    {line.say && <p className="text-sm italic text-muted">{line.say}</p>}
                  </div>
                  <div className="flex-1 basis-64">
                    {open[line.index] ? <>
                      <p className="text-ink">{line.english}</p>
                      <div className="mt-1 flex gap-2 text-sm">
                        {([['y', 'I knew it'], ['n', 'Missed it']] as const).map(([value, label]) => (
                          <button key={value} aria-pressed={marks[line.index] === value} onClick={() => mark(line.index, value)}
                            className={`rounded-md border px-2 py-0.5 ${marks[line.index] === value ? 'border-accent bg-accent-soft text-accent' : 'border-line text-muted hover:bg-elevated'}`}>
                            {label}
                          </button>
                        ))}
                      </div>
                    </> : (
                      <button className="text-sm text-accent underline" onClick={() => setOpen(open.map((o, i) => o || i === line.index))}>
                        Show the English
                      </button>
                    )}
                  </div>
                </div>
                {picked && <WordHelp token={picked} />}
              </div>
            )
          })}
        </section>
      ))}
      {lines.some((line) => lineTokens(text.data!, line).some((token) => !courseWord(token)?.taught)) &&
        <p className="mt-3 text-xs text-muted">A dotted line marks a name or a less common word that you do not need to learn.</p>}
      {day.compare && <Compare refKey={day.compare.ref} ask={day.compare.ask} />}
      <Continue onNext={onNext} />
    </div>
  )
}

function WordHelp({ token }: { token: VerseToken }): JSX.Element {
  const word = courseWord(token)
  const form = describeForm(token.morph)
  const here = (token.gloss ?? '').replace(/[<>[\]{}]|[.,;:—]+$/g, '').trim()
  return (
    <div role="status" className="mt-2 rounded-md bg-elevated px-3 py-2 text-sm text-ink">
      <Greek className="text-lg">{word?.lemma ?? greekOf(token)}</Greek>{' '}
      <span>{word?.gloss ?? here}</span>
      <span className="block text-muted">
        {[here && `here: “${here}”`, form, word?.taught && `from day ${word.day}`].filter(Boolean).join(' · ')}
      </span>
    </div>
  )
}

function Compare({ refKey, ask }: { refKey: string; ask: string }): JSX.Element {
  const translations = useAppStore((s) => s.translations)
  const [open, setOpen] = useState(false)
  const verses = useStudyQuery(useCallback(async () => {
    const [book, chapter, verse] = refKey.split('.')
    const found = await Promise.all(translations.filter((t) => !t.isOriginal).map(async (t) => ({
      name: t.abbrev,
      verse: await window.api.getComparisonVerse({ translation: t.id, book, chapter: Number(chapter), verse: Number(verse) })
    })))
    return found.filter((row): row is { name: string; verse: Verse } => !!row.verse?.text)
  }, [refKey, translations]), open)
  return (
    <section className="mt-6 rounded-lg border border-line bg-panel p-4">
      <h2 className="text-sm font-semibold text-ink">Compare {verseName(refKey)}</h2>
      <p className="mt-1 text-sm text-ink"><Mixed text={ask} /></p>
      {!open ? <button className={`mt-3 ${BUTTON}`} onClick={() => setOpen(true)}>Compare translations</button>
        : !verses.data ? <div className="mt-3"><Loading query={verses} what="the translations" /></div>
          : <dl className="mt-3 space-y-2 text-sm">
            {verses.data.map((row) => (
              <div key={row.name} className="flex gap-3">
                <dt className="w-16 shrink-0 font-semibold text-muted">{row.name}</dt>
                <dd className="min-w-0 text-ink">{row.verse.text}</dd>
              </div>
            ))}
          </dl>}
    </section>
  )
}

/* ---- Check ---- */

export function Check({ day, tools, finished, onFinish, next, onNextDay }: StepProps & {
  finished: boolean; onFinish: () => void; next?: CourseDay; onNextDay: () => void
}): JSX.Element {
  const [attempt, setAttempt] = useState(0)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const questions = useMemo(() => courseQuestions(day, attempt), [day, attempt])
  const text = useText(tools, questions.flatMap((q) => (q.line ? [q.line.ref] : [])))
  if (!text.data) return <Loading query={text} what="the questions" />

  const answered = Object.keys(answers).length
  const right = questions.filter((q, i) => answers[i] === q.answer).length
  const choose = (i: number, question: CourseQuestion, choice: string): void => {
    if (answers[i]) return
    setAnswers((all) => ({ ...all, [i]: choice }))
    if (choice === question.answer) return
    // Whatever you miss here comes back in a warm-up.
    if (question.word) window.api.reviewCard(question.word.id, 'greek', 0).catch(tools.cardFailed)
    if (question.line) tools.setMark(question.line.day, question.line.index, 'n')
  }
  return (
    <div>
      <p className="text-ink">
        {isProgressCheck(day.day)
          ? `This check looks back over days ${day.day - 4} to ${day.day}. Anything you miss will come back in a warm-up.`
          : 'A few questions about today. Words and lines you miss will come back in a warm-up.'}
      </p>
      <ol className="mt-4 space-y-5">
        {questions.map((question, i) => (
          <li key={i}>
            <p className="text-ink">{i + 1}. <Mixed text={question.prompt} /></p>
            {question.line && <Greek className="mt-1 block text-xl text-ink">{lineGreek(text.data!, question.line)}</Greek>}
            <div className="mt-2 flex flex-wrap gap-2">
              {question.choices.map((choice) => {
                const correct = answers[i] && choice === question.answer
                const wrong = answers[i] === choice && !correct
                return (
                  <button key={choice} disabled={!!answers[i]} onClick={() => choose(i, question, choice)}
                    className={`rounded-md border px-3 py-1.5 text-left text-sm ${correct ? 'border-emerald-600 bg-emerald-600/10 text-ink'
                      : wrong ? 'border-red-500 bg-red-500/10 text-ink' : 'border-line text-ink enabled:hover:bg-elevated disabled:text-muted'}`}>
                    {correct && '✓ '}{wrong && '✗ '}<Mixed text={choice} />
                  </button>
                )
              })}
            </div>
            <p role="status" className="sr-only">{answers[i] && (answers[i] === question.answer ? 'Correct.' : `Not quite. The answer is ${question.answer}.`)}</p>
          </li>
        ))}
      </ol>
      {answered === questions.length && (
        <p role="status" className="mt-6 text-ink">
          You got {right} of {questions.length} right.{' '}
          <button className="text-accent underline" onClick={() => { setAnswers({}); setAttempt((n) => n + 1) }}>Try new questions</button>
        </p>
      )}
      <div className="mt-6 border-t border-line pt-4">
        {!finished ? <button className={MAIN_BUTTON} onClick={onFinish}>Finish day {day.day}</button> : <>
          <p role="status" className="text-ink">
            {next ? `Day ${day.day} is finished.` : 'You have finished the course and read all of 1 John in Greek.'}
          </p>
          {next && <button className={`mt-3 ${MAIN_BUTTON}`} onClick={onNextDay}>Start day {next.day}: {next.title}</button>}
        </>}
      </div>
    </div>
  )
}
