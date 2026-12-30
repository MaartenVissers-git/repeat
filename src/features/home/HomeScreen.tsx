import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import appConfig from '../../config/app.json'
import { IconLink } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { ProgressBar, Ring } from '../../components/ui/Progress'
import { Card, Screen, Section } from '../../components/ui/Screen'
import { Loading } from '../../components/StateViews'
import { packRepository, type PackInfo } from '../../data/packRepository'
import { packStats, streak, today } from '../../domain/progress'
import { useProgressStore } from '../../store/progressStore'
import { useSettingsStore } from '../../store/settingsStore'
import { usePack, usePackCards } from '../packs/usePack'
import type { Pack } from '../../domain/pack'
import { useNow } from '../../components/useNow'
import s from './HomeScreen.module.css'

export function HomeScreen() {
  const { t } = useTranslation()
  const progress = useProgressStore((st) => st.progress)
  const goal = useSettingsStore((st) => st.sessionSize)
  const now = useNow()
  const days = streak(progress, now)
  const day = today(progress, now)
  const doneToday = day.sessions > 0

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
        <Ring value={day.answers / goal} label={t('home.goalLabel', { done: day.answers, goal })}>
          {doneToday ? <Icon name="check" size={24} /> : `${Math.min(day.answers, goal)}`}
        </Ring>
        <div>
          <h2 className={s.todayTitle}>{doneToday ? t('home.todayDone') : t('home.todayTitle')}</h2>
          <p className={s.muted}>
            {days > 0 ? t('home.streak', { count: days }) : t('home.noStreak')}
            {' · '}
            {t('home.answersToday', { count: day.answers })}
          </p>
        </div>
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

function PackCard({ pack }: { pack: Pack }) {
  const { t } = useTranslation()
  const progress = useProgressStore((st) => st.progress)
  const cards = usePackCards(pack)
  const now = useNow()
  const stats = packStats(cards, progress, now)
  return (
    <Link to={`/onderwerp/${pack.id}`} className={s.pack}>
      <div className={s.packTop}>
        <div>
          <h3 className={s.packTitle}>{pack.shortTitle}</h3>
          <p className={s.muted}>
            {t(`categories.${pack.category}`, { defaultValue: pack.category })} ·{' '}
            {t('topic.itemCount', { count: pack.items.length, noun: pack.itemNoun.other })}
          </p>
        </div>
        {stats.due > 0 ? (
          <span className={s.badge}>{t('home.due', { count: stats.due })}</span>
        ) : (
          <Icon name="chevron" className={s.chev} />
        )}
      </div>
      <ProgressBar value={stats.total ? stats.learned / stats.total : 0} label={t('topic.learnedLabel')} />
      <p className={s.small}>{t('home.packProgress', { learned: stats.learned, total: stats.total })}</p>
    </Link>
  )
}
