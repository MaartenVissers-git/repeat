import { useEffect } from 'react'
import { useLocation } from 'react-router'

/** A new screen starts at the top, like a native app. */
export function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    // Newer browsers return a promise here; an effect must return nothing.
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}
