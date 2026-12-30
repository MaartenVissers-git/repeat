import { z } from 'zod'
import type { CardRef } from './cards'
import { isDue, isLearned, type SrsState } from './srs'

/** Everything the user has learned. Versioned: bump `schemaVersion` and add a migration when the shape changes. */
export const PROGRESS_SCHEMA_VERSION = 1

const srsStateSchema = z.object({
  due: z.string(),
  stability: z.number(),
  difficulty: z.number(),
  scheduled_days: z.number(),
  reps: z.number(),
  lapses: z.number(),
  learning_steps: z.number(),
  state: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  last_review: z.string().optional(),
})

const dayStatsSchema = z.object({
  answers: z.number().default(0),
  correct: z.number().default(0),
  newCards: z.number().default(0),
  sessions: z.number().default(0),
})

export const progressSchema = z.object({
  schemaVersion: z.literal(PROGRESS_SCHEMA_VERSION),
  cards: z.record(z.string(), srsStateSchema).default({}),
  /** Items whose introduction card was shown, per pack. */
  introduced: z.record(z.string(), z.array(z.string())).default({}),
  /** Per local day (YYYY-MM-DD). */
  days: z.record(z.string(), dayStatsSchema).default({}),
})

export type Progress = z.infer<typeof progressSchema>
export type DayStats = z.infer<typeof dayStatsSchema>

export const emptyProgress = (): Progress => ({ schemaVersion: PROGRESS_SCHEMA_VERSION, cards: {}, introduced: {}, days: {} })

/** Local calendar day, so a streak follows the user's own midnight. */
export function dayKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const emptyDay = (): DayStats => ({ answers: 0, correct: 0, newCards: 0, sessions: 0 })

export function today(progress: Progress, now: Date): DayStats {
  return progress.days[dayKey(now)] ?? emptyDay()
}

function updateDay(progress: Progress, now: Date, fn: (d: DayStats) => DayStats): Progress {
  const key = dayKey(now)
  return { ...progress, days: { ...progress.days, [key]: fn(progress.days[key] ?? emptyDay()) } }
}

export function recordAnswer(progress: Progress, cardId: string, next: SrsState, correct: boolean, now: Date): Progress {
  const wasNew = !progress.cards[cardId]
  const withCard = { ...progress, cards: { ...progress.cards, [cardId]: next } }
  return updateDay(withCard, now, (d) => ({
    ...d,
    answers: d.answers + 1,
    correct: d.correct + (correct ? 1 : 0),
    newCards: d.newCards + (wasNew ? 1 : 0),
  }))
}

export function recordIntroduced(progress: Progress, packId: string, itemId: string): Progress {
  const list = progress.introduced[packId] ?? []
  if (list.includes(itemId)) return progress
  return { ...progress, introduced: { ...progress.introduced, [packId]: [...list, itemId] } }
}

export function recordSessionDone(progress: Progress, now: Date): Progress {
  return updateDay(progress, now, (d) => ({ ...d, sessions: d.sessions + 1 }))
}

/**
 * Days in a row with at least one finished session. Today still counts as "in progress":
 * a streak that ended yesterday is kept until today is over.
 */
export function streak(progress: Progress, now: Date): number {
  const done = (d: Date) => (progress.days[dayKey(d)]?.sessions ?? 0) > 0
  const cursor = new Date(now)
  if (!done(cursor)) cursor.setDate(cursor.getDate() - 1)
  let count = 0
  while (done(cursor)) {
    count++
    cursor.setDate(cursor.getDate() - 1)
  }
  return count
}

export interface PackStats {
  total: number
  learned: number
  learning: number
  unseen: number
  due: number
}

export function packStats(cards: readonly CardRef[], progress: Progress, now: Date): PackStats {
  const stats: PackStats = { total: cards.length, learned: 0, learning: 0, unseen: 0, due: 0 }
  for (const c of cards) {
    const s = progress.cards[c.id]
    if (!s) stats.unseen++
    else {
      if (isLearned(s)) stats.learned++
      else stats.learning++
      if (isDue(s, now)) stats.due++
    }
  }
  return stats
}

/** 0 = not started, 1 = being learned, 2 = all its cards learned. Used to colour the map. */
export type ItemLevel = 0 | 1 | 2

export function itemLevels(cards: readonly CardRef[], progress: Progress): Map<string, ItemLevel> {
  const byItem = new Map<string, { seen: number; learned: number; total: number }>()
  for (const c of cards) {
    const e = byItem.get(c.itemId) ?? { seen: 0, learned: 0, total: 0 }
    const s = progress.cards[c.id]
    e.total++
    if (s) e.seen++
    if (isLearned(s)) e.learned++
    byItem.set(c.itemId, e)
  }
  const levels = new Map<string, ItemLevel>()
  for (const [id, e] of byItem) levels.set(id, e.learned === e.total ? 2 : e.seen > 0 ? 1 : 0)
  return levels
}
