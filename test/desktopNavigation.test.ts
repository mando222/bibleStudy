// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import TopBar from '../src/renderer/src/components/TopBar'
import ChatDrawer from '../src/renderer/src/components/ChatDrawer'
import NotebookDrawer from '../src/renderer/src/components/NotebookDrawer'
import { useAppStore } from '../src/renderer/src/store/useAppStore'

let host: HTMLDivElement, root: Root
const button = (title: string) => [...host.querySelectorAll('button')].find(el => el.title.startsWith(title))!
async function activate(el: HTMLButtonElement) {
  await act(async () => { el.focus(); el.click() })
}
async function escape() {
  await act(async () => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
}
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  Object.assign(HTMLElement.prototype, { scrollTo: vi.fn() })
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  useAppStore.persist.setOptions({ storage: { getItem: () => null, setItem() {}, removeItem() {} } })
  useAppStore.setState(useAppStore.getInitialState(), true)
  Object.assign(window, { api: { listHistory: async () => [], listBookmarks: async () => [] },
    notebook: { list: async () => [], getFolder: async () => '' } })
})
afterEach(async () => { await act(async () => root.unmount()); host.remove() })

it('opens Interlinear from another workspace even when the hidden reader already had that mode selected', async () => {
  await act(async () => root.render(createElement(TopBar)))
  for (const interlinear of [false, true]) {
    await act(async () => useAppStore.setState({ activity: 'words', interlinear }))
    await activate(button('Interlinear'))
    expect(useAppStore.getState()).toMatchObject({ activity: 'bible', interlinear: true })
    expect(button('Interlinear').getAttribute('aria-pressed')).toBe('true')
  }
  await activate(button('Interlinear'))
  expect(useAppStore.getState().interlinear).toBe(false)
})

it('returns keyboard focus from the Assistant and Notebook and shows only the requested drawer', async () => {
  await act(async () => root.render(createElement('main', null, createElement(TopBar), createElement(ChatDrawer), createElement(NotebookDrawer))))
  await activate(button('Notebook —'))
  expect(document.activeElement?.getAttribute('aria-label')).toBe('Notebook')
  await activate(button('Ask the AI'))
  expect(useAppStore.getState()).toMatchObject({ notebookOpen: false, assistantOpen: true })
  expect(document.activeElement?.getAttribute('aria-label')).toBe('Assistant')
  await escape()
  expect(useAppStore.getState().assistantOpen).toBe(false)
  expect(document.activeElement).toBe(button('Ask the AI'))
})

it('reports a failed bookmark read, retries, and dismisses with Escape from the name field', async () => {
  const list = vi.fn().mockRejectedValueOnce(Error('unavailable')).mockResolvedValue([])
  Object.assign(window.api, { listBookmarks: list, listHistory: async () => [{ id: 4, book: 'Ps', chapter: 23, verse: 1 }] })
  await act(async () => root.render(createElement(TopBar)))
  const trigger = button('History & bookmarks')
  await activate(trigger)
  expect(host.querySelector('[role=alert]')?.textContent).toContain('Could not load')
  expect(host.textContent).toContain('Psalms 23')
  await activate([...host.querySelectorAll('button')].find(el => el.textContent === 'Retry')!)
  expect(host.querySelector('[role=alert]')).toBeNull()
  const input = host.querySelector('input[placeholder="Bookmark name"]') as HTMLInputElement
  input.focus()
  await escape()
  expect(document.activeElement).toBe(trigger)
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
})
