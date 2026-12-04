// @vitest-environment jsdom
import { act, createElement, createRef, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import PreferenceToggle, { PhoneToggleProvider } from '../src/renderer/src/components/PreferenceToggle'

let host: HTMLDivElement, root: Root
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
})

it('retains desktop checkbox semantics and label activation outside the phone provider', async () => {
  const change = vi.fn()
  await act(async () => root.render(createElement('label', null, 'Show regions',
    createElement(PreferenceToggle, { defaultChecked: false, onChange: change, className: 'desktop-control' }))))
  const input = host.querySelector('input')!
  expect(input.type).toBe('checkbox')
  expect(input.getAttribute('role')).toBeNull()
  expect(input.className).toBe('desktop-control')
  expect(host.querySelector('.phone-toggle')).toBeNull()
  await act(async () => host.querySelector('label')!.click())
  expect(input.checked).toBe(true)
  expect(change).toHaveBeenCalledOnce()
})

it('keeps phone switches labelled and changes a controlled preference once per activation', async () => {
  const changes = vi.fn()
  function Setting() {
    const [enabled, setEnabled] = useState(false)
    return createElement('label', null, 'Show regions', createElement(PreferenceToggle, {
      checked: enabled,
      onChange: event => { changes(event.target.checked); setEnabled(event.target.checked) }
    }))
  }
  await act(async () => root.render(createElement(PhoneToggleProvider, { children: createElement(Setting) })))
  const input = host.querySelector<HTMLInputElement>('[role="switch"]')!
  expect(input.type).toBe('checkbox')
  expect(input.labels?.[0].textContent).toBe('Show regions')
  expect(host.querySelector('.phone-toggle-track')?.getAttribute('aria-hidden')).toBe('true')
  await act(async () => host.querySelector<HTMLElement>('.phone-toggle-track')!.click())
  expect(input.checked).toBe(true)
  expect(changes.mock.calls).toEqual([[true]])
  await act(async () => input.click())
  expect(input.checked).toBe(false)
  expect(changes.mock.calls).toEqual([[true], [false]])
  input.focus()
  expect(document.activeElement).toBe(input)
})

it('forwards the native ref and preserves disabled behavior on the phone', async () => {
  const change = vi.fn(), ref = createRef<HTMLInputElement>()
  await act(async () => root.render(createElement(PhoneToggleProvider, {
    children: createElement('label', null, 'Restore source forms', createElement(PreferenceToggle, {
      ref, checked: false, disabled: true, onChange: change, 'aria-describedby': 'coverage'
    }))
  })))
  const input = host.querySelector<HTMLInputElement>('[role="switch"]')!
  expect(ref.current).toBe(input)
  expect(input.getAttribute('aria-describedby')).toBe('coverage')
  expect(input.disabled).toBe(true)
  expect(host.querySelector('.phone-toggle')?.hasAttribute('data-disabled')).toBe(true)
  await act(async () => host.querySelector('label')!.click())
  expect(input.checked).toBe(false)
  expect(change).not.toHaveBeenCalled()
  input.focus()
  expect(document.activeElement).not.toBe(input)
})
