import { useLayoutEffect, useRef, type ReactNode } from 'react'

/** Non-modal so a reader can keep using the passage while a study tool is open. */
export default function StudyDrawer({ name, open, onClose, children }: {
  name: 'Assistant' | 'Notebook'
  open: boolean
  onClose: () => void
  children: ReactNode
}) {
  const panel = useRef<HTMLElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  useLayoutEffect(() => {
    const drawer = panel.current
    if (!drawer) return
    if (open) {
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      drawer.focus({ preventScroll: true })
    } else if (opener.current) {
      if ((drawer.contains(document.activeElement) || document.activeElement === document.body) && opener.current.isConnected) {
        opener.current.focus({ preventScroll: true })
      }
      opener.current = null
    }
  }, [open])
  return <aside ref={panel} tabIndex={-1} aria-label={name} aria-hidden={!open}
    {...(!open ? { inert: '' } : {})}
    onKeyDown={event => {
      if (event.key === 'Escape' && !event.defaultPrevented && !event.nativeEvent.isComposing) {
        event.preventDefault()
        event.stopPropagation()
        onClose()
      }
    }}
    className={`fixed inset-y-0 right-0 z-40 w-[440px] max-w-[92vw] bg-panel border-l border-line shadow-2xl flex flex-col transition-transform duration-200 ${open ? 'translate-x-0' : 'translate-x-full'}`}>
    {children}
  </aside>
}
