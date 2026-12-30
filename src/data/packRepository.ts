import { packSchema, type Pack } from '../domain/pack'

/** Summary shown in lists, without loading the whole pack. */
export interface PackInfo {
  id: string
  shortTitle: string
  category: string
}

/**
 * Where topic packs come from. Today: bundled JSON in the app. Later: a remote catalogue or
 * user-made packs, as another implementation of this interface.
 */
export interface PackRepository {
  list(): PackInfo[]
  load(id: string): Promise<Pack>
}

const bundled: Record<string, { info: PackInfo; load: () => Promise<unknown> }> = {
  'gemeentes-antwerpen': {
    info: { id: 'gemeentes-antwerpen', shortTitle: 'Gemeenten Antwerpen', category: 'aardrijkskunde' },
    load: () => import('../content/packs/gemeentes-antwerpen.json').then((m) => m.default),
  },
}

export class PackNotFoundError extends Error {
  constructor(id: string) {
    super(`Pack not found: ${id}`)
  }
}

export function createBundledPackRepository(): PackRepository {
  const cache = new Map<string, Promise<Pack>>()
  return {
    list: () => Object.values(bundled).map((b) => b.info),
    load(id) {
      const entry = bundled[id]
      if (!entry) return Promise.reject(new PackNotFoundError(id))
      let p = cache.get(id)
      if (!p) {
        p = entry.load().then((raw) => packSchema.parse(raw))
        p.catch(() => cache.delete(id))
        cache.set(id, p)
      }
      return p
    },
  }
}

export const packRepository: PackRepository = createBundledPackRepository()
