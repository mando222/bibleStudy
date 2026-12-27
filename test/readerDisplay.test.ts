// @vitest-environment jsdom
import { createElement, act } from 'react'
import { createRoot } from 'react-dom/client'
import { createJSONStorage } from 'zustand/middleware'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ReadingTools } from '../src/renderer/src/components/ReadingTools'
import SettingsDialog from '../src/renderer/src/components/SettingsDialog'
import { useAppStore } from '../src/renderer/src/store/useAppStore'
import { compareLayout } from '../src/renderer/src/lib/layoutComparison'
import { chooseColumn, editionDisplay, plainDisplay } from '../src/shared/readingDisplay'
import type { ChapterContent, ChapterRef, Translation, Verse } from '../src/shared/types'

const range = { edition: 'BSB', book: 'Ps', chapter: 23, firstVerse: 1 }
let host: HTMLDivElement, root: ReturnType<typeof createRoot>
let saved: Map<string, string>
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  saved = new Map()
  useAppStore.persist.setOptions({ storage: createJSONStorage(() => ({
    getItem: key => saved.get(key) ?? null, setItem: (key, value) => { saved.set(key, value) }, removeItem: key => { saved.delete(key) }
  })) })
  useAppStore.setState(useAppStore.getInitialState(), true)
  useAppStore.getState().setParallels(['BSB', 'KJV'])
  host = document.createElement('div'); document.body.append(host); root = createRoot(host)
})
afterEach(async () => { await act(async () => root.unmount()); host.remove() })

describe('reading display and atlas handoff', () => {
  it('swaps an already-open translation and never compares an edition against itself', () => {
    const s = useAppStore.getState()
    s.setParallels(chooseColumn(['BSB', 'KJV'], 1, 'BSB'))
    expect(useAppStore.getState().parallels).toEqual(['KJV', 'BSB'])
    s.inspectStudy({ mode: 'compare', range }); s.setParallels(['BSB', 'BSB'])
    expect(useAppStore.getState()).toMatchObject({ parallels: ['BSB'], studyInspector: null })
  })
  it('keeps an edition override independent of other switches, serializes it, and can restore the shared default', async () => {
    Object.assign(HTMLDialogElement.prototype, { showModal() {}, close() {} })
    Object.assign(window, { api: { version: async () => '1.2.3' } })
    useAppStore.setState({ parallels: ['BSB', 'KJV'],
      translations: ['BSB', 'KJV'].map(id => ({ id, abbrev: id, name: id })) as Translation[] })
    await act(async () => root.render(createElement('div', null, createElement(ReadingTools, { range }),
      createElement(SettingsDialog, { updates: { update: null, onChecked() {}, onViewUpdate() {} } }))))
    const press = (label: string) => act(async () => [...host.querySelectorAll('button')].find(b => b.textContent === label)!.click())
    const pick = (label: string) => [...host.querySelectorAll('label')].find(x => x.firstChild?.textContent === label)!
    await press('Reading display ▾')
    expect(pick('Literary layout')).toBeDefined()
    expect(pick('Verse numbers')).toBeUndefined()
    await press('More display settings…')
    expect(host.querySelector('[aria-label="Reading display preferences"]')).toBeNull()
    expect(pick('Verse numbers')).toBeDefined()
    const change = async (el: HTMLSelectElement, value: string) => { await act(async () => { el.value = value; el.dispatchEvent(new Event('change', { bubbles: true })) }) }
    const all = () => useAppStore.getState()
    expect(all().displayDefaults).toEqual(plainDisplay)
    await act(async () => pick('Literary layout').querySelector('input')!.click())
    await change(pick('Apply to').querySelector('select')!, 'KJV')
    await change(pick('Literary layout').querySelector('select')!, 'off')
    expect(editionDisplay(all().displayDefaults, all().displayOverrides, 'BSB').literary).toBe(true)
    expect(editionDisplay(all().displayDefaults, all().displayOverrides, 'KJV')).toEqual(plainDisplay)
    expect(JSON.parse(saved.get('obs-app-state')!).state.displayOverrides).toEqual({ KJV: { literary: false } })
    await act(async () => all().setSettingsOpen(false))
    await press('Reading display ▾')
    expect(host.textContent).toContain('KJV is kept off in Settings.')
    await press('More display settings…')
    // An original text shown in the interlinear has numbering and nothing else to choose.
    await change(pick('Apply to').querySelector('select')!, 'NA')
    expect(pick('Literary layout')).toBeUndefined()
    await change(pick('Verse numbers').querySelector('select')!, 'off')
    expect(all().displayOverrides).toEqual({ KJV: { literary: false }, NA: { verseNumbers: false } })
    await change(pick('Apply to').querySelector('select')!, 'KJV')
    await change(pick('Literary layout').querySelector('select')!, 'default')
    expect(all().displayOverrides).toEqual({ NA: { verseNumbers: false } })
  })
  it('restores older reading preferences with the same visible headings and verse and chapter numbers', async () => {
    const older = {
      displayDefaults: { literary: true, structured: false, speakers: true },
      displayOverrides: { KJV: { literary: false } },
      restoreSourceWords: true
    }
    saved.set('obs-app-state', JSON.stringify({ version: 1, state: older }))
    await useAppStore.persist.rehydrate()
    const state = useAppStore.getState()
    expect(state.restoreSourceWords).toBe(true)
    expect(state.displayDefaults).toEqual({ ...plainDisplay, literary: true, speakers: true, headings: true })
    expect(state.displayOverrides.KJV.headings).toBe(false)
    state.setDisplayDefault('headings', false)
    state.setDisplayDefault('chapterNumbers', false)
    state.setDisplayDefault('verseNumbers', false)
    await useAppStore.persist.rehydrate()
    expect(useAppStore.getState().displayDefaults).toEqual({ ...plainDisplay, literary: true, speakers: true, chapterNumbers: false, verseNumbers: false })
  })
  it('retains the exact occurrence for back and forward between two forms of G264 in one verse', () => {
    const s = useAppStore.getState()
    const address = { translation: 'BSB', book: '1John', chapter: 2, verse: 1, derived: false }
    const first = { ...address, surface: 'you will not sin', position: 7 }
    const second = { ...address, surface: 'does sin', position: 15 }
    s.selectStrongs('G264', first)
    s.selectStrongs('G264', second)
    s.selectStrongs('G264', { ...second })
    s.selectStrongs('G5')
    s.strongsNavBack()
    expect(useAppStore.getState().selectedOccurrence).toEqual(second)
    s.strongsNavBack()
    expect(useAppStore.getState().selectedOccurrence).toEqual(first)
    s.strongsNavForward()
    expect(useAppStore.getState().selectedOccurrence).toEqual(second)
  })
  it('returns from a Timeline place to Timeline', () => {
    const s = useAppStore.getState()
    s.setActivity('timelines')
    s.focusPlace(42)
    expect(useAppStore.getState().atlasOrigin?.activity).toBe('timelines')
    s.returnFromAtlas()
    expect(useAppStore.getState().activity).toBe('timelines')
  })
  it('returns to a selection made in the second translation even if a person map is opened along the way', () => {
    const s = useAppStore.getState(); s.setParallels(['KJV', 'BSB']); s.inspectStudy({ mode: 'context', range })
    s.openPassageMap(range); s.openPersonMap(2479); s.returnFromAtlas()
    expect(useAppStore.getState()).toMatchObject({ activity: 'bible', referenceEdition: 'BSB', book: 'Ps', chapter: 23, activeVerse: 1, scrollToVerse: 1, parallels: ['KJV', 'BSB'], studyInspector: { mode: 'context', range } })
  })
})

it('compares each selected verse at its native address across a chapter boundary; plain, absent, and unmapped editions remain distinguishable', async () => {
  const verse = (n: number, line: boolean): Verse => ({ verse: n, text: 'example', tokens: null, ...(line ? { layout: [{ kind: 'line' as const, at: 0 }] } : {}) })
  const chapters: Record<string, Verse[]> = { 'WEB:14': [verse(23, true), verse(24, true)], 'KJV:14': [verse(23, false)], 'KJV:16': [verse(25, true)], 'JuliaSmith:14': [verse(23, false)], 'JuliaSmith:16': [verse(25, false)] }
  const get = vi.fn(async (ref: ChapterRef): Promise<ChapterContent> => ({ ...ref, bookName: 'Romans', direction: 'ltr', verses: chapters[ref.translation + ':' + ref.chapter] ?? [] }))
  const result = await compareLayout({ edition: 'WEB', book: 'Rom', chapter: 14, firstVerse: 23, lastVerse: 24 }, ['KJV', 'JuliaSmith', 'WYC', 'imp_unknown'], get)
  expect(result.map(x => x.status)).toEqual(['recorded', 'no-layout', 'unavailable', 'unverified'])
  expect(result[0].rows.map(r => [r.chapter, r.verse])).toEqual([[16, 25]])
  expect(get.mock.calls.some(([r]) => r.translation === 'imp_unknown')).toBe(false)
})
