import { useId, useState, type FormEvent } from 'react'
import type { AiStatus } from '@shared/types'
import NetworkPermission from './NetworkPermission'

const field = 'mt-1 w-full rounded-md border border-line bg-elevated px-2 py-1.5 text-sm text-ink outline-none focus:border-accent'
const message = (e: unknown): string => (e instanceof Error ? e.message : String(e))

const size = (bytes: number): string =>
  bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.ceil(bytes / 1e6)} MB`

/** Connect the assistant to an AI server, then choose which of its models to use. */
export default function AiServerSettings({ status, onStatus }: {
  status: AiStatus
  onStatus: (status: AiStatus) => void
}): JSX.Element {
  const connected = status.state !== 'none'
  const [editing, setEditing] = useState(false)
  const [address, setAddress] = useState(status.config.baseUrl)
  const [apiKey, setApiKey] = useState('')
  const [typedModel, setTypedModel] = useState(status.config.chatModel)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [blocked, setBlocked] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const id = useId()

  const run = async (label: string, action: () => Promise<AiStatus>): Promise<boolean> => {
    setBusy(label)
    setError('')
    try {
      onStatus(await action())
      return true
    } catch (e) {
      setError(message(e))
      return false
    } finally {
      setBusy('')
    }
  }
  /** Connect, or report that macOS may still be asking the reader. */
  const connect = async (): Promise<boolean> => {
    // An empty box keeps a saved key rather than silently dropping it.
    const next = await window.ai.connect(address, apiKey.trim() || undefined)
    if (next.networkBlocked) return false
    setBlocked(false)
    setApiKey('')
    setEditing(false)
    onStatus(next)
    return true
  }
  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault()
    setBusy('Connecting…')
    setError('')
    try {
      setBlocked(!(await connect()))
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy('')
    }
  }
  const retry = async (): Promise<void> => {
    try {
      await connect()
    } catch (e) {
      setBlocked(false)
      setError(message(e))
    }
  }
  const chooseModel = (patch: { chatModel?: string; embedModel?: string }): void =>
    void run('Checking the model…', () => window.ai.setModels(patch))

  const { baseUrl, chatModel, embedModel } = status.config
  const unencrypted = /^http:\/\/(?!localhost\b|127\.|\[::1\])/i.test(baseUrl)
  // A saved model can be missing from the list, for example while the server is off.
  const options = (chosen: string): string[] =>
    chosen && !status.models.includes(chosen) ? [chosen, ...status.models] : status.models

  return (
    <section aria-label="AI server" className="text-sm text-ink">
      {connected && !editing ? (
        <>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-medium break-all">{baseUrl}</span>
            <button type="button" onClick={() => { setAddress(baseUrl); setEditing(true) }}
              className="shrink-0 text-xs text-accent hover:underline">Change server</button>
          </div>
          {unencrypted && <p className="mt-1 text-xs text-muted">
            This connection isn’t encrypted. Use it only on a network you trust.
          </p>}
          {!status.keySaved && <p role="status" className="mt-1 text-xs text-muted">
            This computer can’t store the API key safely, so you’ll need to enter it again next time.
          </p>}
          {status.models.length > 0 ? (
            <>
              <label className="mt-3 block text-xs text-muted">Model for answers
                <select value={chatModel} disabled={!!busy} onChange={(e) => chooseModel({ chatModel: e.target.value })} className={field}>
                  {options(chatModel).map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </label>
              <label className="mt-3 block text-xs text-muted">Model for search by meaning
                <select value={embedModel} disabled={!!busy} aria-describedby={`${id}-search`}
                  onChange={(e) => chooseModel({ embedModel: e.target.value })} className={field}>
                  <option value="">None — search by words only</option>
                  {options(embedModel).map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </label>
              <p id={`${id}-search`} className="mt-1 text-xs text-muted">
                Optional. Needs an embedding model, such as nomic-embed-text.
              </p>
            </>
          ) : status.state === 'ready' && (
            <form className="mt-3" onSubmit={(e) => { e.preventDefault(); chooseModel({ chatModel: typedModel }) }}>
              <label className="block text-xs text-muted">Model for answers
                <input value={typedModel} onChange={(e) => setTypedModel(e.target.value)} spellCheck={false} className={field} />
              </label>
              <p className="mt-1 text-xs text-muted">This server doesn’t list its models, so type the name it expects.</p>
              <button disabled={!!busy || !typedModel.trim()} className="mt-2 text-xs text-accent hover:underline disabled:opacity-50">Use this model</button>
            </form>
          )}
          <button type="button" disabled={!!busy}
            onClick={() => void run('Disconnecting…', () => window.ai.disconnect()).then((ok) => { if (ok) setAddress('') })}
            className="mt-3 text-xs text-muted hover:text-accent disabled:opacity-50">Disconnect</button>
        </>
      ) : (
        <form onSubmit={(e) => void submit(e)}>
          <label className="block text-xs text-muted">Server address
            <input value={address} onChange={(e) => setAddress(e.target.value)} readOnly={blocked} placeholder="http://localhost:11434"
              spellCheck={false} autoCapitalize="off" autoComplete="off" className={field} />
          </label>
          <label className="mt-3 block text-xs text-muted">API key (only if your server needs one)
            <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} readOnly={blocked} autoComplete="off"
              placeholder={status.hasApiKey && address.trim() === baseUrl ? 'Saved. Leave empty to keep it.' : ''} className={field} />
          </label>
          <div className="mt-3 flex items-center gap-3">
            <button disabled={!!busy || blocked || !address.trim()}
              className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40">Connect</button>
            {(editing || blocked) && <button type="button" onClick={() => { if (!blocked) setEditing(false); setBlocked(false); setError('') }}
              className="text-xs text-muted hover:text-accent">Cancel</button>}
          </div>
          {blocked && <div className="mt-3"><NetworkPermission retry={retry} /></div>}
          <p className="mt-3 text-xs leading-relaxed text-muted">
            Your questions are sent to this server, along with the passages, notes and parts of added documents
            used to answer them. Nothing is sent until you connect.
          </p>
        </form>
      )}
      {busy && <p role="status" className="mt-2 text-xs text-muted">{busy}</p>}
      {error && <p role="alert" className="mt-2 text-xs text-red-500">{error}</p>}
      {status.oldModelBytes > 0 && (
        <div className="mt-4 border-t border-line pt-3 text-xs text-muted">
          <p>The AI models from earlier versions are no longer used. They take up {size(status.oldModelBytes)} on this computer.</p>
          {confirmDelete ? (
            <p className="mt-1 flex gap-3">
              <span>Delete these files for good?</span>
              <button type="button" className="text-red-500 hover:underline"
                onClick={() => { setConfirmDelete(false); void run('Deleting…', () => window.ai.removeOldModels()) }}>Delete</button>
              <button type="button" className="hover:text-accent" onClick={() => setConfirmDelete(false)}>Keep</button>
            </p>
          ) : (
            <button type="button" className="mt-1 text-accent hover:underline" onClick={() => setConfirmDelete(true)}>Delete old AI files…</button>
          )}
        </div>
      )}
    </section>
  )
}
