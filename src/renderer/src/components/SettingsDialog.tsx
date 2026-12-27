import { useEffect, useState } from 'react'
import { textEditionLabels } from '@shared/textPreference'
import type { AiStatus } from '@shared/types'
import AiServerSettings from './AiServerSettings'
import DisplayChoices from './DisplayChoices'
import Licenses from './Licenses'
import ModalDialog from './ModalDialog'
import NetworkPermission from './NetworkPermission'
import PreferredTextOrder from './PreferredTextOrder'
import StudyBackupControls from './StudyBackupControls'
import TextSize from './TextSize'
import { ThemeButtons } from './ThemeSelect'
import TranslationSettings from './TranslationSettings'
import UpdateSettings, { type UpdateControls } from './UpdateSettings'
import { useAppStore } from '@/store/useAppStore'

const pages = {
  display: 'Display',
  texts: 'Original texts',
  translations: 'Your translations',
  assistant: 'AI assistant',
  backup: 'Study backup',
  updates: 'Updates',
  licenses: 'Licenses'
} as const
type Page = keyof typeof pages

const originals = (['MT', 'LXX', 'NA', 'TR', 'BYZ'] as const).map(id => ({ id, label: textEditionLabels[id], numberingOnly: true }))

/** Everything the app remembers for the reader, one page at a time. Without `updates`, as on the phone,
 * it holds the preferred text order alone. */
export default function SettingsDialog({ updates }: { updates?: UpdateControls }): JSX.Element | null {
  const open = useAppStore(s => s.settingsOpen)
  if (!open) return null
  return updates ? <DesktopSettings updates={updates} /> : <TextOrderDialog />
}

function CloseButton(): JSX.Element {
  const setOpen = useAppStore(s => s.setSettingsOpen)
  return <button type="button" aria-label="Close settings" onClick={() => setOpen(false)}
    className="rounded px-2 py-1 text-muted hover:bg-elevated">✕</button>
}

function TextOrderDialog(): JSX.Element {
  const setOpen = useAppStore(s => s.setSettingsOpen)
  return <ModalDialog label="Preferred text order" className="w-[min(34rem,90vw)]" close={() => setOpen(false)}>
    <div className="p-5">
      <header className="mb-1 flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Preferred text order</h2>
        <CloseButton />
      </header>
      <PreferredTextOrder />
    </div>
  </ModalDialog>
}

function DesktopSettings({ updates }: { updates: UpdateControls }): JSX.Element {
  const setOpen = useAppStore(s => s.setSettingsOpen)
  const [page, setPage] = useState<Page>('display')
  const [version, setVersion] = useState('')
  useEffect(() => { window.api.version().then(setVersion).catch(() => undefined) }, [])

  return <ModalDialog label="Settings" className="w-[min(50rem,92vw)]" close={() => setOpen(false)}>
    <div className="flex h-[min(40rem,calc(85vh-2px))]">
      <nav aria-label="Settings pages" className="flex w-44 shrink-0 flex-col gap-0.5 overflow-y-auto border-r border-line bg-elevated px-3 py-5">
        <h2 className="mb-3 px-2 py-0.5 text-lg font-semibold">Settings</h2>
        {(Object.keys(pages) as Page[]).map(id => <button key={id} type="button" aria-current={page === id ? 'page' : undefined}
          onClick={() => setPage(id)}
          className={`rounded-md px-2 py-1.5 text-left text-sm ${page === id ? 'bg-accent-soft font-medium text-accent' : 'text-ink hover:bg-panel'}`}>
          {pages[id]}{id === 'updates' && updates.update && <span className="ms-1.5 rounded bg-accent px-1 text-[11px] text-white">New</span>}
        </button>)}
        {version && <p className="mt-auto px-2 pt-3 text-xs text-faint">Open Bible Study {version}</p>}
      </nav>
      <div key={page} className="min-w-0 flex-1 overflow-y-auto p-5">
        <header className="mb-3 flex items-center justify-between gap-4">
          <h3 className="text-lg font-semibold">{pages[page]}</h3>
          <CloseButton />
        </header>
        {page === 'display' && <DisplayPage />}
        {page === 'texts' && <TextsPage />}
        {page === 'translations' && <TranslationSettings />}
        {page === 'assistant' && <AssistantPage />}
        {page === 'backup' && <StudyBackupControls />}
        {page === 'updates' && <UpdateSettings {...updates} />}
        {page === 'licenses' && <Licenses />}
      </div>
    </div>
  </ModalDialog>
}

function DisplayPage(): JSX.Element {
  const translations = useAppStore(s => s.translations)
  const editions = [
    ...translations.map(t => ({ id: t.id, label: t.name })),
    ...originals.filter(o => !translations.some(t => t.id === o.id))
  ]
  return <div className="text-sm">
    <ThemeButtons className="flex items-center justify-between gap-3 py-2" />
    <TextSize className="flex items-center justify-between gap-3 py-2" />
    <h4 className="mt-4 border-t border-line pt-4 font-medium">Reading display</h4>
    <p className="mb-3 mt-1 text-muted">Choose for all translations, or set one apart from the rest.</p>
    <DisplayChoices editions={editions} />
  </div>
}

function TextsPage(): JSX.Element {
  return <>
    <h4 className="mb-1 font-medium">Preferred text order</h4>
    <PreferredTextOrder />
    <h4 className="mb-1 mt-6 border-t border-line pt-4 font-medium">Restored words</h4>
    <p className="text-sm text-muted">
      With Restore words on, the reader shows a word’s original written form where the source text confirms it.
      Hover over a restored word to see how the translation prints it, or select it to see its source in the
      Lexicon. The four-letter Hebrew name appears as YHWH. Other manuscripts can read differently, and
      copied text keeps the published wording.
    </p>
  </>
}

/** The same server form as the assistant's own. The server is contacted only while this page is open. */
function AssistantPage(): JSX.Element {
  const [status, setStatus] = useState<AiStatus | null>(null)
  const [error, setError] = useState('')
  const load = (): Promise<void> => {
    setError('')
    return window.ai.status().then(setStatus).catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }
  useEffect(() => void load(), [])
  return status ? <>
    {status.state === 'none' && <p className="mb-3 text-sm text-muted">
      Optional. Connect an AI server to ask study questions: one on your own computer or network, such as
      Ollama, LM Studio or llama.cpp, or an online service with an OpenAI-compatible API.
    </p>}
    {status.state === 'unreachable' && (status.networkBlocked
      ? <div className="mb-3"><NetworkPermission retry={load} /></div>
      : <p role="status" className="mb-3 text-sm text-muted">
          {status.error}{' '}
          <button type="button" className="text-accent hover:underline" onClick={() => void load()}>Try again</button>
        </p>)}
    <AiServerSettings status={status} onStatus={setStatus} />
  </> : <p role="status" className="text-sm text-muted">{error || 'Checking the server…'}</p>
}
