import { describe, expect, it } from 'vitest'
import { cardsForPack } from '../cards'
import { CARD_KINDS } from '../pack'
import { testPack } from './fixtures'

describe('cardsForPack', () => {
  const pack = testPack()

  it('makes one card per item per kind, and one per askable part', () => {
    const cards = cardsForPack(pack, CARD_KINDS)
    // 6 items x (mapToName, nameToMap, attribute, fact) + 2 parts of Aa ("Aa" itself is skipped)
    expect(cards).toHaveLength(6 * 4 + 2)
    expect(cards.filter((c) => c.kind === 'part').map((c) => c.part)).toEqual(['Aa-Noord', 'Aa-Zuid'])
  })

  it('only includes enabled kinds', () => {
    const cards = cardsForPack(pack, ['mapToName'])
    expect(new Set(cards.map((c) => c.kind))).toEqual(new Set(['mapToName']))
  })

  it('has stable, unique ids', () => {
    const cards = cardsForPack(pack, CARD_KINDS)
    expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length)
    expect(cards[0]!.id).toBe('test-pack/mapToName/1')
    expect(cards.find((c) => c.part === 'Aa-Noord')!.id).toBe('test-pack/part/1/aa-noord')
  })

  it('introduces recognising an item before its details', () => {
    const cards = cardsForPack(pack, CARD_KINDS)
    const first = cards.findIndex((c) => c.itemId === '1')
    expect(cards[first]!.kind).toBe('mapToName')
    const firstFact = cards.findIndex((c) => c.kind === 'fact')
    expect(firstFact).toBeGreaterThan(cards.findIndex((c) => c.kind === 'mapToName' && c.itemId === '6'))
  })
})
