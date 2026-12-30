import { useTranslation } from 'react-i18next'
import { askableParts, type Pack, type PackItem } from '../../domain/pack'
import s from './Session.module.css'

/** What there is to know about an item: shown when it is introduced, after an answer, and in Verkennen. */
export function ItemFacts({ pack, item, compact }: { pack: Pack; item: PackItem; compact?: boolean }) {
  const { t, i18n } = useTranslation()
  const parts = askableParts(item)
  const partsLabel = item.partsLabel ?? pack.partsLabel
  const nf = new Intl.NumberFormat(i18n.language)
  return (
    <dl className={compact ? `${s.facts} ${s.compact}` : s.facts}>
      {pack.attributes.map((a) =>
        item.attributes[a.key] ? (
          <div key={a.key}>
            <dt>{a.label}</dt>
            <dd>{item.attributes[a.key]}</dd>
          </div>
        ) : null,
      )}
      {parts.length > 0 && partsLabel && (
        <div>
          <dt>{partsLabel}</dt>
          <dd>{parts.join(', ')}</dd>
        </div>
      )}
      {!compact && item.stats?.inwoners !== undefined && (
        <div>
          <dt>{t('facts.inhabitants')}</dt>
          <dd>{nf.format(item.stats.inwoners)}</dd>
        </div>
      )}
      {!compact && item.stats?.oppervlakteKm2 !== undefined && (
        <div>
          <dt>{t('facts.area')}</dt>
          <dd>{t('facts.km2', { value: nf.format(item.stats.oppervlakteKm2) })}</dd>
        </div>
      )}
      {item.fact && (
        <div className={s.factRow}>
          <dt>{t('facts.fact')}</dt>
          <dd>{item.fact}</dd>
        </div>
      )}
    </dl>
  )
}
