import appConfig from '../config/app.json'
import { emptyProgress, progressSchema, PROGRESS_SCHEMA_VERSION, type Progress } from '../domain/progress'
import { logError } from '../services/logger'

/**
 * Where learning progress lives. Today: this device (localStorage). Later: sync to an account,
 * as another implementation of this interface.
 */
export interface ProgressRepository {
  load(): Progress
  save(progress: Progress): void
  /** A JSON backup the user can keep or move to another device. */
  exportJson(progress: Progress): string
  /** Parses a backup; throws a readable error if it isn't one. */
  parseBackup(json: string): Progress
}

const KEY = `${appConfig.storagePrefix}.progress`
const BACKUP_KIND = 'repeat-backup'

/** Older stored formats are upgraded here, one version at a time. */
function migrate(raw: unknown): unknown {
  // v1 is the first format; add `if (raw.schemaVersion === 1) raw = upgradeV1toV2(raw)` here when it changes.
  return raw
}

export function createLocalProgressRepository(storage: Storage = localStorage): ProgressRepository {
  return {
    load() {
      const text = storage.getItem(KEY)
      if (!text) return emptyProgress()
      try {
        return progressSchema.parse(migrate(JSON.parse(text)))
      } catch (e) {
        // Keep the unreadable data aside instead of overwriting it, so nothing is lost.
        storage.setItem(`${KEY}.unreadable.${Date.now()}`, text)
        logError('progress.load', e)
        return emptyProgress()
      }
    },
    save(progress) {
      try {
        storage.setItem(KEY, JSON.stringify(progress))
      } catch (e) {
        logError('progress.save', e)
      }
    },
    exportJson(progress) {
      return JSON.stringify({ kind: BACKUP_KIND, app: appConfig.name, exportedAt: new Date().toISOString(), progress }, null, 1)
    },
    parseBackup(json) {
      const data = JSON.parse(json) as { kind?: string; progress?: { schemaVersion?: number } }
      if (data.kind !== BACKUP_KIND || !data.progress) throw new Error('not-a-backup')
      if ((data.progress.schemaVersion ?? 0) > PROGRESS_SCHEMA_VERSION) throw new Error('newer-version')
      return progressSchema.parse(migrate(data.progress))
    },
  }
}

export const progressRepository: ProgressRepository = createLocalProgressRepository()
