import { useEffect, useState, type RefObject } from 'react'
import type { UpdateInfo, UpdateProgress } from '@shared/types'
import { SparkleIcon } from './icons'

type Stage =
  | { at: 'idle' }
  | { at: 'downloading'; progress: UpdateProgress }
  | { at: 'done' }
  | { at: 'ready'; version: string }
  | { at: 'restarting' }
  | { at: 'error'; message: string }

const mb = (bytes: number): string => (bytes / 1_048_576).toFixed(1)
const isMac = navigator.userAgent.includes('Mac')
const isWindows = navigator.userAgent.includes('Windows')
const button = 'px-2.5 py-1 rounded-md bg-accent text-white text-xs font-medium hover:opacity-90 whitespace-nowrap'

/** The download controls for a newer release found by a launch or manual check. */
export default function UpdateBanner({ info, bannerRef, dismissed, onDismiss }: {
  info: UpdateInfo
  bannerRef: RefObject<HTMLDivElement>
  dismissed: boolean
  onDismiss: () => void
}): JSX.Element | null {
  const [showNotes, setShowNotes] = useState(false)
  const [stage, setStage] = useState<Stage>({ at: 'idle' })

  // Ignore progress that arrives once we've stopped downloading, so a trailing chunk can't
  // knock the bar back out of its finished state.
  useEffect(
    () =>
      window.updates?.onProgress((progress) =>
        setStage((prev) => (prev.at === 'downloading' ? { at: 'downloading', progress } : prev))
      ),
    []
  )

  if (dismissed) return null

  const download = async (): Promise<void> => {
    if (!info.assetName) return
    setStage({ at: 'downloading', progress: { received: 0, total: 0 } })
    if (info.canInstall) {
      const res = await window.updates.prepare().catch(() => ({ ok: false as const, error: 'The update couldn’t be downloaded.' }))
      setStage(res.ok ? { at: 'ready', version: res.version } : { at: 'error', message: res.error })
      return
    }
    const res = await window.updates
      ?.download(info.downloadUrl, info.assetName)
      .catch(() => ({ ok: false as const, error: 'Download failed.' }))
    setStage(res?.ok ? { at: 'done' } : { at: 'error', message: res?.error ?? 'Download failed.' })
  }

  const restart = async (): Promise<void> => {
    setStage({ at: 'restarting' })
    try {
      await window.updates.restart()
    } catch (e) {
      const reason = e instanceof Error ? e.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '') : ''
      setStage({ at: 'error', message: reason || 'The app couldn’t restart. Try again.' })
    }
  }

  const dismiss = (): void => {
    void window.updates?.dismiss(info.latest)
    onDismiss()
  }

  return (
    <div
      ref={bannerRef}
      role="region"
      aria-label="Available update"
      tabIndex={-1}
      className="relative shrink-0 border-b border-accent/30 bg-accent-soft/60 px-3 py-1.5 flex items-center gap-2 text-sm"
    >
      <SparkleIcon className="w-4 h-4 text-accent shrink-0" />
      <span className="text-ink">
        Version <span className="font-semibold text-accent">{info.latest}</span> is available
        <span className="text-muted"> — you have {info.current}.</span>
        {info.installFailed && stage.at === 'idle' && <span className="text-muted">
          {' '}The app couldn’t install it by itself, so download the installer and open it.
        </span>}
      </span>

      {info.notes && (
        <button
          onClick={() => setShowNotes((v) => !v)}
          className="text-xs text-muted hover:text-accent underline whitespace-nowrap"
        >
          {showNotes ? 'Hide notes' : "What's new"}
        </button>
      )}

      <div className="flex-1" />

      {/* Without a matching installer for this machine there's nothing to fetch — send the
          reader to the release page and let them choose. */}
      {!info.assetName ? (
        <button
          onClick={() => void window.updates?.openDownload(info.downloadUrl)}
          title="Open the release page"
          className={button}
        >
          Update
        </button>
      ) : stage.at === 'downloading' ? (
        <Downloading progress={stage.progress} />
      ) : stage.at === 'ready' ? (
        <>
          <span className="text-xs text-muted">
            {stage.version} is ready.{' '}
            {isWindows ? 'The app will close, then reopen by itself in a minute or two.' : 'Restart when it suits you.'}
          </span>
          <button onClick={() => void restart()} className={button}>Restart</button>
        </>
      ) : stage.at === 'restarting' ? (
        <span role="status" className="text-xs text-muted whitespace-nowrap">Restarting…</span>
      ) : stage.at === 'done' ? (
        <>
          <span className="text-xs text-muted whitespace-nowrap">
            Saved to Downloads — install it whenever you like.
          </span>
          <button
            onClick={() => void window.updates?.revealDownload()}
            className={button}
          >
            {isMac ? 'Show in Finder' : 'Show in folder'}
          </button>
        </>
      ) : (
        <>
          {stage.at === 'error' && (
            <span className="text-xs text-muted whitespace-nowrap">{stage.message}</span>
          )}
          <button
            onClick={() => void download()}
            title={info.assetName}
            className={button}
          >
            {stage.at === 'error' ? 'Try again' : 'Download'}
          </button>
          <button
            onClick={() => void window.updates?.openDownload(info.downloadUrl)}
            title="Download in your browser instead"
            className="text-xs text-muted hover:text-accent underline whitespace-nowrap"
          >
            In browser
          </button>
        </>
      )}
      <button
        onClick={dismiss}
        title="Stop showing this until the next version"
        aria-label="Dismiss update"
        className="w-6 h-6 rounded text-muted hover:text-accent hover:bg-elevated text-xs leading-none"
      >
        ✕
      </button>

      {showNotes && (
        <div className="absolute left-0 right-0 top-full z-30 mx-3 mt-1 max-h-64 overflow-y-auto rounded-lg border border-line bg-panel p-3 shadow-2xl">
          <div className="text-[11px] uppercase tracking-wider text-faint mb-1.5">
            What&rsquo;s new in {info.latest}
          </div>
          <pre className="whitespace-pre-wrap text-xs text-ink leading-relaxed font-sans">
            {info.notes}
          </pre>
          <a
            href={info.releaseUrl}
            onClick={(e) => {
              e.preventDefault()
              void window.updates?.openDownload(info.releaseUrl)
            }}
            className="mt-2 inline-block text-xs text-accent hover:underline"
          >
            Full release notes on GitHub →
          </a>
        </div>
      )}
    </div>
  )
}

/** The app stays fully usable while this runs, so nobody has to stop reading to update. */
function Downloading({ progress }: { progress: UpdateProgress }): JSX.Element {
  const pct = progress.total ? Math.round((progress.received / progress.total) * 100) : null
  return (
    <>
      <div className="h-1.5 w-28 rounded-full bg-elevated overflow-hidden" title="Downloading">
        <div
          className={`h-full bg-accent transition-[width] duration-150 ${pct === null ? 'animate-pulse w-1/3' : ''}`}
          style={pct === null ? undefined : { width: `${pct}%` }}
        />
      </div>
      <span className="text-xs text-muted tabular-nums whitespace-nowrap">
        {pct === null ? `${mb(progress.received)} MB` : pct === 100 ? 'Getting it ready…' : `${pct}%`}
      </span>
      <button
        onClick={() => void window.updates?.cancelDownload()}
        className="text-xs text-muted hover:text-accent underline whitespace-nowrap"
      >
        Cancel
      </button>
    </>
  )
}
