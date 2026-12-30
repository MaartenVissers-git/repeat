import { packSchema, type Pack } from '../pack'

/** A tiny pack for unit tests: six items on a line, so "nearby" is predictable. */
export function testPack(overrides: Partial<Pack> = {}): Pack {
  const names = ['Aa', 'Bee', 'Cee', 'Dee', 'Ee', 'Ef']
  return packSchema.parse({
    schemaVersion: 1,
    id: 'test-pack',
    version: '1',
    category: 'test',
    title: 'Test',
    shortTitle: 'Test',
    description: 'Test pack',
    itemNoun: { one: 'ding', other: 'dingen' },
    partsLabel: 'delen',
    attributes: [{ key: 'kleur', label: 'kleur', values: ['rood', 'groen', 'blauw'] }],
    cardKinds: ['mapToName', 'nameToMap', 'attribute', 'fact', 'part'],
    map: { width: 100, height: 10, outline: 'M0 0Z' },
    sources: [{ label: 'test', url: 'https://example.com', license: 'none' }],
    items: names.map((name, i) => ({
      id: String(i + 1),
      name,
      attributes: { kleur: ['rood', 'groen', 'blauw'][i % 3] },
      parts: i === 0 ? ['Aa', 'Aa-Noord', 'Aa-Zuid'] : [name],
      fact: `${name} is item nummer ${i + 1}.`,
      shape: 'M0 0Z',
      label: [i * 10, 5],
    })),
    ...overrides,
  })
}
