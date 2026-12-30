import { describe, expect, it } from 'vitest'
import { cardsForPack } from '../../domain/cards'
import { CARD_KINDS, packSchema } from '../../domain/pack'
import { buildQuestion } from '../../domain/questions'
import { seededRng } from '../../domain/random'
import raw from '../packs/gemeentes-antwerpen.json'

describe('pack: gemeentes-antwerpen', () => {
  const pack = packSchema.parse(raw)

  it('has all 67 gemeenten of the province (2025) in three arrondissementen', () => {
    expect(pack.items).toHaveLength(67)
    const per = Object.groupBy(pack.items, (i) => i.attributes.arrondissement ?? '?')
    expect(per.Antwerpen).toHaveLength(28)
    expect(per.Mechelen).toHaveLength(12)
    expect(per.Turnhout).toHaveLength(27)
  })

  it('reflects the 2025 fusions', () => {
    const names = pack.items.map((i) => i.name)
    expect(names).not.toContain('Borsbeek')
    expect(names).not.toContain('Zwijndrecht')
    expect(pack.items.find((i) => i.name === 'Antwerpen')!.parts).toContain('Borsbeek')
  })

  it('builds a question for every card', () => {
    for (const card of cardsForPack(pack, CARD_KINDS)) expect(() => buildQuestion(pack, card, seededRng(1))).not.toThrow()
  })
})
