import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { MapView } from '../../components/map/MapView'
import { ButtonLink, IconLink } from '../../components/ui/Button'
import { Icon, type IconName } from '../../components/ui/Icon'
import { Card, Screen, Section } from '../../components/ui/Screen'
import { ErrorState, Loading } from '../../components/StateViews'
import type { CardKind, Pack } from '../../domain/pack'
import { itemLevels, packStats, today } from '../../domain/progress'
import { useProgressStore } from '../../store/progressStore'
import { useSettingsStore } from '../../store/settingsStore'
import { usePack, usePackCards } from '../packs/usePack'
import { useNow } from '../../components/useNow'
import s from './TopicScreen.module.css'

export function TopicScreen() {
  const { packId = '' } = useParams()
  const state = usePack(packId)
  const { t } = useTranslation()
  if (state.status === 'ready') return <Topic pack={state.pack} />
  return (
    <Screen start={<IconLink to="/" icon="back" label={t('common.back')} />}>
      {state.status === 'loading' ? <Loading /> : <ErrorState error={state.error} onRetry={state.retry} />}
    </Screen>
  )
}

const KIND_ICON: Record<CardKind, IconName> = { mapToName: 'map', nameToMap: 'tap', attribute: 'list', fact: 'spark', part: 'quiz' }

function Topic({ pack }: { pack: Pack }) {
  const { t } = useTranslation()
  const progress = useProgressStore((st) => st.progress)
  const { newPerDay, disabledKinds, toggleKind } = useSettingsStore()
  const cards = usePackCards(pack)
  const now = useNow()
  const stats = packStats(cards, progress, now)
  const levels = itemLevels(cards, progress)
  const newLeft = Math.max(0, newPerDay - today(progress, now).newCards)
  const newNow = Math.min(newLeft, stats.unseen)
  const off = disabledKinds[pack.id] ?? []
  const base = `/onderwerp/${pack.id}`

  let primary: { label: string; to: string } | null = null
  if (stats.due > 0) primary = { label: t('topic.review', { count: stats.due }), to: `${base}/leren` }
  else if (newNow > 0) primary = { label: t('topic.learnNew', { count: newNow }), to: `${base}/leren` }

  return (
    <Screen title={pack.shortTitle} start={<IconLink to="/" icon="back" label={t('common.back')} />}>
      {pack.map && (
        <Link to={`${base}/verkennen`} className={s.mapCard} aria-label={t('topic.explore', { noun: pack.itemNoun.other })}>
          <div className={s.map} style={{ aspectRatio: `${pack.map.width} / ${pack.map.height}` }}>
            <MapView
              map={pack.map}
              items={pack.items}
              tone={(id) => (levels.get(id) === 2 ? 'level2' : levels.get(id) === 1 ? 'level1' : 'default')}
              interactive={false}
              ariaLabel={t('topic.mapLabel', { title: pack.title })}
            />
          </div>
          <div className={s.legend} aria-hidden="true">
            <span>
              <i className={s.dot} data-level="0" />
              {t('topic.legendNew')}
            </span>
            <span>
              <i className={s.dot} data-level="1" />
              {t('topic.legendLearning')}
            </span>
            <span>
              <i className={s.dot} data-level="2" />
              {t('topic.legendKnown')}
            </span>
          </div>
        </Link>
      )}

      <div className={s.stats}>
        <Stat value={stats.learned} label={t('topic.statLearned')} />
        <Stat value={stats.learning} label={t('topic.statLearning')} />
        <Stat value={stats.unseen} label={t('topic.statNew')} />
      </div>

      <div className={s.actions}>
        {primary ? (
          <ButtonLink to={primary.to} block icon="spark">
            {primary.label}
          </ButtonLink>
        ) : (
          <Card className={s.done}>
            <Icon name="check" />
            <div>
              <strong>{stats.unseen === 0 && stats.learning === 0 ? t('topic.allLearned') : t('topic.doneToday')}</strong>
              <p className={s.muted}>{t('topic.doneTodayBody')}</p>
            </div>
          </Card>
        )}
        {!primary && stats.unseen > 0 && (
          <ButtonLink to={`${base}/leren?extra=1`} variant="secondary" block>
            {t('topic.extraNew')}
          </ButtonLink>
        )}
        <div className={s.grid}>
          {pack.map && (
            <ButtonLink to={`${base}/kaartquiz`} variant="secondary" icon="tap">
              {t('topic.mapQuiz')}
            </ButtonLink>
          )}
          <ButtonLink to={`${base}/quiz`} variant="secondary" icon="quiz">
            {t('topic.quickQuiz')}
          </ButtonLink>
        </div>
        <ButtonLink to={`${base}/verkennen`} variant="ghost" icon="map">
          {t('topic.explore', { noun: pack.itemNoun.other })}
        </ButtonLink>
      </div>

      <Section title={t('topic.whatYouLearn')}>
        <Card className={s.kinds}>
          {pack.cardKinds.map((kind) => {
            const on = !off.includes(kind)
            const onlyOne = pack.cardKinds.length - off.length <= 1 && on
            return (
              <label key={kind} className={s.kind}>
                <Icon name={KIND_ICON[kind]} className={s.kindIcon} />
                <span className={s.kindText}>
                  {t(`kinds.${kind}`, { parts: pack.partsLabel, attribute: pack.attributes[0]?.label, noun: pack.itemNoun.one })}
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  className={s.switch}
                  checked={on}
                  disabled={onlyOne}
                  onChange={() => toggleKind(pack.id, kind)}
                />
              </label>
            )
          })}
        </Card>
      </Section>

      <Section title={t('topic.about')}>
        <p className={s.muted}>{pack.description}</p>
        <ul className={s.sources}>
          {pack.sources.map((src) => (
            <li key={src.url}>
              <a href={src.url} target="_blank" rel="noreferrer">
                {src.label}
              </a>{' '}
              ({src.license})
            </li>
          ))}
        </ul>
      </Section>
    </Screen>
  )
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className={s.stat}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  )
}
