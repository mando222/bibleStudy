import { useEffect, useState } from 'react'
import type { UpdateInfo } from '@shared/types'

export interface UpdateControls {
  update: UpdateInfo | null
  onChecked: (info: UpdateInfo | null) => void
  onViewUpdate: () => void
}

export default function UpdateSettings({ update, onChecked, onViewUpdate }: UpdateControls): JSX.Element {
  const [on, setOn] = useState(true)
  const [checking, setChecking] = useState(false)
  const [result, setResult] = useState<string | null>(null)

  useEffect(() => {
    window.updates
      ?.getPrefs()
      .then((p) => setOn(p.checkOnLaunch))
      .catch(() => undefined)
  }, [])

  const toggle = async (next: boolean): Promise<void> => {
    setOn(next)
    setResult(null)
    await window.updates?.setPrefs({ checkOnLaunch: next }).catch(() => undefined)
  }

  const checkNow = async (): Promise<void> => {
    setChecking(true)
    setResult(null)
    try {
      if (!window.updates) {
        setResult('Update checks are unavailable in this window.')
        return
      }
      const info = await window.updates.check(true)
      onChecked(info)
      if (!info) setResult('You’re on the latest version.')
    } catch {
      setResult('Couldn’t check the latest release on GitHub. Try again later.')
    } finally {
      setChecking(false)
    }
  }

  return (
    <>
      <p className="text-sm text-muted">
        Nothing is downloaded or installed until you choose it. Checking asks GitHub for the latest release.
      </p>
      <label className="mt-3 flex items-center gap-2 text-sm cursor-pointer">
        <input
          type="checkbox"
          checked={on}
          onChange={(e) => void toggle(e.target.checked)}
          className="accent-accent"
        />
        Check once a day when the app opens
      </label>
      <button
        onClick={() => void checkNow()}
        disabled={checking}
        className="mt-3 px-3 py-1.5 rounded-md border border-line text-sm hover:bg-elevated disabled:opacity-50"
      >
        {checking ? 'Checking…' : 'Check now'}
      </button>
      <div role="status" className="text-sm text-accent">
        {result ? <p className="mt-3">{result}</p> : update && !checking && (
          <p className="mt-3">
            Version {update.latest} is available.{' '}
            <button onClick={onViewUpdate} className="underline">View update</button>
          </p>
        )}
      </div>
    </>
  )
}
