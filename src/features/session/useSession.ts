import { useEffect, useMemo, useRef, useState } from 'react'
import type { CardRef } from '../../domain/cards'
import type { Pack } from '../../domain/pack'
import { today } from '../../domain/progress'
import { buildQuestion, isCorrect, type Question } from '../../domain/questions'
import { insertRetry, planPractice, planReviewSession, type Step } from '../../domain/session'
import { gradeFromAnswer } from '../../domain/srs'
import { setBusy } from '../../services/updates'
import { useProgressStore } from '../../store/progressStore'
import { useSettingsStore } from '../../store/settingsStore'

export type SessionMode = 'review' | 'mapQuiz' | 'quiz'

export const PRACTICE_SIZE = 10
/** Extra new cards when the user asks for more after the daily limit. */
export const EXTRA_NEW = 5

export interface Answer {
  id: string | null
  correct: boolean
}

export interface SessionResult {
  card: CardRef
  correct: boolean
}

function plan(mode: SessionMode, pack: Pack, cards: CardRef[], extra: boolean): Step[] {
  const progress = useProgressStore.getState().progress
  const { newPerDay, sessionSize } = useSettingsStore.getState()
  const now = new Date()
  switch (mode) {
    case 'review': {
      const newAllowed = extra ? EXTRA_NEW : Math.max(0, newPerDay - today(progress, now).newCards)
      return planReviewSession(cards, progress, now, { sessionSize, newAllowed })
    }
    case 'mapQuiz':
      return planPractice(cards, ['nameToMap'], PRACTICE_SIZE, Math.random)
    case 'quiz':
      return planPractice(
        cards,
        pack.cardKinds.filter((k) => k !== 'nameToMap'),
        PRACTICE_SIZE,
        Math.random,
      )
  }
}

/** Drives one session: the steps, the current question, answers and the end. */
export function useSession(mode: SessionMode, pack: Pack, cards: CardRef[], extra: boolean) {
  const answerCard = useProgressStore((st) => st.answer)
  const introduce = useProgressStore((st) => st.introduce)
  const finishSession = useProgressStore((st) => st.finishSession)
  // Planned once: answering changes progress, but must not reshuffle the session underway.
  const [steps, setSteps] = useState<Step[]>(() => plan(mode, pack, cards, extra))
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [results, setResults] = useState<SessionResult[]>([])
  const shownAt = useRef(0)

  const step: Step | undefined = steps[index]
  const done = steps.length > 0 && index >= steps.length
  const question: Question | null = useMemo(
    () => (step?.type === 'question' ? buildQuestion(pack, step.card, Math.random) : null),
    // Each step is its own object, so a retry of the same card gets a fresh question.
    [step, pack],
  )

  useEffect(() => {
    shownAt.current = performance.now()
  }, [index])

  // While a session is running, an app update waits.
  useEffect(() => {
    setBusy(!done && steps.length > 0)
    return () => setBusy(false)
  }, [done, steps.length])

  const finishedRef = useRef(false)
  useEffect(() => {
    if (done && !finishedRef.current) {
      finishedRef.current = true
      finishSession()
    }
  }, [done, finishSession])

  function submit(answerId: string | null, isRight?: boolean) {
    if (!question || answer) return
    const correct = isRight ?? (answerId !== null && isCorrect(question, answerId))
    setAnswer({ id: answerId, correct })
    setResults((r) => [...r, { card: question.card, correct }])
    if (mode === 'review') {
      answerCard(question.card.id, gradeFromAnswer(correct, performance.now() - shownAt.current), correct)
      if (!correct) setSteps((s) => insertRetry(s, index, question.card))
    }
  }

  function next() {
    if (step?.type === 'intro') introduce(pack.id, step.itemId)
    setAnswer(null)
    setIndex((i) => i + 1)
  }

  const questionCount = steps.filter((s) => s.type === 'question').length
  const answeredCount = results.length

  return { steps, step, index, question, answer, results, done, submit, next, questionCount, answeredCount }
}
