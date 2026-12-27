import { useAppStore, type Theme } from '@/store/useAppStore'
import { MoonIcon, SunIcon } from './icons'

const themes: { id: Theme; label: string; title: string }[] = [
  { id: 'light', label: 'Light', title: 'Light mode' },
  { id: 'dark', label: 'Dark', title: 'Dark mode' },
  { id: 'eink', label: 'E-ink', title: 'High contrast, for E-ink screens' }
]

export function ThemeButtons({ className }: { className?: string }) {
  const theme = useAppStore(s => s.theme)
  const setTheme = useAppStore(s => s.setTheme)
  return <div role="group" aria-label="Display mode" className={className}>
    <span>Display mode</span>
    <span className="flex gap-0.5 rounded-md border border-line p-0.5">
      {themes.map(({ id, label, title }) => <button key={id} type="button" title={title} aria-pressed={theme === id}
        onClick={() => setTheme(id)}
        className={`flex items-center gap-1.5 rounded px-2.5 py-1 ${theme === id ? 'bg-accent-soft font-medium text-accent' : 'text-muted hover:bg-elevated'}`}>
        {id === 'light' && <SunIcon className="h-4 w-4" />}{id === 'dark' && <MoonIcon className="h-4 w-4" />}{label}
      </button>)}
    </span>
  </div>
}

export default function ThemeSelect({ className }: { className?: string }) {
  const theme = useAppStore(s => s.theme)
  const setTheme = useAppStore(s => s.setTheme)
  return <label className={className}>
    <span>Display theme</span>
    <select value={theme} onChange={e => setTheme(e.currentTarget.value as Theme)}
      className="rounded border border-line bg-panel px-2 py-1 text-ink">
      <option value="light">Light</option>
      <option value="dark">Dark</option>
      <option value="eink">E-ink (high contrast)</option>
    </select>
  </label>
}
