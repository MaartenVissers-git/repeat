import { useCallback, useEffect, useMemo, useState } from 'react'
import { packRepository } from '../../data/packRepository'
import { cardsForPack } from '../../domain/cards'
import type { Pack } from '../../domain/pack'
import { withDeadline } from '../../services/diagnostics'
import { logError } from '../../services/logger'
import { enabledKinds, useSettingsStore } from '../../store/settingsStore'

export type PackState = { status: 'loading' } | { status: 'error'; error: Error; retry: () => void } | { status: 'ready'; pack: Pack }

type Loaded = { key: string; pack?: Pack; error?: Error }

export function usePack(packId: string): PackState {
  const [attempt, setAttempt] = useState(0)
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const key = `${packId}#${attempt}`
  const retry = useCallback(() => setAttempt((a) => a + 1), [])

  useEffect(() => {
    let alive = true
    withDeadline(`load pack ${packId}`, packRepository.load(packId))
      .then((pack) => alive && setLoaded({ key, pack }))
      .catch((error: Error) => {
        logError('usePack', error)
        if (alive) setLoaded({ key, error })
      })
    return () => {
      alive = false
    }
  }, [packId, key])

  // A result for an older request (another pack, an earlier attempt) means: still loading.
  if (!loaded || loaded.key !== key) return { status: 'loading' }
  if (loaded.error) return { status: 'error', error: loaded.error, retry }
  return { status: 'ready', pack: loaded.pack! }
}

/** The cards the user is learning in this pack, respecting the kinds they switched off. */
export function usePackCards(pack: Pack) {
  const disabled = useSettingsStore((s) => s.disabledKinds)
  return useMemo(() => cardsForPack(pack, enabledKinds(disabled, pack.id)), [pack, disabled])
}
