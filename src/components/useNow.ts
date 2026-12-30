import { useEffect, useState } from 'react'

/**
 * The current time, refreshed when the app comes back to the foreground. A home-screen app can stay
 * open for days; "today" and what is due must follow the clock, not the moment the screen was opened.
 */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') setNow(new Date())
    }
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  return now
}
