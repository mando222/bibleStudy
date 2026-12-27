// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it } from 'vitest'
import TextSize from '../src/renderer/src/components/TextSize'
import ThemeSelect, { ThemeButtons } from '../src/renderer/src/components/ThemeSelect'
import TopBar from '../src/renderer/src/components/TopBar'
import { useTheme } from '../src/renderer/src/hooks/useTheme'
import { textScales, useAppStore } from '../src/renderer/src/store/useAppStore'

it('remembers the e-ink choice and removes its document styles when the reader switches back', async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  const recorded = new Map()
  useAppStore.persist.setOptions({ storage: {
    getItem: key => recorded.get(key) ?? null,
    setItem: (key, value) => { recorded.set(key, value) },
    removeItem: key => { recorded.delete(key) }
  } })
  const container = document.createElement('div')
  const root = createRoot(container)
  const html = document.documentElement

  function Appearance() {
    useTheme()
    return createElement(ThemeSelect)
  }
  try {
    await act(async () => root.render(createElement(Appearance)))
    const select = container.querySelector('select')!
    for (const theme of ['eink', 'dark', 'light']) {
      await act(async () => {
        select.value = theme
        select.dispatchEvent(new Event('change', { bubbles: true }))
      })
      const { merge, name } = useAppStore.persist.getOptions()
      expect(merge!(recorded.get(name).state, useAppStore.getInitialState()).theme).toBe(theme)
      expect(html.classList.contains('eink')).toBe(theme === 'eink')
      expect(html.classList.contains('dark')).toBe(theme === 'dark')
      expect(html.style.colorScheme).toBe(theme === 'dark' ? 'dark' : 'light')
    }
  } finally {
    await act(async () => root.unmount())
    html.style.removeProperty('color-scheme')
  }
})

it('returns from dark to the reader’s own daytime theme, including one saved before that was remembered', async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  const container = document.createElement('div')
  const root = createRoot(container)
  const press = () => act(async () => container.querySelector<HTMLButtonElement>('[title^="Switch to"]')!.click())
  const { merge } = useAppStore.persist.getOptions()
  try {
    useAppStore.setState(merge!({ theme: 'eink' }, useAppStore.getInitialState()), true)
    await act(async () => root.render(createElement(TopBar)))
    await press()
    expect(useAppStore.getState().theme).toBe('dark')
    expect(container.querySelector('[title="Switch to E-ink theme"]')).not.toBeNull()
    await press()
    expect(useAppStore.getState().theme).toBe('eink')
    await act(async () => useAppStore.getState().setTheme('light'))
    await press()
    await press()
    expect(useAppStore.getState().theme).toBe('light')
  } finally { await act(async () => root.unmount()) }
})

it('switches between light, dark and E-ink from Settings', async () => {
  const container = document.createElement('div')
  const root = createRoot(container)
  try {
    useAppStore.setState(useAppStore.getInitialState(), true)
    await act(async () => root.render(createElement(ThemeButtons, {})))
    const pressed = () => container.querySelector('[aria-pressed="true"]')?.textContent
    expect(pressed()).toBe('Light')
    for (const label of ['Dark', 'E-ink', 'Light']) {
      await act(async () => [...container.querySelectorAll('button')].find(b => b.textContent === label)!.click())
      expect(pressed()).toBe(label)
    }
    expect(useAppStore.getState().theme).toBe('light')
  } finally { await act(async () => root.unmount()) }
})

it('steps the reading text size between its limits and ignores a damaged saved size', async () => {
  const container = document.createElement('div')
  const root = createRoot(container)
  const { merge } = useAppStore.persist.getOptions()
  expect(merge!({ textScale: 40 }, useAppStore.getInitialState()).textScale).toBe(1)
  try {
    useAppStore.setState(merge!({ textScale: 1.75 }, useAppStore.getInitialState()), true)
    await act(async () => root.render(createElement(TextSize)))
    const [smaller, larger] = container.querySelectorAll('button')
    expect(container.textContent).toContain('175%')
    await act(async () => larger.click())
    expect(useAppStore.getState().textScale).toBe(2)
    expect(larger.disabled).toBe(true)
    for (const _ of textScales) await act(async () => smaller.click())
    expect(useAppStore.getState().textScale).toBe(textScales[0])
    expect(smaller.disabled).toBe(true)
  } finally { await act(async () => root.unmount()) }
})
