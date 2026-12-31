import Phaser from 'phaser'
import { WORLD, PAVE, ROADS, RIVERS, PONDS, PARKS, PATHS, DISTRICTS, PROPS, CARPARKS, BUILDINGS, PLACES, POSITION, START, CAR_START, F, flagsAt, canOccupy, routeThroughTown } from '../map.js'
import { FIELDS } from '../../data/shiftContent.js'

// Vite imports every image at build time. No CDN or external script is used.
const art = import.meta.glob('../../assets/*.png', { eager: true, query: '?url', import: 'default' })
const keyFor = (path) => path.split('/').at(-1).replace('.png', '')
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const rect = (g, color, x, y, w, h, alpha = 1) => g.fillStyle(color, alpha).fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
const labelStyle = { fontFamily: '"Archivo Variable", Archivo, Arial, sans-serif', fontSize: '10px', fontStyle: 'bold', color: '#fff', resolution: 2 }
const INK = 0x18212a

// Wall, roof, trim. Interactive places keep their own colours; other buildings pick by style.
const PALETTE = {
  library: [0xb7a489, 0x705c4d, 0xe5d5b7], cafe: [0xc66654, 0x77393d, 0xffd3a7], tech: [0x58849c, 0x364d68, 0x8fd7df],
  charity: [0xa48aad, 0x624d70, 0xe6d1e7], home: [0xa7a18b, 0x784b46, 0xffdec2], care: [0xe9eee8, 0x426e71, 0x9fd6cf],
  works: [0xb3a36b, 0x67634f, 0xf5d17c], lab: [0x7aa88f, 0x436f66, 0xcae8cb], hotel: [0xbc9276, 0x724f49, 0xf8d8aa],
  council: [0x9aacc2, 0x52667b, 0xd6e4f3], garage: [0x929baa, 0x444e60, 0xdde7e8],
}
const STYLE_PALETTES = {
  shop: [[0xc98f5c, 0x6e4a3a, 0xf2d6a4], [0x7fa3a8, 0x3f5c66, 0xd3ecec], [0xb5866f, 0x5d3f3f, 0xf0cfb4]],
  office: [[0x8e9db0, 0x48566a, 0xc9d6e3], [0x6f8590, 0x34464f, 0xb9cfd6], [0xa3a7a0, 0x585d58, 0xdfe2d8]],
  houses: [[0xb0715a, 0x5b3b36, 0xf0d2b8], [0xc7b48f, 0x6a5242, 0xf6e7c6], [0x8e9f8a, 0x4c5a49, 0xdbe6cf]],
  clinic: [[0xeef1ec, 0x3f6f8d, 0x9cc6dd]],
  warehouse: [[0x8c9495, 0x4e5759, 0xc7cfcd], [0x9c8a6a, 0x5d5241, 0xd9c79a], [0x7c8f86, 0x44544c, 0xb7cbc0]],
}

export default class StreetScene extends Phaser.Scene {
  constructor() { super('StreetScene') }
  init({ bridge, initial }) {
    this.bridge = bridge; this.initial = initial || {}; this.field = this.initial.field || 'driver'
    this.isPausedForUI = true; this.inCar = false; this.dir = {}; this.target = 'library'; this.nearId = null
    this.lastPosition = 0; this.lastCrash = -10000
  }
  preload() { for (const [p, url] of Object.entries(art)) this.load.image(keyFor(p), url) }

  create() {
    this.physics.world.setBounds(0, 0, WORLD.width, WORLD.height)
    this.cameras.main.setBounds(0, 0, WORLD.width, WORLD.height)
    this.rng = mulberry(20261231)
    this.drawGround()
    this.makePropTextures()
    this.markers = new Map()
    BUILDINGS.forEach((b, i) => {
      if (b.style === 'notice') { this.drawNotice(POSITION[b.id] || b); return }
      this.drawBuilding(b, i)
    })
    for (const p of PLACES) this.drawMarker(p)
    this.placeProps()

    this.shadow = this.add.ellipse(START.x, START.y - 2, 30, 9, 0x15211a, 0.55).setDepth(START.y - 2)
    this.player = this.physics.add.sprite(START.x, START.y, this.field + '-0').setOrigin(0.5, 1).setScale(0.42)
    this.player.body.setSize(56, 36).setOffset(36, 120)
    this.carShadow = this.add.ellipse(CAR_START.x, CAR_START.y + 10, 70, 26, 0x172026, 0.5).setDepth(CAR_START.y)
    this.car = this.physics.add.sprite(CAR_START.x, CAR_START.y, 'car-2').setScale(0.42)
    this.car.body.setSize(120, 70, true)

    this.makeTraffic()

    this.prompt = this.add.text(0, 0, '', { ...labelStyle, fontSize: '12px', color: '#15191c', backgroundColor: '#f2b705', padding: { x: 7, y: 5 } }).setOrigin(0.5, 1).setDepth(5000).setVisible(false)
    this.targetPointer = this.add.triangle(0, 0, 0, 0, 12, 0, 6, 8, 0xf2b705).setDepth(5001).setVisible(false)
    this.cursors = this.input.keyboard.createCursorKeys(); this.keys = this.input.keyboard.addKeys('W,A,S,D,E,SPACE')
    this.input.keyboard.disableGlobalCapture()
    const act = (e) => { if (e?.repeat || (e?.code === 'Space' && ['BUTTON', 'A', 'INPUT'].includes(document.activeElement?.tagName))) return; this.handleAction() }
    this.input.keyboard.on('keydown-E', act); this.input.keyboard.on('keydown-SPACE', act)
    this.onInput = (d) => { this.dir = { ...this.dir, ...d }; if (Object.values(d).some(Boolean)) this.stopRoute() }
    this.onAction = () => this.handleAction()
    this.onStep = (dir) => { if (!this.isPausedForUI) { this.stopRoute(); this.stepDir = dir; this.stepFrames = 8 } }
    this.onPause = (paused) => { this.isPausedForUI = paused; if (paused) this.stopRoute(); this.dir = {}; this.stepFrames = 0; this.player.setVelocity(0, 0); this.car.setVelocity(0, 0); if (!paused) this.input.keyboard.resetKeys() }
    this.onField = (field) => { if (FIELDS.some((f) => f.id === field)) { this.field = field; this.player.setTexture(field + '-0') } }
    this.onTarget = (id) => { this.target = id; this.stopRoute(); this.updateMarkers() }
    this.onRoute = (id) => {
      if (this.isPausedForUI || !POSITION[id]) return
      if (this.route?.length) { this.stopRoute(); return }
      const p = POSITION[id], a = this.inCar ? this.car : this.player
      this.route = routeThroughTown(a, { x: p.doorX, y: p.doorY + (this.inCar ? 30 : 0) }, this.inCar)
      this.bridge.emit('ROUTING', this.route.length > 0)
    }
    this.onState = ({ applications, invitation, scam }) => { this.applied = applications; this.invited = invitation?.id; this.scam = scam; this.updateMarkers() }
    this.onReset = ({ field }) => {
      this.stopRoute(); this.inCar = false
      this.player.setPosition(START.x, START.y).setVisible(true); this.player.body.enable = true
      this.car.setPosition(CAR_START.x, CAR_START.y).setTexture('car-2')
      this.player.setVelocity(0, 0); this.car.setVelocity(0, 0)
      this.field = field; this.player.setTexture(field + '-0')
      this.cameras.main.startFollow(this.player, true, 0.16, 0.16); this.nearId = null; this.dir = {}; this.reportPosition()
    }
    const handlers = { MOBILE_INPUT: this.onInput, MOBILE_STEP: this.onStep, ROUTE: this.onRoute, MOBILE_ACTION: this.onAction, UI_PAUSE: this.onPause, FIELD: this.onField, TARGET: this.onTarget, SHIFT_STATE: this.onState, RESET: this.onReset }
    for (const [event, fn] of Object.entries(handlers)) this.bridge.on(event, fn)
    this.events.once('shutdown', () => {
      for (const [event, fn] of Object.entries(handlers)) this.bridge.off(event, fn)
      this.scale.off('resize', this.resizeCamera, this); this.input.keyboard.off('keydown-E', act); this.input.keyboard.off('keydown-SPACE', act)
    })
    this.scale.on('resize', this.resizeCamera, this); this.resizeCamera(this.scale.gameSize)
    this.cameras.main.startFollow(this.player, true, 0.18, 0.18)
    this.updateMarkers(); this.bridge.emit('READY'); this.reportPosition()
    if (location.search.includes('debug=gja')) window.__gja = this // test hook: ?debug=gja
  }
  resizeCamera(size) { this.cameras.main.setZoom(size.width < 560 ? Math.max(0.82, size.width / 360) : Math.min(1.85, Math.max(1.02, size.width / 660))) }

  // ------------------------------------------------------------ ground (one canvas at half size, scaled up 2x)
  drawGround() {
    const S = 0.5, key = 'gja-ground'
    if (this.textures.exists(key)) this.textures.remove(key)
    const tex = this.textures.createCanvas(key, Math.ceil(WORLD.width * S), Math.ceil(WORLD.height * S))
    const c = tex.getContext()
    c.setTransform(S, 0, 0, S, 0, 0); c.imageSmoothingEnabled = false; c.lineJoin = 'round'; c.lineCap = 'round'
    const poly = (pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))) }
    const stroke = (pts, width, color, closed) => { poly(pts); if (closed) c.closePath(); c.lineWidth = width; c.strokeStyle = color; c.stroke() }
    const rng = mulberry(7)
    const speckle = (count, test, colors, size = 4) => {
      for (let i = 0; i < count; i++) {
        const x = rng() * WORLD.width, y = rng() * WORLD.height
        if (!test(flagsAt(x, y))) continue
        c.fillStyle = colors[Math.floor(rng() * colors.length)]; c.fillRect(Math.floor(x / size) * size, Math.floor(y / size) * size, size, size)
      }
    }

    c.fillStyle = '#436b4f'; c.fillRect(0, 0, WORLD.width, WORLD.height)
    speckle(14000, (f) => f === 0, ['#4b7656', '#3d6248', '#527d59', '#3a5d44'])
    for (const d of DISTRICTS) if (d.tint) {
      poly(d.pts); c.closePath(); c.fillStyle = d.tint; c.fill()
      c.save(); poly(d.pts); c.closePath(); c.clip(); c.fillStyle = 'rgba(255,255,255,0.06)'
      for (let x = 0; x < WORLD.width; x += 24) c.fillRect(x, 0, 2, WORLD.height)
      for (let y = 0; y < WORLD.height; y += 24) c.fillRect(0, y, WORLD.width, 2)
      c.restore()
    }
    for (const p of PARKS) {
      poly(p.pts); c.closePath(); c.fillStyle = '#5b8f51'; c.fill(); c.lineWidth = 10; c.strokeStyle = '#3d6a3e'; c.stroke()
      c.save(); poly(p.pts); c.closePath(); c.clip(); c.fillStyle = '#679c5a'
      for (let i = 0; i < 900; i++) c.fillRect(Math.floor(rng() * WORLD.width / 4) * 4, Math.floor(rng() * WORLD.height / 4) * 4, 4, 4)
      c.restore()
    }
    for (const p of PATHS) { stroke(p.pts, p.width + 4, '#a89a74'); stroke(p.pts, p.width, '#d3c497') }
    // water: muddy bank, water, lighter middle
    for (const r of RIVERS) { stroke(r.pts, r.width + 20, '#6f6a4e'); stroke(r.pts, r.width + 8, '#5c7b6b'); stroke(r.pts, r.width, '#3b779e'); stroke(r.pts, r.width - 44, '#4686ad') }
    for (const p of PONDS) {
      c.beginPath(); c.ellipse(p.cx, p.cy, p.rx + 6, p.ry + 6, 0, 0, Math.PI * 2); c.fillStyle = '#6f6a4e'; c.fill()
      c.beginPath(); c.ellipse(p.cx, p.cy, p.rx, p.ry, 0, 0, Math.PI * 2); c.fillStyle = '#3f80a8'; c.fill()
    }
    speckle(2500, (f) => (f & F.WATER) && !(f & F.PAVE), ['#7fb4d0', '#5c9cc2'], 4)
    // pavements first (so junctions merge), then tarmac, then markings
    for (const r of ROADS) { stroke(r.pts, r.width + PAVE * 2, '#c5c3b4', r.closed); stroke(r.pts, r.width + PAVE * 2 - 6, '#a3a497', r.closed) }
    speckle(9000, (f) => (f & F.PAVE) && !(f & F.ROAD), ['#9a9b8e', '#b0b1a4'], 4)
    for (const cp of CARPARKS) {
      c.fillStyle = '#c5c3b4'; c.fillRect(cp.x - 4, cp.y - 4, cp.w + 8, cp.h + 8)
      c.fillStyle = '#3a3f4a'; c.fillRect(cp.x, cp.y, cp.w, cp.h)
      c.fillStyle = '#d9d6c8'
      for (const row of bayRows(cp)) for (let x = cp.x + 4; x <= cp.x + cp.w - 4; x += BAY) c.fillRect(x, row.y, 3, row.h)
    }
    for (const r of ROADS) { stroke(r.pts, r.width + 4, '#c9c7b8', r.closed); stroke(r.pts, r.width, '#30353f', r.closed); stroke(r.pts, r.width - 8, '#363b46', r.closed) }
    speckle(12000, (f) => f & F.ROAD, ['#2c313a', '#3e434e', '#40454f'], 4)
    c.setLineDash([22, 20])
    for (const r of ROADS) if (r.width >= 64 || r.closed) stroke(r.pts, 3, r.closed ? '#e9e4d2' : '#d8c483', r.closed)
    c.setLineDash([])
    // roundabout islands and bridges
    for (const r of ROADS.filter((x) => x.closed)) {
      const cx = r.pts.reduce((s, p) => s + p.x, 0) / r.pts.length, cy = r.pts.reduce((s, p) => s + p.y, 0) / r.pts.length
      const rad = dist(r.pts[0], { x: cx, y: cy }) - r.width / 2 - PAVE
      c.beginPath(); c.arc(cx, cy, rad, 0, Math.PI * 2); c.fillStyle = '#5b8f51'; c.fill()
      c.beginPath(); c.arc(cx, cy, rad * 0.45, 0, Math.PI * 2); c.fillStyle = '#c96a52'; c.fill()
      c.beginPath(); c.arc(cx, cy, rad * 0.25, 0, Math.PI * 2); c.fillStyle = '#f2b705'; c.fill()
    }
    for (const r of ROADS) {
      let run = []
      const flush = () => {
        if (run.length > 1) for (const side of [-1, 1]) {
          const off = run.map((p) => ({ x: p.x + p.nx * side * (r.width / 2 + PAVE + 2), y: p.y + p.ny * side * (r.width / 2 + PAVE + 2) }))
          stroke(off, 8, '#2a2f36'); stroke(off, 3, '#8e95a0')
        }
        run = []
      }
      r.pts.forEach((p, i) => {
        const q = r.pts[Math.min(r.pts.length - 1, i + 1)], o = r.pts[Math.max(0, i - 1)]
        const tx = q.x - o.x, ty = q.y - o.y, l = Math.hypot(tx, ty) || 1
        if (flagsAt(p.x, p.y) & F.WATER) run.push({ x: p.x, y: p.y, nx: -ty / l, ny: tx / l }); else flush()
      })
      flush()
    }
    // zebra crossings
    for (const pr of PROPS.filter((p) => p.type === 'crossing')) {
      const hit = nearestOnRoads(pr)
      if (!hit) continue
      c.save(); c.translate(hit.x, hit.y); c.rotate(Math.atan2(hit.ty, hit.tx)); c.fillStyle = '#ece8dc'
      for (let n = -hit.road.width / 2 + 6; n < hit.road.width / 2 - 6; n += 12) c.fillRect(-12, n, 24, 7)
      c.restore()
    }
    tex.refresh()
    this.add.image(0, 0, key).setOrigin(0).setScale(1 / S).setDepth(-20)
  }

  // ------------------------------------------------------------ buildings (each baked into its own texture)
  drawBuilding(b, index) {
    const place = b.id ? POSITION[b.id] : null
    const pal = (b.id && PALETTE[b.id]) || pick(STYLE_PALETTES[b.style] || STYLE_PALETTES.shop, index)
    const [wall, roof, trim] = pal, { w, h } = b, o = 6
    const g = this.make.graphics({ x: 0, y: 0, add: false })
    const R = Math.max(30, Math.min(64, Math.round(h * 0.4)))
    rect(g, 0x1b2d2b, o + 8, o + 8, w + 2, h + 2, 0.45)
    rect(g, INK, o - 2, o - 2, w + 4, h + 4)
    rect(g, wall, o, o + R, w, h - R)
    const style = b.style || (b.id === 'works' || b.id === 'garage' ? 'warehouse' : '')
    // roof
    if (style === 'houses') {
      const n = Math.max(1, Math.round(w / 56)), uw = w / n
      for (let i = 0; i < n; i++) {
        const ux = o + i * uw, rc = i % 2 ? roof : shade(roof, 1.15)
        rect(g, rc, ux, o, uw, R); for (let ry = o + 4; ry < o + R - 4; ry += 6) rect(g, shade(rc, 0.85), ux + 2, ry, uw - 4, 2)
        rect(g, INK, ux, o, 2, R); rect(g, 0x6b4a3a, ux + uw - 16, o + 4, 9, 13)
      }
    } else if (style === 'warehouse') {
      rect(g, roof, o, o, w, R); for (let rx = o + 3; rx < o + w - 3; rx += 7) rect(g, shade(roof, 0.8), rx, o + 2, 2, R - 4)
    } else {
      rect(g, roof, o, o, w, R); rect(g, trim, o + 4, o + 4, w - 8, 4); rect(g, 0x242c32, o + 4, o + 9, w - 8, R - 16, 0.3)
      for (let ry = o + 10; ry < o + R - 8; ry += 8) { rect(g, roof, o + 5, ry, w - 10, 5); for (let rx = o + 8; rx < o + w - 8; rx += 21) rect(g, 0x192a2b, rx + (ry % 16 ? 6 : 0), ry, 1, 5, 0.3) }
      if (style === 'office' || b.id === 'tech' || b.id === 'council') { rect(g, 0x34383f, o + w - 46, o + 10, 30, R - 22); rect(g, 0x879397, o + w - 44, o + 12, 26, 8) }
      if (style === 'clinic' || b.id === 'care') { rect(g, 0xf5f5e6, o + 10, o + 10, 30, 24); rect(g, 0x29769b, o + 22, o + 13, 7, 18); rect(g, 0x29769b, o + 16, o + 18, 19, 7) }
    }
    // eaves
    rect(g, INK, o - 3, o + R - 3, w + 6, 8); rect(g, trim, o - 1, o + R - 2, w + 2, 3)
    // facade: bricks
    for (let ry = o + R + 12; ry < o + h; ry += 9) { rect(g, roof, o + 2, ry, w - 4, 1, 0.3); for (let rx = o + 5; rx < o + w - 4; rx += 22) rect(g, roof, rx + ((ry % 2) * 8), ry - 8, 1, 8, 0.22) }
    const hasDoor = !!place || style === 'shop' || style === 'clinic'
    const doorW = 28, doorCx = o + w / 2 + (b.doorOffset || 0), top = o + R + 26
    if (b.sign || place) { rect(g, INK, o + 14, o + R + 6, w - 28, 16); rect(g, trim, o + 15, o + R + 7, w - 30, 1) }
    const win = (wx, ww, wy, wh) => { rect(g, 0x26323c, wx - 3, wy - 3, ww + 6, wh + 6); rect(g, trim, wx - 1, wy - 2, ww + 2, wh + 4); rect(g, 0x284957, wx + 1, wy, ww - 2, wh); rect(g, 0x7da1ad, wx + 3, wy + 2, ww - 6, wh - 6); rect(g, 0xc8d6c8, wx + 4, wy + 3, 5, wh - 8, 0.7); rect(g, trim, wx - 3, wy + wh, ww + 6, 3) }
    if (style === 'houses') {
      const n = Math.max(1, Math.round(w / 56)), uw = w / n
      for (let i = 0; i < n; i++) { const ux = o + i * uw; rect(g, shade(wall, i % 2 ? 1 : 0.9), ux, o + R, uw, h - R); win(ux + 8, 20, top - 14, 18); rect(g, 0x3a2c26, ux + uw - 22, top - 16, 14, o + h - top + 16); rect(g, trim, ux + uw - 20, top - 14, 10, 2) }
    } else if (style === 'warehouse') {
      const n = Math.max(1, Math.floor((w - 20) / 70))
      for (let i = 0; i < n; i++) { const dx = o + 12 + i * ((w - 24) / n); rect(g, 0x283238, dx, top - 6, (w - 24) / n - 14, o + h - top + 6); for (let z = top - 4; z < o + h - 2; z += 5) rect(g, 0x68777e, dx + 2, z, (w - 24) / n - 18, 3) }
    } else {
      const rows = style === 'office' && h - R > 110 ? 2 : 1
      for (let row = 0; row < rows; row++) for (let wx = o + 14; wx + 34 < o + w - 8; wx += 50) {
        if (hasDoor && Math.abs(wx + 17 - doorCx) < 40 && row === rows - 1) continue
        win(wx, 34, top + row * 36, 24)
      }
    }
    if (hasDoor) {
      const dx = doorCx - doorW / 2
      rect(g, 0x242830, dx - 3, top - 2, doorW + 6, o + h - top + 2); rect(g, trim, dx - 1, top - 1, doorW + 2, o + h - top + 1)
      rect(g, 0x293d49, dx + 2, top + 3, doorW - 4, o + h - top - 3); rect(g, 0x7799a1, dx + 4, top + 6, doorW - 8, 12); rect(g, 0xe7c86c, dx + doorW - 8, top + 24, 3, 3)
    }
    if (b.id === 'cafe' || b.id === 'charity' || style === 'shop') for (let j = 0; j < Math.floor((w - 16) / 15); j++) { rect(g, j % 2 ? trim : roof, o + 8 + j * 15, top - 10, 15, 8); rect(g, j % 2 ? trim : roof, o + 8 + j * 15, top - 2, 15, 3) }
    const key = 'gja-b' + index
    if (this.textures.exists(key)) this.textures.remove(key)
    g.generateTexture(key, w + o * 2 + 10, h + o * 2 + 10); g.destroy()
    this.add.image(b.x - o, b.y - o, key).setOrigin(0).setDepth(b.y + b.h - 1)
    const sign = place?.sign || b.sign
    if (sign) this.add.text(b.x + b.w / 2, b.y + R + 14, sign, { ...labelStyle, fontSize: sign.length > 11 ? '9px' : '11px' }).setOrigin(0.5).setDepth(b.y + b.h)
    if (place?.category) {
      rect(this.add.graphics().setDepth(b.y + b.h), Phaser.Display.Color.HexStringToColor(place.color).color, b.x + b.w - 24, b.y + 6, 18, 18)
      this.add.text(b.x + b.w - 15, b.y + 15, place.category, { ...labelStyle, fontSize: '13px', color: place.category === 'E' ? '#0e1921' : '#fff' }).setOrigin(0.5).setDepth(b.y + b.h + 1)
    }
    if (place) {
      const step = this.add.graphics().setDepth(1)
      rect(step, 0xb2b5a2, place.doorX - 23, b.y + b.h + 1, 46, 14); rect(step, 0x697b70, place.doorX - 18, b.y + b.h + 5, 36, 6)
    }
  }
  drawNotice(p) {
    const g = this.add.graphics().setDepth(p.doorY - 3)
    rect(g, 0x53493a, p.x, p.y + 8, 4, 24); rect(g, 0x53493a, p.x + 22, p.y + 8, 4, 24); rect(g, INK, p.x - 4, p.y - 4, 34, 23); rect(g, 0xe7c16b, p.x - 2, p.y - 2, 30, 19); rect(g, 0xd65f4e, p.x + 1, p.y, 24, 7); rect(g, 0x876641, p.x + 2, p.y + 10, 20, 2)
  }
  drawMarker(p) {
    const box = this.add.rectangle(p.doorX, p.doorY, 34, 11, 0xf2b705, 0.12).setStrokeStyle(1, 0xf2b705, 0.8).setDepth(3)
    const mark = this.add.text(p.doorX, p.doorY - 10, '', { ...labelStyle, fontSize: '10px', padding: { x: 4, y: 3 }, backgroundColor: '#20292e' }).setOrigin(0.5, 1).setDepth(4500)
    this.markers.set(p.id, { box, mark })
  }
  updateMarkers() {
    for (const [id, { box, mark }] of this.markers) {
      const target = this.target === id, done = this.applied?.includes(id) || (id === 'scam' && this.scam), invited = this.invited === id
      box.setFillStyle(target ? 0xf2b705 : done ? 0x6db59a : 0xeee5c9, target ? 0.7 : 0.17).setStrokeStyle(target ? 2 : 1, target ? 0xf2b705 : done ? 0x86cc9f : 0xe0d8b6)
      mark.setText(target ? 'NEXT' : invited ? 'INTERVIEW' : done ? 'DONE' : '').setVisible(Boolean(target || done || invited)).setBackgroundColor(target ? '#f2b705' : '#243630').setColor(target ? '#13191e' : '#fff')
    }
  }

  // ------------------------------------------------------------ trees, lamps, benches, bus stops
  makePropTextures() {
    const bake = (key, w, h, draw) => { if (this.textures.exists(key)) this.textures.remove(key); const g = this.make.graphics({ add: false }); draw(g); g.generateTexture(key, w, h); g.destroy() }
    const tree = (rad, leaf, light) => (g) => {
      const x = rad + 4, y = rad * 2
      rect(g, 0x1d392f, x - rad + 2, y + 6, rad * 2, 7, 0.45); rect(g, 0x624b37, x - 3, y - 2, 6, 14); rect(g, 0x8b6650, x - 2, y - 2, 2, 12)
      rect(g, 0x223e31, x - rad - 2, y - rad * 2 + 6, rad * 2 + 6, rad * 2 - 3); rect(g, leaf, x - rad, y - rad * 2, rad * 2, rad * 2); rect(g, light, x - rad + 3, y - rad * 2 - 5, rad * 2 - 6, rad * 2 - 3)
      rect(g, 0x86bb68, x - rad + 4, y - rad * 2 - 3, rad, 8); rect(g, leaf, x + 2, y - rad + 2, rad - 5, 7)
    }
    bake('t-big', 40, 50, tree(16, 0x315c45, 0x4a8552)); bake('t-small', 32, 40, tree(12, 0x3a6a47, 0x58925a)); bake('t-autumn', 40, 50, tree(16, 0x8a5a2c, 0xc68a3a))
    bake('lamp', 16, 30, (g) => { rect(g, 0x333c45, 7, 6, 3, 24); rect(g, 0x60717b, 7, 6, 2, 24); rect(g, 0x202c35, 2, 2, 13, 5); rect(g, 0xe5dfb3, 4, 4, 9, 2) })
    bake('bench', 30, 14, (g) => { rect(g, 0x3b2c22, 0, 4, 30, 10); rect(g, 0xab8256, 1, 1, 28, 5); rect(g, 0x8a6542, 1, 7, 28, 4); rect(g, 0x2b2b2b, 3, 10, 3, 4); rect(g, 0x2b2b2b, 24, 10, 3, 4) })
    bake('busstop', 44, 40, (g) => { rect(g, 0x1b2026, 0, 6, 44, 30); rect(g, 0x9cc2cf, 2, 8, 40, 20); rect(g, 0xc8e0e6, 4, 10, 10, 16); rect(g, 0xe8553d, 0, 0, 44, 7); rect(g, 0x5a6470, 3, 28, 38, 4); rect(g, 0x1b2026, 2, 32, 3, 8); rect(g, 0x1b2026, 39, 32, 3, 8) })
    bake('flowers', 20, 10, (g) => { rect(g, 0x3d6a3e, 0, 3, 20, 7); for (let i = 0; i < 5; i++) rect(g, [0xf2b705, 0xe8553d, 0xffffff, 0xd36ad1, 0xf2b705][i], 1 + i * 4, i % 2 ? 1 : 3, 3, 3) })
  }
  placeProps() {
    const rng = mulberry(42), trees = []
    const far = (x, y, min) => trees.every((t) => Math.hypot(t.x - x, t.y - y) > min)
    const clearGround = (x, y, r) => { for (let dy = -r; dy <= r; dy += 8) for (let dx = -r; dx <= r; dx += 8) if (flagsAt(x + dx, y + dy) !== 0) return false; return true }
    const addTree = (x, y, kind) => { trees.push({ x, y }); this.add.image(x, y, kind).setOrigin(0.5, 1).setDepth(y + 2) }
    for (const p of PARKS) {
      const xs = p.pts.map((q) => q.x), ys = p.pts.map((q) => q.y)
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
      const want = Math.round(((x1 - x0) * (y1 - y0)) / 5200)
      for (let i = 0, n = 0; i < want * 8 && n < want; i++) {
        const x = x0 + rng() * (x1 - x0), y = y0 + rng() * (y1 - y0)
        if (!inside(p.pts, x, y) || !clearGround(x, y, 10) || !far(x, y, 30) || PATHS.some((pa) => nearLine(pa.pts, x, y) < pa.width / 2 + 16) || nearProp(x, y, 40)) continue
        addTree(x, y, rng() < 0.15 ? 't-autumn' : rng() < 0.5 ? 't-small' : 't-big'); n++
      }
    }
    for (let i = 0, n = 0; i < 2500 && n < 110; i++) {
      const x = 30 + rng() * (WORLD.width - 60), y = 50 + rng() * (WORLD.height - 80)
      if (!clearGround(x, y, 20) || !far(x, y, 70) || PARKS.some((p) => inside(p.pts, x, y)) || DISTRICTS.some((d) => d.tint && inside(d.pts, x, y))) continue
      if (rng() < 0.2) this.add.image(x, y, 'flowers').setOrigin(0.5, 1).setDepth(y)
      else addTree(x, y, rng() < 0.12 ? 't-autumn' : rng() < 0.4 ? 't-small' : 't-big')
      n++
    }
    // street lamps along both sides of every road
    for (const r of ROADS) {
      if (r.closed) continue
      let acc = 60
      for (let i = 1; i < r.pts.length; i++) {
        const a = r.pts[i - 1], b = r.pts[i], seg = dist(a, b)
        acc += seg
        if (acc < 170) continue
        acc = 0
        const tx = (b.x - a.x) / seg, ty = (b.y - a.y) / seg
        for (const side of [-1, 1]) {
          const x = b.x - ty * side * (r.width / 2 + PAVE - 5), y = b.y + tx * side * (r.width / 2 + PAVE - 5)
          const f = flagsAt(x, y)
          if (!(f & F.PAVE) || f & (F.ROAD | F.WATER | F.BUILD) || PLACES.some((p) => Math.hypot(p.doorX - x, p.doorY - y) < 48)) continue
          this.add.image(x, y, 'lamp').setOrigin(0.5, 1).setDepth(y)
        }
      }
    }
    const colours = ['blue', 'silver', 'green', 'yellow']
    for (const cp of CARPARKS) for (const row of bayRows(cp)) for (let x = cp.x + 4; x + BAY <= cp.x + cp.w - 2; x += BAY) {
      if (rng() < 0.25) continue
      const y = row.y + row.h - 4
      this.add.image(x + BAY / 2, y + 14, 'hatch-' + colours[Math.floor(rng() * 4)] + '-' + (rng() < 0.5 ? 0 : 4)).setOrigin(0.5, 1).setScale(0.38).setDepth(y)
    }
    for (const p of PROPS) {
      if (p.type === 'bench') this.add.image(p.x, p.y, 'bench').setOrigin(0.5, 1).setDepth(p.y)
      if (p.type === 'busstop') this.add.image(p.x, p.y, 'busstop').setOrigin(0.5, 1).setDepth(p.y)
    }
  }

  // ------------------------------------------------------------ traffic (follows the road centre lines, drives on the left)
  makeTraffic() {
    this.lanes = ROADS.map((r) => { const cum = [0]; for (let i = 1; i < r.pts.length; i++) cum.push(cum[i - 1] + dist(r.pts[i - 1], r.pts[i])); return { ...r, cum, len: cum.at(-1) } })
    // bus stops: where along each lane a bus should pause
    for (const l of this.lanes) l.stops = PROPS.filter((p) => p.type === 'busstop').map((p) => nearestS(l, p)).filter((h) => h && h.d < l.width / 2 + PAVE + 24).map((h) => h.s)
    const rng = mulberry(99), tints = [0xffffff, 0x9fc4ff, 0xffe08a, 0xb5f0c8]
    this.traffic = []
    for (const [type, count] of [['hatch', 6], ['taxi', 4], ['bus', 2], ['lorry', 2], ['f1', 2]]) {
      const kind = VEHICLES[type]
      const lanes = this.lanes.filter((l) => !kind.roads || kind.roads.includes(l.name))
      for (let i = 0; i < count; i++) {
        let lane, s, tries = 0
        do { lane = lanes[Math.floor(rng() * lanes.length)]; s = 60 + rng() * (lane.len - 120); tries++ }
        while (tries < 30 && this.traffic.some((o) => o.lane === lane && Math.abs(o.s - s) < (o.kind.len + kind.len) / 2 + 40))
        const prefix = kind.colours ? kind.prefix + '-' + kind.colours[i % kind.colours.length] : kind.prefix
        const body = this.physics.add.sprite(0, 0, prefix + '-2').setScale(kind.scale)
        if (type === 'f1') body.setTint(tints[i % tints.length])
        body.body.setSize(kind.body[0], kind.body[1], true); body.body.setImmovable(true); body.body.allowGravity = false
        const t = { body, kind, prefix, lane, s, dir: lane.closed || rng() < 0.5 ? 1 : -1, speed: kind.speed[0] + rng() * (kind.speed[1] - kind.speed[0]), wait: 0, lastStop: -1 }
        this.placeCar(t, 0)
        this.traffic.push(t)
        this.physics.add.overlap(this.car, body, () => {
          if (this.inCar && !this.isPausedForUI && !this.route?.length && this.time.now - this.lastCrash > 2600) {
            this.lastCrash = this.time.now; this.bridge.emit('CRASH'); this.car.setVelocity(0, 0); this.cameras.main.flash(110, 206, 81, 56, false)
          }
        })
      }
    }
  }
  sample(lane, s) {
    const cum = lane.cum
    let lo = 0, hi = cum.length - 1
    while (lo < hi - 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid }
    const a = lane.pts[lo], b = lane.pts[hi], seg = cum[hi] - cum[lo] || 1, k = (s - cum[lo]) / seg
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, tx: (b.x - a.x) / seg, ty: (b.y - a.y) / seg }
  }
  placeCar(t, ds) {
    const l = t.lane
    t.s += ds
    if (l.closed) t.s = ((t.s % l.len) + l.len) % l.len
    else if (t.s < 30 || t.s > l.len - 30) { t.dir = -t.dir; t.s = Math.max(30, Math.min(l.len - 30, t.s)) }
    const p = this.sample(l, t.s), hx = p.tx * t.dir, hy = p.ty * t.dir
    // left-hand traffic: the left of the heading (hy, -hx)
    const off = l.width / 4
    t.x = p.x + hy * off; t.y = p.y - hx * off; t.hx = hx; t.hy = hy
    t.body.setPosition(t.x, t.y).setDepth(t.y + 14)
    t.body.setTexture(t.prefix + '-' + ((Math.round(Math.atan2(hx, -hy) / (Math.PI / 4)) + 8) % 8))
    t.body.body.updateFromGameObject()
  }
  updateTraffic(dt) {
    const actor = this.inCar ? this.car : this.player
    for (const t of this.traffic) {
      if (t.wait > 0) { t.wait -= dt; continue }
      const reach = t.kind.len / 2 + 22, ax = t.x + t.hx * reach, ay = t.y + t.hy * reach
      if (Math.hypot(actor.x - ax, actor.y - ay) < 40) continue // someone in the road ahead: wait
      // queue behind the vehicle in front on the same side of the road
      if (this.traffic.some((o) => o !== t && o.lane === t.lane && o.dir === t.dir && (o.s - t.s) * t.dir > 0 && Math.abs(o.s - t.s) < (o.kind.len + t.kind.len) / 2 + 14)) continue
      const before = t.s
      this.placeCar(t, t.dir * t.speed * dt)
      if (t.kind.stops) for (const stop of t.lane.stops) {
        if (stop !== t.lastStop && (before - stop) * (t.s - stop) <= 0) { t.wait = 2.5; t.lastStop = stop }
      }
    }
  }

  // ------------------------------------------------------------ movement and actions
  stopRoute() { if (this.route?.length) { this.route = []; this.bridge.emit('ROUTING', false) } }
  handleAction() {
    if (this.isPausedForUI) return
    this.stopRoute()
    if (this.inCar) {
      const pos = [[0, -44], [0, 44], [-50, 0], [50, 0], [0, -64], [0, 64]].map(([dx, dy]) => ({ x: this.car.x + dx, y: this.car.y + dy })).find((q) => canOccupy(q.x, q.y, false))
      if (!pos) return
      this.inCar = false; this.player.body.enable = true; this.player.setPosition(pos.x, pos.y).setVisible(true); this.car.setVelocity(0, 0); this.cameras.main.startFollow(this.player, true, 0.15, 0.15)
    } else if (this.nearId && this.nearId !== 'car') {
      this.bridge.emit('OPEN_JOB_CARD', this.nearId); return
    } else if (dist(this.player, this.car) < 76) {
      this.inCar = true; this.player.setVisible(false); this.player.body.enable = false; this.player.setVelocity(0, 0); this.cameras.main.startFollow(this.car, true, 0.15, 0.15)
    }
    this.reportPosition()
  }
  reportPosition() { const a = this.inCar ? this.car : this.player; this.bridge.emit('POSITION', { x: a.x, y: a.y, inCar: this.inCar }) }
  moveActor(actor, dx, dy) {
    const count = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 5))
    for (let i = 0; i < count; i++) {
      const nx = actor.x + dx / count, ny = actor.y + dy / count
      if (canOccupy(nx, actor.y, this.inCar)) actor.x = nx
      if (canOccupy(actor.x, ny, this.inCar)) actor.y = ny
    }
    actor.body.reset(actor.x, actor.y)
  }
  update(time) {
    if (!this.player) return
    const now = performance.now(), dt = Math.min(0.75, Math.max(0.001, (now - (this.lastFrame ?? now)) / 1000)); this.lastFrame = now
    this.shadow.setVisible(!this.inCar).setPosition(this.player.x, this.player.y - 2).setDepth(this.player.y - 1)
    this.carShadow.setPosition(this.car.x, this.car.y + 14).setDepth(this.car.y + 10)
    this.player.setDepth(this.player.y); this.car.setDepth(this.car.y + 15)
    if (this.isPausedForUI) return
    this.updateTraffic(dt)
    let dx = Number(this.cursors.right.isDown || this.keys.D.isDown || !!this.dir.right) - Number(this.cursors.left.isDown || this.keys.A.isDown || !!this.dir.left)
    let dy = Number(this.cursors.down.isDown || this.keys.S.isDown || !!this.dir.down) - Number(this.cursors.up.isDown || this.keys.W.isDown || !!this.dir.up)
    if (this.stepFrames > 0) { if (!dx && !dy) { dx = Number(this.stepDir === 'right') - Number(this.stepDir === 'left'); dy = Number(this.stepDir === 'down') - Number(this.stepDir === 'up') } this.stepFrames-- }
    if (dx || dy) this.stopRoute()
    let routeSpeed = null
    if (this.route?.length && !dx && !dy) {
      const a = this.inCar ? this.car : this.player
      while (this.route?.length && Math.hypot(this.route[0].x - a.x, this.route[0].y - a.y) < 8) this.route.shift()
      if (this.route.length) { dx = this.route[0].x - a.x; dy = this.route[0].y - a.y; routeSpeed = Math.min(this.inCar ? 225 : 144, Math.hypot(dx, dy) / dt) }
      else this.bridge.emit('ROUTING', false)
    }
    const moving = dx !== 0 || dy !== 0, a = this.inCar ? this.car : this.player
    if (moving) {
      const speed = routeSpeed ?? (this.inCar ? 225 : 144), len = Math.hypot(dx, dy)
      this.moveActor(a, (dx * speed) / len * dt, (dy * speed) / len * dt)
      if (this.inCar) this.car.setTexture('car-' + ((Math.round(Math.atan2(dx, -dy) / (Math.PI / 4)) + 8) % 8))
      else { if (dx) this.player.setFlipX(dx < 0); this.player.setTexture(this.field + '-' + (4 + (Math.floor(time / 105) % 4))) }
    } else { a.setVelocity(0, 0); if (!this.inCar) this.player.setTexture(this.field + '-' + (Math.floor(time / 500) % 4)) }
    const candidates = this.inCar ? [] : PLACES.map((p) => ({ p, d: Math.hypot(this.player.x - p.doorX, this.player.y - p.doorY) })).filter((x) => x.d < 43).sort((x, y) => x.d - y.d)
    const nearby = this.inCar ? 'exit' : candidates[0]?.p.id || (dist(this.player, this.car) < 70 ? 'car' : null)
    if (nearby !== this.nearId) { this.nearId = nearby; this.bridge.emit('NEAR', nearby) }
    if (nearby) {
      const p = POSITION[nearby], pos = p ? { x: p.doorX, y: p.doorY } : this.car
      const text = nearby === 'exit' ? '[E] EXIT CAR' : nearby === 'car' ? '[E] DRIVE' : '[E] ' + p.sign
      this.prompt.setText(text).setPosition(pos.x, pos.y - 50).setVisible(true)
    } else this.prompt.setVisible(false)
    const target = POSITION[this.target]
    if (target) this.targetPointer.setPosition(target.doorX, target.doorY - 27).setVisible(true); else this.targetPointer.setVisible(false)
    if (time - this.lastPosition > 160) { this.lastPosition = time; this.reportPosition() }
  }
}

// ------------------------------------------------------------ helpers
// Vehicle types. scale is the in-game size; len is the length used for queueing; body is the bump box.
const VEHICLES = {
  hatch: { prefix: 'hatch', colours: ['blue', 'silver', 'green', 'yellow'], scale: 0.42, len: 70, body: [150, 90], speed: [85, 120] },
  taxi: { prefix: 'taxi', scale: 0.42, len: 80, body: [170, 90], speed: [80, 110] },
  bus: { prefix: 'bus', scale: 0.42, len: 136, body: [290, 130], speed: [55, 70], stops: true, roads: ['High Street West', 'High Street East', 'Avenue', 'North Road', 'South Road', 'Roundabout'] },
  lorry: { prefix: 'lorry', scale: 0.42, len: 124, body: [270, 130], speed: [50, 70], roads: ['Dock Road', 'South Road', 'Avenue', 'High Street East'] },
  f1: { prefix: 'car', scale: 0.38, len: 66, body: [110, 66], speed: [90, 125] },
}
const BAY = 52
function bayRows(cp) { return cp.h >= 100 ? [{ y: cp.y + 4, h: cp.h / 2 - 10 }, { y: cp.y + cp.h / 2 + 6, h: cp.h / 2 - 10 }] : [{ y: cp.y + 4, h: cp.h - 8 }] }
function nearestS(lane, p) {
  let best = null
  for (let i = 0; i < lane.pts.length - 1; i++) {
    const a = lane.pts[i], b = lane.pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)), d = Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y)
    if (!best || d < best.d) best = { d, s: lane.cum[i] + Math.sqrt(l2) * t }
  }
  return best
}
function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
function pick(list, i) { return list[i % list.length] }
function shade(color, k) { const r = Math.min(255, ((color >> 16) & 255) * k), g = Math.min(255, ((color >> 8) & 255) * k), b = Math.min(255, (color & 255) * k); return (r << 16) | (g << 8) | b }
function inside(pts, x, y) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) c = !c } return c }
function nearLine(pts, x, y) {
  let best = Infinity
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l2))
    best = Math.min(best, Math.hypot(a.x + dx * t - x, a.y + dy * t - y))
  }
  return best
}
function nearProp(x, y, r) { return PROPS.some((p) => p.type !== 'crossing' && Math.hypot(p.x - x, p.y - y) < r) }
function nearestOnRoads(p) {
  let best = null
  for (const road of ROADS) for (let i = 0; i < road.pts.length - 1; i++) {
    const a = road.pts[i], b = road.pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)), x = a.x + dx * t, y = a.y + dy * t, d = Math.hypot(x - p.x, y - p.y)
    if (!best || d < best.d) { const l = Math.sqrt(l2); best = { d, x, y, tx: dx / l, ty: dy / l, road } }
  }
  return best && best.d < 60 ? best : null
}
