import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { MapView } from '../../components/map/MapView'
import { ButtonLink, IconLink } from '../../components/ui/Button'
import { Icon, type IconName } from '../../components/ui/Icon'
import { Card, Screen, Section } from '../../components/ui/Screen'
import { ErrorState, Loading } from '../../components/StateViews'
import type { CardKind, Pack } from '../../domain/pack'
import { useSettingsStore } from '../../store/settingsStore'
import { usePack } from '../packs/usePack'
import { sessionLabel } from '../packs/sessionLabel'
import { usePackProgress } from '../packs/usePackProgress'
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
  const { disabledKinds, toggleKind } = useSettingsStore()
  const { levels, items, stats, next } = usePackProgress(pack)
  const off = disabledKinds[pack.id] ?? []
  const base = `/onderwerp/${pack.id}`

  const primary = sessionLabel(t, next)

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
        </Link>
      )}

      {/* The counts are the map's legend: numbers and colours can't disagree. */}
      <div className={s.stats}>
        <Stat level={2} value={items.known} label={t('topic.statKnown')} />
        <Stat level={1} value={items.learning} label={t('topic.statLearning')} />
        <Stat level={0} value={items.fresh} label={t('topic.statNew')} />
      </div>

      <div className={s.actions}>
        {primary ? (
          <ButtonLink to={`${base}/leren`} block icon="spark">
            {primary}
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

function Stat({ value, label, level }: { value: number; label: string; level: 0 | 1 | 2 }) {
  return (
    <div className={s.stat}>
      <strong>{value}</strong>
      <span>
        <i className={s.dot} data-level={level} aria-hidden="true" />
        {label}
      </span>
    </div>
  )
}
