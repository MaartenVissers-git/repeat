import { describe, expect, it } from 'vitest'
import { cardsForPack } from '../cards'
import { CARD_KINDS } from '../pack'
import { emptyProgress, recordAnswer, recordIntroduced, recordSessionDone, streak, packStats } from '../progress'
import { seededRng } from '../random'
import { insertRetry, planPractice, planReviewSession, MAX_RETRIES_PER_CARD } from '../session'
import { gradeFromAnswer, review, SLOW_ANSWER_MS } from '../srs'
import { testPack } from './fixtures'

const pack = testPack()
const cards = cardsForPack(pack, CARD_KINDS)
const now = new Date('2026-12-30T10:00:00')

describe('planReviewSession', () => {
  it('starts a fresh user with new cards, each new item introduced before its first question', () => {
    const steps = planReviewSession(cards, emptyProgress(), now, { sessionSize: 10, newAllowed: 5 })
    expect(steps.filter((s) => s.type === 'question')).toHaveLength(5)
    for (const [i, s] of steps.entries()) {
      if (s.type !== 'question') continue
      const intro = steps.findIndex((x) => x.type === 'intro' && x.itemId === s.card.itemId)
      expect(intro).toBeGreaterThanOrEqual(0)
      expect(intro).toBeLessThan(i)
    }
  })

  it('does not introduce items twice', () => {
    let progress = recordIntroduced(emptyProgress(), pack.id, '1')
    progress = recordIntroduced(progress, pack.id, '1')
    expect(progress.introduced[pack.id]).toEqual(['1'])
    const steps = planReviewSession(cards, progress, now, { sessionSize: 10, newAllowed: 3 })
    expect(steps.some((s) => s.type === 'intro' && s.itemId === '1')).toBe(false)
  })

  it('puts due cards first and respects the session size', () => {
    let progress = emptyProgress()
    const past = new Date('2026-12-01T10:00:00')
    for (const c of cards.slice(0, 12)) progress = recordAnswer(progress, c.id, review(undefined, 'good', past), true, past)
    for (const c of cards.slice(0, 12)) progress = recordIntroduced(progress, pack.id, c.itemId)
    const steps = planReviewSession(cards, progress, now, { sessionSize: 8, newAllowed: 10 })
    expect(steps).toHaveLength(8)
    expect(steps.every((s) => s.type === 'question' && progress.cards[s.card.id])).toBe(true)
  })

  it('is empty when nothing is due and no new cards are allowed', () => {
    expect(planReviewSession(cards, emptyProgress(), now, { sessionSize: 10, newAllowed: 0 })).toEqual([])
  })
})

describe('insertRetry', () => {
  it('re-asks a missed card a few steps later, but not endlessly', () => {
    const steps = planPractice(cards, ['mapToName'], 6, seededRng(3))
    const card = (steps[0] as { card: (typeof cards)[number] }).card
    let s = insertRetry(steps, 0, card)
    expect(s).toHaveLength(steps.length + 1)
    expect(s[4]).toMatchObject({ type: 'question', retry: true, card })
    for (let i = 0; i < 5; i++) s = insertRetry(s, 0, card)
    expect(s.filter((x) => x.type === 'question' && x.retry)).toHaveLength(MAX_RETRIES_PER_CARD)
  })
})

describe('planPractice', () => {
  it('asks each item at most once', () => {
    const steps = planPractice(cards, ['mapToName', 'fact'], 20, seededRng(9))
    const items = steps.map((s) => (s.type === 'question' ? s.card.itemId : ''))
    expect(new Set(items).size).toBe(items.length)
    expect(items).toHaveLength(6)
  })
})

describe('srs', () => {
  it('grades wrong as again and slow as hard', () => {
    expect(gradeFromAnswer(false, 100)).toBe('again')
    expect(gradeFromAnswer(true, SLOW_ANSWER_MS + 1)).toBe('hard')
    expect(gradeFromAnswer(true, 2000)).toBe('good')
  })

  it('schedules a card further out after repeated good answers', () => {
    let s = review(undefined, 'good', now)
    const first = new Date(s.due).getTime()
    let t = new Date(first)
    for (let i = 0; i < 3; i++) {
      s = review(s, 'good', t)
      t = new Date(s.due)
    }
    expect(new Date(s.due).getTime() - now.getTime()).toBeGreaterThan(2 * 24 * 3600_000)
    expect(s.state).toBe(2)
  })
})

describe('progress', () => {
  it('counts a streak of finished-session days, keeping yesterday alive today', () => {
    let p = emptyProgress()
    for (const d of ['2026-12-27', '2026-12-28', '2026-12-29']) p = recordSessionDone(p, new Date(`${d}T12:00:00`))
    expect(streak(p, now)).toBe(3)
    p = recordSessionDone(p, now)
    expect(streak(p, now)).toBe(4)
    expect(streak(p, new Date('2027-01-02T09:00:00'))).toBe(0)
  })

  it('reports stats per pack', () => {
    const p = recordAnswer(emptyProgress(), cards[0]!.id, review(undefined, 'good', now), true, now)
    const stats = packStats(cards, p, now)
    expect(stats).toMatchObject({ total: cards.length, unseen: cards.length - 1, learning: 1, learned: 0 })
    expect(p.days['2026-12-30']).toMatchObject({ answers: 1, correct: 1, newCards: 1 })
  })
})
