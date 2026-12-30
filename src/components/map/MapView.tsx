import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { Pack, PackItem } from '../../domain/pack'
import { Icon } from '../ui/Icon'
import { clampView, fit, pathBBox, toMap, viewAround, zoomAt, type ViewBox } from './geometry'
import s from './MapView.module.css'

export type Tone = 'default' | 'level1' | 'level2' | 'highlight' | 'good' | 'bad' | 'dim'

export interface MapTap {
  /** The item right under the finger, if any. */
  id: string | null
  /** Items within a finger's width of the tap: small gemeenten are hard to hit exactly. */
  nearby: string[]
}

interface MapViewProps {
  map: NonNullable<Pack['map']>
  items: readonly PackItem[]
  tone?: (id: string) => Tone
  /** Draw a circle around this item when it is too small to see. */
  ring?: string | null
  /** 'auto': names appear as you zoom in. Or a list of ids to always label. */
  labels?: 'auto' | 'none' | readonly string[]
  onTap?: (tap: MapTap) => void
  /** Zoom to this item when it changes. */
  focus?: string | null
  /** false: a static picture (no zoom, no gestures), e.g. a thumbnail. */
  interactive?: boolean
  ariaLabel: string
}

const MAX_ZOOM = 10
const TAP_SLOP_PX = 8
const TAP_RADIUS_PX = 14
const LABEL_PX = 12
const MIN_CONTROLS_HEIGHT = 170

export function MapView({ map, items, tone, ring, labels = 'none', onTap, focus, interactive = true, ariaLabel }: MapViewProps) {
  const { t } = useTranslation()
  const full = useMemo<ViewBox>(() => ({ x: 0, y: 0, w: map.width, h: map.height }), [map.width, map.height])
  const boxes = useMemo(() => new Map(items.map((i) => [i.id, pathBBox(i.shape ?? '')])), [items])
  const viewFor = (id: string | null | undefined) => {
    const box = id ? boxes.get(id) : undefined
    return box ? clampView(viewAround(box, full), full, MAX_ZOOM) : full
  }
  const [vb, setVb] = useState<ViewBox>(() => viewFor(focus))
  const [size, setSize] = useState({ w: 1, h: 1 })
  const boxRef = useRef<HTMLDivElement>(null)

  // Move the view when the requested item changes (e.g. picked from the list).
  const [shownFocus, setShownFocus] = useState(focus)
  if (focus !== shownFocus) {
    setShownFocus(focus)
    setVb(viewFor(focus))
  }

  // Track the element size, for pixel <-> map conversions.
  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setSize({ w: entry.contentRect.width || 1, h: entry.contentRect.height || 1 })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const { scale } = fit(vb, size.w, size.h)
  const unitsPerPx = 1 / scale

  // --- Gestures: one finger pans, two fingers pinch, a short touch without movement is a tap.
  const gesture = useRef<{
    pointers: Map<number, { x: number; y: number }>
    startVb: ViewBox
    start: { x: number; y: number; dist: number; mid: { x: number; y: number } }
    moved: boolean
    multi: boolean
  } | null>(null)

  const local = (e: { clientX: number; clientY: number }) => {
    const r = boxRef.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const snapshot = (pointers: Map<number, { x: number; y: number }>) => {
    const pts = [...pointers.values()]
    const a = pts[0]!
    const b = pts[1] ?? a
    return { x: a.x, y: a.y, dist: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }
  }

  function onPointerDown(e: ReactPointerEvent) {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const g = gesture.current ?? {
      pointers: new Map(),
      startVb: vb,
      start: { x: 0, y: 0, dist: 0, mid: { x: 0, y: 0 } },
      moved: false,
      multi: false,
    }
    g.pointers.set(e.pointerId, local(e))
    g.startVb = vb
    g.start = snapshot(g.pointers)
    if (g.pointers.size > 1) g.multi = true
    gesture.current = g
  }

  function onPointerMove(e: ReactPointerEvent) {
    const g = gesture.current
    if (!g || !g.pointers.has(e.pointerId)) return
    g.pointers.set(e.pointerId, local(e))
    const now = snapshot(g.pointers)
    if (!g.moved && Math.hypot(now.x - g.start.x, now.y - g.start.y) < TAP_SLOP_PX && !g.multi) return
    g.moved = true
    const startScale = fit(g.startVb, size.w, size.h).scale
    if (g.pointers.size >= 2 && g.start.dist > 0) {
      const factor = g.start.dist / Math.max(now.dist, 1)
      const anchor = toMap(g.startVb, size.w, size.h, g.start.mid.x, g.start.mid.y)
      const zoomed = zoomAt(g.startVb, factor, anchor.x, anchor.y)
      const dx = (now.mid.x - g.start.mid.x) / (startScale / factor)
      const dy = (now.mid.y - g.start.mid.y) / (startScale / factor)
      setVb(clampView({ ...zoomed, x: zoomed.x - dx, y: zoomed.y - dy }, full, MAX_ZOOM))
    } else {
      const dx = (now.x - g.start.x) / startScale
      const dy = (now.y - g.start.y) / startScale
      setVb(clampView({ ...g.startVb, x: g.startVb.x - dx, y: g.startVb.y - dy }, full, MAX_ZOOM))
    }
  }

  function onPointerUp(e: ReactPointerEvent) {
    const g = gesture.current
    if (!g) return
    g.pointers.delete(e.pointerId)
    if (g.pointers.size > 0) {
      // One finger lifted from a pinch: continue as a pan from here.
      g.startVb = vb
      g.start = snapshot(g.pointers)
      return
    }
    gesture.current = null
    if (!g.moved && !g.multi && onTap && e.type === 'pointerup') onTap(hitTest(e.clientX, e.clientY))
  }

  function hitTest(clientX: number, clientY: number): MapTap {
    const idAt = (x: number, y: number) => {
      for (const el of document.elementsFromPoint(x, y)) {
        const id = (el as HTMLElement).dataset?.id
        if (id) return id
      }
      return null
    }
    const id = idAt(clientX, clientY)
    const nearby = new Set<string>(id ? [id] : [])
    for (let a = 0; a < 8; a++) {
      const angle = (a / 8) * Math.PI * 2
      const hit = idAt(clientX + Math.cos(angle) * TAP_RADIUS_PX, clientY + Math.sin(angle) * TAP_RADIUS_PX)
      if (hit) nearby.add(hit)
    }
    return { id, nearby: [...nearby] }
  }

  function onWheel(e: React.WheelEvent) {
    const p = local(e)
    const anchor = toMap(vb, size.w, size.h, p.x, p.y)
    setVb(clampView(zoomAt(vb, Math.pow(1.0015, e.deltaY), anchor.x, anchor.y), full, MAX_ZOOM))
  }

  const zoomButton = (factor: number) => setVb(clampView(zoomAt(vb, factor, vb.x + vb.w / 2, vb.y + vb.h / 2), full, MAX_ZOOM))

  // --- Labels: a name is shown once its gemeente is wide enough on screen to hold it.
  const labelled = (item: PackItem) => {
    if (labels === 'none') return false
    if (labels !== 'auto') return labels.includes(item.id)
    const box = boxes.get(item.id)!
    return (box.maxX - box.minX) / unitsPerPx > item.name.length * LABEL_PX * 0.5
  }

  const ringItem = ring ? items.find((i) => i.id === ring) : undefined
  const ringBox = ring ? boxes.get(ring) : undefined
  const ringSmall = ringBox && Math.max(ringBox.maxX - ringBox.minX, ringBox.maxY - ringBox.minY) / unitsPerPx < 28
  const zoomed = vb.w < full.w * 0.98

  return (
    <div className={s.wrap}>
      <div
        ref={boxRef}
        className={`${s.map} ${onTap ? s.tappable : ''} ${interactive ? '' : s.static}`}
        {...(interactive ? { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onWheel } : {})}
      >
        <svg viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} role="img" aria-label={ariaLabel} className={s.svg}>
          <g>
            {items.map((item) => (
              <path
                key={item.id}
                d={item.shape}
                data-id={item.id}
                className={`${s.shape} ${s[tone?.(item.id) ?? 'default']}`}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>
          {map.innerBorders && <path d={map.innerBorders} className={s.inner} vectorEffect="non-scaling-stroke" />}
          <path d={map.outline} className={s.outline} vectorEffect="non-scaling-stroke" />
          {ringItem?.label && ringSmall && (
            <circle
              cx={ringItem.label[0]}
              cy={ringItem.label[1]}
              r={18 * unitsPerPx}
              className={s.ring}
              vectorEffect="non-scaling-stroke"
            />
          )}
          <g className={s.labels} style={{ fontSize: LABEL_PX * unitsPerPx }}>
            {items.filter(labelled).map((item) =>
              item.label ? (
                <text key={item.id} x={item.label[0]} y={item.label[1]} dy="0.35em" strokeWidth={3 * unitsPerPx}>
                  {item.name}
                </text>
              ) : null,
            )}
          </g>
        </svg>
      </div>
      {/* On a map squeezed small (answer shown on a small phone) the buttons would cover it. */}
      {interactive && size.h >= MIN_CONTROLS_HEIGHT && (
        <div className={s.controls}>
          <button type="button" className={s.control} onClick={() => zoomButton(0.6)} aria-label={t('map.zoomIn')}>
            <Icon name="plus" size={20} />
          </button>
          <button type="button" className={s.control} onClick={() => zoomButton(1 / 0.6)} aria-label={t('map.zoomOut')} disabled={!zoomed}>
            <Icon name="minus" size={20} />
          </button>
          {zoomed && (
            <button type="button" className={s.control} onClick={() => setVb(full)} aria-label={t('map.reset')}>
              <Icon name="reset" size={18} />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
