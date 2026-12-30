import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { StepTimeoutError } from '../services/diagnostics'
import { Button } from './ui/Button'
import s from './StateViews.module.css'

export function Loading() {
  const { t } = useTranslation()
  return (
    <div className={s.center} role="status" aria-live="polite">
      <div className={s.spinner} aria-hidden="true" />
      <p className={s.muted}>{t('common.loading')}</p>
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  const { t } = useTranslation()
  const detail = error instanceof StepTimeoutError ? t('errors.timeout', { step: error.step }) : t('errors.generic')
  return (
    <div className={s.center} role="alert">
      <h2 className={s.title}>{t('errors.title')}</h2>
      <p className={s.muted}>{detail}</p>
      {onRetry && <Button onClick={onRetry}>{t('common.retry')}</Button>}
    </div>
  )
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className={s.center}>
      <h2 className={s.title}>{title}</h2>
      {body && <p className={s.muted}>{body}</p>}
      {action}
    </div>
  )
}
