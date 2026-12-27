import { useState } from 'react'
import { studyStorageKey } from '../lib/studyPreferences'

export default function StudyBackupControls(): JSX.Element {
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  async function run(restore: boolean) {
    setBusy(true)
    setStatus('')
    try {
      const state = localStorage.getItem(studyStorageKey())
      if (restore) await window.api.restoreStudyBackup(state)
      else {
        const path = await window.api.createStudyBackup(state)
        if (path) setStatus(`Backup saved to ${path}`)
      }
    } catch (e) { setStatus(e instanceof Error ? e.message : String(e)) }
    finally { setBusy(false) }
  }
  return (
    <section aria-label="Study backup">
      <p className="text-sm text-muted">Save your annotations, bookmarks, learning progress, translations, Markdown files in the selected notebook folder, assistant documents, conversations, and reading settings.</p>
      <div className="flex gap-3 mt-3">
        <button disabled={busy} onClick={() => void run(false)} className="rounded-md border border-line px-3 py-1 text-sm">Save backup…</button>
        <button disabled={busy} onClick={() => void run(true)} className="rounded-md border border-line px-3 py-1 text-sm">Restore backup…</button>
      </div>
      {status && <p role="status" className="mt-3 text-sm break-words">{status}</p>}
    </section>
  )
}
