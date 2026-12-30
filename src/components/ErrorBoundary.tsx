import { Component, type ReactNode } from 'react'
import i18n from '../i18n'
import { logError } from '../services/logger'
import s from './StateViews.module.css'

/** Last line of defence: a friendly screen instead of a blank page, and the error in the log. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    logError('ErrorBoundary', error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className={s.center} role="alert">
        <h2 className={s.title}>{i18n.t('errors.title')}</h2>
        <p className={s.muted}>{i18n.t('errors.crash')}</p>
        <button
          type="button"
          onClick={() => location.reload()}
          style={{ minHeight: 48, padding: '0 24px', borderRadius: 14, border: '1px solid var(--line)', background: 'var(--surface)' }}
        >
          {i18n.t('errors.reload')}
        </button>
      </div>
    )
  }
}
