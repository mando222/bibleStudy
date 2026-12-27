import { useState } from 'react'
import { IMPORT_NOTICE } from '@shared/dataCredits'
import { useAppStore } from '@/store/useAppStore'

/** Bible modules the reader has added. */
export default function TranslationSettings(): JSX.Element {
  const translations = useAppStore((s) => s.translations)
  const setTranslations = useAppStore((s) => s.setTranslations)
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const imported = translations.filter((t) => t.language === 'imported')

  const refresh = async (): Promise<void> => {
    const list = await window.api.listTranslations()
    setTranslations(list)
  }
  const doImport = async (): Promise<void> => {
    setBusy(true)
    setStatus(null)
    try {
      const res = await window.api.importTranslation()
      if (res) {
        await refresh()
        setStatus(`Imported ${res.name} (${res.verseCount.toLocaleString()} verses).`)
      }
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Import failed.')
    } finally {
      setBusy(false)
    }
  }
  const [removing, setRemoving] = useState<string | null>(null)
  const remove = async (id: string, name: string): Promise<void> => {
    setBusy(true)
    setStatus(null)
    try {
      await window.api.deleteImportedTranslation(id)
      setRemoving(null)
      await refresh()
      setStatus(`Removed ${name}.`)
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Could not remove this translation.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <p className="text-sm text-muted">{IMPORT_NOTICE}</p>
      <button
        onClick={doImport}
        disabled={busy}
        className="mt-3 px-3 py-1.5 rounded-md bg-accent text-white text-sm hover:opacity-90 disabled:opacity-50"
      >
        {busy ? 'Importing…' : 'Import…'}
      </button>
      <div className="mt-2 text-xs text-faint">
        Publishers:{' '}
        <LinkBtn url="https://www.lockman.org">NASB · Lockman</LinkBtn> ·{' '}
        <LinkBtn url="https://www.thomasnelsonbibles.com">NKJV · Thomas Nelson</LinkBtn>
        <br />
        Programs that use these files:{' '}
        <LinkBtn url="https://www.e-sword.net">e-Sword</LinkBtn> ·{' '}
        <LinkBtn url="https://www.mysword.info">MySword</LinkBtn>
      </div>
      {status && <div role="status" className="mt-2 text-xs text-muted">{status}</div>}
      {imported.length > 0 && (
        <ul className="mt-2 space-y-1">
          {imported.map((t) => (
            <li
              key={t.id}
              className="flex flex-wrap items-center justify-between gap-x-3 text-sm border-t border-line/60 pt-1.5"
            >
              <span className="text-ink">
                {t.name} <span className="text-faint">({t.abbrev})</span>
              </span>
              {removing === t.id ? (
                <div role="group" aria-label="Confirm removal" className="w-full py-1 text-xs text-muted">
                  Remove {t.name} from this computer? Your highlights in it are kept, and return if you import it again.
                  <div className="mt-1 flex gap-3">
                    <button autoFocus disabled={busy} onClick={() => setRemoving(null)} className="text-accent">Keep translation</button>
                    <button disabled={busy} onClick={() => void remove(t.id, t.name)} className="hover:text-red-500">Confirm removal</button>
                  </div>
                </div>
              ) : (
                <button
                  disabled={busy}
                  aria-label={'Remove ' + t.name}
                  onClick={() => setRemoving(t.id)}
                  className="text-xs text-muted hover:text-red-500"
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function LinkBtn({ url, children }: { url: string; children: React.ReactNode }): JSX.Element {
  return (
    <button onClick={() => window.open(url, '_blank')} className="text-accent hover:underline">
      {children}
    </button>
  )
}
