// Grand Job Auto city engine: the map, your scooter, the traffic and the clock, drawn on a canvas.
// It knows nothing about missions. It tells the React screens what happens through `ui`.
import { CONFIG, LAYOUT, PLACES } from './content'

const T = 16                                  // one tile, in canvas dots
const COLS = 2 + LAYOUT[0].length * 8, ROWS = 2 + LAYOUT.length * 8
export const WORLD = { w: COLS * T, h: ROWS * T }
const VW = 195                                // the view is 195 dots wide, then scaled up
const INK = '#0c0c1c', ROAD = '#5d6178', PAVE = '#b9bccb', PAVE_LINE = '#a9acbc', GRASS = '#4a8f4a'
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export function track(event, data = {}) {
  window.dispatchEvent(new CustomEvent('grandjobauto', { detail: { event, ...data } }))
}

/* ---------- the map: blocks of pavement with one building each, roads between ---------- */
function buildMap() {
  const places = {}, solids = []
  LAYOUT.forEach((row, by) => row.forEach((id, bx) => {
    const ox = (2 + bx * 8) * T, oy = (2 + by * 8) * T
    const block = { x: ox, y: oy, w: 6 * T, h: 6 * T }
    const place = { id, ...PLACES[id], block }
    if (id !== 'park') {
      place.rect = { x: ox + T, y: oy + T, w: 4 * T, h: 4 * T }
      place.door = { x: ox + 3 * T, y: oy + 5 * T + 7 }
      solids.push(place.rect)
    }
    places[id] = place
  }))
  return { places, solids }
}

/* small pixel pictures, drawn once */
function pixelCanvas(rows, pal, k = 1) {
  const c = document.createElement('canvas')
  c.width = rows[0].length * k; c.height = rows.length * k
  const g = c.getContext('2d')
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x * k, y * k, k, k) } }))
  return c
}
const SCOOTER = [ // facing up, seen from above: helmet in the middle
  '....KK....',
  '...KTTK...',
  '..KBBBBK..',
  '..KGBBGK..',
  '.KWWWWWWK.',
  '.KWRWWRWK.',
  '.KWRWWRWK.',
  '.KWWWWWWK.',
  '..KBBBBK..',
  '..KBBBBK..',
  '...KTTK...',
  '....KK....',
]
const DIAMOND = ['...KK...', '..KYYK..', '.KYYWYK.', 'KYYYYWYK', 'KYYYYYYK', '.KYYYYK.', '..KYYK..', '...KK...']
const TREE = ['..GGGG..', '.GGLLGG.', 'GGLGGGGG', 'GGGGGLGG', 'GGGGGGGG', '.GGGGGG.', '..GKKG..', '...KK...']

export function createCity({ canvas, box, ui }) {
  const ctx = canvas.getContext('2d')
  const { places, solids } = buildMap()
  const home = places.home.door
  let VH = 400, raf = 0, last = 0, alive = true
  const S = {
    p: { x: home.x, y: home.y + 6, vx: 0, vy: 0, dir: 2, hurt: 0 },
    input: { x: 0, y: 0 }, keys: new Set(),
    cam: { x: 0, y: 0 },
    clockOn: false, paused: false, minute: CONFIG.dayStart, acc: 0,
    targets: [], near: null, t: 0, cars: [],
  }
  const sprites = {
    scooter: pixelCanvas(SCOOTER, { K: INK, T: '#8a8aa0', B: '#d0302f', G: '#8e1c1c', W: '#F4F1E8', R: '#E8553D' }),
    diamond: pixelCanvas(DIAMOND, { K: INK, Y: '#F2B705', W: '#fff7c2' }, 2),
    tree: pixelCanvas(TREE, { G: '#2f7a3a', L: '#4fae5a', K: '#5d4630' }, 2),
  }

  /* ---------- traffic: cars drive along the road lanes and wrap round ---------- */
  const CAR_COLORS = ['#2B5FB4', '#F2B705', '#1B7F52', '#7a4fd0', '#f4f1e8', '#E8553D']
  function makeCars() {
    S.cars = []
    const rowsY = [0, 8, 16, 24, 32].filter((r) => r < ROWS).map((r) => r * T)
    const colsX = [0, 8, 16, 24].filter((c) => c < COLS).map((c) => c * T)
    for (let i = 0; i < 7; i++) {
      const horiz = i % 2 === 0, dir = i % 4 < 2 ? 1 : -1
      const speed = 34 + ((i * 13) % 20)
      if (horiz) {
        const y = rowsY[(i * 3) % rowsY.length] + (dir > 0 ? 24 : 8)
        S.cars.push({ horiz, dir, speed, x: (i * 97) % WORLD.w, y, color: CAR_COLORS[i % CAR_COLORS.length] })
      } else {
        const x = colsX[(i * 5) % colsX.length] + (dir > 0 ? 8 : 24)
        S.cars.push({ horiz, dir, speed, x, y: (i * 131) % WORLD.h, color: CAR_COLORS[i % CAR_COLORS.length] })
      }
    }
  }
  const carBox = (c) => (c.horiz ? { x: c.x - 9, y: c.y - 5, w: 18, h: 10 } : { x: c.x - 5, y: c.y - 9, w: 10, h: 18 })

  /* ---------- size ---------- */
  function resize() {
    const r = box.getBoundingClientRect()
    if (!r.width) return
    VH = clamp(Math.round((VW * r.height) / r.width), 200, WORLD.h)
    canvas.width = VW; canvas.height = VH
    ctx.imageSmoothingEnabled = false
  }

  /* ---------- moving ---------- */
  const hits = (x, y) => {
    if (x < 5 || y < 5 || x > WORLD.w - 5 || y > WORLD.h - 5) return true
    return solids.some((r) => x + 5 > r.x && x - 5 < r.x + r.w && y + 5 > r.y && y - 5 < r.y + r.h)
  }
  function step(dt) {
    S.t += dt
    const p = S.p
    // input: the stick, or the arrow keys
    let ix = S.input.x, iy = S.input.y
    if (S.keys.size) {
      ix = (S.keys.has('right') ? 1 : 0) - (S.keys.has('left') ? 1 : 0)
      iy = (S.keys.has('down') ? 1 : 0) - (S.keys.has('up') ? 1 : 0)
      const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m }
    }
    if (S.paused) { ix = 0; iy = 0 }
    const MAX = 78
    p.vx += (ix * MAX - p.vx) * Math.min(1, dt * 6)
    p.vy += (iy * MAX - p.vy) * Math.min(1, dt * 6)
    const nx = p.x + p.vx * dt
    if (hits(nx, p.y)) p.vx = 0; else p.x = nx
    const ny = p.y + p.vy * dt
    if (hits(p.x, ny)) p.vy = 0; else p.y = ny
    if (Math.hypot(p.vx, p.vy) > 10) p.dir = Math.abs(p.vx) > Math.abs(p.vy) ? (p.vx > 0 ? 1 : 3) : (p.vy > 0 ? 2 : 0)
    p.hurt = Math.max(0, p.hurt - dt)

    // traffic
    if (!S.paused) {
      for (const c of S.cars) {
        if (c.horiz) { c.x += c.dir * c.speed * dt; if (c.x > WORLD.w + 20) c.x = -20; if (c.x < -20) c.x = WORLD.w + 20 }
        else { c.y += c.dir * c.speed * dt; if (c.y > WORLD.h + 20) c.y = -20; if (c.y < -20) c.y = WORLD.h + 20 }
        const b = carBox(c)
        if (S.clockOn && !p.hurt && p.x + 4 > b.x && p.x - 4 < b.x + b.w && p.y + 4 > b.y && p.y - 4 < b.y + b.h) {
          p.hurt = 1.6
          const dx = p.x - c.x, dy = p.y - c.y, m = Math.hypot(dx, dy) || 1
          p.vx = (dx / m) * 160; p.vy = (dy / m) * 160
          ui.crash()
        }
      }
    }

    // the clock
    if (S.clockOn && !S.paused) {
      S.acc += dt
      while (S.acc >= CONFIG.secondsPerMinute && S.clockOn) { S.acc -= CONFIG.secondsPerMinute; tick(1) }
    }

    // which door are you at?
    let near = null
    for (const pl of Object.values(places)) {
      if (pl.door && Math.abs(p.x - pl.door.x) < 14 && Math.abs(p.y - pl.door.y) < 12) near = pl.id
    }
    if (near !== S.near) { S.near = near; ui.near(near) }

    S.cam.x = clamp(p.x - VW / 2, 0, WORLD.w - VW)
    S.cam.y = clamp(p.y - VH / 2, 0, WORLD.h - VH)
  }
  function tick(n) {
    S.minute += n
    ui.clock(S.minute)
    if (S.minute >= CONFIG.dayEnd && S.clockOn) { S.clockOn = false; ui.dayOver() }
  }

  /* ---------- drawing ---------- */
  function drawPlace(pl) {
    const { block } = pl
    if (pl.id === 'park') {
      ctx.fillStyle = GRASS; ctx.fillRect(block.x, block.y, block.w, block.h)
      ctx.fillStyle = '#c9b48f'; ctx.fillRect(block.x + 2 * T + 8, block.y, 16, block.h)
      for (const [tx, ty] of [[8, 8], [62, 12], [10, 60], [64, 66], [30, 34]]) ctx.drawImage(sprites.tree, block.x + tx, block.y + ty)
      return
    }
    const r = pl.rect
    ctx.fillStyle = '#2c2a3a'; ctx.fillRect(r.x - 1, r.y - 1, r.w + 2, r.h + 3)
    ctx.fillStyle = pl.color; ctx.fillRect(r.x, r.y, r.w, r.h)
    ctx.fillStyle = 'rgba(0,0,0,.12)'
    for (let y = r.y + 22; y < r.y + r.h - 10; y += 8) ctx.fillRect(r.x + 5, y, r.w - 10, 2)
    // name on the roof
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(r.x + 2, r.y + 4, r.w - 4, 12)
    ctx.fillStyle = INK; ctx.font = '8px "Press Start 2P", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(pl.label, r.x + r.w / 2, r.y + 11)
    // the door and its awning
    ctx.fillStyle = INK; ctx.fillRect(pl.door.x - 6, r.y + r.h - 8, 12, 8)
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(pl.door.x - 9, r.y + r.h - 11, 18, 3)
  }
  function drawRoadMarks() {
    ctx.fillStyle = '#f4f1e8'
    for (let r = 0; r < ROWS; r += 8) {          // across
      const y = r * T + T - 1
      for (let x = 0; x < WORLD.w; x += 12) if (((x / T) | 0) % 8 > 1) ctx.fillRect(x, y, 6, 2)
    }
    for (let c = 0; c < COLS; c += 8) {          // down
      const x = c * T + T - 1
      for (let y = 0; y < WORLD.h; y += 12) if (((y / T) | 0) % 8 > 1) ctx.fillRect(x, y, 2, 6)
    }
  }
  function drawCar(c) {
    const b = carBox(c)
    ctx.fillStyle = INK; ctx.fillRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2)
    ctx.fillStyle = c.color; ctx.fillRect(b.x, b.y, b.w, b.h)
    ctx.fillStyle = '#bfe3ff'
    if (c.horiz) { const fx = c.dir > 0 ? b.x + b.w - 6 : b.x + 2; ctx.fillRect(fx, b.y + 2, 4, b.h - 4) }
    else { const fy = c.dir > 0 ? b.y + b.h - 6 : b.y + 2; ctx.fillRect(b.x + 2, fy, b.w - 4, 4) }
  }
  function draw() {
    ctx.save()
    ctx.translate(-Math.round(S.cam.x), -Math.round(S.cam.y))
    ctx.fillStyle = ROAD; ctx.fillRect(0, 0, WORLD.w, WORLD.h)
    drawRoadMarks()
    for (const pl of Object.values(places)) {
      ctx.fillStyle = PAVE; ctx.fillRect(pl.block.x, pl.block.y, pl.block.w, pl.block.h)
      ctx.fillStyle = PAVE_LINE
      for (let i = 1; i < 6; i++) { ctx.fillRect(pl.block.x + i * T, pl.block.y, 1, pl.block.h); ctx.fillRect(pl.block.x, pl.block.y + i * T, pl.block.w, 1) }
    }
    for (const pl of Object.values(places)) drawPlace(pl)
    for (const c of S.cars) drawCar(c)
    // mission markers over the doors
    const bob = calm ? 0 : Math.round(Math.sin(S.t * 5) * 2)
    for (const id of S.targets) { const d = places[id]?.door; if (d) ctx.drawImage(sprites.diamond, d.x - 8, places[id].rect.y - 20 + bob) }
    // you
    const p = S.p
    if (!(p.hurt > 0 && Math.floor(p.hurt * 10) % 2)) {
      ctx.save(); ctx.translate(Math.round(p.x), Math.round(p.y)); ctx.rotate((p.dir * Math.PI) / 2)
      ctx.drawImage(sprites.scooter, -5, -6); ctx.restore()
    }
    ctx.restore()
    drawPointer()
  }
  /* an arrow at the edge of the screen pointing to the nearest goal */
  function drawPointer() {
    if (!S.targets.length || !S.clockOn) return
    const p = S.p
    let best = null, bd = Infinity
    for (const id of S.targets) { const d = places[id]?.door; if (!d) continue; const dist = Math.hypot(d.x - p.x, d.y - p.y); if (dist < bd) { bd = dist; best = d } }
    if (!best) return
    const sx = best.x - S.cam.x, sy = best.y - S.cam.y
    if (sx > 4 && sx < VW - 4 && sy > 4 && sy < VH - 4) return
    const cx = VW / 2, cy = VH / 2, a = Math.atan2(sy - cy, sx - cx)
    const m = 12, ex = clamp(cx + Math.cos(a) * 1000, m, VW - m), ey = clamp(cy + Math.sin(a) * 1000, m + 40, VH - m - 40)
    ctx.save(); ctx.translate(Math.round(ex), Math.round(ey)); ctx.rotate(a)
    ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-6, -7); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill()
    ctx.fillStyle = '#F2B705'; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, -5); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill()
    ctx.restore()
  }

  /* ---------- loop and keys ---------- */
  function loop(now) {
    if (!alive) return
    const dt = document.hidden ? 0 : Math.min(0.05, (now - last) / 1000); last = now
    step(dt); draw()
    raf = requestAnimationFrame(loop)
  }
  const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' }
  const kd = (e) => {
    const k = KEYS[e.code]
    if (k && S.clockOn && !S.paused) { e.preventDefault(); S.keys.add(k) }
    if ((e.code === 'Space' || e.code === 'Enter') && S.clockOn && !S.paused && S.near && e.target === document.body) { e.preventDefault(); ui.action() }
  }
  const ku = (e) => { const k = KEYS[e.code]; if (k) S.keys.delete(k) }
  const observer = new ResizeObserver(() => { resize(); draw() })

  // for automated tests only: ?debug=gja lets a test move you and skip time
  if (/[?&]debug=gja\b/.test(location.search)) window.__gja = { S, places, tick }

  makeCars(); resize()
  addEventListener('keydown', kd); addEventListener('keyup', ku)
  observer.observe(box)
  raf = requestAnimationFrame((t) => { last = t; loop(t) })

  return {
    places,
    startDay() {
      Object.assign(S.p, { x: home.x, y: home.y + 6, vx: 0, vy: 0, dir: 2, hurt: 0 })
      S.minute = CONFIG.dayStart; S.acc = 0; S.clockOn = true; S.paused = false; S.targets = []; S.near = null
      ui.clock(S.minute)
    },
    stopDay() { S.clockOn = false; S.keys.clear() },
    pause(on) { S.paused = on; if (on) S.keys.clear() },
    setInput(x, y) { S.input.x = x; S.input.y = y },
    setTargets(ids) { S.targets = ids },
    addMinutes(n) { if (S.clockOn) tick(n) },
    minute: () => S.minute,
    destroy() {
      alive = false; cancelAnimationFrame(raf)
      if (window.__gja?.S === S) delete window.__gja
      removeEventListener('keydown', kd); removeEventListener('keyup', ku); observer.disconnect()
    },
  }
}
