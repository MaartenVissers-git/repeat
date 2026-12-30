import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import appConfig from '../../config/app.json'
import { ButtonLink, IconLink } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { ProgressBar, Ring } from '../../components/ui/Progress'
import { Card, Screen, Section } from '../../components/ui/Screen'
import { Loading } from '../../components/StateViews'
import { packRepository, type PackInfo } from '../../data/packRepository'
import { streak, today } from '../../domain/progress'
import type { Pack } from '../../domain/pack'
import { useNow } from '../../components/useNow'
import { useProgressStore } from '../../store/progressStore'
import { useSettingsStore } from '../../store/settingsStore'
import { sessionLabel } from '../packs/sessionLabel'
import { usePack } from '../packs/usePack'
import { usePackProgress } from '../packs/usePackProgress'
import s from './HomeScreen.module.css'

export function HomeScreen() {
  const { t } = useTranslation()
  const progress = useProgressStore((st) => st.progress)
  const goal = useSettingsStore((st) => st.sessionSize)
  const now = useNow()
  const days = streak(progress, now)
  const day = today(progress, now)
  const doneToday = day.sessions > 0
  const packs = packRepository.list()
  const title = doneToday ? t('home.todayDone') : days > 0 ? t('home.keepStreak', { count: days }) : t('home.todayTitle')

  return (
    <Screen
      title={<span className={s.wordmark}>{appConfig.name}</span>}
      start={
        <span className={`${s.streak} ${days > 0 ? s.streakOn : ''}`} aria-label={t('home.streakLabel', { count: days })}>
          <Icon name="flame" size={20} />
          {days}
        </span>
      }
      end={<IconLink to="/instellingen" icon="settings" label={t('settings.title')} />}
    >
      <Card className={s.today}>
        <div className={s.todayTop}>
          <Ring value={day.answers / goal} label={t('home.goalLabel', { done: day.answers, goal })}>
            {doneToday ? (
              <Icon name="check" size={24} />
            ) : (
              <span className={s.ringText}>
                {Math.min(day.answers, goal)}
                <small>/{goal}</small>
              </span>
            )}
          </Ring>
          <div>
            <h2 className={s.todayTitle}>{title}</h2>
            <p className={s.muted}>{doneToday ? t('home.doneBody') : t('home.goalBody', { goal })}</p>
          </div>
        </div>
        {packs[0] && <StartToday packId={packs[0].id} />}
      </Card>

      <Section title={t('home.topics')}>
        {packRepository.list().map((info) => (
          <PackRow key={info.id} info={info} />
        ))}
        <p className={s.more}>{t('home.moreSoon')}</p>
      </Section>
    </Screen>
  )
}

function PackRow({ info }: { info: PackInfo }) {
  const state = usePack(info.id)
  if (state.status === 'loading')
    return (
      <Card>
        <Loading />
      </Card>
    )
  if (state.status === 'error')
    return (
      <Card>
        <p>{info.shortTitle}</p>
      </Card>
    )
  return <PackCard pack={state.pack} />
}

/**
 * The day's main action, straight from the home screen. One pack for now; with more packs this
 * becomes one session across all of them (see ROADMAP).
 */
function StartToday({ packId }: { packId: string }) {
  const state = usePack(packId)
  return state.status === 'ready' ? <StartButton pack={state.pack} /> : null
}

function StartButton({ pack }: { pack: Pack }) {
  const { t } = useTranslation()
  const { next } = usePackProgress(pack)
  const label = sessionLabel(t, next)
  if (!label) return null
  return (
    <ButtonLink to={`/onderwerp/${pack.id}/leren`} block icon="spark">
      {label}
    </ButtonLink>
  )
}

function PackCard({ pack }: { pack: Pack }) {
  const { t } = useTranslation()
  const { items } = usePackProgress(pack)
  const total = pack.items.length
  return (
    <Link to={`/onderwerp/${pack.id}`} className={s.pack}>
      <div className={s.packTop}>
        <div className={s.packText}>
          <h3 className={s.packTitle}>{pack.shortTitle}</h3>
          <p className={s.muted}>
            {t(`categories.${pack.category}`, { defaultValue: pack.category })} ·{' '}
            {t('topic.itemCount', { count: total, noun: pack.itemNoun.other })}
          </p>
        </div>
        <Icon name="chevron" className={s.chev} />
      </div>
      <ProgressBar value={items.known / total} label={t('topic.learnedLabel')} />
      <p className={s.small}>{t('home.packProgress', { known: items.known, total, noun: pack.itemNoun.other })}</p>
    </Link>
  )
}
