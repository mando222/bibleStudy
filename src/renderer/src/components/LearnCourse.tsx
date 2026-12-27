import { useEffect, useMemo, useRef, useState } from 'react'
import type { InterlinearContent, VerseToken } from '@shared/types'
import { COURSE_PARTS, GREEK_COURSE, courseLines, passageName, type CourseDay } from '@shared/learn/course'
import { WarmUp, Notes, NewWords, Read, Check, type CourseTools, type Mark } from './LearnCourseSteps'

const MODULE = 'greek30'
const STEPS = [
  { id: 'warm', label: 'Warm up' },
  { id: 'learn', label: 'Learn' },
  { id: 'words', label: 'New words' },
  { id: 'read', label: 'Read' },
  { id: 'check', label: 'Check' }
]
/** There is nothing to warm up with on the first day. */
const stepsFor = (day: number) => (day === 1 ? STEPS.slice(1) : STEPS)

/** The 30-day Greek course: short readings from John, then all of 1 John. */
export default function LearnCourse(): JSX.Element {
  const [progress, setProgress] = useState<Record<string, string> | null>(null)
  const [place, setPlace] = useState({ day: 1, step: 'learn' })
  const [loadFailed, setLoadFailed] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const saved = useRef<Record<string, string>>({})
  const page = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    let active = true
    setLoadFailed(false)
    window.api.getLearnProgress(MODULE).then((found) => {
      if (!active) return
      const [day, step] = (found.place ?? '').split(':')
      if (GREEK_COURSE[Number(day) - 1] && stepsFor(Number(day)).some((s) => s.id === step)) {
        setPlace({ day: Number(day), step })
      }
      saved.current = found
      setProgress(found)
    }).catch(() => { if (active) setLoadFailed(true) })
    return () => { active = false }
  }, [attempt])

  const tools = useMemo<CourseTools>(() => {
    const chapters = new Map<string, Promise<InterlinearContent>>()
    const save = (key: string, value: string): void => {
      saved.current = { ...saved.current, [key]: value }
      setProgress(saved.current)
      window.api.setLearnProgress(MODULE, key, value).then(() => setSaveFailed(false), () => setSaveFailed(true))
    }
    const marks = (day: number): Mark[] => {
      const count = courseLines(GREEK_COURSE[day - 1]).length
      const found = saved.current[`lines:${day}`] ?? ''
      return (found.length === count ? found : '.'.repeat(count)).split('') as Mark[]
    }
    return {
      save,
      marks,
      setMark: (day, index, mark) => {
        const next = marks(day)
        if (next[index] === mark) return
        next[index] = mark
        save(`lines:${day}`, next.join(''))
      },
      loadText: async (refs) => {
        const keys = [...new Set(refs.map((ref) => ref.slice(0, ref.lastIndexOf('.'))))]
        const text = new Map<string, VerseToken[]>()
        await Promise.all(keys.map(async (key) => {
          const [book, chapter] = key.split('.')
          let loading = chapters.get(key)
          if (!loading) {
            loading = window.api.getInterlinear(book, Number(chapter), 'NA', [], false)
            loading.catch(() => chapters.delete(key))
            chapters.set(key, loading)
          }
          for (const verse of (await loading).verses) text.set(`${key}.${verse.verse}`, verse.tokens ?? [])
        }))
        if (refs.some((ref) => !text.get(ref)?.length)) throw new Error('The Greek text for this reading is missing.')
        return text
      },
      cardFailed: () => setSaveFailed(true)
    }
  }, [])

  if (loadFailed) {
    return <p className="p-4" role="alert">Could not load your place in the course. <button className="text-accent underline" onClick={() => setAttempt((n) => n + 1)}>Retry</button></p>
  }
  if (!progress) return <p className="p-4 text-sm text-muted" role="status">Loading the course…</p>

  const day = GREEK_COURSE[place.day - 1]
  const steps = stepsFor(day.day)
  const done = (n: number): boolean => progress[`day:${n}`] === 'done'
  const finished = GREEK_COURSE.filter((d) => done(d.day)).length

  const go = (to: number, step = stepsFor(to)[0].id): void => {
    setPlace({ day: to, step })
    tools.save('place', `${to}:${step}`)
    page.current?.scrollTo?.({ top: 0 })
    heading.current?.focus({ preventScroll: true })
  }
  const openDay = (to: number): void => { if (to !== day.day) go(to) }
  const next = (): void => {
    const following = steps[steps.findIndex((s) => s.id === place.step) + 1]
    if (following) go(day.day, following.id)
  }
  const shared = { day, tools, onNext: next }

  return (
    <div className="grammar-course h-full flex">
      {import.meta.env.VITE_STUDY_MOBILE === 'true' && (
        <label className="grammar-picker">Day
          <select value={day.day} onChange={(e) => openDay(Number(e.target.value))}>
            {COURSE_PARTS.map((part) => (
              <optgroup key={part.from} label={part.title}>
                {GREEK_COURSE.slice(part.from - 1, part.to).map((d) => (
                  <option key={d.day} value={d.day}>{d.day}. {d.title}{done(d.day) ? ' ✓' : ''}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      )}
      <nav aria-label="Days" className="w-56 shrink-0 border-r border-line overflow-y-auto bg-panel">
        <p className="px-3 py-2 text-xs text-muted border-b border-line/40">{finished} of {GREEK_COURSE.length} days finished</p>
        {COURSE_PARTS.map((part) => (
          <div key={part.from}>
            <h3 className="px-3 pt-3 pb-1 text-xs font-semibold text-muted">{part.title}</h3>
            {GREEK_COURSE.slice(part.from - 1, part.to).map((d) => (
              <button key={d.day} onClick={() => openDay(d.day)} aria-current={d.day === day.day ? 'page' : undefined}
                className={`w-full flex gap-1.5 text-left px-3 py-1.5 text-sm hover:bg-elevated ${d.day === day.day ? 'bg-accent-soft text-accent' : 'text-ink'}`}>
                <span className="w-5 shrink-0 text-right text-muted tabular-nums">{d.day}.</span>
                <span>{d.title}{done(d.day) && <span className="text-emerald-600 ml-1" role="img" aria-label="finished">✓</span>}</span>
              </button>
            ))}
          </div>
        ))}
      </nav>

      <div ref={page} className="relative flex-1 min-w-0 overflow-y-auto p-6">
        <div className="max-w-3xl">
          <p className="text-sm text-muted">Day {day.day} · {passageName(day)}</p>
          {/* Focused only so a screen reader announces the new step. */}
          <h1 ref={heading} tabIndex={-1} style={{ outline: 'none' }} className="font-serif text-2xl text-ink">{day.title}</h1>
          <nav aria-label={`Steps in day ${day.day}`} className="mt-3 mb-5 flex flex-wrap gap-1">
            {steps.map((s, i) => (
              <button key={s.id} onClick={() => go(day.day, s.id)} aria-current={place.step === s.id ? 'step' : undefined}
                className={`px-2.5 py-1 rounded-md text-sm border ${place.step === s.id ? 'bg-accent-soft border-accent text-accent' : 'border-line text-muted hover:bg-elevated'}`}>
                {i + 1}. {s.label}
              </button>
            ))}
          </nav>
          {saveFailed && <p role="alert" className="mb-4 text-sm text-ink">Your last change could not be saved. You can keep going, but it may be missing next time.</p>}
          <div key={`${day.day}:${place.step}`}>
            {place.step === 'warm' && <WarmUp {...shared} />}
            {place.step === 'learn' && <>{day.day === 1 && finished === 0 && <Welcome />}<Notes {...shared} /></>}
            {place.step === 'words' && <NewWords {...shared} />}
            {place.step === 'read' && <Read {...shared} />}
            {place.step === 'check' && (
              <Check {...shared} finished={done(day.day)} onFinish={() => tools.save(`day:${day.day}`, 'done')}
                next={GREEK_COURSE[day.day] as CourseDay | undefined} onNextDay={() => go(day.day + 1)} />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function Welcome(): JSX.Element {
  return (
    <div className="mb-6 rounded-lg border border-line bg-panel p-4 text-sm text-ink leading-relaxed space-y-2">
      <p>In thirty lessons you go from your first Greek letter to reading all of 1 John. You read real verses from the first day, and each lesson brings back what you met before.</p>
      <p>A “day” is just one lesson, so take as long as you like over it. You do not need to know any grammar, and you can open any day from the list.</p>
    </div>
  )
}
