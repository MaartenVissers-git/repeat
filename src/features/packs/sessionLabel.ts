import type { TFunction } from 'i18next'

/** "Herhalen · 12", "Herhalen · 12 + 3 nieuwe", "Leer 10 nieuwe", or null when there is nothing to do today. */
export function sessionLabel(t: TFunction, next: { due: number; fresh: number }): string | null {
  if (next.due > 0 && next.fresh > 0) return t('topic.reviewAndNew', { count: next.due, fresh: next.fresh })
  if (next.due > 0) return t('topic.review', { count: next.due })
  if (next.fresh > 0) return t('topic.learnNew', { count: next.fresh })
  return null
}
