import type { CardRef } from './cards'
import { itemById, normalize, type Pack, type PackItem } from './pack'
import { sample, shuffle, type Rng } from './random'

export interface ChoiceOption {
  id: string
  label: string
}

/** What the question shows. The UI turns this into words through i18n. */
export type Prompt =
  | { kind: 'highlight'; itemId: string }
  | { kind: 'attribute'; itemId: string; itemName: string; attribute: string; attributeLabel: string }
  | { kind: 'fact'; text: string }
  | { kind: 'part'; part: string; partsLabel: string }

export type Question =
  | { type: 'choice'; card: CardRef; prompt: Prompt; options: ChoiceOption[]; correctId: string; answerItemId: string }
  | { type: 'mapTap'; card: CardRef; itemId: string; itemName: string }

export const OPTION_COUNT = 4
export const MASK = '…'

/** Hides the item's own name in a fact, so the fact doesn't give the answer away. */
export function maskName(text: string, name: string): string {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return text.replace(new RegExp(`(?<![\\p{L}-])${escaped}(?![\\p{L}-])`, 'giu'), MASK)
}

const distance = (a?: [number, number], b?: [number, number]) => (a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : Number.POSITIVE_INFINITY)

/**
 * Wrong options for "which item?" questions. Mostly nearby items (on the map), which is where the
 * real confusion is, plus one from anywhere so it never becomes a pure neighbourhood test.
 */
export function distractors(pack: Pack, correct: PackItem, rng: Rng, exclude: (i: PackItem) => boolean = () => false): PackItem[] {
  const pool = pack.items.filter((i) => i.id !== correct.id && !exclude(i))
  const need = Math.min(OPTION_COUNT - 1, pool.length)
  if (!correct.label) return sample(pool, need, rng)
  const byDistance = [...pool].sort((a, b) => distance(a.label, correct.label) - distance(b.label, correct.label))
  const near = sample(byDistance.slice(0, 6), Math.min(need - 1, 2), rng)
  const rest = byDistance.filter((i) => !near.includes(i))
  return [...near, ...sample(rest, need - near.length, rng)]
}

function itemChoice(pack: Pack, card: CardRef, prompt: Prompt, correct: PackItem, rng: Rng, exclude?: (i: PackItem) => boolean): Question {
  const options = shuffle([correct, ...distractors(pack, correct, rng, exclude)], rng).map((i) => ({ id: i.id, label: i.name }))
  return { type: 'choice', card, prompt, options, correctId: correct.id, answerItemId: correct.id }
}

export function buildQuestion(pack: Pack, card: CardRef, rng: Rng): Question {
  const item = itemById(pack, card.itemId)
  switch (card.kind) {
    case 'mapToName':
      return itemChoice(pack, card, { kind: 'highlight', itemId: item.id }, item, rng)
    case 'nameToMap':
      return { type: 'mapTap', card, itemId: item.id, itemName: item.name }
    case 'attribute': {
      const attr = pack.attributes.find((a) => a.key === card.attribute)
      const value = attr ? item.attributes[attr.key] : undefined
      if (!attr || value === undefined) throw new Error(`Card ${card.id} has no attribute value`)
      const others = sample(
        attr.values.filter((v) => v !== value),
        OPTION_COUNT - 1,
        rng,
      )
      const options = shuffle([value, ...others], rng).map((v) => ({ id: v, label: v }))
      return {
        type: 'choice',
        card,
        prompt: { kind: 'attribute', itemId: item.id, itemName: item.name, attribute: attr.key, attributeLabel: attr.label },
        options,
        correctId: value,
        answerItemId: item.id,
      }
    }
    case 'fact':
      if (!item.fact) throw new Error(`Card ${card.id} has no fact`)
      return itemChoice(pack, card, { kind: 'fact', text: maskName(item.fact, item.name) }, item, rng)
    case 'part': {
      const part = card.part ?? ''
      const partsLabel = item.partsLabel ?? pack.partsLabel ?? ''
      // An option that also has a part with this name would be a second right answer.
      const hasSamePart = (i: PackItem) => i.parts.some((p) => normalize(p) === normalize(part)) || normalize(i.name) === normalize(part)
      return itemChoice(pack, card, { kind: 'part', part, partsLabel }, item, rng, hasSamePart)
    }
  }
}

export function isCorrect(question: Question, answerId: string): boolean {
  return question.type === 'choice' ? answerId === question.correctId : answerId === question.itemId
}
