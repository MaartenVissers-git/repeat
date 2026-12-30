export interface ViewBox {
  x: number
  y: number
  w: number
  h: number
}

export interface BBox {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

/** Bounding box of an SVG path made of M/L/Z commands with absolute coordinates. */
export function pathBBox(d: string): BBox {
  const nums = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? []
  const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const x = nums[i]!
    const y = nums[i + 1]!
    if (x < box.minX) box.minX = x
    if (x > box.maxX) box.maxX = x
    if (y < box.minY) box.minY = y
    if (y > box.maxY) box.maxY = y
  }
  return box
}

/** Scale and offset of a viewBox drawn with preserveAspectRatio "xMidYMid meet" in a box of w x h pixels. */
export function fit(vb: ViewBox, w: number, h: number) {
  const scale = Math.min(w / vb.w, h / vb.h)
  return { scale, offsetX: (w - vb.w * scale) / 2, offsetY: (h - vb.h * scale) / 2 }
}

/** Pixel position inside the element to map coordinates. */
export function toMap(vb: ViewBox, w: number, h: number, px: number, py: number) {
  const { scale, offsetX, offsetY } = fit(vb, w, h)
  return { x: vb.x + (px - offsetX) / scale, y: vb.y + (py - offsetY) / scale }
}

/** Zoom by `factor` (<1 zooms in) keeping the map point (cx, cy) in place. */
export function zoomAt(vb: ViewBox, factor: number, cx: number, cy: number): ViewBox {
  return { x: cx - (cx - vb.x) * factor, y: cy - (cy - vb.y) * factor, w: vb.w * factor, h: vb.h * factor }
}

/** Keeps the view between "whole map" and `maxZoom` times closer, with the map always partly in view. */
export function clampView(vb: ViewBox, full: ViewBox, maxZoom: number): ViewBox {
  const factor = Math.min(Math.max(vb.w, full.w / maxZoom), full.w) / vb.w
  const cx = vb.x + vb.w / 2
  const cy = vb.y + vb.h / 2
  const w = vb.w * factor
  const h = vb.h * factor
  const ncx = Math.min(Math.max(cx, full.x), full.x + full.w)
  const ncy = Math.min(Math.max(cy, full.y), full.y + full.h)
  return { x: ncx - w / 2, y: ncy - h / 2, w, h }
}

/** A view centred on a box, with some context around it. */
export function viewAround(box: BBox, full: ViewBox, minWidthFraction = 0.3): ViewBox {
  const aspect = full.h / full.w
  const w = Math.min(full.w, Math.max((box.maxX - box.minX) * 3, ((box.maxY - box.minY) * 3) / aspect, full.w * minWidthFraction))
  const h = w * aspect
  const cx = (box.minX + box.maxX) / 2
  const cy = (box.minY + box.maxY) / 2
  return { x: cx - w / 2, y: cy - h / 2, w, h }
}
