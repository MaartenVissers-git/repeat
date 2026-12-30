import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { MapView } from '../../components/map/MapView'
import { Button, IconButton, IconLink } from '../../components/ui/Button'
import { Screen } from '../../components/ui/Screen'
import { EmptyState, ErrorState, Loading } from '../../components/StateViews'
import { normalize, type Pack } from '../../domain/pack'
import { usePack } from '../packs/usePack'
import { ItemFacts } from '../session/ItemFacts'
import s from './ExploreScreen.module.css'

export function ExploreScreen() {
  const { packId = '' } = useParams()
  const state = usePack(packId)
  const { t } = useTranslation()
  if (state.status === 'ready') return <Explore pack={state.pack} />
  return (
    <Screen start={<IconLink to={`/onderwerp/${packId}`} icon="back" label={t('common.back')} />}>
      {state.status === 'loading' ? <Loading /> : <ErrorState error={state.error} onRetry={state.retry} />}
    </Screen>
  )
}

function Explore({ pack }: { pack: Pack }) {
  const { t } = useTranslation()
  const [view, setView] = useState<'map' | 'list'>(pack.map ? 'map' : 'list')
  const [selected, setSelected] = useState<string | null>(null)
  const [focus, setFocus] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const item = selected ? pack.items.find((i) => i.id === selected) : undefined

  const groups = useMemo(() => {
    const q = normalize(query)
    const matches = pack.items
      .filter((i) => !q || normalize(i.name).includes(q) || i.parts.some((p) => normalize(p).includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name, 'nl'))
    const key = pack.attributes[0]?.key
    const by = new Map<string, typeof matches>()
    for (const i of matches) {
      const g = key ? (i.attributes[key] ?? '') : ''
      by.set(g, [...(by.get(g) ?? []), i])
    }
    return [...by.entries()].sort(([a], [b]) => a.localeCompare(b, 'nl'))
  }, [pack, query])

  const toggle =
    pack.map &&
    (view === 'map' ? (
      <IconButton icon="list" label={t('explore.showList')} onClick={() => setView('list')} />
    ) : (
      <IconButton icon="map" label={t('explore.showMap')} onClick={() => setView('map')} />
    ))

  return (
    <Screen
      title={t('explore.title', { noun: pack.itemNoun.other })}
      start={<IconLink to={`/onderwerp/${pack.id}`} icon="back" label={t('common.back')} />}
      end={toggle}
    >
      {view === 'map' && pack.map ? (
        <div className={s.mapLayout}>
          <div className={s.mapArea} style={{ aspectRatio: `${pack.map.width} / ${pack.map.height}` }}>
            <MapView
              map={pack.map}
              items={pack.items}
              tone={(id) => (id === selected ? 'highlight' : 'default')}
              ring={selected}
              labels="auto"
              focus={focus}
              onTap={(tap) => setSelected(tap.id)}
              ariaLabel={t('explore.mapLabel', { title: pack.title })}
            />
          </div>
          {item ? (
            <div className={s.sheet} aria-live="polite">
              <div className={s.sheetHead}>
                <h2>{item.name}</h2>
                <IconButton icon="close" label={t('common.close')} onClick={() => setSelected(null)} />
              </div>
              <ItemFacts pack={pack} item={item} />
            </div>
          ) : (
            <p className={s.hint}>{t('explore.hint')}</p>
          )}
        </div>
      ) : (
        <div className={s.list}>
          <label className={s.search}>
            <span className="visually-hidden">{t('explore.search')}</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('explore.searchPlaceholder')}
              autoComplete="off"
              enterKeyHint="search"
            />
          </label>
          {groups.length === 0 && (
            <EmptyState
              title={t('explore.noResults')}
              body={t('explore.noResultsBody', { query })}
              action={
                <Button variant="secondary" onClick={() => setQuery('')}>
                  {t('explore.clearSearch')}
                </Button>
              }
            />
          )}
          {groups.map(([group, items]) => (
            <section key={group}>
              {group && (
                <h2 className={s.group}>{t('explore.group', { label: pack.attributes[0]?.label, value: group, count: items.length })}</h2>
              )}
              <ul className={s.items}>
                {items.map((i) => (
                  <li key={i.id}>
                    <button
                      type="button"
                      className={s.row}
                      onClick={() => {
                        if (!pack.map) return
                        setSelected(i.id)
                        setFocus(i.id)
                        setView('map')
                      }}
                    >
                      <span className={s.rowName}>{i.name}</span>
                      {i.parts.length > 1 && <span className={s.rowParts}>{i.parts.filter((p) => p !== i.name).join(', ')}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Screen>
  )
}
