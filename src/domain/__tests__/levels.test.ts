import { describe, expect, it } from 'vitest'
import { cardsForPack } from '../cards'
import { CARD_KINDS } from '../pack'
import { emptyProgress, itemCounts, itemLevels, newAllowedToday, recordAnswer, type Progress } from '../progress'
import { previewReviewSession, summarize } from '../session'
import type { SrsState } from '../srs'
import { testPack } from './fixtures'

const pack = testPack()
const cards = cardsForPack(pack, CARD_KINDS)
const now = new Date('2026-12-30T10:00:00')

const state = (s: SrsState['state'], due: string): SrsState => ({
  due,
  stability: 10,
  difficulty: 5,
  scheduled_days: 3,
  reps: 2,
  lapses: 0,
  learning_steps: 0,
  state: s,
})
const withCards = (entries: [string, SrsState][]): Progress => ({ ...emptyProgress(), cards: Object.fromEntries(entries) })
const id = (kind: string, item: string) => cards.find((c) => c.kind === kind && c.itemId === item)!.id

describe('itemLevels', () => {
  it('marks an item known once everything met about it is learned, even if other kinds are still new', () => {
    // Regression: an item used to count as known only when every kind was learned, so the map never turned green.
    const p = withCards([[id('mapToName', '1'), state(2, '2027-01-05T00:00:00Z')]])
    expect(itemLevels(cards, p).get('1')).toBe(2)
  })

  it('keeps an item "being learned" while one of its met cards is still in learning', () => {
    const p = withCards([
      [id('mapToName', '1'), state(2, '2027-01-05T00:00:00Z')],
      [id('nameToMap', '1'), state(1, '2026-12-30T10:05:00Z')],
    ])
    expect(itemLevels(cards, p).get('1')).toBe(1)
  })

  it('counts items per level so numbers match the map colours', () => {
    const p = withCards([
      [id('mapToName', '1'), state(2, '2027-01-05T00:00:00Z')],
      [id('mapToName', '2'), state(1, '2026-12-30T10:05:00Z')],
    ])
    expect(itemCounts(itemLevels(cards, p))).toEqual({ known: 1, learning: 1, fresh: 4 })
  })
})

describe('previewReviewSession and newAllowedToday', () => {
  it('previews due and new cards with the same limits as the real session', () => {
    const p = withCards([[id('mapToName', '1'), state(2, '2026-12-29T00:00:00Z')]])
    expect(previewReviewSession(cards, p, now, { sessionSize: 10, newAllowed: 4 })).toEqual({ due: 1, fresh: 4 })
    expect(previewReviewSession(cards, p, now, { sessionSize: 3, newAllowed: 4 })).toEqual({ due: 1, fresh: 2 })
  })

  it('subtracts new cards already seen today, never below zero', () => {
    let p = emptyProgress()
    for (const c of cards.slice(0, 3)) p = recordAnswer(p, c.id, state(1, now.toISOString()), true, now)
    expect(newAllowedToday(p, 10, now)).toBe(7)
    expect(newAllowedToday(p, 2, now)).toBe(0)
  })
})

describe('summarize', () => {
  it('scores first tries only, so count and percentage agree', () => {
    const [a, b] = [cards[0]!, cards[1]!]
    const s = summarize([
      { card: a, correct: false },
      { card: b, correct: true },
      { card: a, correct: true }, // the retry
    ])
    expect(s).toEqual({ asked: 2, correct: 1, score: 0.5, missedItems: [a.itemId] })
  })
  it('handles an empty session', () => {
    expect(summarize([])).toEqual({ asked: 0, correct: 0, score: 0, missedItems: [] })
  })
})
