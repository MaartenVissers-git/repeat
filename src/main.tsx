import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import './i18n'
import { installGlobalErrorHandlers, logError } from './services/logger'
import { startUpdates } from './services/updates'
import './theme/global.css'

installGlobalErrorHandlers()
startUpdates()

// Ask the browser to keep this app's data (iOS can otherwise clear it after weeks without use).
navigator.storage?.persist?.().catch((e: unknown) => logError('storage.persist', e))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
