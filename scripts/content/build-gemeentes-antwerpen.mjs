// Builds the "Gemeenten van de provincie Antwerpen" topic pack from the source data in /data.
//
//   pnpm content
//
// Inputs (read-only):
//   data/raw/vrbg2025-gemeenten-provincie-antwerpen.geojson  official 2025 municipal borders (Lambert 72, EPSG:31370),
//                                                            filtered from Digitaal Vlaanderen VRBG2025 RefgemG100
//   data/raw/wikipedia-tabel-belgische-gemeenten-antwerpen.json  inwoners 2026, oppervlakte, number of deelgemeenten
//   data/gemeentes-antwerpen.curated.json                    hand-curated deelgemeenten and one fact per gemeente
// Output:
//   src/content/packs/gemeentes-antwerpen.json
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import mapshaper from 'mapshaper'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const readJson = async (p) => JSON.parse(await readFile(resolve(root, p), 'utf8'))

const MAP_WIDTH = 1000
const ARRONDISSEMENTEN = { 11: 'Antwerpen', 12: 'Mechelen', 13: 'Turnhout' }

const geo = await readJson('data/raw/vrbg2025-gemeenten-provincie-antwerpen.geojson')
const stats = await readJson('data/raw/wikipedia-tabel-belgische-gemeenten-antwerpen.json')
const curated = (await readJson('data/gemeentes-antwerpen.curated.json')).gemeenten

// 1. Simplify with shared borders kept (topology-aware), then derive the outline and arrondissement borders.
async function shapes(commands) {
  const out = await mapshaper.applyCommands(`-i in.json ${commands} -o out.json format=geojson`, {
    'in.json': JSON.stringify(geo),
  })
  const json = JSON.parse(out['out.json'])
  // Layers without attributes come back as a GeometryCollection.
  return json.type === 'GeometryCollection' ? { features: json.geometries.map((geometry) => ({ properties: {}, geometry })) } : json
}
const simplify = '-simplify 18% keep-shapes'
const gemeenten = await shapes(simplify)
const outline = await shapes(`${simplify} -dissolve`)
const arrBorders = await shapes(`${simplify} -each 'arr=nis.slice(0,2)' -dissolve arr -innerlines`)
const labelPoints = await shapes(`${simplify} -points inner`)

// 2. Project Lambert 72 metres to SVG coordinates (y flipped), using the bounds of the province.
let minX = Infinity,
  minY = Infinity,
  maxX = -Infinity,
  maxY = -Infinity
const eachCoord = (geometry, fn) => {
  const walk = (c) => (typeof c[0] === 'number' ? fn(c) : c.forEach(walk))
  walk(geometry.coordinates)
}
for (const f of gemeenten.features)
  eachCoord(f.geometry, ([x, y]) => {
    minX = Math.min(minX, x)
    maxX = Math.max(maxX, x)
    minY = Math.min(minY, y)
    maxY = Math.max(maxY, y)
  })
const pad = 1500 // metres around the province
const scale = MAP_WIDTH / (maxX - minX + 2 * pad)
const height = Math.round((maxY - minY + 2 * pad) * scale)
const px = ([x, y]) => [Math.round((x - minX + pad) * scale * 10) / 10, Math.round((maxY - y + pad) * scale * 10) / 10]
const ringPath = (ring, close) => ring.map((c, i) => `${i === 0 ? 'M' : 'L'}${px(c).join(' ')}`).join('') + (close ? 'Z' : '')
function toPath(geometry) {
  switch (geometry.type) {
    case 'Polygon':
      return geometry.coordinates.map((r) => ringPath(r, true)).join('')
    case 'MultiPolygon':
      return geometry.coordinates
        .flat()
        .map((r) => ringPath(r, true))
        .join('')
    case 'LineString':
      return ringPath(geometry.coordinates, false)
    case 'MultiLineString':
      return geometry.coordinates.map((r) => ringPath(r, false)).join('')
    default:
      throw new Error(`Unsupported geometry ${geometry.type}`)
  }
}

// 3. Assemble the items and check them against the sources.
const problems = []
const statsByName = new Map(stats.rows.map((r) => [r.naam, r]))
const labelByNis = new Map(labelPoints.features.map((f) => [f.properties.nis, px(f.geometry.coordinates)]))

const items = gemeenten.features.map((f) => {
  const { nis, naam } = f.properties
  const s = statsByName.get(naam)
  const c = curated[nis]
  if (!s) problems.push(`${naam}: not found in the Wikipedia table`)
  if (!c) problems.push(`${naam} (${nis}): no curated entry`)
  if (s && c && s.deelgemeenten !== c.deelgemeenten.length)
    problems.push(`${naam}: ${c.deelgemeenten.length} deelgemeenten curated, source says ${s.deelgemeenten}`)
  if (c && !c.fact) problems.push(`${naam}: no fact`)
  const arr = ARRONDISSEMENTEN[nis.slice(0, 2)]
  if (!arr) problems.push(`${naam}: unknown arrondissement for NIS ${nis}`)
  return {
    id: nis,
    name: naam,
    attributes: { arrondissement: arr },
    parts: c?.deelgemeenten ?? [],
    ...(nis === '11002' ? { partsLabel: 'districten' } : {}),
    fact: c?.fact ?? '',
    stats: { inwoners: s?.inwoners2026 ?? 0, oppervlakteKm2: s?.oppervlakteKm2 ?? 0 },
    shape: toPath(f.geometry),
    label: labelByNis.get(nis),
  }
})
if (items.length !== 67) problems.push(`Expected 67 gemeenten, got ${items.length}`)
for (const nis of Object.keys(curated)) if (!items.some((i) => i.id === nis)) problems.push(`Curated entry ${nis} has no shape`)
if (problems.length) {
  console.error('Content problems:\n- ' + problems.join('\n- '))
  process.exit(1)
}

// Learning order: best-known (most inhabitants) first.
items.sort((a, b) => b.stats.inwoners - a.stats.inwoners)

const pack = {
  schemaVersion: 1,
  id: 'gemeentes-antwerpen',
  version: '2025.1',
  category: 'aardrijkskunde',
  title: 'Gemeenten van de provincie Antwerpen',
  shortTitle: 'Gemeenten Antwerpen',
  description: 'Alle 67 gemeenten (sinds de fusies van 2025): waar ze liggen, hun arrondissement, deelgemeenten en een weetje.',
  itemNoun: { one: 'gemeente', other: 'gemeenten' },
  partsLabel: 'deelgemeenten',
  attributes: [{ key: 'arrondissement', label: 'arrondissement', values: ['Antwerpen', 'Mechelen', 'Turnhout'] }],
  cardKinds: ['mapToName', 'nameToMap', 'attribute', 'fact', 'part'],
  map: {
    width: MAP_WIDTH,
    height,
    outline: toPath(outline.features[0].geometry),
    innerBorders: arrBorders.features.map((f) => toPath(f.geometry)).join(''),
  },
  sources: [
    {
      label: 'Gemeentegrenzen 2025: Digitaal Vlaanderen (VRBG2025)',
      url: 'https://geo.api.vlaanderen.be/VRBG2025/wfs',
      license: 'Modellicentie Gratis Hergebruik',
    },
    {
      label: 'Inwoners en oppervlakte: Wikipedia, Tabel van Belgische gemeenten',
      url: 'https://nl.wikipedia.org/wiki/Tabel_van_Belgische_gemeenten',
      license: 'CC BY-SA 4.0',
    },
  ],
  items,
}

const outFile = resolve(root, 'src/content/packs/gemeentes-antwerpen.json')
await mkdir(dirname(outFile), { recursive: true })
await writeFile(outFile, JSON.stringify(pack) + '\n')
console.log(`Wrote ${items.length} gemeenten, map ${MAP_WIDTH}x${height}, ${(JSON.stringify(pack).length / 1024).toFixed(0)} KB`)
