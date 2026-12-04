// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createJSONStorage } from 'zustand/middleware'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { DisplaySettings } from '../mobile/src/PhoneTools'
import { PhoneToggleProvider } from '../src/renderer/src/components/PreferenceToggle'
import VerseView from '../src/renderer/src/components/VerseView'
import { useAppStore } from '../src/renderer/src/store/useAppStore'
import { readingFeatures, speakerNotesHelp } from '../src/shared/readingDisplay'
import type { Translation, Verse } from '../src/shared/types'

vi.mock('../mobile/src/study', () => ({ Study: {} }))
vi.mock('../mobile/src/personalApi', () => ({ hasRecoveryBackup: vi.fn(), exportRecoveryBackup: vi.fn() }))

let host: HTMLDivElement, root: Root, saved: Map<string, string>
const tagged: Verse = {
  verse: 35, text: 'Jesus wept.', tokens: [
    { position: 0, surface: 'Jesus', trailer: ' ', strongs: 'G2424', lemma: null, translit: null, morph: null, gloss: null },
    { position: 1, surface: 'wept', trailer: '.', strongs: 'G1145', lemma: null, translit: null, morph: null, gloss: null }
  ]
}
const ids = ['BSB', 'KJV', 'imp_local']
const editions: Translation[] = ids.map(id => ({
  id, abbrev: id, name: id, language: 'eng', direction: 'ltr', isOriginal: false,
  hasStrongs: id !== 'imp_local', license: 'PD', attribution: 'Test fixture'
}))
const settings = () => createElement(DisplaySettings, { size: 17, changeSize: vi.fn(), chooseTerms: vi.fn(), preferred: vi.fn() })
const render = () => act(async () => root.render(createElement(PhoneToggleProvider, {
  children: createElement('main', null, settings(), ...ids.map(translation => createElement('section', { key: translation, 'data-edition': translation },
    createElement(VerseView, { translation, book: 'John', chapter: 11,
      v: translation === 'imp_local' ? { ...tagged, tokens: null } : tagged, onOpenMenu: vi.fn() }))))
})))
const label = (text: string) => [...host.querySelectorAll('label')].find(node => node.textContent?.startsWith(text))!
const strongs = () => label('Show Strong’s numbers').querySelector<HTMLInputElement>('[role="switch"]')!
const layoutTarget = () => label('Layout settings for').querySelector('select')!
async function choose(select: HTMLSelectElement, value: string) {
  await act(async () => { select.value = value; select.dispatchEvent(new Event('change', { bubbles: true })) })
}
function numbers(edition: string) {
  return [...host.querySelectorAll(`[data-edition="${edition}"] [aria-label^="Strong's "]`)].map(node => node.getAttribute('aria-label'))
}

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  saved = new Map()
  useAppStore.persist.setOptions({ storage: createJSONStorage(() => ({
    getItem: key => saved.get(key) ?? null,
    setItem: (key, value) => { saved.set(key, value) },
    removeItem: key => { saved.delete(key) }
  })) })
  useAppStore.setState({ ...useAppStore.getInitialState(), primary: 'BSB', parallels: ids,
    translations: editions, strongsVisible: false, restoreSourceWords: false }, true)
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(async () => { await act(async () => root.unmount()); host.remove() })

it('uses one persisted Strong’s switch for every mapped edition, independent of the layout target', async () => {
  await render()
  const wording = ids.map(id => host.querySelector(`[data-edition="${id}"]`)!.textContent)
  expect(ids.map(numbers)).toEqual([[], [], []])
  expect(host.textContent).toContain('Word tools · all translations')
  expect(document.getElementById(strongs().getAttribute('aria-describedby')!)?.textContent)
    .toBe('One switch for all translations, wherever word mappings are available.')

  await act(async () => strongs().click())
  expect(numbers('BSB')).toEqual(["Strong's G2424", "Strong's G1145"])
  expect(numbers('KJV')).toEqual(["Strong's G2424", "Strong's G1145"])
  expect(numbers('imp_local')).toEqual([])
  expect(ids.map(id => host.querySelector(`[data-edition="${id}"]`)!.textContent)).toEqual(wording)

  await choose(layoutTarget(), 'KJV')
  expect(strongs().checked).toBe(true)
  expect([...host.querySelectorAll('label')].filter(node => node.textContent?.startsWith('Show Strong’s numbers'))).toHaveLength(1)
  await act(async () => strongs().click())
  expect(ids.map(numbers)).toEqual([[], [], []])
  await act(async () => strongs().click())
  expect(numbers('BSB')).toHaveLength(2)
  expect(numbers('KJV')).toHaveLength(2)
  expect(numbers('imp_local')).toEqual([])
  expect(useAppStore.getState().displayOverrides).toEqual({})

  const storageKey = useAppStore.persist.getOptions().name
  const persisted = saved.get(storageKey)!
  expect(JSON.parse(persisted).state.strongsVisible).toBe(true)
  await act(async () => useAppStore.setState({ strongsVisible: false }))
  saved.set(storageKey, persisted)
  await act(async () => useAppStore.persist.rehydrate())
  expect(strongs().checked).toBe(true)
  expect(numbers('BSB')).toHaveLength(2)
  expect(numbers('KJV')).toHaveLength(2)
  expect(numbers('imp_local')).toEqual([])
})

it('explains speaker notes and retains default, on, and off for edition-specific layout preferences', async () => {
  await render()
  const speaker = [...host.querySelectorAll<HTMLInputElement>('[role="switch"]')].find(node => node.getAttribute('aria-label') === readingFeatures.speakers)!
  expect(readingFeatures.speakers).toBe('Speaker & quotation notes')
  expect(document.getElementById(speaker.getAttribute('aria-describedby')!)?.textContent).toBe(speakerNotesHelp)
  expect(speakerNotesHelp).toContain('explanation and source')
  expect(speakerNotesHelp).toContain('Coverage varies by passage and translation')
  await act(async () => speaker.click())
  expect(useAppStore.getState().displayDefaults.speakers).toBe(true)

  await choose(layoutTarget(), 'KJV')
  const override = [...host.querySelectorAll('select')].find(node => node.getAttribute('aria-label') === readingFeatures.speakers)!
  expect([...override.options].map(option => [option.value, option.textContent]))
    .toEqual([['inherit', 'Default (on)'], ['true', 'On'], ['false', 'Off']])
  expect(document.getElementById(override.getAttribute('aria-describedby')!)?.textContent).toBe(speakerNotesHelp)
  await choose(override, 'false')
  expect(useAppStore.getState().displayOverrides).toEqual({ KJV: { speakers: false } })
  expect(useAppStore.getState().displayDefaults.speakers).toBe(true)
  await choose(override, 'inherit')
  expect(useAppStore.getState().displayOverrides).toEqual({})
})
