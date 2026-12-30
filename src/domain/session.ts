import type { CardRef } from './cards'
import type { CardKind } from './pack'
import type { Progress } from './progress'
import { sample, type Rng } from './random'
import { isDue } from './srs'

/** One screen in a session: meet a new item, or answer a question about a card. */
export type Step = { type: 'intro'; itemId: string } | { type: 'question'; card: CardRef; retry?: boolean }

export interface ReviewPlanOptions {
  sessionSize: number
  /** New cards still allowed today. */
  newAllowed: number
}

/** Questions after an intro before the item is asked, so it is not just read back. */
export const INTRO_GAP = 2

/**
 * A review session: overdue cards first (oldest first), then new cards in learning order.
 * New items get an introduction step, and their first question follows a little later.
 */
export function planReviewSession(cards: readonly CardRef[], progress: Progress, now: Date, opts: ReviewPlanOptions): Step[] {
  const { due, fresh } = pickReviewCards(cards, progress, now, opts)
  const introduced = new Set(progress.introduced[cards[0]?.packId ?? ''] ?? [])
  return withIntros([...due, ...fresh], introduced)
}

/** What the next review session would hold, without building it: for buttons like "Herhalen · 12". */
export function previewReviewSession(cards: readonly CardRef[], progress: Progress, now: Date, opts: ReviewPlanOptions) {
  const { due, fresh } = pickReviewCards(cards, progress, now, opts)
  return { due: due.length, fresh: fresh.length }
}

function pickReviewCards(cards: readonly CardRef[], progress: Progress, now: Date, opts: ReviewPlanOptions) {
  const due = cards
    .filter((c) => {
      const s = progress.cards[c.id]
      return s && isDue(s, now)
    })
    .sort((a, b) => progress.cards[a.id]!.due.localeCompare(progress.cards[b.id]!.due))
    .slice(0, opts.sessionSize)
  const room = Math.max(0, Math.min(opts.newAllowed, opts.sessionSize - due.length))
  const fresh = cards.filter((c) => !progress.cards[c.id]).slice(0, room)
  return { due, fresh }
}

function withIntros(cards: readonly CardRef[], alreadyIntroduced: ReadonlySet<string>): Step[] {
  const introduced = new Set(alreadyIntroduced)
  const out: Step[] = []
  let waiting: { card: CardRef; wait: number }[] = []
  const push = (step: Step) => {
    out.push(step)
    for (const w of waiting) w.wait--
    const ready = waiting.filter((w) => w.wait <= 0)
    waiting = waiting.filter((w) => w.wait > 0)
    for (const r of ready) push({ type: 'question', card: r.card })
  }
  for (const card of cards) {
    if (!introduced.has(card.itemId)) {
      introduced.add(card.itemId)
      push({ type: 'intro', itemId: card.itemId })
      waiting.push({ card, wait: INTRO_GAP + 1 })
    } else push({ type: 'question', card })
  }
  for (const w of waiting) out.push({ type: 'question', card: w.card })
  return out
}

/** A practice round: random cards of the given kinds, no scheduling, no intros. */
export function planPractice(cards: readonly CardRef[], kinds: readonly CardKind[], size: number, rng: Rng): Step[] {
  const pool = cards.filter((c) => kinds.includes(c.kind))
  // One card per item where possible, so a round covers more of the pack.
  const perItem = new Map<string, CardRef[]>()
  for (const c of pool) perItem.set(c.itemId, [...(perItem.get(c.itemId) ?? []), c])
  const items = sample([...perItem.keys()], size, rng)
  return items.map((id) => {
    const options = perItem.get(id)!
    return { type: 'question', card: options[Math.floor(rng() * options.length)]! }
  })
}

/** A wrong answer comes back later in the same session, a limited number of times. */
export const RETRY_GAP = 3
export const MAX_RETRIES_PER_CARD = 2

export function insertRetry(steps: readonly Step[], currentIndex: number, card: CardRef): Step[] {
  const retries = steps.filter((s) => s.type === 'question' && s.retry && s.card.id === card.id).length
  if (retries >= MAX_RETRIES_PER_CARD) return [...steps]
  const at = Math.min(steps.length, currentIndex + 1 + RETRY_GAP)
  return [...steps.slice(0, at), { type: 'question', card, retry: true }, ...steps.slice(at)]
}

export interface SessionSummary {
  /** Cards asked, each counted once. */
  asked: number
  /** Right the first time. */
  correct: number
  score: number
  /** Items with at least one wrong answer, in the order they were missed. */
  missedItems: string[]
}

/** Scores a session on first tries only: a retry that went right doesn't hide the first miss. */
export function summarize(results: readonly { card: CardRef; correct: boolean }[]): SessionSummary {
  const firstTry = new Map<string, boolean>()
  for (const r of results) if (!firstTry.has(r.card.id)) firstTry.set(r.card.id, r.correct)
  const correct = [...firstTry.values()].filter(Boolean).length
  const missedItems = [...new Set(results.filter((r) => !r.correct).map((r) => r.card.itemId))]
  return { asked: firstTry.size, correct, score: firstTry.size ? correct / firstTry.size : 0, missedItems }
}
