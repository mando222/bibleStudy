// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import LearnView from '../src/renderer/src/components/LearnView'
import { useAppStore } from '../src/renderer/src/store/useAppStore'
import {
  COURSE_WORDS, GREEK_COURSE, courseLines, courseQuestions, describeForm, isProgressCheck, passageName, taughtWords
} from '../src/shared/learn/course'

describe('course content', () => {
  it('has thirty days and teaches each word once', () => {
    expect(GREEK_COURSE.map((d) => d.day)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1))
    expect(COURSE_WORDS.size).toBe(GREEK_COURSE.reduce((n, d) => n + d.words.length + (d.met?.length ?? 0), 0))
    expect([passageName(GREEK_COURSE[0]), passageName(GREEK_COURSE[1]), passageName(GREEK_COURSE[25])])
      .toEqual(['John 1:1', 'John 1:2–3', '1 John 3:21–4:6'])
  })

  it('asks questions with one right answer among distinct choices', () => {
    for (const day of GREEK_COURSE) for (const attempt of [0, 1, 2, 3]) {
      const questions = courseQuestions(day, attempt)
      expect(questions).toEqual(courseQuestions(day, attempt))
      expect(questions.length).toBe(isProgressCheck(day.day) ? 13 : 7)
      for (const { prompt, answer, choices } of questions) {
        const where = `day ${day.day}: ${prompt} ${choices.join(' / ')}`
        expect(choices, where).toContain(answer)
        expect(new Set(choices).size, where).toBe(choices.length)
        expect(choices.length, where).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it('describes forms in plain words', () => {
    expect(Object.fromEntries(['V-IAI-3S', 'V-PAP-NSM', 'V-2AAN', 'V-AAS-2P', 'V-PAM-2P', 'V-API-3S', 'N-GPF', 'P-1DS', 'T-ASM', 'CONJ', null]
      .map((code) => [String(code), describeForm(code)]))).toEqual({
      'V-IAI-3S': 'he, she or it · went on in the past',
      'V-PAP-NSM': 'describes someone, like “-ing” · “acting” form',
      'V-2AAN': '“to …” form',
      'V-AAS-2P': 'you (more than one) · might, or should',
      'V-PAM-2P': 'command · you (more than one)',
      'V-API-3S': 'he, she or it · past · done to them',
      'N-GPF': '“of” form · more than one',
      'P-1DS': '“to” or “in” form',
      'T-ASM': '“acted on” form',
      CONJ: '', null: ''
    })
  })
})

describe('taking the course', () => {
  let host: HTMLDivElement
  let root: Root
  let progress: Record<string, string>
  let seen: string[]
  const reviewCard = vi.fn(async (id: string) => { seen.push(id) })
  const button = (text: string) => [...host.querySelectorAll('button')].find((b) => b.textContent === text || b.textContent?.startsWith(text))
  const click = async (text: string) => { expect(button(text), text).toBeTruthy(); await act(async () => button(text)!.click()) }
  const render = () => act(async () => root.render(createElement(LearnView, { key: Math.random() })))

  beforeEach(() => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    host = document.body.appendChild(document.createElement('div'))
    root = createRoot(host)
    progress = {}
    seen = []
    reviewCard.mockClear()
    useAppStore.persist.setOptions({ storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } })
    useAppStore.setState(useAppStore.getInitialState(), true)
    Object.assign(window, { api: {
      getLearnProgress: async () => ({ ...progress }),
      setLearnProgress: async (_module: string, key: string, value: string) => { progress[key] = value },
      listDueCards: async () => [], seenCards: async () => seen, reviewCard,
      // One stand-in Greek word for every word the lines count.
      getInterlinear: async (book: string, chapter: number) => {
        const verses = new Map<number, number>()
        for (const line of GREEK_COURSE.flatMap(courseLines)) {
          const [b, c, v] = line.ref.split('.')
          if (b === book && Number(c) === chapter) verses.set(Number(v), Math.max(verses.get(Number(v)) ?? 0, line.start + line.count))
        }
        return { verses: [...verses].map(([verse, count]) => ({ verse,
          tokens: Array.from({ length: count }, (_, i) => ({ lemma: `λ${verse}.${i}`, strongs: 'G3056', morph: 'N-NSM', gloss: 'word' })) })) }
      }
    } })
  })
  afterEach(async () => { await act(async () => root.unmount()); host.remove() })

  it('carries new words, missed lines and the place from one day to the next', async () => {
    await render()
    expect(host.textContent).toContain('In the beginning')
    await click('Continue')
    seen.push('G3056')
    await click('Add to my reviews and continue')
    // A word already in the reviews keeps its date.
    expect(reviewCard.mock.calls).toEqual(taughtWords(GREEK_COURSE[0]).filter((w) => w.id !== 'G3056').map((w) => [w.id, 'greek', 4]))

    expect(host.textContent).not.toContain('In the beginning was the Word,')
    await click('Show the English')
    expect(host.textContent).toContain('In the beginning was the Word,')
    await click('Missed it')
    await click('λ1.0')
    expect(host.textContent).toContain('from day 1')
    expect(progress).toEqual({ place: '1:read', 'lines:1': 'n..' })

    await act(async () => root.render(null))
    await render()
    expect(host.querySelector('[aria-current="step"]')?.textContent).toContain('Read')
    expect(button('Missed it')?.getAttribute('aria-pressed')).toBe('true')

    await click('Continue')
    await click('Finish day 1')
    await click('Start day 2')
    expect(host.textContent).toContain('1 of 30 days finished')
    expect(host.textContent).toContain('(1 of 9)')
    reviewCard.mockClear()
    for (let i = 0; i < 8; i++) { await click('Show the English'); await click(i ? 'I knew it' : 'Missed it') }
    // Yesterday's words are not due, so only the forgotten one changes.
    expect(reviewCard.mock.calls).toEqual([[taughtWords(GREEK_COURSE[0])[0].id, 'greek', 0]])
    expect(host.textContent).toContain('You missed this line in John 1:1')
    await click('Show the English')
    await click('I knew it')
    expect(progress['lines:1']).toBe('y..')
  })

  it('brings back what a check question missed', async () => {
    progress = { place: '1:check' }
    await render()
    const questions = courseQuestions(GREEK_COURSE[0])
    const items = [...host.querySelectorAll('ol > li')]
    for (const [i, question] of questions.entries()) {
      const wrong = [...items[i].querySelectorAll('button')].find((b) => b.textContent !== question.answer)!
      await act(async () => wrong.click())
    }
    expect(host.textContent).toContain('You got 0 of 7 right.')
    expect(reviewCard.mock.calls).toEqual(questions.filter((q) => q.word).map((q) => [q.word!.id, 'greek', 0]))
    const missed = questions.flatMap((q) => (q.line ? [q.line.index] : []))
    expect(progress['lines:1']).toBe([0, 1, 2].map((i) => (missed.includes(i) ? 'n' : '.')).join(''))
  })

  it('offers a retry when the Greek cannot be loaded and says when progress is not saved', async () => {
    progress = { place: '1:read' }
    const { getInterlinear } = window.api
    Object.assign(window.api, { getInterlinear: async () => { throw new Error('no text') },
      setLearnProgress: async () => { throw new Error('disk full') } })
    await render()
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Could not load the Greek text')
    Object.assign(window.api, { getInterlinear })
    await click('Retry')
    await click('Show the English')
    await click('I knew it')
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('could not be saved')
  })

  it('is offered for Greek only', async () => {
    await render()
    expect(button('30-day course')).toBeTruthy()
    await click('hebrew')
    expect(button('30-day course')).toBeUndefined()
    expect(host.textContent).toContain('22 letters')
    await click('greek')
    expect(host.textContent).toContain('0 of 30 days finished')
  })
})
