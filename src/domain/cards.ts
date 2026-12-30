import { askableParts, CARD_KINDS, kindAppliesTo, normalize, type CardKind, type Pack } from './pack'

/**
 * A card is one thing to remember about one item, e.g. "where is Mol on the map".
 * Its id is stable across pack updates as long as the item id and part name stay the same,
 * because progress is stored per card id.
 */
export interface CardRef {
  id: string
  packId: string
  kind: CardKind
  itemId: string
  /** For `attribute` cards: which attribute. */
  attribute?: string
  /** For `part` cards: the part (deelgemeente) asked about. */
  part?: string
}

const slug = (s: string) =>
  normalize(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export function cardId(packId: string, kind: CardKind, itemId: string, extra?: string): string {
  return [packId, kind, itemId, ...(extra ? [slug(extra)] : [])].join('/')
}

/**
 * When a kind is first introduced, relative to the item's place in the learning order.
 * Recognising an item comes first; details follow a little later, so a new session is a mix.
 */
const KIND_DELAY: Record<CardKind, number> = {
  mapToName: 0,
  nameToMap: 2,
  attribute: 5,
  fact: 10,
  part: 15,
}

/** All cards of a pack for the enabled kinds, in the order new cards should be introduced. */
export function cardsForPack(pack: Pack, enabledKinds: readonly CardKind[]): CardRef[] {
  const kinds = CARD_KINDS.filter((k) => pack.cardKinds.includes(k) && enabledKinds.includes(k))
  const ranked: { card: CardRef; rank: number; tie: number }[] = []
  pack.items.forEach((item, index) => {
    for (const kind of kinds) {
      if (!kindAppliesTo(pack, kind, item)) continue
      const base = index + KIND_DELAY[kind]
      const tie = CARD_KINDS.indexOf(kind)
      if (kind === 'attribute') {
        for (const attr of pack.attributes) {
          if (item.attributes[attr.key] === undefined) continue
          ranked.push({
            card: { id: cardId(pack.id, kind, item.id, attr.key), packId: pack.id, kind, itemId: item.id, attribute: attr.key },
            rank: base,
            tie,
          })
        }
      } else if (kind === 'part') {
        askableParts(item).forEach((part, i) => {
          ranked.push({
            card: { id: cardId(pack.id, kind, item.id, part), packId: pack.id, kind, itemId: item.id, part },
            rank: base + i * 3,
            tie,
          })
        })
      } else {
        ranked.push({ card: { id: cardId(pack.id, kind, item.id), packId: pack.id, kind, itemId: item.id }, rank: base, tie })
      }
    }
  })
  return ranked
    .map((r, i) => ({ ...r, i }))
    .sort((a, b) => a.rank - b.rank || a.tie - b.tie || a.i - b.i)
    .map((r) => r.card)
}
