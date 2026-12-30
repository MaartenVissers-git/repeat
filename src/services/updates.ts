import { registerSW } from 'virtual:pwa-register'
import { logError, logInfo } from './logger'

/**
 * App updates. A new version is downloaded in the background; it is switched on only when the
 * user is not in the middle of a session, so an update never interrupts learning.
 */
let busy = false
let pendingUpdate: (() => void) | null = null

export function setBusy(value: boolean) {
  busy = value
  if (!busy && pendingUpdate) {
    const apply = pendingUpdate
    pendingUpdate = null
    apply()
  }
}

const CHECK_EVERY_MS = 60 * 60 * 1000

export function startUpdates() {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return
  const updateSW = registerSW({
    onNeedRefresh() {
      logInfo('updates', 'new version available')
      const apply = () => void updateSW(true)
      if (busy) pendingUpdate = apply
      else apply()
    },
    onRegisteredSW(_url, registration) {
      // Phones keep a home-screen app open for days: look for a new version now and then.
      if (registration) setInterval(() => void registration.update().catch(() => {}), CHECK_EVERY_MS)
    },
    onRegisterError(e) {
      logError('updates', e)
    },
  })
}
