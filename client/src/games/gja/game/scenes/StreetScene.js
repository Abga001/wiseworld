import Phaser from 'phaser'
import { WORLD, PAVE, ROADS, RIVERS, PONDS, PARKS, PATHS, DISTRICTS, PROPS, CARPARKS, BUILDINGS, PLACES, POSITION, START, CAR_START, F, flagsAt, canOccupy, routeThroughTown } from '../map.js'
import { buildNetwork, sample, lanePose, nextJunction, turnOptions, pedestrianRoutes, duskLevel } from '../cityLife.js'
import { TRANSIT_POINTS, TRANSIT, TARGETS, BUS_LINES, FARES, buildBusRoutes, busWillReach, nextBusStop, validBusTrip, tubeTrip } from '../transit.js'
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
    this.minute = this.initial.minute ?? 540; this.wideView = true; this.lights = []; this.crossingSignals = []; this.lastPosition = 0; this.lastCrash = -10000; this.shiftMoney=18; this.shiftStatus='playing'; this.busRequest=null; this.ridingBus=null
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
    this.drawTransitStops()

    this.shadow = this.add.ellipse(START.x, START.y - 2, 30, 9, 0x15211a, 0.55).setDepth(START.y - 2)
    this.player = this.physics.add.sprite(START.x, START.y, this.field + '-0').setOrigin(0.5, 1).setScale(0.42)
    this.player.body.setSize(56, 36).setOffset(36, 120)
    this.carShadow = this.add.ellipse(CAR_START.x, CAR_START.y + 10, 70, 26, 0x172026, 0.5).setDepth(CAR_START.y)
    this.car = this.physics.add.sprite(CAR_START.x, CAR_START.y, 'car-2').setScale(0.42)
    this.car.body.setSize(120, 70, true)

    this.makeTraffic()
    this.makeServiceBuses()
    this.makePedestrians(); this.restylePedestrians()
    this.youRing = this.add.ellipse(START.x, START.y, 34, 12).setStrokeStyle(2, 0xf2b705, 0.95).setDepth(START.y - 2)
    this.updateLighting()

    this.prompt = this.add.text(0, 0, '', { ...labelStyle, fontSize: '12px', color: '#15191c', backgroundColor: '#f2b705', padding: { x: 7, y: 5 } }).setOrigin(0.5, 1).setDepth(5000).setVisible(false)
    this.targetPointer = this.add.triangle(0, 0, 0, 0, 12, 0, 6, 8, 0xf2b705).setDepth(5001).setVisible(false)
    this.cursors = this.input.keyboard.createCursorKeys(); this.keys = this.input.keyboard.addKeys('W,A,S,D,E,SPACE')
    this.input.keyboard.disableGlobalCapture()
    const act = (e) => { if (e?.repeat || (e?.code === 'Space' && ['BUTTON', 'A', 'INPUT'].includes(document.activeElement?.tagName))) return; this.handleAction() }
    this.input.keyboard.on('keydown-E', act); this.input.keyboard.on('keydown-SPACE', act)
    this.onInput = (d) => { if(this.ridingBus)return; this.dir = { ...this.dir, ...d }; if (Object.values(d).some(Boolean)) this.stopRoute() }
    this.onAction = () => this.handleAction()
    this.onStep = (dir) => { if (!this.isPausedForUI) { this.stopRoute(); this.stepDir = dir; this.stepFrames = 8 } }
    this.onPause = (paused) => { this.isPausedForUI = paused; if (paused) this.stopRoute(); this.dir = {}; this.stepFrames = 0; this.player.setVelocity(0, 0); this.car.setVelocity(0, 0); if (!paused) this.input.keyboard.resetKeys() }
    this.onField = (field) => { if (FIELDS.some((f) => f.id === field)) { this.field = field; this.player.setTexture(field + '-0'); this.restylePedestrians() } }
    this.onTarget = (id) => { this.target = id; this.stopRoute(); this.updateMarkers() }
    this.onRoute = (id) => {
      if (this.isPausedForUI || this.ridingBus || !TARGETS[id]) return
      if (this.busRequest) this.cancelBusWait()
      if (this.route?.length) { this.stopRoute(); return }
      const p = TARGETS[id], a = this.inCar ? this.car : this.player
      this.route = routeThroughTown(a, { x: p.doorX, y: p.doorY + (this.inCar ? 30 : 0) }, this.inCar)
      this.bridge.emit('ROUTING', this.route.length > 0)
    }
    this.onState = ({ applications, invitation, scam, money, status }) => { this.shiftMoney=money;this.shiftStatus=status;this.applied = applications; this.invited = invitation?.id; this.scam = scam; this.updateMarkers() }
    this.onView = (wide) => { this.wideView = wide; this.resizeCamera(this.scale.gameSize) }
    this.onTime = (minute) => { this.minute = minute; this.updateLighting() }
    this.onBusRequest = (trip) => {
      const p=TRANSIT[trip.from]
      if(this.inCar||this.ridingBus||this.shiftStatus!=='playing'||this.shiftMoney<FARES.bus||!validBusTrip(trip.from,trip.to,trip.line)||dist(this.player,p)>62)return
      this.stopRoute();this.busRequest=trip;this.dir={};this.emitBusStatus()
    }
    this.onTubeArrival = ({from,to}) => {
      const a=TRANSIT[from], p=TRANSIT[to]
      if(!tubeTrip(from,to)||this.inCar||this.ridingBus||dist(this.player,a)>65)return
      this.stopRoute();this.cancelBusWait();this.placeAtStop(p);this.bridge.emit('TRANSIT_DONE',{mode:'tube',id:to})
    }
    this.onReset = ({ field }) => {
      this.stopRoute(); this.inCar = false; this.busRequest=null;this.ridingBus=null;this.bridge.emit('BUS_STATUS',null)
      this.player.setPosition(START.x, START.y).setVisible(true); this.player.body.enable = true
      this.car.setPosition(CAR_START.x, CAR_START.y).setTexture('car-2')
      this.player.setVelocity(0, 0); this.car.setVelocity(0, 0)
      this.field = field; this.player.setTexture(field + '-0')
      this.cameras.main.startFollow(this.player, true, 0.16, 0.16); this.nearId = null; this.dir = {}; this.reportPosition()
    }
    const handlers = { MOBILE_INPUT: this.onInput, MOBILE_STEP: this.onStep, ROUTE: this.onRoute, MOBILE_ACTION: this.onAction, UI_PAUSE: this.onPause, FIELD: this.onField, TARGET: this.onTarget, SHIFT_STATE: this.onState, CITY_TIME: this.onTime, CITY_VIEW: this.onView, BUS_REQUEST: this.onBusRequest, TUBE_ARRIVAL: this.onTubeArrival, RESET: this.onReset }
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
  resizeCamera(size) { this.cameras.main.setZoom(size.width < 560 ? Math.max(this.wideView?.70:.82, size.width / (this.wideView?460:360)) : Math.min(this.wideView?1.45:1.85, Math.max(.88, size.width / (this.wideView?920:660)))) }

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

    c.fillStyle = '#558755'; c.fillRect(0, 0, WORLD.width, WORLD.height)
    speckle(14000, (f) => f === 0, ['#63965d', '#508251', '#6a9a5d', '#49794c'])
    for (const d of DISTRICTS) if (d.tint) {
      poly(d.pts); c.closePath(); c.fillStyle = d.tint; c.fill()
      c.save(); poly(d.pts); c.closePath(); c.clip(); c.fillStyle = 'rgba(255,255,255,0.06)'
      for (let x = 0; x < WORLD.width; x += 24) c.fillRect(x, 0, 2, WORLD.height)
      for (let y = 0; y < WORLD.height; y += 24) c.fillRect(0, y, WORLD.width, 2)
      c.restore()
    }
    for (const p of PARKS) {
      poly(p.pts); c.closePath(); c.fillStyle = '#78a956'; c.fill(); c.lineWidth = 10; c.strokeStyle = '#3d6a3e'; c.stroke()
      c.save(); poly(p.pts); c.closePath(); c.clip(); c.fillStyle = '#679c5a'
      for (let i = 0; i < 900; i++) c.fillRect(Math.floor(rng() * WORLD.width / 4) * 4, Math.floor(rng() * WORLD.height / 4) * 4, 4, 4)
      c.restore()
    }
    // Bake the grass blades and patches of wildflowers once, below paths and props.
    const detail = mulberry(294)
    for(let i=0;i<5900;i++){
      const x=2*Math.floor(detail()*WORLD.width/2),y=2*Math.floor(detail()*WORLD.height/2)
      if(flagsAt(x,y)||DISTRICTS.some(d=>d.tint&&inside(d.pts,x,y)))continue
      c.fillStyle='#214f4540';c.fillRect(x,y,8,2);c.fillRect(x+6,y-2,2,2)
      c.fillStyle='#b7dc7180';c.fillRect(x+2,y-4,2,4);c.fillRect(x-2,y-2,2,2)
      if(i%12===0){
        c.fillStyle=i%24?'#ffdf73':'#fff5ce'
        c.fillRect(x,y-6,4,4);c.fillRect(x+8,y-4,2,2)
      }
    }
    for (const p of PATHS) { stroke(p.pts, p.width + 4, '#a89a74'); stroke(p.pts, p.width, '#d3c497') }
    // water: muddy bank, water, lighter middle
    for (const r of RIVERS) { stroke(r.pts, r.width + 20, '#6f6a4e'); stroke(r.pts, r.width + 8, '#5c7b6b'); stroke(r.pts, r.width, '#246587'); stroke(r.pts, r.width - 44, '#3296b2') }
    for (const p of PONDS) {
      c.beginPath(); c.ellipse(p.cx, p.cy, p.rx + 6, p.ry + 6, 0, 0, Math.PI * 2); c.fillStyle = '#6f6a4e'; c.fill()
      c.beginPath(); c.ellipse(p.cx, p.cy, p.rx, p.ry, 0, 0, Math.PI * 2); c.fillStyle = '#3296b2'; c.fill()
    }
    speckle(2500, (f) => (f & F.WATER) && !(f & F.PAVE), ['#7fb4d0', '#5c9cc2'], 4)
    for(let i=0;i<4200;i++){
      const x=2*Math.floor(detail()*WORLD.width/2),y=2*Math.floor(detail()*WORLD.height/2)
      if(!(flagsAt(x,y)&F.WATER)||!(flagsAt(x+24,y)&F.WATER))continue
      c.fillStyle=i%3?'#8ae0d870':'#13537c55';c.fillRect(x,y,6+2*Math.floor(detail()*8),2)
      if(i%5===0){c.fillStyle='#fff7cdba';c.fillRect(x+6,y-4,6,2)}
    }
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
    // Static paving seams, drainage grates, manhole covers and worn asphalt.
    for(let y=16;y<WORLD.height;y+=8)for(let x=16;x<WORLD.width;x+=24) {
      const f=flagsAt(x,y)
      if((f&F.PAVE)&&!(f&(F.ROAD|F.WATER|F.BUILD))&&flagsAt(x+10,y)&F.PAVE&&!(flagsAt(x+10,y)&F.ROAD)){
        c.fillStyle='rgba(44,50,45,.13)';c.fillRect(x,y,10,1)
      }
    }
    for(const road of ROADS.filter(r=>!r.closed)){
      for(let i=4;i<road.pts.length-1;i+=5){
        const p=road.pts[i],a=road.pts[i-1],b=road.pts[i+1],angle=Math.atan2(b.y-a.y,b.x-a.x)
        c.save();c.translate(p.x,p.y);c.rotate(angle)
        c.fillStyle='#252c32';c.fillRect(-7,-7,14,14);c.fillStyle='#555b60';c.fillRect(-5,-5,10,10)
        c.fillStyle='#343c42';for(let n=-4;n<5;n+=3)c.fillRect(n,-4,1,8)
        for(const side of [-1,1]){
          const y=side*(road.width/2-6)
          c.fillStyle='#20282e';c.fillRect(-8,y-3,16,6);c.fillStyle='#606467';for(let n=-7;n<8;n+=3)c.fillRect(n,y-2,1,4)
        }
        c.restore()
      }
    }
    c.setLineDash([22, 20])
    for (const r of ROADS) if (r.width >= 64 || r.closed) stroke(r.pts, 3, r.closed ? '#e9e4d2' : '#d8c483', r.closed)
    c.setLineDash([])
    // roundabout islands and bridges
    for (const r of ROADS.filter((x) => x.closed)) {
      const cx = r.pts.reduce((s, p) => s + p.x, 0) / r.pts.length, cy = r.pts.reduce((s, p) => s + p.y, 0) / r.pts.length
      const rad = dist(r.pts[0], { x: cx, y: cy }) - r.width / 2 - PAVE
      c.beginPath(); c.arc(cx, cy, rad, 0, Math.PI * 2); c.fillStyle = '#78a956'; c.fill()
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
    // Stepped cast shadows consistently fall to the south-east.
    for(const b of BUILDINGS){
      if(b.style==='notice')continue
      const reach=Math.min(26,Math.round(b.h/5))
      c.fillStyle='#11203542';c.beginPath()
      c.moveTo(b.x,b.y+b.h);c.lineTo(b.x+b.w,b.y)
      c.lineTo(b.x+b.w+reach,b.y+reach)
      c.lineTo(b.x+b.w+reach,b.y+b.h+reach)
      c.lineTo(b.x+reach,b.y+b.h+reach);c.fill()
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
      // Small rooftop utility units and vents give districts a denser skyline.
      if (R > 42 && w > 105) {
        const ux=o+w*.30, uy=o+15
        rect(g,0x25323a,ux+4,uy+4,25,16,.7); rect(g,0x87918f,ux,uy,25,16); rect(g,0x4f5e64,ux+2,uy+2,21,12)
        for(let v=0;v<5;v++)rect(g,0x99a6a3,ux+3+v*4,uy+3,2,9)
      }
      if (style === 'office' || b.id === 'tech' || b.id === 'council') { rect(g, 0x34383f, o + w - 46, o + 10, 30, R - 22); rect(g, 0x879397, o + w - 44, o + 12, 26, 8) }
      if (style === 'clinic' || b.id === 'care') { rect(g, 0xf5f5e6, o + 10, o + 10, 30, 24); rect(g, 0x29769b, o + 22, o + 13, 7, 18); rect(g, 0x29769b, o + 16, o + 18, 19, 7) }
    }
    // Sunlit roof caps and seams between tiles.
    rect(g,0xffe9b2,o+1,o+1,w-2,2,.55)
    rect(g,0xffe9b2,o+1,o+2,2,R-4,.33)
    if(style==='houses'){
      for(let y=4;y<R-4;y+=6)for(let x=5+(y%12);x<w-12;x+=14){
        rect(g,INK,o+x,o+y,2,5,.32)
        rect(g,0xffbf8a,o+x+2,o+y+2,8,1,.46)
      }
      for(let x=26;x<w-19;x+=58){
        rect(g,INK,o+x+3,o+9,14,14,.48)
        rect(g,0x543439,o+x,o+5,12,14)
        rect(g,0xc77757,o+x,o+5,8,12)
        rect(g,0xf9ce96,o+x-2,o+3,16,4)
        rect(g,INK,o+x,o+3,11,2)
      }
    }
    // eaves
    rect(g, INK, o - 3, o + R - 3, w + 6, 8); rect(g, trim, o - 1, o + R - 2, w + 2, 3)
    // facade: bricks
    for (let ry = o + R + 12; ry < o + h; ry += 9) { rect(g, roof, o + 2, ry, w - 4, 1, 0.3); for (let rx = o + 5; rx < o + w - 4; rx += 22) rect(g, roof, rx + ((ry % 2) * 8), ry - 8, 1, 8, 0.22) }
    const hasDoor = !!place || style === 'shop' || style === 'clinic'
    const doorW = 28, doorCx = o + w / 2 + (b.doorOffset || 0), top = o + R + 26
    if (b.sign || place) { rect(g, INK, o + 14, o + R + 6, w - 28, 16); rect(g, trim, o + 15, o + R + 7, w - 30, 1) }
    const litWindows = []
    const win = (wx, ww, wy, wh) => { if ((index + Math.round(wx/50))%3!==0 && wh>12) litWindows.push({x:b.x-o+wx+ww/2,y:b.y-o+wy+wh/2,w:ww-8,h:wh-6}); rect(g, 0x26323c, wx - 3, wy - 3, ww + 6, wh + 6); rect(g, trim, wx - 1, wy - 2, ww + 2, wh + 4); rect(g, 0x284957, wx + 1, wy, ww - 2, wh); rect(g, 0x7da1ad, wx + 3, wy + 2, ww - 6, wh - 6); rect(g, 0xc8d6c8, wx + 4, wy + 3, 5, wh - 8, 0.7); rect(g, trim, wx - 3, wy + wh, ww + 6, 3)
      rect(g,0x35566c,wx+2,wy+wh-8,ww-4,7)
      rect(g,0x213449,wx+ww/2-1,wy,2,wh)
      rect(g,0x213449,wx+1,wy+6,ww-2,2)
      rect(g,0xfff2c9,wx-3,wy+wh,ww+6,1)
      rect(g,INK,wx-2,wy+wh+3,ww+6,3,.36)
    }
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
    // Recessed doors, brick plinths, planted window boxes and shop valances.
    rect(g,INK,o,o+R+4,w,5,.25)
    for(const x of [o,o+w-5]){
      rect(g,roof,x,o+R+3,5,h-R-3)
      rect(g,trim,x,o+R+3,2,h-R-3,.64)
    }
    if(style==='houses'){
      const units=Math.max(1,Math.round(w/56)), span=w/units
      for(let i=0;i<units;i++){
        const x=o+i*span,dx=x+span-22,base=o+h
        rect(g,shade(wall,.64),x+2,base-6,span-25,6)
        rect(g,[0x294958,0x803841,0x286352][(i+index)%3],dx+1,top-11,12,base-top+10)
        rect(g,0xadd8db,dx+3,top-9,8,7)
        rect(g,0xffdb7c,dx+3,top+3,8,2)
        rect(g,0xf9c968,dx+9,top+9,2,2)
        rect(g,trim,dx-3,top-17,20,3)
        rect(g,INK,dx-3,top-14,20,2)
        rect(g,0x753d32,x+7,base-7,22,7)
        rect(g,0xd9885b,x+7,base-6,20,4)
        for(let j=0;j<5;j++){
          const y=base-11+(j%2)*2
          rect(g,0x214e3e,x+6+j*5,y,5,6)
          rect(g,0x82a944,x+6+j*5,y,4,3)
          rect(g,j%2?0xffcb54:0xff8565,x+7+j*5,y-2,3,3)
        }
      }
    }else if(style==='shop'||b.id==='cafe'||b.id==='charity'){
      for(let j=0;j<Math.floor((w-16)/12);j++){
        const x=o+8+j*12,colour=j%2?0xffe8bb:shade(wall,1.16)
        rect(g,INK,x,top,12,10,.45)
        rect(g,colour,x,top-3,12,7)
        rect(g,shade(colour,.76),x+1,top+4,10,3)
      }
    }
    const key = 'gja-b' + index
    if (this.textures.exists(key)) this.textures.remove(key)
    g.generateTexture(key, w + o * 2 + 10, h + o * 2 + 10); g.destroy()
    this.add.image(b.x - o, b.y - o, key).setOrigin(0).setDepth(b.y + b.h - 1)
    for(const v of litWindows) {
      this.lights.push(this.add.rectangle(v.x,v.y,v.w,v.h,0xffcc78).setDepth(b.y+b.h-.5).setAlpha(0))
    }
    const sign = place?.sign || b.sign
    if (sign && b.id!=='home') this.add.text(b.x + b.w / 2, b.y + R + 14, sign, { ...labelStyle, fontSize: sign.length > 11 ? '9px' : '11px' }).setOrigin(0.5).setDepth(b.y + b.h)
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
    if (this.textures.exists('street-glow')) this.textures.remove('street-glow')
    const light = this.textures.createCanvas('street-glow', 96, 96), lc = light.getContext()
    const gradient = lc.createRadialGradient(48, 48, 2, 48, 48, 48)
    gradient.addColorStop(0, 'rgba(255,211,123,0.64)'); gradient.addColorStop(.4, 'rgba(255,184,87,0.24)'); gradient.addColorStop(1, 'rgba(255,174,65,0)')
    lc.fillStyle = gradient; lc.fillRect(0,0,96,96); light.refresh()
    const tree = (rad, leaf, light) => (g) => {
      const x = rad + 4, y = rad * 2
      rect(g, 0x1d392f, x - rad + 2, y + 6, rad * 2, 7, 0.45); rect(g, 0x624b37, x - 3, y - 2, 6, 14); rect(g, 0x8b6650, x - 2, y - 2, 2, 12)
      // Stepped foliage clusters with asymmetrical highlights (original generated pixel art).
      for(let j=0;j<5;j++){const cy=y-rad*1.7+j*rad*.36,half=[.55,.87,1,.9,.57][j]*rad;rect(g,0x223e31,x-half+3,cy+5,half*2,rad*.42)}
      for(let j=0;j<5;j++){const cy=y-rad*1.9+j*rad*.34,half=[.48,.8,1,.85,.53][j]*rad;rect(g,leaf,x-half,cy,half*2,rad*.37)}
      for(let j=0;j<4;j++){const cy=y-rad*1.9+j*rad*.34,half=[.32,.67,.71,.44][j]*rad;rect(g,light,x-half-2,cy,half*1.45,rad*.30)}
      rect(g,shade(light,1.2),x-rad*.48,y-rad*1.65,rad*.58,rad*.22)
      rect(g,shade(leaf,.8),x+rad*.12,y-rad*.60,rad*.67,rad*.27)
      const fleck=mulberry(leaf)
      for(let j=0;j<54;j++){
        const dx=fleck()*1.8-.9,dy=fleck()*1.8-.9
        if(dx*dx+dy*dy>.78)continue
        const px=x+Math.round(dx*rad/2)*2,py=rad+Math.round(dy*rad/2)*2
        const col=dx+dy<-.25?shade(light,1.34):dx+dy>.5?shade(leaf,.72):light
        rect(g,col,px,py,4,2);rect(g,col,px+2,py-2,2,2)
      }
    }
    bake('t-big', 40, 50, tree(16, 0x235344, 0x61a349)); bake('t-small', 32, 40, tree(12, 0x315c40, 0x82af45)); bake('t-autumn', 40, 50, tree(16, 0x9b4733, 0xe28a35))
    bake('lamp', 16, 30, (g) => { rect(g, 0x333c45, 7, 6, 3, 24); rect(g, 0x60717b, 7, 6, 2, 24); rect(g, 0x202c35, 2, 2, 13, 5); rect(g, 0xe5dfb3, 4, 4, 9, 2) })
    bake('bench', 30, 14, (g) => { rect(g, 0x3b2c22, 0, 4, 30, 10); rect(g, 0xab8256, 1, 1, 28, 5); rect(g, 0x8a6542, 1, 7, 28, 4); rect(g, 0x2b2b2b, 3, 10, 3, 4); rect(g, 0x2b2b2b, 24, 10, 3, 4) })
    bake('busstop', 44, 40, (g) => { rect(g, 0x1b2026, 0, 6, 44, 30); rect(g, 0x9cc2cf, 2, 8, 40, 20); rect(g, 0xc8e0e6, 4, 10, 10, 16); rect(g, 0xe8553d, 0, 0, 44, 7); rect(g, 0x5a6470, 3, 28, 38, 4); rect(g, 0x1b2026, 2, 32, 3, 8); rect(g, 0x1b2026, 39, 32, 3, 8) })
    bake('flowers', 20, 10, (g) => { rect(g, 0x3d6a3e, 0, 3, 20, 7); for (let i = 0; i < 5; i++) rect(g, [0xf2b705, 0xe8553d, 0xffffff, 0xd36ad1, 0xf2b705][i], 1 + i * 4, i % 2 ? 1 : 3, 3, 3) })
  }
  placeProps() {
    const rng = mulberry(42), trees = []
    const far = (x, y, min) => !TRANSIT_POINTS.some(p=>Math.hypot(p.x-x,p.y-y)<48)&&trees.every((t) => Math.hypot(t.x - x, t.y - y) > min)
    const clearGround = (x, y, r) => { for (let dy = -r; dy <= r; dy += 8) for (let dx = -r; dx <= r; dx += 8) if (flagsAt(x + dx, y + dy) !== 0) return false; return true }
    const addTree = (x, y, kind) => { trees.push({ x, y })
      this.add.ellipse(x+8,y-1,40,15,0x102b35,.32).setDepth(-10)
      this.add.image(x, y, kind).setOrigin(0.5, 1).setScale(1.22).setDepth(y + 2) }
    for (const p of PARKS) {
      const xs = p.pts.map((q) => q.x), ys = p.pts.map((q) => q.y)
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
      const want = Math.round(((x1 - x0) * (y1 - y0)) / 4100)
      for (let i = 0, n = 0; i < want * 8 && n < want; i++) {
        const x = x0 + rng() * (x1 - x0), y = y0 + rng() * (y1 - y0)
        if (!inside(p.pts, x, y) || !clearGround(x, y, 10) || !far(x, y, 30) || PATHS.some((pa) => nearLine(pa.pts, x, y) < pa.width / 2 + 16) || nearProp(x, y, 40)) continue
        addTree(x, y, rng() < 0.15 ? 't-autumn' : rng() < 0.5 ? 't-small' : 't-big'); n++
      }
    }
    for (let i = 0, n = 0; i < 2500 && n < 155; i++) {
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
          this.lights.push(this.add.image(x, y, 'street-glow').setDepth(-5).setScale(1.35).setAlpha(0))
          this.lights.push(this.add.rectangle(x, y-25, 8, 3, 0xffe5a4).setDepth(y+1).setAlpha(0))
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

  drawTransitStops(){
    for(const p of TRANSIT_POINTS){
      this.drawMarker(p)
      if(p.mode==='tube'){
        const g=this.add.graphics().setDepth(p.y-3),x=p.x-24,y=p.y-36
        // Original angular underground entrance with steps and a teal WW station sign.
        rect(g,0x17212a,x-3,y-3,54,38,.65);rect(g,0x697985,x,y,48,35)
        rect(g,0x21313c,x+4,y+4,40,27);rect(g,0x8da2a7,x+4,y+4,40,4)
        for(let i=0;i<5;i++){rect(g,0x5b6c74,x+10,y+8+i*5,28,3);rect(g,0x9aaeb4,x+10,y+8+i*5,28,1)}
        rect(g,0x19282f,x,y,5,35);rect(g,0x19282f,x+43,y,5,35)
        rect(g,0x14232c,x+2,y-12,44,13);rect(g,0x65c7ff,x+4,y-10,40,9)
        this.add.text(p.x,y-6,'TUBE',{...labelStyle,fontSize:'9px',color:'#17212a'}).setOrigin(.5).setDepth(p.y-2)
      }else{
        if(!PROPS.some(q=>q.type==='busstop'&&dist(p,q)<5))this.add.image(p.x,p.y,'busstop').setOrigin(.5,1).setDepth(p.y-3)
        const routes=BUS_LINES.filter(l=>l.stops.includes(p.id)).map(l=>l.id).join('/')
        this.add.text(p.x,p.y-36,'BUS '+routes,{...labelStyle,fontSize:'9px',backgroundColor:'#d74943',padding:{x:3,y:2}}).setOrigin(.5,1).setDepth(p.y+2)
      }
    }
  }
  makeServiceBuses(){
    this.serviceBuses=[]
    const routes=buildBusRoutes(this.lanes)
    const kind={...VEHICLES.bus,scale:.33,len:108}
    for(const route of routes){
      // Two buses per route, in opposite halves of the route.
      for(const index of [0,Math.floor(route.cycle.length/2)]){
        const body=this.physics.add.sprite(0,0,'bus-2').setScale(kind.scale),shadow=this.add.ellipse(0,0,82,29,0x172026,.44),glow=this.add.image(0,0,'street-glow').setDepth(-4).setScale(.86).setAlpha(0)
        body.body.setSize(kind.body[0],kind.body[1],true);body.body.setImmovable(true);body.body.allowGravity=false
        const label=this.add.text(0,0,route.id,{...labelStyle,fontSize:'9px',color:'#fff',backgroundColor:'#a62f31',padding:{x:4,y:2}}).setOrigin(.5,1)
        const bus={route,index,s:0,dwell:5,speed:184,kind,body,shadow,glow,label,prefix:'bus'}
        this.drawServiceBus(bus)
        this.serviceBuses.push(bus)
        this.physics.add.overlap(this.car,body,()=>{
          if(this.inCar&&!this.isPausedForUI&&!this.route?.length&&this.time.now-this.lastCrash>2600){this.lastCrash=this.time.now;this.bridge.emit('CRASH');this.car.setVelocity(0,0)}
        })
      }
    }
  }
  drawServiceBus(bus){
    const p=sample(bus.route.legs[bus.index],bus.s)
    this.drawTrafficPose(bus,{x:p.x,y:p.y,hx:p.tx,hy:p.ty})
    bus.label.setPosition(bus.x,bus.y-31).setDepth(bus.y+18)
  }
  updateServiceBuses(dt){
    for(const bus of this.serviceBuses){
      const here=bus.route.cycle[bus.index]
      if(bus.dwell>0){
        if(this.busRequest?.line===bus.route.id&&this.busRequest.from===here&&busWillReach(bus.route,bus.index,this.busRequest.to)){
          if(this.shiftMoney>=FARES.bus&&this.shiftStatus==='playing') this.boardBus(bus)
          else this.cancelBusWait()
        }
        bus.dwell=Math.max(0,bus.dwell-dt);continue
      }
      bus.s=Math.min(bus.route.legs[bus.index].len,bus.s+dt*bus.speed);this.drawServiceBus(bus)
      if(bus.s>=bus.route.legs[bus.index].len-.001){
        bus.index=(bus.index+1)%bus.route.cycle.length;bus.s=0;bus.dwell=3
        // Arrive at the actual world stop. A rider alights at the chosen/next stop.
        if(this.ridingBus?.bus===bus&&this.ridingBus.to===bus.route.cycle[bus.index])this.alightBus(bus.route.cycle[bus.index])
      }
    }
  }
  emitBusStatus(){
    if(this.ridingBus){const {bus,to}=this.ridingBus;this.bridge.emit('BUS_STATUS',{phase:'riding',line:bus.route.id,to,next:nextBusStop(bus)})}
    else if(this.busRequest){
      const {line,from,to}=this.busRequest
      const arrivals=this.serviceBuses.filter(b=>b.route.id===line).map(b=>{
        let seconds=0,index=b.index
        if(b.dwell>0&&b.route.cycle[index]===from&&busWillReach(b.route,index,to))return 0
        seconds+=b.dwell+(b.route.legs[index].len-b.s)/b.speed
        index=(index+1)%b.route.cycle.length
        for(let i=0;i<b.route.cycle.length;i++){
          if(b.route.cycle[index]===from&&busWillReach(b.route,index,to))return seconds
          seconds+=3+b.route.legs[index].len/b.speed;index=(index+1)%b.route.cycle.length
        }return Infinity
      })
      this.bridge.emit('BUS_STATUS',{phase:'waiting',line,from,to,eta:Math.ceil(Math.min(...arrivals))})
    }else this.bridge.emit('BUS_STATUS',null)
  }
  cancelBusWait(){if(this.busRequest){this.busRequest=null;this.emitBusStatus()}}
  boardBus(bus){
    const trip=this.busRequest;this.busRequest=null
    this.ridingBus={bus,to:trip.to};this.stopRoute();this.dir={};this.nearId=null;this.shiftMoney-=FARES.bus
    this.player.setVisible(false).setVelocity(0,0);this.player.body.enable=false
    bus.dwell=Math.max(bus.dwell,1.2);this.cameras.main.startFollow(bus.body,true,.16,.16)
    this.bridge.emit('BUS_FARE',trip);this.bridge.emit('NEAR','bus-ride');this.emitBusStatus();this.reportPosition()
  }
  placeAtStop(p){
    this.player.body.enable=true;this.player.setPosition(p.x,p.y).setVisible(true).setVelocity(0,0)
    this.player.body.reset(p.x,p.y);this.nearId=null;this.bridge.emit('NEAR',null)
    this.cameras.main.startFollow(this.player,true,.18,.18);this.cameras.main.centerOn(p.x,p.y)
    this.dir={};this.reportPosition()
  }
  alightBus(id){this.ridingBus=null;this.placeAtStop(TRANSIT[id]);this.emitBusStatus();this.bridge.emit('TRANSIT_DONE',{mode:'bus',id})}

  // ------------------------------------------------------------ traffic (follows the road centre lines, drives on the left)
  makeTraffic() {
    this.lanes = buildNetwork()
    // bus stops: where along each lane a bus should pause
    for (const l of this.lanes) l.stops = PROPS.filter((p) => p.type === 'busstop').map((p) => nearestS(l, p)).filter((h) => h && h.d < l.width / 2 + PAVE + 24).map((h) => h.s)
    const rng = this.trafficRng = mulberry(99), tints = [0xffffff, 0x9fc4ff, 0xffe08a, 0xb5f0c8]
    this.traffic = []
    for (const [type, count] of [['hatch', 11], ['taxi', 5], ['lorry', 3], ['f1', 2]]) {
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
        const shadow = this.add.ellipse(0,0,kind.len*.76,kind.len*.32,0x172026,.44)
        const glow = this.add.image(0,0,'street-glow').setDepth(-4).setScale(.86).setAlpha(0)
        const t = { body, shadow, glow, kind, prefix, lane, s, dir: lane.closed || rng() < 0.5 ? 1 : -1, speed: kind.speed[0] + rng() * (kind.speed[1] - kind.speed[0]), wait: 0, lastStop: -1, lastJunction: null, cooldown: 0, turn: null }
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
  placeCar(t, ds) {
    const l=t.lane
    t.s+=ds
    if(l.closed)t.s=((t.s%l.len)+l.len)%l.len
    else if(t.s<25||t.s>l.len-25){
      // Unconnected towns-edge roads keep circulating rather than leaving the map.
      t.dir=-t.dir;t.s=Math.max(25,Math.min(l.len-25,t.s));t.cooldown=.7
    }
    this.drawTrafficPose(t,lanePose(l,t.s,t.dir))
  }
  drawTrafficPose(t,p){
    t.x=p.x;t.y=p.y;t.hx=p.hx;t.hy=p.hy
    t.body.setPosition(t.x,t.y).setDepth(t.y+14)
    const heading=Math.atan2(p.hy,p.hx)
    t.shadow.setPosition(t.x+4,t.y+7).setRotation(heading).setDepth(t.y+10)
    t.glow.setPosition(t.x+Math.cos(heading)*t.kind.len*.6,t.y+Math.sin(heading)*t.kind.len*.6).setAlpha(duskLevel(this.minute)*.58)
    t.body.setTexture(t.prefix+'-'+((Math.round(Math.atan2(p.hx,-p.hy)/(Math.PI/4))+8)%8))
    t.body.body.updateFromGameObject()
  }
  updateTraffic(dt) {
    const actor=this.ridingBus?.bus.body||(this.inCar?this.car:this.player)
    for(const t of this.traffic){
      t.cooldown=Math.max(0,t.cooldown-dt)
      if(t.wait>0){t.wait-=dt;continue}
      const reach=t.kind.len/2+24,ax=t.x+t.hx*reach,ay=t.y+t.hy*reach
      t.ghost=Math.max(0,(t.ghost||0)-dt)
      if(Math.hypot(actor.x-ax,actor.y-ay)<40){t.stuck=0;continue} // always wait for the player
      // Yield to buses, people crossing and the vehicle in front. If held up for 2.5s (a deadlock at a
      // junction), edge through for a moment so the town never grinds to a halt.
      const held=!t.ghost&&(this.serviceBuses?.some(o=>Math.hypot(o.x-ax,o.y-ay)<46)
        ||this.pedestrians?.some(p=>p.route.kind==='crossing'&&p.crossing&&Math.hypot(p.x-ax,p.y-ay)<42)
        ||this.traffic.some(o=>o!==t&&o.lane===t.lane&&o.dir===t.dir&&!o.turn&&(o.s-t.s)*t.dir>0&&Math.abs(o.s-t.s)<(o.kind.len+t.kind.len)/2+13))
      if(held){if(stuckFor(t,dt,2.5))t.ghost=1.6;continue}
      if(t.turn){
        const q=t.turn, next=Math.min(1,q.progress+dt*t.speed/q.length), k=1-next
        const x=k*k*q.from.x+2*k*next*q.link.x+next*next*q.to.x,y=k*k*q.from.y+2*k*next*q.link.y+next*next*q.to.y
        const dx=2*k*(q.link.x-q.from.x)+2*next*(q.to.x-q.link.x),dy=2*k*(q.link.y-q.from.y)+2*next*(q.to.y-q.link.y),dl=Math.hypot(dx,dy)||1,hx=dx/dl,hy=dy/dl // unit heading, so 'ahead' checks stay close
        // Vehicle spacing at turns, including cars on the destination road.
        if(!t.ghost&&this.traffic.some(o=>o!==t&&Math.hypot(o.x-x,o.y-y)<(o.kind.len+t.kind.len)*.24&&Math.hypot(o.x-t.x,o.y-t.y)>Math.hypot(o.x-x,o.y-y))){if(stuckFor(t,dt,2.5))t.ghost=1.6;continue}
        t.stuck=0;q.progress=next;this.drawTrafficPose(t,{x,y,hx,hy})
        if(next===1){t.lane=q.dest.lane;t.dir=q.dest.dir;t.s=q.dest.s;t.turn=null;t.cooldown=1;t.lastStop=-1;this.placeCar(t,0)}
        continue
      }
      const hit=nextJunction(t.lane,t.s,t.dir,Math.max(34,t.speed*dt+30))
      if(hit&&hit.gap<Math.max(30,t.speed*dt+24)&&!t.cooldown&&t.lastJunction!==hit.link){
        const atEnd=!t.lane.closed&&(hit.link.s<32||hit.link.s>t.lane.len-32)
        const options=turnOptions(hit.link,t.kind.roads)
        // Commit to a turn once per junction. Main-road traffic or roundabout exits join other streets.
        if(options.length&&(atEnd||this.trafficRng()<(t.lane.closed?.68:.46))){
          const dest=options[Math.floor(this.trafficRng()*options.length)],from=lanePose(t.lane,t.s,t.dir),to=lanePose(dest.lane,dest.s,dest.dir)
          const occupied=this.traffic.some(o=>o!==t&&Math.hypot(o.x-to.x,o.y-to.y)<(o.kind.len+t.kind.len)*.46)
          if(occupied&&!t.ghost){if(stuckFor(t,dt,1.5)){t.lastJunction=hit.link;if(!atEnd)this.placeCar(t,t.dir*t.speed*dt)}continue} // give up the turn, carry straight on
          t.lastJunction=hit.link
          t.turn={from,to,link:hit.link,dest,progress:0,length:Math.max(36,dist(from,hit.link)+dist(hit.link,to))}
          continue
        }
        t.lastJunction=hit.link
      }
      if(!hit)t.lastJunction=null
      const before=t.s,oldLane=t.lane
      t.stuck=0;this.placeCar(t,t.dir*t.speed*dt)
      if(t.kind.stops&&oldLane===t.lane&&Math.abs(before-t.s)<t.speed*dt+1)for(const stop of t.lane.stops){
        if(stop!==t.lastStop&&(before-stop)*(t.s-stop)<=0){t.wait=2.5;t.lastStop=stop}
      }
    }
  }
  makePedestrians(){
    const rng=mulberry(818), routes=pedestrianRoutes(this.lanes)
    this.pedestrians=[]
    const fields=FIELDS.map(f=>f.id).filter(f=>f!=='driver') // the red WiseWorld racer is reserved for the player
    const walks=routes.filter(r=>r.kind==='sidewalk').sort((a,b)=>b.len-a.len)
    // Spread walkers across the map; six crossing routes add active street life.
    const chosen=[...walks.slice(0,24),...routes.filter(r=>r.kind==='crossing').slice(0,6)]
    chosen.forEach((route,i)=>{
      const field=fields[i%fields.length], s=route.kind==='crossing'?0:route.len*(.15+rng()*.7),p=sample(route,s)
      const shadow=this.add.ellipse(p.x,p.y,18,6,0x15211a,.43).setDepth(p.y-1)
      const sprite=this.add.sprite(p.x,p.y,field+'-0').setOrigin(.5,1).setScale(.30).setDepth(p.y)
      const ped={route,s,dir:route.kind==='crossing'||rng()<.5?1:-1,field,sprite,shadow,speed:31+rng()*17,wait:route.kind==='crossing'?2+rng()*4:0,crossing:false,x:p.x,y:p.y}
      this.pedestrians.push(ped)
      if(route.kind==='crossing'){
        const q=sample(route,0)
        const lamp=this.add.circle(q.x,q.y-10,4,0xe8ab60).setStrokeStyle(2,0x26323b).setDepth(q.y+1)
        this.crossingSignals.push({ped,lamp})
      }
    })
  }
  // Pedestrians never look like the player: swap anyone wearing the player's character.
  restylePedestrians(){
    const pool=FIELDS.map(f=>f.id).filter(f=>f!=='driver'&&f!==this.field)
    this.pedestrians?.forEach((p,i)=>{p.field=pool[i%pool.length];p.sprite.setTexture(p.field+'-0')})
  }
  updatePedestrians(dt,time){
    for(const p of this.pedestrians){
      if(p.wait>0){p.wait-=dt;p.sprite.setTexture(p.field+'-0');continue}
      if(p.route.kind==='crossing'&&!p.crossing){
        const nearTraffic=this.traffic.some(t=>dist(t,p)<95||dist(t,sample(p.route,p.route.len/2))<90)
        const driver=this.inCar&&dist(this.car,sample(p.route,p.route.len/2))<90
        if(nearTraffic||driver)continue
        p.crossing=true
      }
      p.s+=p.dir*p.speed*dt
      if(p.s<=0||p.s>=p.route.len){
        p.s=Math.max(0,Math.min(p.route.len,p.s));p.dir=-p.dir;p.crossing=false;p.wait=p.route.kind==='crossing'?3+this.trafficRng()*6:1
      }
      const q=sample(p.route,p.s)
      p.x=q.x;p.y=q.y
      p.sprite.setPosition(q.x,q.y).setDepth(q.y).setFlipX(q.tx*p.dir<0).setTexture(p.field+'-'+(4+Math.floor(time/150)%4))
      p.shadow.setPosition(q.x,q.y).setDepth(q.y-1)
    }
    for(const {ped,lamp} of this.crossingSignals)lamp.setFillStyle(ped.crossing?0x77e4a3:0xe8ab60)
  }
  updateLighting(){
    const dusk=duskLevel(this.minute)
    for(const light of this.lights)light.setAlpha(dusk*(light.type==='Image'?.85:.63))
  }

  // ------------------------------------------------------------ movement and actions
  stopRoute() { if (this.route?.length) { this.route = []; this.bridge.emit('ROUTING', false) } }
  handleAction() {
    if (this.isPausedForUI) return
    this.stopRoute()
    if(this.ridingBus){this.ridingBus.to=nextBusStop(this.ridingBus.bus);this.emitBusStatus();return}
    if(this.busRequest){this.cancelBusWait();return}
    if (this.inCar) {
      const pos = [[0, -44], [0, 44], [-50, 0], [50, 0], [0, -64], [0, 64]].map(([dx, dy]) => ({ x: this.car.x + dx, y: this.car.y + dy })).find((q) => canOccupy(q.x, q.y, false))
      if (!pos) return
      this.inCar = false; this.player.body.enable = true; this.player.setPosition(pos.x, pos.y).setVisible(true); this.car.setVelocity(0, 0); this.cameras.main.startFollow(this.player, true, 0.15, 0.15)
    } else if (TRANSIT[this.nearId]) {
      this.bridge.emit('OPEN_TRANSIT',this.nearId);return
    } else if (this.nearId && this.nearId !== 'car') {
      this.bridge.emit('OPEN_JOB_CARD', this.nearId); return
    } else if (dist(this.player, this.car) < 76) {
      this.inCar = true; this.player.setVisible(false); this.player.body.enable = false; this.player.setVelocity(0, 0); this.cameras.main.startFollow(this.car, true, 0.15, 0.15)
    }
    this.reportPosition()
  }
  reportPosition() { const a=this.ridingBus?.bus.body||(this.inCar?this.car:this.player);this.bridge.emit('POSITION',{x:a.x,y:a.y,inCar:this.inCar,inBus:!!this.ridingBus}) }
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
    this.shadow.setVisible(!this.inCar&&!this.ridingBus).setPosition(this.player.x, this.player.y - 2).setDepth(this.player.y - 1)
    this.youRing?.setVisible(!this.inCar&&!this.ridingBus).setPosition(this.player.x, this.player.y - 2).setDepth(this.player.y - 1)
    this.carShadow.setPosition(this.car.x, this.car.y + 14).setDepth(this.car.y + 10)
    this.player.setDepth(this.player.y); this.car.setDepth(this.car.y + 15)
    if (this.isPausedForUI) return
    const trafficDt=Math.min(dt,.05) // avoid overshooting intersections after a background tab resumes
    this.updatePedestrians(trafficDt,time)
    this.updateTraffic(trafficDt)
    this.updateServiceBuses(trafficDt)
    if(this.ridingBus){
      this.prompt.setVisible(false);this.targetPointer.setVisible(false)
      if(time-this.lastPosition>160){this.lastPosition=time;this.reportPosition();this.emitBusStatus()}
      return
    }
    if(this.busRequest&&time-(this.lastBusStatus||0)>500){this.lastBusStatus=time;this.emitBusStatus()}
    let dx = Number(this.cursors.right.isDown || this.keys.D.isDown || !!this.dir.right) - Number(this.cursors.left.isDown || this.keys.A.isDown || !!this.dir.left)
    let dy = Number(this.cursors.down.isDown || this.keys.S.isDown || !!this.dir.down) - Number(this.cursors.up.isDown || this.keys.W.isDown || !!this.dir.up)
    if (this.stepFrames > 0) { if (!dx && !dy) { dx = Number(this.stepDir === 'right') - Number(this.stepDir === 'left'); dy = Number(this.stepDir === 'down') - Number(this.stepDir === 'up') } this.stepFrames-- }
    if (dx || dy) { this.stopRoute();this.cancelBusWait() }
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
    const candidates = this.inCar ? [] : [...PLACES,...TRANSIT_POINTS].map((p) => ({ p, d: Math.hypot(this.player.x - p.doorX, this.player.y - p.doorY) })).filter((x) => x.d < (x.p.mode?53:43)).sort((x, y) => x.d - y.d)
    const nearby = this.inCar ? 'exit' : candidates[0]?.p.id || (dist(this.player, this.car) < 70 ? 'car' : null)
    if (nearby !== this.nearId) { this.nearId = nearby; this.bridge.emit('NEAR', nearby) }
    if (nearby) {
      const p = TARGETS[nearby], pos = p ? { x: p.doorX, y: p.doorY } : this.car
      const text = nearby === 'exit' ? '[E] EXIT CAR' : nearby === 'car' ? '[E] DRIVE' : this.busRequest?'[E] CANCEL WAIT':p?.mode==='bus'?'[E] BUS STOP':p?.mode==='tube'?'[E] TUBE STATION':'[E] ' + p.sign
      this.prompt.setText(this.sys.game.device.input.touch ? text.replace('[E] ', '') : text).setPosition(pos.x, pos.y - (nearby==='home'?85:55)).setVisible(true)
    } else this.prompt.setVisible(false)
    const target = TARGETS[this.target]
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
function stuckFor(t,dt,limit){t.stuck=(t.stuck||0)+dt;if(t.stuck<limit)return false;t.stuck=0;return true}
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
