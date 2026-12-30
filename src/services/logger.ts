import appConfig from '../config/app.json'

/**
 * A small error log on the device, capped in size. "Kopieer debug-info" in Instellingen puts it on
 * the clipboard, so a problem can be pasted straight into a chat or issue.
 */
export interface LogEntry {
  at: string
  level: 'error' | 'info'
  where: string
  message: string
}

const KEY = `${appConfig.storagePrefix}.log`
const MAX_ENTRIES = 100

function read(): LogEntry[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as LogEntry[]
  } catch {
    return []
  }
}

function write(entry: LogEntry) {
  try {
    const entries = [...read(), entry].slice(-MAX_ENTRIES)
    localStorage.setItem(KEY, JSON.stringify(entries))
  } catch {
    // Storage full or unavailable: logging must never break the app.
  }
}

const describe = (e: unknown) => (e instanceof Error ? `${e.name}: ${e.message}` : String(e))

export function logError(where: string, error: unknown) {
  console.error(`[${where}]`, error)
  write({ at: new Date().toISOString(), level: 'error', where, message: describe(error) })
}

export function logInfo(where: string, message: string) {
  write({ at: new Date().toISOString(), level: 'info', where, message })
}

export const readLog = read

export function installGlobalErrorHandlers() {
  window.addEventListener('error', (e) => logError('window', e.error ?? e.message))
  window.addEventListener('unhandledrejection', (e) => logError('promise', e.reason))
}
