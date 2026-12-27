// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import AllAnnotations from '../src/renderer/src/components/AllAnnotations'
import { LibrarySettings } from '../src/renderer/src/components/AboutModal'
import ReadingPanel from '../src/renderer/src/components/ReadingPanel'
import RetainedView from '../src/renderer/src/components/RetainedView'
import { useAppStore } from '../src/renderer/src/store/useAppStore'
import type { Translation, VerseRef } from '../src/shared/types'

// jsdom has no layout. This one gives every verse a height that depends on the column width and
// text size, which is all the reader needs to lose its place when the text rewraps.
const VIEW = 400, HEADING = 60, VERSES = 36
// Measured from the rendered page, which React updates after the store.
const verseHeight = () => 40 * (host.querySelectorAll('[data-reader-scroll]').length || 1) *
  (parseFloat(host.querySelector<HTMLElement>('[style*="--scripture-size"]')?.style.getPropertyValue('--scripture-size') ?? '1.125') / 1.125)
const chapterHeight = () => HEADING + VERSES * verseHeight()
const hidden = (el: Element) => !!el.closest('[hidden]')

let host: HTMLDivElement
let root: Root
let relayout: Set<() => void>
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  relayout = new Set()
  vi.stubGlobal('ResizeObserver', class {
    constructor(private callback: () => void) {}
    observe() { relayout.add(this.callback) }
    disconnect() { relayout.delete(this.callback) }
  })
  const stored = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => { stored.set(key, value) }, removeItem: (key: string) => { stored.delete(key) } })
  const proto = HTMLElement.prototype
  vi.spyOn(proto, 'clientHeight', 'get').mockImplementation(function(this: HTMLElement) { return hidden(this) ? 0 : VIEW })
  vi.spyOn(proto, 'offsetHeight', 'get').mockImplementation(function(this: HTMLElement) {
    return this.hasAttribute('data-flow-chapter') && !hidden(this) ? chapterHeight() : 0
  })
  vi.spyOn(proto, 'getBoundingClientRect').mockImplementation(function(this: HTMLElement) {
    const pane = this.closest<HTMLElement>('[data-reader-scroll], [data-interlinear-reader]')
    const block = this.closest('[data-flow-chapter]')
    if (hidden(this)) return new DOMRect(0, 0, 0, 0)
    if (!pane || !block) return new DOMRect(0, 0, 300, VIEW)
    const top = [...pane.querySelectorAll('[data-flow-chapter]')].indexOf(block) * chapterHeight() - pane.scrollTop
    const verse = this.closest<HTMLElement>('[data-verse]')
    return verse ? new DOMRect(0, top + HEADING + (Number(verse.dataset.verse) - 1) * verseHeight(), 300, verseHeight())
      : new DOMRect(0, top, 300, chapterHeight())
  })
  proto.scrollIntoView = vi.fn(function(this: HTMLElement, options?: boolean | ScrollIntoViewOptions) {
    const pane = this.closest<HTMLElement>('[data-reader-scroll], [data-interlinear-reader]')!
    const rect = this.getBoundingClientRect()
    pane.scrollTop += rect.top - ((options as ScrollIntoViewOptions).block === 'center' ? (VIEW - rect.height) / 2 : 0)
    pane.dispatchEvent(new Event('scroll'))
  })
  const verses = Array.from({ length: VERSES }, (_, i) => ({ verse: i + 1, text: 'Verse', tokens: [] }))
  Object.assign(window, { api: {
    listReadingChapters: async () => [1, 2, 3, 4, 5].map(chapter => ({ book: 'John', chapter, firstVerse: 1 })),
    getChapter: async (ref: VerseRef) => ({ ...ref, direction: 'ltr', verses }),
    getInterlinear: async (book: string, chapter: number, edition: string) => ({ book, chapter, edition, direction: 'ltr', verses }),
    listEditions: async () => [{ id: 'NA', testament: 'NT', name: 'Critical text' }],
    listHighlights: async () => [], listNotes: async () => []
  } })
  useAppStore.persist.setOptions({ storage: { getItem: () => null, setItem() {}, removeItem() {} } })
  useAppStore.setState({ ...useAppStore.getInitialState(), book: 'John', chapter: 3 }, true)
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const pane = (id: string) => host.querySelector<HTMLElement>(id === 'NA' ? '[data-interlinear-reader]' : `[data-reader-scroll="${id}"]`)!
/** Deliver the size changes a browser reports after new chapters load or text rewraps. */
const settle = async () => { for (let i = 0; i < 4; i++) await act(async () => { for (const run of [...relayout]) run() }) }
function place(id: string, verse: number) {
  const row = pane(id).querySelector(`[data-flow-active] [data-verse="${verse}"]`)!
  return Math.round(row.getBoundingClientRect().top)
}
async function render() {
  await act(async () => root.render(createElement(ReadingPanel)))
  await settle()
}
async function scrollTo(id: string, verse: number, below = 0) {
  await act(async () => {
    const el = pane(id)
    el.dispatchEvent(new WheelEvent('wheel', { bubbles: true, deltaY: 10 }))
    el.scrollTop += place(id, verse) - below
    el.dispatchEvent(new Event('scroll'))
  })
}
const inView = (top: number) => top > -verseHeight() && top < VIEW

it('lands on the requested verse at once, before and after nearby chapters load', async () => {
  await render()
  await act(async () => useAppStore.getState().goToVerse('John', 3, 16, 'KJV'))
  expect(HTMLElement.prototype.scrollIntoView).toHaveBeenLastCalledWith({ block: 'center', behavior: 'instant' })
  expect(place('KJV', 16)).toBe((VIEW - verseHeight()) / 2)
  await settle()
  expect(place('KJV', 16)).toBe((VIEW - verseHeight()) / 2)
  // The first verse opens under its chapter heading instead of below the previous chapter.
  await act(async () => useAppStore.getState().goToVerse('John', 3, 1, 'KJV'))
  await settle()
  expect(place('KJV', 1)).toBe(HEADING)
})

it('keeps the verse on screen when switching to the interlinear and back', async () => {
  await render()
  await scrollTo('KJV', 24)
  await act(async () => useAppStore.getState().toggleInterlinear())
  await settle()
  expect(useAppStore.getState()).toMatchObject({ book: 'John', chapter: 3, activeVerse: 24 })
  expect(inView(place('NA', 24))).toBe(true)
  await scrollTo('NA', 9)
  await act(async () => useAppStore.getState().toggleInterlinear())
  await settle()
  expect(useAppStore.getState().activeVerse).toBe(9)
  expect(inView(place('KJV', 9))).toBe(true)
})

it('does not move the page while another workspace is open', async () => {
  const show = (active: boolean) => act(async () => root.render(createElement(RetainedView, { active, children: createElement(ReadingPanel) })))
  await show(true)
  await settle()
  await act(async () => useAppStore.getState().goToVerse('John', 3, 16, 'KJV'))
  await settle()
  const before = place('KJV', 16)
  await show(false)
  await settle()
  await show(true)
  await settle()
  expect(place('KJV', 16)).toBe(before)
})

it('opens a second translation at the same verse and height, and keeps both when the text grows', async () => {
  await render()
  await scrollTo('KJV', 20, 80)
  // The verse part-way down is reached through the first verse showing, two above it.
  await act(async () => useAppStore.getState().setParallels(['KJV', 'BSB']))
  await settle()
  expect(place('KJV', 18)).toBe(0)
  expect(place('BSB', 18)).toBe(0)
  await act(async () => useAppStore.getState().setTextScale(1.5))
  await settle()
  expect(place('KJV', 18)).toBe(0)
  expect(place('BSB', 18)).toBe(0)
  await act(async () => useAppStore.getState().setParallels(['BSB']))
  await settle()
  expect(place('BSB', 18)).toBe(0)
})

it('keeps a verse that was jumped to beside its new column', async () => {
  await render()
  await act(async () => useAppStore.getState().goToVerse('John', 3, 16, 'KJV'))
  await settle()
  const top = place('KJV', 16)
  await act(async () => useAppStore.getState().setParallels(['KJV', 'BSB']))
  await settle()
  expect([place('KJV', 16), place('BSB', 16)]).toEqual([top, top])
})

it('steps to the start of the neighbouring chapters and stops at the ends', async () => {
  useAppStore.setState({ chapter: 4 })
  await render()
  await scrollTo('KJV', 12)
  const step = (name: string) => host.querySelector<HTMLButtonElement>(`[aria-label^="${name} chapter"]`)!
  expect(step('Previous').textContent).toContain('John 3')
  await act(async () => step('Next').click())
  await settle()
  expect(useAppStore.getState()).toMatchObject({ chapter: 5, activeVerse: null })
  expect(place('KJV', 1)).toBe(HEADING)
  expect(step('Next').disabled).toBe(true)
  await act(async () => step('Previous').click())
  expect(useAppStore.getState().chapter).toBe(4)
})

it('asks before removing an imported translation and labels the highlights it leaves', async () => {
  const edition = { id: 'imp_1', name: 'My Bible', abbrev: 'MB', language: 'imported', direction: 'ltr' } as Translation
  const kjv = { ...edition, id: 'KJV', name: 'King James Version', abbrev: 'KJV', language: 'eng' } as Translation
  const deleteImportedTranslation = vi.fn().mockRejectedValueOnce(new Error('File is busy')).mockResolvedValue(undefined)
  Object.assign(window.api, { deleteImportedTranslation, listTranslations: async () => [kjv],
    listAnnotations: async () => ({ notes: [], highlights: [{ id: 1, translation: 'imp_1', book: 'John', chapter: 3, verse: 16,
      startToken: null, endToken: null, color: 'yellow', createdAt: 1 }] }),
    getComparisonVerse: async () => null })
  useAppStore.setState({ translations: [kjv, edition] })
  const button = (label: string) => [...host.querySelectorAll('button')].find(b => b.textContent === label)
  await act(async () => root.render(createElement(LibrarySettings, { update: null, onChecked() {}, onViewUpdate() {} })))
  await act(async () => button('Remove')!.click())
  await act(async () => button('Keep translation')!.click())
  expect(deleteImportedTranslation).not.toHaveBeenCalled()
  await act(async () => button('Remove')!.click())
  await act(async () => button('Confirm removal')!.click())
  expect(host.textContent).toContain('File is busy')
  expect(useAppStore.getState().translations).toHaveLength(2)
  await act(async () => button('Confirm removal')!.click())
  expect(useAppStore.getState().translations).toEqual([kjv])

  await act(async () => root.render(createElement(AllAnnotations)))
  expect(host.textContent).toContain('Removed translation')
  expect(host.textContent).not.toContain('imp_1')
  await act(async () => [...host.querySelectorAll('button')].find(b => b.textContent?.includes('John 3:16'))!.click())
  expect(useAppStore.getState()).toMatchObject({ primary: 'KJV', book: 'John', chapter: 3, activeVerse: 16 })
})
