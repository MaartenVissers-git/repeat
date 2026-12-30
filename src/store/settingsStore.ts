import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import appConfig from '../config/app.json'
import { CARD_KINDS, type CardKind } from '../domain/pack'

export interface Settings {
  newPerDay: number
  sessionSize: number
  /** Card kinds the user switched off, per pack. Everything is on by default. */
  disabledKinds: Record<string, CardKind[]>
}

interface SettingsStore extends Settings {
  set(patch: Partial<Settings>): void
  toggleKind(packId: string, kind: CardKind): void
}

export const NEW_PER_DAY_OPTIONS = [5, 10, 20] as const
export const SESSION_SIZE_OPTIONS = [10, 15, 25] as const

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set, get) => ({
      newPerDay: 10,
      sessionSize: 15,
      disabledKinds: {},
      set: (patch) => set(patch),
      toggleKind(packId, kind) {
        const off = get().disabledKinds[packId] ?? []
        const next = off.includes(kind) ? off.filter((k) => k !== kind) : [...off, kind]
        set({ disabledKinds: { ...get().disabledKinds, [packId]: next } })
      },
    }),
    { name: `${appConfig.storagePrefix}.settings`, version: 1 },
  ),
)

export function enabledKinds(disabled: Record<string, CardKind[]>, packId: string): CardKind[] {
  const off = disabled[packId] ?? []
  return CARD_KINDS.filter((k) => !off.includes(k))
}
