// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import ChatDrawer from '../src/renderer/src/components/ChatDrawer'
import SettingsDialog from '../src/renderer/src/components/SettingsDialog'
import { readMarkup } from '../src/renderer/src/lib/replyMarkup'
import { useAppStore } from '../src/renderer/src/store/useAppStore'
import type { AiStatus } from '../src/shared/types'

let host: HTMLDivElement
let root: Root
const connected: AiStatus = { state: 'ready', models: ['study-chat', 'study-embed'], hasApiKey: false, keySaved: true, oldModelBytes: 0,
  config: { baseUrl: 'http://ai.test:8080/v1', chatModel: 'study-chat', embedModel: 'study-embed' } }
const unconnected: AiStatus = { ...connected, state: 'none', models: [], config: { baseUrl: '', chatModel: '', embedModel: '' } }
const type = (input: HTMLInputElement | HTMLTextAreaElement, value: string) => act(async () => {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value')!.set!.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
})
const button = (label: string) => [...host.querySelectorAll('button')].find(b => b.textContent?.trim() === label)!
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  Object.assign(HTMLElement.prototype, { scrollTo: vi.fn() })
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  useAppStore.persist.setOptions({ storage: { getItem: () => null, setItem() {}, removeItem() {} } })
  useAppStore.setState({ ...useAppStore.getInitialState(), assistantOpen: true }, true)
  Object.assign(window, { ai: {
    status: async () => connected, listDocuments: async () => [], indexStatus: async () => ({}),
    onToken: () => () => {}, onIndexProgress: () => () => {}
  } })
})
afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
})
it('clears only after stopping the existing conversation and starts the next turn with a fresh ID', async () => {
  let finish!: () => void
  const chat = vi.fn(() => new Promise<void>(done => { finish = done }))
  const stop = vi.fn()
  Object.assign(window.ai, { chat, stop })
  await act(async () => root.render(createElement(ChatDrawer)))
  const send = async () => {
    const input = host.querySelector('textarea')!
    await type(input, 'Study this')
    await act(async () => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })))
  }
  await send()
  const originalId = (chat.mock.calls[0] as unknown[])[0]
  await act(async () => button('Clear').click())
  await act(async () => button('Stop').click())
  expect(stop.mock.calls).toEqual([[originalId], [originalId]])
  await act(async () => finish())
  expect(button('Clear')).toBeUndefined()
  await send()
  expect((chat.mock.calls[1] as unknown[])[0]).not.toBe(originalId)
  await act(async () => finish())
})
it('contacts the server only once the assistant is open', async () => {
  const status = vi.fn(async () => connected)
  Object.assign(window.ai, { status })
  useAppStore.setState({ assistantOpen: false })
  await act(async () => root.render(createElement(ChatDrawer)))
  expect(status).not.toHaveBeenCalled()
  await act(async () => useAppStore.setState({ assistantOpen: true, aiServerOpen: true }))
  expect(status).toHaveBeenCalledTimes(1)
  expect([...host.querySelectorAll('select')].map(s => s.value)).toEqual(['study-chat', 'study-embed'])
})
it('says what is sent before connecting, keeps the form after a failure, then opens the chat', async () => {
  const connect = vi.fn(async (): Promise<AiStatus> => { throw new Error('Can’t reach the AI server at ai.test:8080.') })
  Object.assign(window.ai, { status: async () => unconnected, connect })
  await act(async () => root.render(createElement(ChatDrawer)))
  expect(host.textContent).toContain('Nothing is sent until you connect.')
  expect(host.querySelector('textarea')).toBeNull()
  const [address, key] = host.querySelectorAll('input')
  await type(address, 'ai.test:8080')
  await type(key, 'secret')
  await act(async () => button('Connect').click())
  expect(connect).toHaveBeenLastCalledWith('ai.test:8080', 'secret')
  expect(host.querySelector('[role=alert]')?.textContent).toContain('Can’t reach')
  expect(address.value).toBe('ai.test:8080')
  connect.mockResolvedValue(connected)
  await act(async () => button('Connect').click())
  expect(host.querySelector('textarea')).not.toBeNull()
  expect(host.textContent).toContain('study-chat · ai.test:8080')
})
it('waits for the reader to allow network access, then connects by itself', async () => {
  vi.useFakeTimers()
  try {
    const blocked: AiStatus = { ...unconnected, networkBlocked: true, error: 'Can’t reach the AI server.' }
    const connect = vi.fn(async () => blocked)
    const openNetworkSettings = vi.fn(async () => {})
    Object.assign(window.ai, { status: async () => unconnected, connect, openNetworkSettings })
    await act(async () => root.render(createElement(ChatDrawer)))
    await type(host.querySelector('input')!, 'ai.test:8080')
    await act(async () => button('Connect').click())
    expect(host.textContent).toContain('Waiting for permission')
    expect(button('Connect').disabled).toBe(true)
    await act(async () => button('Open System Settings').click())
    expect(openNetworkSettings).toHaveBeenCalledTimes(1)

    await act(async () => button('Cancel').click())
    await act(async () => vi.advanceTimersByTimeAsync(10_000))
    expect(connect).toHaveBeenCalledTimes(1)

    await act(async () => button('Connect').click())
    await act(async () => vi.advanceTimersByTimeAsync(130_000))
    expect(host.textContent).toContain('Still can’t reach')
    const tries = connect.mock.calls.length
    await act(async () => vi.advanceTimersByTimeAsync(10_000))
    expect(connect).toHaveBeenCalledTimes(tries)

    await act(async () => button('Try again').click())
    connect.mockResolvedValue(connected)
    await act(async () => vi.advanceTimersByTimeAsync(2000))
    expect(connect).toHaveBeenLastCalledWith('ai.test:8080', undefined)
    expect(host.querySelector('textarea')).not.toBeNull()
    expect(host.textContent).not.toContain('permission')
  } finally {
    vi.useRealTimers()
  }
})
it('reconnects a saved server once network access is allowed', async () => {
  vi.useFakeTimers()
  try {
    const status = vi.fn(async (): Promise<AiStatus> => ({ ...connected, state: 'unreachable', models: [], networkBlocked: true }))
    Object.assign(window.ai, { status })
    await act(async () => root.render(createElement(ChatDrawer)))
    expect(host.textContent).toContain('Waiting for permission')
    status.mockResolvedValue(connected)
    await act(async () => vi.advanceTimersByTimeAsync(2000))
    expect(host.textContent).not.toContain('Waiting for permission')
    const checks = status.mock.calls.length
    await act(async () => vi.advanceTimersByTimeAsync(10_000))
    expect(status).toHaveBeenCalledTimes(checks)
  } finally {
    vi.useRealTimers()
  }
})
it('keeps the conversation readable while the server is off', async () => {
  const status = vi.fn(async (): Promise<AiStatus> => ({ ...connected, state: 'unreachable', models: [], error: 'Can’t reach the AI server.' }))
  Object.assign(window.ai, { status })
  useAppStore.setState({ chatMessages: [{ role: 'assistant', content: 'Saved answer' }] })
  await act(async () => root.render(createElement(ChatDrawer)))
  expect(host.textContent).toContain('Saved answer')
  expect(host.textContent).toContain('Can’t reach the AI server.')
  status.mockResolvedValue(connected)
  await act(async () => button('Try again').click())
  expect(host.textContent).not.toContain('Can’t reach the AI server.')
})
it('deletes the old downloaded models only after a second confirmation', async () => {
  const removeOldModels = vi.fn(async () => connected)
  Object.assign(window.ai, { status: async () => ({ ...connected, oldModelBytes: 7_594_253_000 }), removeOldModels })
  useAppStore.setState({ aiServerOpen: true })
  await act(async () => root.render(createElement(ChatDrawer)))
  expect(host.textContent).toContain('7.6 GB')
  await act(async () => button('Delete old AI files…').click())
  expect(removeOldModels).not.toHaveBeenCalled()
  await act(async () => button('Delete').click())
  expect(removeOldModels).toHaveBeenCalledTimes(1)
  expect(host.textContent).not.toContain('7.6 GB')
})
it('shows emphasis and lists instead of asterisks, with working verse links and grouped sources', async () => {
  const verse = (n: number) => ({ translation: 'KJV', book: 'John', bookName: 'John', chapter: 1, verse: n, text: `verse ${n}` })
  useAppStore.setState({ chatMessages: [{
    role: 'assistant', citations: [verse(1), verse(2), verse(3), { ...verse(14) }],
    content: '## In short\n**1. The *Word* (John 1:1–3).** He was\n* with God\n- and *was God*\n2 * 3 * 4 stays'
  }] })
  await act(async () => root.render(createElement(ChatDrawer)))
  const reply = host.querySelector('.justify-start')!
  expect(reply.textContent).toContain('In short\n1. The Word (John 1:1–3). He was\n• with God\n• and was God\n2 * 3 * 4 stays')
  expect([...reply.querySelectorAll('strong')].map(e => e.textContent).join('')).toBe('In short1. The Word (John 1:1–3).')
  expect([...reply.querySelectorAll('em')].map(e => e.textContent)).toEqual(['Word', 'was God'])
  expect([...reply.querySelectorAll('strong button, strong a')].map(e => e.textContent)).toEqual(['John 1:1'])
  expect(button('John 1:1–3')).toBeDefined()
  expect(button('John 1:14')).toBeDefined()
})
it('never shows half-arrived bold markers', () => {
  expect(['**', '**The W', '**The ', '**The Word**', 'He **'].map(part => readMarkup(part).text)).toEqual(['', 'The W', 'The', 'The Word', 'He '])
  expect(readMarkup('***both***')).toEqual({ text: 'both', marks: [
    { start: 0, end: 4, style: 'italic' }, { start: 0, end: 4, style: 'bold' }] })
})
it('sets up the assistant from Settings, contacting the server only when that part is opened', async () => {
  Object.assign(HTMLDialogElement.prototype, { showModal() {}, close() {} })
  let now = unconnected
  const status = vi.fn(async () => now)
  Object.assign(window.ai, { status, connect: vi.fn(async () => (now = connected)) })
  Object.assign(window, { api: { ...window.api, version: async () => '1.2.3' } })
  useAppStore.setState({ assistantOpen: false, settingsOpen: true })
  await act(async () => root.render(createElement('div', null, createElement(ChatDrawer), createElement(SettingsDialog, { updates: { update: null, onChecked() {}, onViewUpdate() {} } }))))
  const section = host.querySelector('dialog')!
  expect(status).not.toHaveBeenCalled()
  await act(async () => button('AI assistant').click())
  await type(section.querySelector('input')!, 'ai.test:8080')
  await act(async () => button('Connect').click())
  expect([...section.querySelectorAll('select')].map(s => s.value)).toEqual(['study-chat', 'study-embed'])
  await act(async () => useAppStore.setState({ assistantOpen: true, settingsOpen: false }))
  expect(host.querySelector('textarea')).not.toBeNull() // the assistant already knows
})
