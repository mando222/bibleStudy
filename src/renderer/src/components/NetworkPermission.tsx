import { useEffect, useRef, useState } from 'react'

const PAUSE = 2000
const TRIES = 60

/**
 * Shown while macOS may be keeping the app off the local network. macOS asks the reader itself, the
 * first time the app tries, but never tells the app the answer, so this keeps trying for two minutes.
 */
export default function NetworkPermission({ retry }: { retry: () => Promise<void> }): JSX.Element {
  const [waiting, setWaiting] = useState(true)
  const latest = useRef(retry)
  latest.current = retry

  useEffect(() => {
    if (!waiting) return
    let timer: ReturnType<typeof setTimeout>
    let closed = false
    const next = (left: number): void => {
      if (!left) return setWaiting(false)
      timer = setTimeout(() => void latest.current().finally(() => { if (!closed) next(left - 1) }), PAUSE)
    }
    next(TRIES)
    return () => {
      closed = true
      clearTimeout(timer)
    }
  }, [waiting])

  return (
    <div role="status" className="text-xs leading-relaxed text-muted">
      <p className="font-medium text-ink">
        {waiting ? 'Waiting for permission to use your network…' : 'Still can’t reach the server.'}
      </p>
      <p className="mt-1">
        If macOS asks to let Open Bible Study find devices on your network, choose Allow. If it doesn’t ask, open
        System Settings → Privacy &amp; Security → Local Network and turn on Open Bible Study.
        {waiting && ' The app then connects by itself.'}
      </p>
      <p className="mt-1">Already on? Check that the server is running and that the address is right.</p>
      <p className="mt-2 flex gap-3">
        <button type="button" className="text-accent hover:underline"
          onClick={() => void window.ai.openNetworkSettings()}>Open System Settings</button>
        {!waiting && <button type="button" className="text-accent hover:underline"
          onClick={() => { setWaiting(true); void retry() }}>Try again</button>}
      </p>
    </div>
  )
}
