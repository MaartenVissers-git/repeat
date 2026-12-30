import { describe, expect, it } from 'vitest'
import { cardsForPack } from '../cards'
import { CARD_KINDS, itemById } from '../pack'
import { buildQuestion, distractors, isCorrect, maskName, MASK } from '../questions'
import { seededRng } from '../random'
import { testPack } from './fixtures'

describe('maskName', () => {
  it('hides the name as a whole word, case-insensitively', () => {
    expect(maskName('Stad van de Keizer van Herentals.', 'Herentals')).toBe(`Stad van de Keizer van ${MASK}.`)
    expect(maskName('niet te verwarren met lille', 'Lille')).toBe(`niet te verwarren met ${MASK}`)
  })
  it('leaves longer names that contain it alone', () => {
    expect(maskName('Ligt naast Oud-Turnhout en Turnhoutse vaart', 'Turnhout')).toBe('Ligt naast Oud-Turnhout en Turnhoutse vaart')
  })
})

describe('distractors', () => {
  const pack = testPack()
  it('never contains the correct item and has no duplicates', () => {
    for (let seed = 0; seed < 50; seed++) {
      const d = distractors(pack, pack.items[2]!, seededRng(seed))
      expect(d).toHaveLength(3)
      expect(d.map((i) => i.id)).not.toContain('3')
      expect(new Set(d.map((i) => i.id)).size).toBe(3)
    }
  })
})

describe('buildQuestion', () => {
  const pack = testPack()
  const cards = cardsForPack(pack, CARD_KINDS)

  it('builds a valid question for every card', () => {
    for (const card of cards) {
      const q = buildQuestion(pack, card, seededRng(1))
      if (q.type === 'choice') {
        expect(q.options.map((o) => o.id)).toContain(q.correctId)
        expect(new Set(q.options.map((o) => o.id)).size).toBe(q.options.length)
        expect(isCorrect(q, q.correctId)).toBe(true)
      } else {
        expect(q.itemId).toBe(card.itemId)
        expect(isCorrect(q, card.itemId)).toBe(true)
      }
    }
  })

  it('masks the answer in fact questions', () => {
    const card = cards.find((c) => c.kind === 'fact' && c.itemId === '2')!
    const q = buildQuestion(pack, card, seededRng(1))
    expect(q.type === 'choice' && q.prompt.kind === 'fact' && q.prompt.text).toBe(`${MASK} is item nummer 2.`)
  })

  it('asks attributes with all known values as options', () => {
    const card = cards.find((c) => c.kind === 'attribute' && c.itemId === '1')!
    const q = buildQuestion(pack, card, seededRng(1))
    expect(q.type).toBe('choice')
    if (q.type !== 'choice') return
    expect(q.correctId).toBe(itemById(pack, '1').attributes.kleur)
    expect(q.options.map((o) => o.id).sort()).toEqual(['blauw', 'groen', 'rood'])
  })
})
