import { createEmptyCard, fsrs, Rating, State, type Card, type Grade as FsrsGrade } from 'ts-fsrs'

/**
 * Spaced repetition. All scheduling goes through this module, so the algorithm (FSRS via ts-fsrs)
 * can be tuned or replaced without touching the rest of the app.
 */

/** A card's memory state as stored (dates as ISO strings, so it serialises to JSON). */
export interface SrsState {
  due: string
  stability: number
  difficulty: number
  scheduled_days: number
  reps: number
  lapses: number
  learning_steps: number
  state: 0 | 1 | 2 | 3
  last_review?: string
}

export type Grade = 'again' | 'hard' | 'good' | 'easy'

const RATING: Record<Grade, FsrsGrade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
}

const scheduler = fsrs({ request_retention: 0.9, enable_fuzz: true })

/** Answers slower than this count as "hard": you knew it, but it took effort. */
export const SLOW_ANSWER_MS = 12_000

export function gradeFromAnswer(correct: boolean, elapsedMs: number): Grade {
  if (!correct) return 'again'
  return elapsedMs > SLOW_ANSWER_MS ? 'hard' : 'good'
}

function toCard(s: SrsState): Card {
  return {
    ...s,
    due: new Date(s.due),
    last_review: s.last_review ? new Date(s.last_review) : undefined,
    state: s.state as State,
    elapsed_days: 0,
  } as Card
}

function fromCard(c: Card): SrsState {
  return {
    due: c.due.toISOString(),
    stability: c.stability,
    difficulty: c.difficulty,
    scheduled_days: c.scheduled_days,
    reps: c.reps,
    lapses: c.lapses,
    learning_steps: c.learning_steps,
    state: c.state as SrsState['state'],
    ...(c.last_review ? { last_review: c.last_review.toISOString() } : {}),
  }
}

export function review(state: SrsState | undefined, grade: Grade, now: Date): SrsState {
  const card = state ? toCard(state) : createEmptyCard(now)
  return fromCard(scheduler.next(card, now, RATING[grade]).card)
}

export const isDue = (s: SrsState, now: Date) => new Date(s.due).getTime() <= now.getTime()

/** Known well enough to be in long-term review. */
export const isLearned = (s: SrsState | undefined) => s?.state === State.Review
