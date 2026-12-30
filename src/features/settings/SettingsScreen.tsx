import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import appConfig from '../../config/app.json'
import { env } from '../../config/env'
import { Button, IconLink } from '../../components/ui/Button'
import { Card, Screen, Section } from '../../components/ui/Screen'
import { progressRepository } from '../../data/progressRepository'
import { debugInfo } from '../../services/diagnostics'
import { logError } from '../../services/logger'
import { useProgressStore } from '../../store/progressStore'
import { NEW_PER_DAY_OPTIONS, SESSION_SIZE_OPTIONS, useSettingsStore } from '../../store/settingsStore'
import s from './SettingsScreen.module.css'

export function SettingsScreen() {
  const { t } = useTranslation()
  const settings = useSettingsStore()
  const { progress, replace, reset } = useProgressStore()
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  async function copyDebug() {
    const { newPerDay, sessionSize, disabledKinds } = settings
    try {
      await navigator.clipboard.writeText(debugInfo(progress, { newPerDay, sessionSize, disabledKinds }))
      setNotice({ kind: 'ok', text: t('settings.debugCopied') })
    } catch (e) {
      logError('copyDebug', e)
      setNotice({ kind: 'error', text: t('settings.copyFailed') })
    }
  }

  async function exportBackup() {
    const json = progressRepository.exportJson(progress)
    const name = `${appConfig.storagePrefix}-backup-${new Date().toISOString().slice(0, 10)}.json`
    const file = new File([json], name, { type: 'application/json' })
    try {
      // On a phone: the share sheet (save to Files, AirDrop, mail). Elsewhere: a download.
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: name })
      } else {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(file)
        a.download = name
        a.click()
        URL.revokeObjectURL(a.href)
      }
      setNotice({ kind: 'ok', text: t('settings.exported') })
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      logError('export', e)
      setNotice({ kind: 'error', text: t('settings.exportFailed') })
    }
  }

  async function importBackup(file: File) {
    try {
      const restored = progressRepository.parseBackup(await file.text())
      if (!confirm(t('settings.importConfirm'))) return
      replace(restored)
      setNotice({ kind: 'ok', text: t('settings.imported') })
    } catch (e) {
      logError('import', e)
      setNotice({ kind: 'error', text: t('settings.importFailed') })
    }
  }

  function resetAll() {
    if (!confirm(t('settings.resetConfirm'))) return
    reset()
    setNotice({ kind: 'ok', text: t('settings.resetDone') })
  }

  return (
    <Screen title={t('settings.title')} start={<IconLink to="/" icon="back" label={t('common.back')} />}>
      {notice && (
        <p className={`${s.notice} ${notice.kind === 'error' ? s.error : ''}`} role="status">
          {notice.text}
        </p>
      )}

      <Section title={t('settings.learning')}>
        <Card className={s.group}>
          <Choice
            label={t('settings.newPerDay')}
            hint={t('settings.newPerDayHint')}
            value={settings.newPerDay}
            options={NEW_PER_DAY_OPTIONS}
            onChange={(v) => settings.set({ newPerDay: v })}
          />
          <Choice
            label={t('settings.sessionSize')}
            hint={t('settings.sessionSizeHint')}
            value={settings.sessionSize}
            options={SESSION_SIZE_OPTIONS}
            onChange={(v) => settings.set({ sessionSize: v })}
          />
        </Card>
      </Section>

      <Section title={t('settings.data')}>
        <Card className={s.group}>
          <p className={s.muted}>{t('settings.dataBody')}</p>
          <div className={s.buttons}>
            <Button variant="secondary" onClick={exportBackup}>
              {t('settings.export')}
            </Button>
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>
              {t('settings.import')}
            </Button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void importBackup(f)
              e.target.value = ''
            }}
          />
        </Card>
      </Section>

      <Section title={t('settings.help')}>
        <Card className={s.group}>
          <p className={s.muted}>{t('settings.debugBody')}</p>
          <Button variant="secondary" onClick={copyDebug}>
            {t('settings.copyDebug')}
          </Button>
        </Card>
      </Section>

      <Section title={t('settings.danger')}>
        <Button variant="danger" onClick={resetAll}>
          {t('settings.reset')}
        </Button>
      </Section>

      <p className={s.version}>
        {appConfig.name} {env.appVersion} · {env.buildTime.slice(0, 10)}
      </p>
    </Screen>
  )
}

function Choice({
  label,
  hint,
  value,
  options,
  onChange,
}: {
  label: string
  hint: string
  value: number
  options: readonly number[]
  onChange: (v: number) => void
}) {
  return (
    <fieldset className={s.choice}>
      <legend>{label}</legend>
      <p className={s.muted}>{hint}</p>
      <div className={s.segmented}>
        {options.map((o) => (
          <label key={o} className={o === value ? s.on : ''}>
            <input type="radio" name={label} value={o} checked={o === value} onChange={() => onChange(o)} />
            {o}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
