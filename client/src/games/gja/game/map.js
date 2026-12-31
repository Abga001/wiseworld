// Grand Job Auto: the town. Everything here is read from data/town.json, a Tiled map
// (mapeditor.org). Edit the map in Tiled; this file turns it into shapes, collisions and routes.
//
// Layers in town.json (all object layers):
//   districts  polygons, name shown in the HUD, optional "tint" ground colour
//   water      polylines with a "width" (rivers) or ellipses (ponds)
//   parks      polygons
//   paths      polylines with a "width" (footpaths in parks)
//   roads      polylines with a "width" (curves are smoothed), or an ellipse (a roundabout)
//   buildings  rectangles. Named after a place id (library, cafe, ...) = interactive, door on the bottom edge
//   carparks   rectangles filled with parked cars
//   props      points: carStart, crossing, bench, busstop
import town from '../data/town.json' with { type: 'json' }
import { LOCATIONS } from '../data/shiftContent.js'

export const WORLD = { width: town.width * town.tilewidth, height: town.height * town.tileheight }
export const PAVE = 16 // pavement either side of every road
const layer = (name) => town.layers.find((l) => l.name === name)?.objects || []
const prop = (o, key, fallback) => o.properties?.find((p) => p.name === key)?.value ?? fallback

export function smooth(pts, steps = 10) {
  if (pts.length < 3) return pts
  const out = []
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t
      const f = (k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)
      out.push({ x: f('x'), y: f('y') })
    }
  }
  out.push(pts[pts.length - 1])
  return out
}
const points = (o) => (o.polyline || o.polygon || []).map((p) => ({ x: o.x + p.x, y: o.y + p.y }))
const ring = (o, n = 48) => {
  const cx = o.x + o.width / 2, cy = o.y + o.height / 2
  return Array.from({ length: n + 1 }, (_, i) => ({ x: cx + Math.cos((i / n) * Math.PI * 2) * o.width / 2, y: cy + Math.sin((i / n) * Math.PI * 2) * o.height / 2 }))
}

export const ROADS = layer('roads').map((o) => ({
  name: o.name, width: prop(o, 'width', 64), closed: !!o.ellipse,
  pts: o.ellipse ? ring(o) : prop(o, 'smooth', true) ? smooth(points(o)) : points(o),
}))
export const RIVERS = layer('water').filter((o) => o.polyline).map((o) => ({ name: o.name, width: prop(o, 'width', 120), pts: smooth(points(o)) }))
export const PONDS = layer('water').filter((o) => o.ellipse).map((o) => ({ name: o.name, cx: o.x + o.width / 2, cy: o.y + o.height / 2, rx: o.width / 2, ry: o.height / 2 }))
export const PARKS = layer('parks').map((o) => ({ name: o.name, pts: points(o) }))
export const PATHS = layer('paths').map((o) => ({ width: prop(o, 'width', 18), pts: smooth(points(o)) }))
export const DISTRICTS = layer('districts').map((o) => ({ name: o.name, tint: prop(o, 'tint', ''), pts: points(o) }))
export const CARPARKS = layer('carparks').map((o) => ({ name: o.name, x: o.x, y: o.y, w: o.width, h: o.height }))
export const PROPS = layer('props').map((o) => ({ type: o.type, x: o.x, y: o.y }))
export const BUILDINGS = layer('buildings').map((o) => ({
  id: LOCATIONS[o.name] ? o.name : null, x: o.x, y: o.y, w: o.width, h: o.height,
  style: prop(o, 'style', ''), sign: prop(o, 'sign', ''), doorOffset: prop(o, 'doorOffset', 0),
}))

// Interactive places: the location data from shiftContent plus where it is on the map.
export const PLACES = BUILDINGS.filter((b) => b.id).map((b) => ({
  ...LOCATIONS[b.id], x: b.x, y: b.y, w: b.w, h: b.h, style: b.style,
  doorX: b.x + b.w / 2 + b.doorOffset, doorY: b.y + b.h + 22,
}))
export const POSITION = Object.fromEntries(PLACES.map((p) => [p.id, p]))
export const START = { x: POSITION.home.doorX, y: POSITION.home.doorY + 14 }
const carProp = PROPS.find((p) => p.type === 'carStart')
export const CAR_START = carProp ? { x: carProp.x, y: carProp.y } : { x: START.x + 70, y: START.y + 40 }

// ---------------------------------------------------------------- collision grid
export const CELL = 8
const GW = Math.ceil(WORLD.width / CELL), GH = Math.ceil(WORLD.height / CELL)
export const F = { ROAD: 1, PAVE: 2, WATER: 4, BUILD: 8 }
const grid = new Uint8Array(GW * GH)

function stamp(pts, half, flag) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1]
    const x0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - half) / CELL)), x1 = Math.min(GW - 1, Math.ceil((Math.max(a.x, b.x) + half) / CELL))
    const y0 = Math.max(0, Math.floor((Math.min(a.y, b.y) - half) / CELL)), y1 = Math.min(GH - 1, Math.ceil((Math.max(a.y, b.y) + half) / CELL))
    const dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy || 1
    for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) {
      const px = gx * CELL + CELL / 2, py = gy * CELL + CELL / 2
      const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / len2))
      const ex = a.x + dx * t - px, ey = a.y + dy * t - py
      if (ex * ex + ey * ey <= half * half) grid[gy * GW + gx] |= flag
    }
  }
}
for (const r of RIVERS) stamp(r.pts, r.width / 2, F.WATER)
for (const p of PONDS) for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
  const nx = (gx * CELL + CELL / 2 - p.cx) / p.rx, ny = (gy * CELL + CELL / 2 - p.cy) / p.ry
  if (nx * nx + ny * ny <= 1) grid[gy * GW + gx] |= F.WATER
}
for (const r of ROADS) { stamp(r.pts, r.width / 2 + PAVE, F.PAVE); stamp(r.pts, r.width / 2, F.ROAD) }
for (const c of CARPARKS)
  for (let gy = Math.floor(c.y / CELL); gy < Math.ceil((c.y + c.h) / CELL); gy++)
    for (let gx = Math.floor(c.x / CELL); gx < Math.ceil((c.x + c.w) / CELL); gx++)
      if (gx >= 0 && gy >= 0 && gx < GW && gy < GH) grid[gy * GW + gx] |= F.PAVE
for (const b of BUILDINGS) {
  if (b.style === 'notice') continue
  for (let gy = Math.floor(b.y / CELL); gy < Math.ceil((b.y + b.h) / CELL); gy++)
    for (let gx = Math.floor(b.x / CELL); gx < Math.ceil((b.x + b.w) / CELL); gx++)
      if (gx >= 0 && gy >= 0 && gx < GW && gy < GH) grid[gy * GW + gx] |= F.BUILD
}

export function flagsAt(x, y) {
  const gx = Math.floor(x / CELL), gy = Math.floor(y / CELL)
  if (gx < 0 || gy < 0 || gx >= GW || gy >= GH) return 255
  return grid[gy * GW + gx]
}
const walkCell = (f) => f !== 255 && !(f & F.BUILD) && (!(f & F.WATER) || (f & (F.ROAD | F.PAVE)))
const driveCell = (f) => f !== 255 && !(f & F.BUILD) && (f & (F.ROAD | F.PAVE))

// The player's feet (on foot) or the car's footprint must be on allowed ground.
export function canOccupy(x, y, inCar) {
  if (inCar) {
    for (const [dx, dy] of [[-24, -14], [0, -14], [24, -14], [-24, 0], [0, 0], [24, 0], [-24, 14], [0, 14], [24, 14]])
      if (!driveCell(flagsAt(x + dx, y + dy))) return false
    return true
  }
  for (const [dx, dy] of [[-10, -12], [10, -12], [-10, 0], [10, 0], [0, -6]])
    if (!walkCell(flagsAt(x + dx, y + dy))) return false
  return true
}

export function onRoad(x, y) { return !!(flagsAt(x, y) & F.ROAD) }

export function districtAt(x, y) {
  for (const d of DISTRICTS) {
    let inside = false
    for (let i = 0, j = d.pts.length - 1; i < d.pts.length; j = i++) {
      const a = d.pts[i], b = d.pts[j]
      if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside
    }
    if (inside) return d.name
  }
  return 'Wise Town'
}

// ---------------------------------------------------------------- route assist
// Breadth-first search on a 16px grid, then "string pulling" so the route follows
// straight lines and curves instead of a staircase. Never crosses buildings or water.
const STEP = 16, RW = Math.floor(WORLD.width / STEP), RH = Math.floor(WORLD.height / STEP)
const routeCache = { false: null, true: null }
function passable(inCar) {
  if (routeCache[inCar]) return routeCache[inCar]
  const ok = new Uint8Array(RW * RH)
  for (let i = 0; i < ok.length; i++) ok[i] = canOccupy((i % RW) * STEP + STEP / 2, Math.floor(i / RW) * STEP + STEP / 2, inCar) ? 1 : 0
  return (routeCache[inCar] = ok)
}
function clear(a, b, inCar) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6)
  for (let i = 1; i < n; i++) if (!canOccupy(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n, inCar)) return false
  return true
}
export function routeThroughTown(from, to, inCar = false) {
  const ok = passable(inCar)
  const pt = (id) => ({ x: (id % RW) * STEP + STEP / 2, y: Math.floor(id / RW) * STEP + STEP / 2 })
  const nearest = (p) => {
    let best = -1, d = Infinity
    for (let i = 0; i < ok.length; i++) if (ok[i]) { const q = pt(i), n = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (n < d) { d = n; best = i } }
    return best
  }
  const start = nearest(from), finish = nearest(to)
  if (start < 0 || finish < 0) return []
  const parent = new Int32Array(ok.length).fill(-1)
  parent[start] = start
  const queue = [start]
  for (let head = 0; head < queue.length && parent[finish] === -1; head++) {
    const id = queue[head], x = id % RW
    const nb = [x > 0 ? id - 1 : -1, x < RW - 1 ? id + 1 : -1, id - RW, id + RW,
      x > 0 ? id - RW - 1 : -1, x < RW - 1 ? id - RW + 1 : -1, x > 0 ? id + RW - 1 : -1, x < RW - 1 ? id + RW + 1 : -1]
    for (const n of nb) if (n >= 0 && n < ok.length && ok[n] && parent[n] === -1) { parent[n] = id; queue.push(n) }
  }
  if (parent[finish] === -1) return []
  const path = []
  for (let id = finish; id !== start; id = parent[id]) path.unshift(pt(id))
  path.unshift(pt(start))
  const out = [path[0]]
  let i = 0
  while (i < path.length - 1) {
    let j = Math.min(path.length - 1, i + 48)
    while (j > i + 1 && !clear(path[i], path[j], inCar)) j--
    out.push(path[j]); i = j
  }
  return out
}
