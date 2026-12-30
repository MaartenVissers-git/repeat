import { create } from 'zustand'
import { progressRepository } from '../data/progressRepository'
import { emptyProgress, recordAnswer, recordIntroduced, recordSessionDone, type Progress } from '../domain/progress'
import { review, type Grade } from '../domain/srs'

interface ProgressStore {
  progress: Progress
  answer(cardId: string, grade: Grade, correct: boolean): void
  introduce(packId: string, itemId: string): void
  finishSession(): void
  replace(progress: Progress): void
  reset(): void
}

/** Learning progress in memory; every change is written to the repository right away. */
export const useProgressStore = create<ProgressStore>((set, get) => {
  const commit = (progress: Progress) => {
    progressRepository.save(progress)
    set({ progress })
  }
  return {
    progress: progressRepository.load(),
    answer(cardId, grade, correct) {
      const now = new Date()
      const { progress } = get()
      commit(recordAnswer(progress, cardId, review(progress.cards[cardId], grade, now), correct, now))
    },
    introduce: (packId, itemId) => commit(recordIntroduced(get().progress, packId, itemId)),
    finishSession: () => commit(recordSessionDone(get().progress, new Date())),
    replace: (progress) => commit(progress),
    reset: () => commit(emptyProgress()),
  }
})
