'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const POLL_MS = 5 * 60 * 1000

/** The exact strings Next 16 throws when an action from an older build is called. */
const STALE_ACTION = /Server Action .*was not found|Failed to find Server Action/i

/**
 * Warns, without ever reloading on its own, when this tab is running an older
 * deployment than the server.
 *
 * Auto-reload was rejected on purpose: the editor holds unsaved text, and
 * discarding it silently is worse than asking.
 */
export function StaleBuildBanner() {
  const [stale, setStale] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const currentId = useRef<string | null>(null)

  const check = useCallback(async () => {
    try {
      const response = await fetch('/api/version', { cache: 'no-store' })
      if (!response.ok) return
      const { id } = (await response.json()) as { id?: string }
      if (!id) return

      if (currentId.current === null) {
        currentId.current = id
        return
      }
      if (id !== currentId.current) setStale(true)
    } catch {
      // Offline or the request was aborted: try again on the next tick.
    }
  }, [])

  useEffect(() => {
    // Deferred so the first sample does not schedule a state update during the
    // effect body; `check` only sets state when it detects a new deployment.
    const first = setTimeout(check, 0)
    const timer = setInterval(check, POLL_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') check()
    }
    const onError = (event: ErrorEvent) => {
      if (STALE_ACTION.test(event.message)) setStale(true)
    }
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason: unknown = event.reason
      const message =
        reason instanceof Error ? reason.message : typeof reason === 'string' ? reason : ''
      if (STALE_ACTION.test(message)) setStale(true)
    }

    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onRejection)

    return () => {
      clearTimeout(first)
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('error', onError)
      window.removeEventListener('unhandledrejection', onRejection)
    }
  }, [check])

  if (!stale || dismissed) return null

  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-0 z-50 flex flex-wrap items-center justify-center gap-3 border-t border-amber-500/40 bg-zinc-900/95 px-4 py-3 text-sm text-zinc-100 shadow-lg backdrop-blur"
    >
      <span>A new version of the site is live. Refresh to keep saving.</span>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="rounded bg-amber-500 px-3 py-1 font-medium text-zinc-950 hover:bg-amber-400"
      >
        Refresh
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="text-zinc-400 hover:text-zinc-200"
      >
        Later
      </button>
    </div>
  )
}
