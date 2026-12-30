import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import { Button, ButtonLink } from '../../components/ui/Button'
import { MapView } from '../../components/map/MapView'
import { Icon } from '../../components/ui/Icon'
import { Ring } from '../../components/ui/Progress'
import { itemById, type Pack } from '../../domain/pack'
import { streak, today } from '../../domain/progress'
import { summarize } from '../../domain/session'
import { useProgressStore } from '../../store/progressStore'
import type { SessionResult } from './useSession'
import { useNow } from '../../components/useNow'
import s from './Session.module.css'

export function SummaryView({ pack, results, backTo }: { pack: Pack; results: SessionResult[]; backTo: string }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const progress = useProgressStore((st) => st.progress)
  const now = useNow()
  const days = streak(progress, now)
  const firstToday = today(progress, now).sessions === 1
  const { asked, correct, score, missedItems: missed } = summarize(results)
  const missedSet = new Set(missed)

  return (
    <div className={s.summary}>
      <Ring value={score} size={96} label={t('summary.scoreLabel', { pct: Math.round(score * 100) })}>
        <span className={s.score}>{Math.round(score * 100)}%</span>
      </Ring>
      <h2 className={s.summaryTitle}>{score >= 0.8 ? t('summary.great') : score >= 0.5 ? t('summary.good') : t('summary.keepGoing')}</h2>
      <p className={s.muted}>{t('summary.counts', { correct, total: asked })}</p>

      {firstToday && days > 0 && (
        <div className={s.streakPop}>
          <Icon name="flame" size={28} />
          <span>{t('summary.streak', { count: days })}</span>
        </div>
      )}

      {missed.length > 0 && (
        <div className={s.missed}>
          <p className={s.ask}>{t('summary.missed')}</p>
          <p>{missed.map((id) => itemById(pack, id).name).join(', ')}</p>
          {pack.map && (
            <div className={s.missedMap}>
              <MapView
                map={pack.map}
                items={pack.items}
                tone={(id) => (missedSet.has(id) ? 'bad' : 'default')}
                labels={missed.length <= 6 ? missed : 'none'}
                interactive={false}
                ariaLabel={t('summary.missedMap')}
              />
            </div>
          )}
        </div>
      )}

      <div className={s.summaryActions}>
        <Button block onClick={() => navigate(`${location.pathname}${location.search}`, { replace: true })}>
          {t('summary.again')}
        </Button>
        <ButtonLink to={backTo} variant="secondary" block>
          {t('summary.done')}
        </ButtonLink>
      </div>
    </div>
  )
}
