import { useMemo } from 'react'
import { useNow } from '../../components/useNow'
import type { Pack } from '../../domain/pack'
import { itemCounts, itemLevels, newAllowedToday, packStats } from '../../domain/progress'
import { previewReviewSession } from '../../domain/session'
import { useProgressStore } from '../../store/progressStore'
import { useSettingsStore } from '../../store/settingsStore'
import { usePackCards } from './usePack'

/**
 * Everything the screens show about progress in one pack, from one place, so the home screen,
 * the topic screen and the session always agree.
 */
export function usePackProgress(pack: Pack) {
  const progress = useProgressStore((s) => s.progress)
  const newPerDay = useSettingsStore((s) => s.newPerDay)
  const sessionSize = useSettingsStore((s) => s.sessionSize)
  const cards = usePackCards(pack)
  const now = useNow()
  return useMemo(() => {
    const levels = itemLevels(cards, progress)
    const newAllowed = newAllowedToday(progress, newPerDay, now)
    return {
      cards,
      levels,
      items: itemCounts(levels),
      stats: packStats(cards, progress, now),
      next: previewReviewSession(cards, progress, now, { sessionSize, newAllowed }),
    }
  }, [cards, progress, newPerDay, sessionSize, now])
}
