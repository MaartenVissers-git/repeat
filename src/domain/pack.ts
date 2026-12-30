import { z } from 'zod'

/**
 * A topic pack: one subject to learn (e.g. "Gemeenten van de provincie Antwerpen").
 * Packs are plain data; what can be asked about them is described by `cardKinds`.
 */
export const CARD_KINDS = ['mapToName', 'nameToMap', 'attribute', 'fact', 'part'] as const
export type CardKind = (typeof CARD_KINDS)[number]

/** Kinds that need a map and a shape per item. */
export const MAP_KINDS: readonly CardKind[] = ['mapToName', 'nameToMap']

const point = z.tuple([z.number(), z.number()])

export const itemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  attributes: z.record(z.string(), z.string()).default({}),
  parts: z.array(z.string()).default([]),
  partsLabel: z.string().optional(),
  fact: z.string().optional(),
  stats: z.record(z.string(), z.number()).optional(),
  shape: z.string().optional(),
  label: point.optional(),
})

export const packSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.string().regex(/^[a-z0-9-]+$/),
    version: z.string(),
    category: z.string(),
    title: z.string(),
    shortTitle: z.string(),
    description: z.string(),
    itemNoun: z.object({ one: z.string(), other: z.string() }),
    partsLabel: z.string().optional(),
    attributes: z.array(z.object({ key: z.string(), label: z.string(), values: z.array(z.string()).min(2) })).default([]),
    cardKinds: z.array(z.enum(CARD_KINDS)).min(1),
    map: z
      .object({
        width: z.number().positive(),
        height: z.number().positive(),
        outline: z.string(),
        innerBorders: z.string().optional(),
      })
      .optional(),
    sources: z.array(z.object({ label: z.string(), url: z.url(), license: z.string() })),
    items: z.array(itemSchema).min(4),
  })
  .superRefine((pack, ctx) => {
    const ids = new Set<string>()
    for (const item of pack.items) {
      if (ids.has(item.id)) ctx.addIssue({ code: 'custom', message: `Duplicate item id ${item.id}` })
      ids.add(item.id)
    }
    if (pack.cardKinds.some((k) => MAP_KINDS.includes(k))) {
      if (!pack.map) ctx.addIssue({ code: 'custom', message: 'Map card kinds need a map' })
      for (const item of pack.items)
        if (!item.shape || !item.label) ctx.addIssue({ code: 'custom', message: `Item ${item.id} needs a shape and label` })
    }
    for (const attr of pack.attributes)
      for (const item of pack.items) {
        const v = item.attributes[attr.key]
        if (v !== undefined && !attr.values.includes(v))
          ctx.addIssue({ code: 'custom', message: `Item ${item.id}: ${attr.key}=${v} is not a known value` })
      }
  })

export type Pack = z.infer<typeof packSchema>
export type PackItem = z.infer<typeof itemSchema>

export function itemById(pack: Pack, id: string): PackItem {
  const item = pack.items.find((i) => i.id === id)
  if (!item) throw new Error(`Unknown item ${id} in pack ${pack.id}`)
  return item
}

export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()

/** Parts worth asking about: the item's own name as a part ("Mol" in Mol) is not a question. */
export function askableParts(item: PackItem): string[] {
  return item.parts.filter((p) => normalize(p) !== normalize(item.name))
}

/** Whether a kind can be asked for this item at all. */
export function kindAppliesTo(pack: Pack, kind: CardKind, item: PackItem): boolean {
  switch (kind) {
    case 'mapToName':
    case 'nameToMap':
      return Boolean(pack.map && item.shape)
    case 'attribute':
      return pack.attributes.some((a) => item.attributes[a.key] !== undefined)
    case 'fact':
      return Boolean(item.fact)
    case 'part':
      return askableParts(item).length > 0
  }
}
