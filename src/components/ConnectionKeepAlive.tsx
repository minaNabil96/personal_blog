'use client'

import { useEffect } from 'react'
import { ping } from '@/lib/ping'

const INTERVAL_MS = 20_000

/**
 * Refreshes the connection while a tab is open, so the next navigation or save
 * does not land on a connection the network has already dropped. See
 * `src/lib/ping.ts` for why that matters.
 */
export function ConnectionKeepAlive() {
  useEffect(() => {
    let stopped = false

    const tick = () => {
      if (stopped) return
      if (document.visibilityState !== 'visible') return
      void ping()
    }

    const timer = setInterval(tick, INTERVAL_MS)
    document.addEventListener('visibilitychange', tick)

    return () => {
      stopped = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])

  return null
}
