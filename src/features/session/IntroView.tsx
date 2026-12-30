import { useTranslation } from 'react-i18next'
import { MapView } from '../../components/map/MapView'
import { Button } from '../../components/ui/Button'
import { itemById, type Pack } from '../../domain/pack'
import { ItemFacts } from './ItemFacts'
import s from './Session.module.css'

/** First meeting with a new item, before it is asked. */
export function IntroView({ pack, itemId, onContinue }: { pack: Pack; itemId: string; onContinue: () => void }) {
  const { t } = useTranslation()
  const item = itemById(pack, itemId)
  return (
    <div className={s.layout}>
      <div className={s.prompt}>
        <span className={s.tag}>{t('session.newTag')}</span>
        <h2 className={s.bigName}>{item.name}</h2>
      </div>
      {pack.map && (
        <div className={s.mapArea} style={{ '--map-ratio': pack.map.height / pack.map.width } as React.CSSProperties}>
          <MapView
            map={pack.map}
            items={pack.items}
            tone={(id) => (id === itemId ? 'highlight' : 'default')}
            ring={itemId}
            labels={[itemId]}
            ariaLabel={t('session.mapWith', { name: item.name })}
          />
        </div>
      )}
      <div className={s.bottom}>
        <ItemFacts pack={pack} item={item} />
        <Button block onClick={onContinue} autoFocus>
          {t('session.gotIt')}
        </Button>
      </div>
    </div>
  )
}
