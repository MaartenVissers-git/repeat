/** The one place that reads build-time environment values. See .env.example. */
export const env = {
  mode: import.meta.env.MODE,
  isDev: import.meta.env.DEV,
  appVersion: __APP_VERSION__,
  buildTime: __BUILD_TIME__,
} as const

/** Feature flags: small switches for things that are not ready for everyone. */
export const flags = {
  /** Show the "debug" section in settings. */
  debugTools: import.meta.env.DEV || import.meta.env.VITE_DEBUG_TOOLS === 'true',
} as const
