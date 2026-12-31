// Squad Up game engine: a crowd runner on a canvas. Build your crew, pick gates, throw CVs, beat the bosses.
// It owns no page elements except the two canvases and the drag pad. It tells the React screens what changed through `ui`.
import { BAD, CONFIG, FIELDS, FOES, GOOD, ITEMS, LEVELS, LOST, QUESTIONS, STAGES, TIMES } from './settings'

const STORE = 'squadup.v1'
const BEST = { gentle: 'bestGentle', normal: 'best', hard: 'bestHard' }
const W = 195, DT = 1 / 90
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, pickOne = (a) => a[(Math.random() * a.length) | 0]
const DISPLAY = '"Archivo Variable", Archivo, "Arial Black", sans-serif'

export function track(event, data = {}) { window.dispatchEvent(new CustomEvent('squadup', { detail: { event, ...data } })) }
export function readChallenge(hash) {
  const m = (hash || '').match(/^#beat-(\d{1,5})(?:-(gentle|normal|hard))?(?:-(tech|med|eng|biz|special))?$/)
  return m && +m[1] > 0 ? { score: +m[1], level: m[2] || 'normal', field: m[3] } : null
}
export function loadSave() {
  let save = { best: 0, bestGentle: 0, bestHard: 0, crew: 0, sound: true, level: 'normal', field: 'special', tries: 0 }
  try { save = { ...save, ...JSON.parse(localStorage.getItem(STORE) || '{}') } } catch { /* private mode */ }
  if (!LEVELS[save.level]) save.level = 'normal'
  if (!FIELDS[save.field]) save.field = 'special'
  return save
}

const THEMES = [
  { sea: '#1e68aa', wave: '#78bee8', a: '#969cb8', b: '#f0583c', rail: '#787e9e', line: '#fafaff' }, { sea: '#2a8f9c', wave: '#8fe0dc', a: '#a4a8bc', b: '#2B5FB4', rail: '#7e8298', line: '#fafaff' },
  { sea: '#b0587c', wave: '#f0a0a8', a: '#a890a8', b: '#F2B705', rail: '#80688a', line: '#fff4e0' }, { sea: '#241c54', wave: '#6a5cb8', a: '#686296', b: '#f0583c', rail: '#4c4678', line: '#e8e4ff' }, { sea: '#d08a2c', wave: '#ffd98a', a: '#8f8aa0', b: '#d62e2e', rail: '#6a6680', line: '#fffbe8' },
]

/**
 * canvas: the pixel canvas. text: the sharp text canvas on top. box: the game area. pad: the area you drag on.
 * footHeight(): height of the start screen's bottom panel, or 0. ui: callbacks (see the component).
 */
export function createSquadUp({ canvas, text: over2, box, pad, footHeight, art, ui, save, hash = '' }) {
  const ctx = canvas.getContext('2d'), txt = over2.getContext('2d')
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const level = () => LEVELS[save.level], field = () => FIELDS[save.field]
  const store = () => { try { localStorage.setItem(STORE, JSON.stringify(save)) } catch { /* private mode */ } }
  const challenge = () => readChallenge(hash)
  const target = () => { const c = challenge(); return c && c.level === save.level ? c.score : 0 }
  let alive = true, raf = 0, hintTimer = 0

  let audio, lastPop = 0
  function beep(type, ...notes) {
    if (!save.sound) return
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)()
      if (audio.state === 'suspended') audio.resume()
      let t = audio.currentTime
      for (const [f, to, len, vol = 0.05] of notes) {
        const o = audio.createOscillator(), v = audio.createGain()
        o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len)
        v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + len)
        o.connect(v).connect(audio.destination); o.start(t); o.stop(t + len); t += len * 0.8
      }
    } catch { /* no sound */ }
  }
  const SFX = {
    tap: () => beep('square', [700, 700, 0.06, 0.03]), good: () => beep('square', [523, 523, 0.07], [784, 784, 0.12]), bad: () => beep('square', [260, 160, 0.2]),
    pop: () => { const n = performance.now(); if (n - lastPop > 60) { lastPop = n; beep('triangle', [500 + Math.random() * 250, 200, 0.08, 0.06]) } },
    smash: () => beep('sawtooth', [220, 70, 0.16, 0.06]), item: () => beep('square', [660, 660, 0.06], [880, 880, 0.06], [1175, 1175, 0.14]), hurt: () => { const n = performance.now(); if (n - lastPop > 90) { lastPop = n; beep('square', [180, 90, 0.1, 0.05]) } },
    boss: () => beep('sawtooth', [110, 110, 0.22, 0.06], [98, 98, 0.22, 0.06], [87, 87, 0.4, 0.06]), win: () => beep('square', [523, 523, 0.09], [659, 659, 0.09], [784, 784, 0.09], [1047, 1047, 0.26]), lose: () => beep('square', [300, 280, 0.16], [220, 200, 0.16], [150, 110, 0.4]),
  }

  /* Distances: x runs from -1 (left rail) to 1 (right rail). z is 0 at the crew and 100 at the top of the screen. */
  let H = 422, K = 2, YC = 330
  function resize() {
    const r = box.getBoundingClientRect()
    if (!r.width) return
    H = clamp(Math.round((W * r.height) / r.width), 200, 480); canvas.width = W; canvas.height = H; ctx.imageSmoothingEnabled = false
    const d = Math.min(3, devicePixelRatio || 1); over2.width = Math.round(r.width * d); over2.height = Math.round(r.height * d); K = over2.width / W; YC = H - 72
  }
  const half = (y) => 46 + (48 * y) / H, Y = (z) => YC - (z / 100) * (YC + 24), XX = (x, y) => 97.5 + x * half(y), size = (y) => half(y) / half(YC)
  const IMG = {}
  let g

  const radius = (n) => Math.min(0.46, (6 + 4.7 * Math.sqrt(n)) / 84)
  function reset() {
    const n = level().crew
    g = { mode: 'title', t: 0, dist: 0, x: 0, aim: 0, n, shown: n, peak: n, score: 0, dmg: 1, rate: 1, rush: 0, stage: 0, row: 0, wait: 0, things: [], shots: [], bits: [], fire: 0, boss: null, by: '', shake: 0, men: [], flash: 0, bombs: [] }
  }
  const power = () => (2.4 + 1.45 * Math.pow(g.n, 0.76)) * g.dmg * g.rate * (g.rush > 0 ? 1.8 : 1)

  /* ---------- what comes down the road ---------- */
  function gate(kind, s) {
    if (kind === 'x') return { op: 'x', v: 2, label: pickOne(TIMES) }
    if (kind === 'half') return { op: '/', v: 2, label: pickOne(BAD) }
    if (kind === 'bad') return { op: '+', v: -(3 + s * 4 + ((Math.random() * 3) | 0)), label: pickOne(BAD) }
    return { op: '+', v: (kind === 'big' ? 4 + s * 2 : 2 + s) + ((Math.random() * 3) | 0), label: pickOne(Math.random() < 0.6 ? field().skills : GOOD) }
  }
  function spawnRow() {
    const s = g.stage, L = level(), r = g.row++, z = 104, swap = Math.random() < 0.5
    const kind = g.stage === 0 && r === 0 ? 'gates' : ['gates', 'ghosts', 'cabs', 'ghosts', 'gates', 'big', 'cabs', 'ghosts', 'gates'][r % 9]
    if (kind === 'gates') {
      let a, b; const q = Math.random()
      if (s === 0 && r === 0) [a, b] = [gate('add', s), gate('bad', 0)]
      else if (r === 4 && s % 2) [a, b] = [gate('x', s), gate(q < 0.5 ? 'big' : 'half', s)] // a doubler on stages 2 and 4
      else [a, b] = q < 0.45 ? [gate('big', s), gate('bad', s)] : q < 0.7 ? [gate('big', s), gate('half', s)] : [gate('add', s), gate('big', s)]
      if (swap) [a, b] = [b, a]
      g.things.push({ t: 'gates', z, a, b, ha: 0, hb: 0 })
    }
    if (kind === 'cabs') {
      const base = FOES.cab[s] * (0.85 + r * 0.04) * L.tough, all = ['cv', 'fast', 'coffee', 'crew'], one = pickOne(all), two = pickOne(all.filter((i) => i !== one)), X = swap ? 0.5 : -0.5
      g.things.push({ t: 'cab', z, x: X, hp: Math.round(base), max: base, item: one })
      if (s > 0 || r > 3) g.things.push({ t: 'cab', z, x: -X, hp: Math.round(base * (1.5 + Math.random() * 0.4)), max: base * 1.6, item: two })
    }
    if (kind === 'ghosts') {
      const c = Math.round((FOES.ghosts[s] + r * 0.4) * L.many), mid = (Math.random() - 0.5) * 0.9, w = Math.min(0.45, 0.16 + c * 0.02)
      for (let i = 0; i < c; i++) g.things.push({ t: 'ghost', z: z + ((i / 5) | 0) * 6 + Math.random() * 4, x: clamp(mid + (((i % 5) - 2) / 2) * w + (Math.random() - 0.5) * 0.1, -0.88, 0.88), hp: FOES.ghost[s] * L.tough, w: Math.random() * 6 })
    }
    if (kind === 'big') {
      const c = 1 + (s > 1) + (s > 3)
      for (let i = 0; i < c; i++) g.things.push({ t: 'big', z: z + i * 14, x: c === 1 ? Math.random() - 0.5 : i % 2 ? 0.45 : -0.45, hp: FOES.big[s] * L.tough, max: FOES.big[s] * L.tough, w: 0 })
    }
  }
  function spawnBoss() {
    const s = g.stage, hp = FOES.boss[s] * level().tough
    g.boss = { z: 118, x: 0, hp, max: hp, next: 2.4, hit: 0, ask: s === 4 ? field().ask : QUESTIONS[s] }
    SFX.boss(); toast(`“${g.boss.ask}”`, true)
  }

  /* ---------- crew ---------- */
  function gain(n) { const was = g.n; g.n = clamp(Math.round(g.n + n), 0, CONFIG.maxCrew); g.peak = Math.max(g.peak, g.n); return g.n - was }
  function lose(n, by) {
    if (g.mode !== 'run' || n <= 0) return
    for (let i = 0; i < Math.min(n, 8, g.n); i++) puff(g.x + (Math.random() - 0.5) * radius(g.n) * 1.6, Math.random() * 6, '#fff')
    g.n = Math.max(0, g.n - Math.ceil(n)); g.by = by; g.flash = 0.15; if (!calm) g.shake = 0.18; SFX.hurt()
    if (g.n <= 0) { g.mode = 'end'; g.t2 = 0; SFX.lose() }
  }
  const puff = (x, z, c, n = 4) => { for (let i = 0; i < n; i++) g.bits.push({ x: XX(x, Y(z)), y: Y(z), vx: (Math.random() - 0.5) * 90, vy: -30 - Math.random() * 70, t: 0.45, c }) }
  const pop = (x, z, t, c = '#fff') => g.bits.push({ x: XX(x, Y(z)), y: Y(z) - 12, vx: 0, vy: -34, t: 1, c, text: t })
  const toast = (t, low) => { ui.toast(t, low); ui.say(t) }

  function useGate(o) {
    const q = g.x < 0 ? o.a : o.b, was = g.n
    let d
    if (q.op === 'x') d = gain(g.n * (q.v - 1)); else if (q.op === '/') d = -Math.floor(g.n / 2); else d = q.v
    if (d >= 0) { if (q.op === '+') gain(d); pop(g.x, 6, '+' + (g.n - was), '#b8ffd0'); SFX.good() }
    else { d = Math.max(d, -g.n); pop(g.x, 6, '−' + -d, '#ffb0a4'); lose(-d, 'gate'); SFX.bad() }
  }
  function useItem(k) {
    if (k === 'cv') g.dmg *= 1.22
    if (k === 'fast') g.rate *= 1.18
    if (k === 'coffee') g.rush = 7
    if (k === 'crew') { const d = gain(3 + g.stage * 2); pop(g.x, 4, '+' + d, '#b8ffd0') }
    SFX.item(); toast(ITEMS[k] + '!'); g.items = (g.items || 0) + 1
  }
  function kill(o) {
    o.dead = true
    if (o.t === 'ghost') { g.score++; puff(o.x, o.z, '#eef2ff'); SFX.pop() }
    else if (o.t === 'big') { g.score += 10; puff(o.x, o.z, '#e2d6fa', 12); SFX.smash() }
    else if (o.t === 'cab') { g.score += 5; puff(o.x, o.z, '#d2d8ec', 12); SFX.smash(); useItem(o.item) }
  }

  /* one fixed step, so it plays the same on every phone */
  function step(dt) {
    g.t += dt; g.shake = Math.max(0, g.shake - dt); g.flash = Math.max(0, g.flash - dt)
    for (const b of g.bits) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; if (!b.text) b.vy += 260 * dt }
    g.bits = g.bits.filter((b) => b.t > 0)
    const v = 17 * level().speed
    if (g.mode === 'title') { g.dist += v * dt; g.x = calm ? 0 : Math.sin(g.t * 0.8) * 0.22; return }
    if (g.mode === 'end' || g.mode === 'won') { g.t2 += dt; if (g.mode === 'won') g.dist += v * dt; if (g.t2 > (g.mode === 'won' ? 1.8 : 0.9)) finish(); return }
    if (!g.boss) g.dist += v * dt
    g.rush = Math.max(0, g.rush - dt)
    const R = radius(g.n), edge = Math.max(0.12, 1.02 - R)
    g.aim = clamp(g.aim, -edge, edge); g.x += clamp(g.aim - g.x, -4.2 * dt, 4.2 * dt)

    /* rows, then a boss */
    g.wait -= dt
    if (!g.boss && g.wait <= 0) { if (g.row < CONFIG.rows) { spawnRow(); g.wait = 2.35 / level().speed } else if (!g.things.length) spawnBoss() }

    /* everyone throws CVs */
    g.fire -= dt
    if (g.fire <= 0) {
      const gap = 0.17 / Math.sqrt(g.rate), m = Math.min(7, 1 + Math.floor(g.n / 5))
      g.fire += gap
      for (let i = 0; i < m; i++) g.shots.push({ x: g.x + (m === 1 ? 0 : (i / (m - 1) - 0.5) * R * 1.5) + (Math.random() - 0.5) * 0.04, z: 3 + Math.random() * 7, d: (power() * gap) / m })
    }
    for (const p of g.shots) {
      p.z += 92 * dt
      if (p.z > 104) { p.dead = true; continue }
      if (g.boss && p.z > g.boss.z - 8 && Math.abs(p.x - g.boss.x) < 0.8) { p.dead = true; g.boss.hp -= p.d; g.boss.hit = 0.06; if (Math.random() < 0.3) puff(p.x, p.z, '#ffec82', 1); continue }
      for (const o of g.things) {
        if (o.dead || p.dead) continue
        const dz = p.z - o.z
        if (o.t === 'gates') {
          if (dz >= 0 && dz < 3) {
            const q = p.x < 0 ? o.a : o.b, h = p.x < 0 ? 'ha' : 'hb'
            if (q.op === '+' && (q.max ??= q.v + 4 + g.stage * 2) > q.v) {
              o[h] += p.d
              const need = 2.4 + g.stage * 1.8
              while (o[h] > need && q.v < q.max) { o[h] -= need; q.v++ }
              p.dead = true
            }
          }
          continue
        }
        const w = o.t === 'ghost' ? 0.13 : o.t === 'big' ? 0.28 : 0.34
        if (dz > -2 && dz < 5 && Math.abs(p.x - o.x) < w) { p.dead = true; o.hp -= p.d; o.hit = 0.06; if (o.hp <= 0) kill(o) }
      }
    }
    g.shots = g.shots.filter((p) => !p.dead)

    /* things reach the crew */
    for (const o of g.things) {
      o.hit = Math.max(0, (o.hit || 0) - dt)
      if (o.dead) continue
      o.z -= v * dt * (o.t === 'ghost' ? 1.45 : o.t === 'big' ? 1.1 : 1)
      if (o.t === 'ghost' || o.t === 'big') { o.w += dt * 5; if (o.z < 80) o.x += clamp(g.x - o.x, -1, 1) * dt * (o.t === 'ghost' ? 0.34 : 0.22) }
      if (o.t === 'gates') { if (o.z <= 2) { o.dead = true; useGate(o) } continue }
      const near = o.t === 'cab' ? 8 : 6
      if (o.z < near && o.z > -10) {
        const reach = R * 0.85 + (o.t === 'ghost' ? 0.07 : o.t === 'big' ? 0.2 : 0.27)
        if (Math.abs(o.x - g.x) < reach) {
          o.dead = true; puff(o.x, o.z, '#eef2ff')
          lose(o.t === 'ghost' ? 1 : o.t === 'big' ? 4 + g.stage * 3 : clamp(Math.ceil(o.hp * 0.3), 2, 5 + g.stage * 5), o.t)
          if (g.mode !== 'run') return
        }
      }
      if (o.z < -24) o.dead = true
    }
    g.things = g.things.filter((o) => !o.dead)

    const b = g.boss
    if (b) {
      b.hit = Math.max(0, b.hit - dt)
      b.z = b.z > 56 ? b.z - 30 * dt : b.z - (b.z > 17 ? 1.75 : 0.5) * level().speed * dt
      if (!calm) b.x = Math.sin(g.t * 0.9) * 0.14
      b.next -= dt
      if (b.next <= 0 && b.z < 58) { // drops questions where you are standing
        const c = 1 + (g.stage > 0) + (g.stage > 2)
        b.next = 2.5 / level().speed
        for (let i = 0; i < c; i++) g.bombs.push({ x: clamp(i === 0 ? g.x : g.x + (i === 1 ? 1 : -1) * (0.6 + Math.random() * 0.3) * (g.x > 0 ? -1 : 1), -0.85, 0.85), t: 1.15 })
      }
      if (b.z < 18) { b.bite = (b.bite || 0) - dt; if (b.bite <= 0) { b.bite = 0.35; lose(1 + g.n * 0.08, 'boss'); if (g.mode !== 'run') return } }
      if (b.hp <= 0) {
        g.score += 50 * (g.stage + 1) + g.n; puff(b.x, b.z, '#ffd94a', 30); puff(b.x, b.z, '#e8553d', 20); g.boss = null; g.bombs = []
        if (!calm) g.shake = 0.4
        SFX.win(); toast(STAGES[g.stage].beaten); track('boss_beaten', { stage: STAGES[g.stage].name, crew: g.n })
        if (g.stage === 4) { g.mode = 'won'; g.t2 = 0 } else { g.stage++; g.row = 0; g.wait = 1.6 }
        return
      }
    }
    for (const q of g.bombs) {
      q.t -= dt
      if (q.t <= 0) { q.dead = true; puff(q.x, 2, '#e8553d', 10); if (Math.abs(q.x - g.x) < R * 0.7 + 0.2) { lose(Math.ceil(2 + g.stage * 1.5 + g.n * 0.1), 'bomb'); if (g.mode !== 'run') return } }
    }
    g.bombs = g.bombs.filter((q) => !q.dead)
  }

  /* ---------- drawing ---------- */
  function draw() {
    if (!g || !IMG.ghost) return
    const T = THEMES[g.stage], off = (g.dist / 100) * (YC + 24)
    ctx.save()
    if (g.shake) ctx.translate(Math.round(Math.sin(g.t * 90) * 3), Math.round(Math.cos(g.t * 70) * 2))
    ctx.fillStyle = T.sea; ctx.fillRect(-4, -4, W + 8, H + 8); ctx.fillStyle = T.wave
    for (let i = 0; i < 90; i++) { const y = ((i * 97 + off * 0.9) % (H + 20)) - 10; ctx.fillRect((i * 61) % W, y | 0, 4 + (i % 3) * 2, 1) }
    for (let y = 0; y < H; y++) {
      const w = half(y), s = Math.floor((off - y) / 22) & 1
      ctx.fillStyle = '#0c0c1c'; ctx.fillRect(97.5 - w - 7, y, w * 2 + 14, 1); ctx.fillStyle = s ? T.b : '#fafaff'; ctx.fillRect(97.5 - w - 6, y, w * 2 + 12, 1)
      ctx.fillStyle = T.rail; ctx.fillRect(97.5 - w, y, w * 2, 1); ctx.fillStyle = T.a; ctx.fillRect(97.5 - w + 3, y, w * 2 - 6, 1)
      if (Math.floor((off - y) / 17) & 1) { ctx.fillStyle = T.line; ctx.fillRect(96.5, y, 2, 1) }
    }
    txt.setTransform(K, 0, 0, K, 0, 0); txt.clearRect(0, 0, W, H + 9)
    const words = []
    const write = (s, x, y, px, c = '#fff', o) => words.push([s, x, y, px, c, o])
    const spr = (im, x, y, k, flash) => {
      const w = Math.round(im.width * k), h = Math.round(im.height * k)
      ctx.drawImage(im, Math.round(x - w / 2), Math.round(y - h), w, h)
      if (flash) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45; ctx.drawImage(im, Math.round(x - w / 2), Math.round(y - h), w, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over' }
    }
    const shade = (x, y, w) => {
      ctx.fillStyle = 'rgba(16,16,44,.28)'
      const h = Math.max(2, Math.round(w / 6))
      for (let i = -h; i <= h; i++) { const q = Math.sqrt(1 - (i * i) / (h * h + 1)) * w; ctx.fillRect(Math.round(x - q / 2), Math.round(y) + i, Math.round(q), 1) }
    }

    if (g.boss) {
      const b = g.boss, k = 1.12 * Math.min(1, H / 400) * clamp(size(Y(b.z)) + 0.12, 0.9, 1.1), y = b.z > 56 ? Y(b.z) + 20 : Math.max(Y(b.z) + 20, 40 + 150 * k), x = XX(b.x, y)
      shade(x, y + 2, 150 * k); spr(IMG['boss' + g.stage], x, y, k, b.hit > 0)
    }
    for (const o of [...g.things].sort((a, b) => b.z - a.z)) {
      const y = Y(o.z), k = size(y)
      if (o.t === 'gates') {
        const h = 26 * k, w = half(y)
        for (const [q, x0, x1] of [[o.a, -w + 5, -3], [o.b, 3, w - 5]]) {
          const good = q.op === 'x' || (q.op === '+' && q.v >= 0)
          ctx.fillStyle = good ? 'rgba(43,95,180,.82)' : 'rgba(214,46,46,.82)'; ctx.fillRect(97.5 + x0, y - h, x1 - x0, h)
          ctx.fillStyle = '#fff'; ctx.fillRect(97.5 + x0, y - h, x1 - x0, 1); ctx.fillRect(97.5 + x0, y - 1, x1 - x0, 1)
          const m = 97.5 + (x0 + x1) / 2
          write(q.op === 'x' ? '×' + q.v : q.op === '/' ? 'HALF' : (q.v >= 0 ? '+' : '−') + Math.abs(q.v), m, y - h * 0.42, (q.op === '/' ? 12.5 : 17) * k, '#fff')
          write(q.label, m, y - h - 5.5 * k, 7.4 * Math.max(k, 0.85), '#fff', 'tag')
        }
        for (const x of [-w + 3, 0, w - 3]) { ctx.fillStyle = '#0c0c1c'; ctx.fillRect(Math.round(97.5 + x) - 3, y - h - 5, 6, h + 7); ctx.fillStyle = '#fafaff'; ctx.fillRect(Math.round(97.5 + x) - 2, y - h - 4, 4, h + 5) }
      } else if (o.t === 'cab') {
        const x = XX(o.x, y)
        shade(x, y, 56 * k); spr(IMG.cab, x, y, k, o.hit > 0); spr(IMG['i_' + o.item], x, y - 40 * k + (calm ? 0 : Math.sin(g.t * 5) * 1.5), k); write(String(Math.ceil(o.hp)), x, y - 20 * k, 17 * k)
      } else {
        const x = XX(o.x, y) + (calm ? 0 : Math.sin(o.w) * 1.5), big = o.t === 'big'
        shade(x, y, (big ? 40 : 20) * k); spr(big ? IMG.big : IMG.ghost, x, y - 2 - (calm ? 0 : Math.abs(Math.sin(o.w)) * 2), big ? k * 1.05 : k * 0.85, o.hit > 0)
        if (big) write(String(Math.ceil(o.hp)), x, y - 66 * k, 11 * k)
      }
    }
    for (const q of g.bombs || []) {
      const y = Y(1), x = XX(q.x, y), r = 17
      ctx.fillStyle = Math.floor(q.t * 8) % 2 ? 'rgba(232,85,61,.75)' : 'rgba(255,255,255,.55)'
      for (let i = -r; i <= r; i++) { const w = Math.sqrt(r * r - i * i); if (i % 2 === 0) ctx.fillRect(Math.round(x - w), Math.round(y - 6 + i * 0.5), Math.round(w * 2), 1) }
      spr(IMG.bomb, x, lerp(y, Y(60), clamp(q.t / 1.15, 0, 1)) - 2, 1)
    }
    ctx.fillStyle = '#fff'
    for (const p of g.shots) { const y = Y(p.z); ctx.drawImage(IMG.cv, Math.round(XX(p.x, y) - 5), Math.round(y - 14)) }

    /* the crew: rows of runners packed in a circle */
    const n = Math.min(g.mode === 'title' ? 9 : g.n, 64), im = IMG[`run_${save.field}_${n <= 14 ? 'L' : n <= 34 ? 'M' : 'S'}`], fw = im.width / 2, gapPx = n <= 14 ? 12.5 : n <= 34 ? 8.8 : 6.7
    while (g.men.length < n) g.men.push({ x: (Math.random() - 0.5) * 30, y: 26 })
    g.men.length = n
    const cy = YC - (g.mode === 'title' ? g.lift || 0 : 0), cx = XX(g.x, cy)
    const list = g.men.map((m, i) => { const a = i * 2.39996, r = gapPx * Math.sqrt(i + 0.35), tx = Math.cos(a) * r, ty = Math.sin(a) * r * 0.72; m.x += (tx - m.x) * 0.16; m.y += (ty - m.y) * 0.16; return { x: m.x, y: m.y, i } }).sort((a, b) => a.y - b.y)
    if (g.rush > 0 && Math.floor(g.t * 8) % 2) {
      ctx.fillStyle = 'rgba(247,194,26,.35)'
      const r = gapPx * Math.sqrt(n) + 10
      for (let i = -r; i <= r; i += 1) { const w = Math.sqrt(r * r - i * i); ctx.fillRect(Math.round(cx - w), Math.round(cy + i * 0.72), Math.round(w * 2), 1) }
    }
    for (const m of list) shade(cx + m.x, cy + m.y + 6, fw * 0.75)
    for (const m of list) {
      const f = calm && g.mode === 'title' ? 0 : Math.floor(g.t * 8 + m.i * 0.37) & 1, x = Math.round(cx + m.x - fw / 2), y = Math.round(cy + m.y + 7 - im.height)
      if (g.flash > 0 && m.i % 3 === 0) ctx.globalAlpha = 0.4
      ctx.drawImage(im, f * fw, 0, fw, im.height, x, y, fw, im.height); ctx.globalAlpha = 1
    }
    if (g.mode === 'run' && g.n > 0) write(String(g.n), cx, cy - gapPx * Math.sqrt(n) * 0.72 - im.height + 2, 15)
    for (const b of g.bits) { if (b.text) write(b.text, b.x, b.y, 17, b.c); else { ctx.fillStyle = b.c; ctx.fillRect(b.x | 0, b.y | 0, 2, 2) } }
    ctx.restore()

    txt.textAlign = 'center'; txt.textBaseline = 'middle'; txt.lineJoin = 'round'
    for (const [s, x, y, px, c, o] of words) {
      if (o === 'tag') { txt.font = `600 ${px}px Inter, sans-serif`; const w = txt.measureText(s).width + 5; txt.fillStyle = '#0c0c1c'; txt.fillRect(x - w / 2, y - px * 0.68, w, px * 1.36); txt.fillStyle = '#fff'; txt.fillText(s, x, y + 0.3); continue }
      txt.font = `900 expanded ${px}px ${DISPLAY}`; txt.lineWidth = px * 0.28; txt.strokeStyle = '#0c0c1c'; txt.strokeText(s, x, y); txt.fillStyle = c; txt.fillText(s, x, y)
    }
    paintHud()
  }
  let hudKey = ''
  function paintHud() {
    if (g.mode === 'title') return
    const b = g.boss, p = b ? clamp(b.hp / b.max, 0, 1) : Math.min(1, g.row / CONFIG.rows), key = [g.score, g.stage, p.toFixed(3), !!b, save.field].join()
    if (key === hudKey) return
    hudKey = key
    ui.hud({ score: g.score, stage: b ? `“${b.ask}”` : STAGES[g.stage].name, ask: !!b, bar: p, boss: !!b })
  }

  /* ---------- start and finish ---------- */
  function run() {
    reset(); g.mode = 'run'; g.bombs = []; g.wait = 0.5; hudKey = ''
    ui.mode('run'); ui.hint(true); clearTimeout(hintTimer); hintTimer = setTimeout(() => ui.hint(false), 3800)
    save.tries++; store(); SFX.good(); ui.say(`${STAGES[0].name}. ${g.n} in your crew.`)
    track('run', { level: save.level, field: save.field, try: save.tries })
  }
  let shownAt = 0
  function finish() {
    const won = g.mode === 'won'
    g.mode = 'over'; shownAt = performance.now()
    if (won) g.score += 200
    const key = BEST[save.level], isBest = g.score > save[key], t = target(), s = STAGES[g.stage]
    if (isBest) save[key] = g.score
    save.crew = Math.max(save.crew, g.peak); store()
    if (isBest || won) SFX.win()
    track('run_end', { score: g.score, won, stage: s.name, crew: g.peak, by: won ? '' : g.by, level: save.level, field: save.field })
    const title = won ? 'HIRED!' : t && g.score > t ? 'YOU BEAT IT' : isBest && save.tries > 1 ? 'NEW BEST' : g.stage === 0 ? 'OOPS' : g.stage < 3 ? 'GOOD GO' : 'SO CLOSE'
    const why = won ? `All ${g.n} of you made it.` : LOST[g.by]
    const tips = field().tips, tip = tips[save.tries % tips.length], showTip = (won || save.tries % 2 === 0) && box.clientHeight > 640
    const result = {
      title,
      why: t && g.score <= t ? `${why} You need ${t + 1} to win the challenge.` : why,
      sprite: (won || isBest ? 'win_' : 'sad_') + save.field,
      score: g.score, best: save[key], bestLabel: save.level === 'normal' ? 'Your best' : `Your best, ${save.level}`, isBest,
      reached: won ? ['You got the ', 'offer', '. Biggest crew: ', String(g.peak), '.'] : ['You reached: ', s.name, '. Biggest crew: ', String(g.peak), '.'],
      ladder: STAGES.map((_, i) => (won || i < g.stage ? 'on' : i === g.stage ? 'half' : '')),
      jobs: field().jobs, jobsLabel: field().button, tip: showTip ? tip : null,
    }
    ui.over(result)
    ui.say(`${title} Score ${g.score}. ${result.reached.join('')}`)
  }

  /* ---------- controls ---------- */
  let held = null, paused = false, last = 0, bank = 0
  const keys = {}, LEFT = ['ArrowLeft', 'KeyA'], RIGHT = ['ArrowRight', 'KeyD']
  const onDown = (e) => { e.preventDefault(); held = { id: e.pointerId, x: e.clientX, aim: g.aim }; try { pad.setPointerCapture(e.pointerId) } catch { /* ok */ } }
  const onMove = (e) => {
    if (held && e.pointerId === held.id && g.mode === 'run') {
      const w = box.clientWidth
      g.aim = clamp(held.aim + (e.clientX - held.x) / (w * 0.36), -1, 1)
      if (Math.abs(g.aim) === 1) { held.x = e.clientX; held.aim = g.aim }
    }
  }
  const onUp = () => { held = null }
  const noMenu = (e) => e.preventDefault()
  const kd = (e) => { if (g.mode === 'run' && [...LEFT, ...RIGHT].includes(e.code)) { e.preventDefault(); keys[e.code] = 1; if (paused) resume() } }
  const ku = (e) => { delete keys[e.code] }
  const steer = () => { const d = RIGHT.some((k) => keys[k]) - LEFT.some((k) => keys[k]); if (d && g.mode === 'run') g.aim = clamp(g.x + d * 0.3, -1, 1) }
  function pause() { if (g.mode === 'run') { paused = true; ui.pause(true) } }
  function resume() { paused = false; ui.pause(false); last = performance.now() }
  const onHidden = () => { if (document.hidden) pause() }
  const onBlur = () => { for (const k in keys) delete keys[k] }
  function lift() { if (g?.mode === 'title') g.lift = Math.max(0, ((footHeight() || 0) * W) / (box.clientWidth || W) + 34 - (H - YC)) }
  const observer = new ResizeObserver(() => { resize(); lift(); draw() })

  function loop(now) {
    if (!alive) return
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    if (!paused && g.mode !== 'over') { bank += dt; while (bank >= DT) { steer(DT); step(DT); bank -= DT } draw() }
    raf = requestAnimationFrame(loop)
  }
  function takeChallenge(newHash) {
    if (newHash !== undefined) hash = newHash
    const c = challenge()
    if (c) { save.level = c.level; if (c.field) save.field = c.field; store() }
  }

  takeChallenge(); resize(); reset()
  pad.addEventListener('pointerdown', onDown); pad.addEventListener('pointermove', onMove)
  pad.addEventListener('pointerup', onUp); pad.addEventListener('pointercancel', onUp); pad.addEventListener('contextmenu', noMenu)
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', onBlur)
  document.addEventListener('visibilitychange', onHidden)
  observer.observe(box)
  Promise.all([
    ...Object.entries(art).map(([k, src]) => new Promise((r) => { const i = (IMG[k] = new Image()); i.onload = i.onerror = r; i.src = src })),
    document.fonts?.load(`900 expanded 20px ${DISPLAY}`).catch(() => {}),
  ]).then(() => { if (alive) raf = requestAnimationFrame((t) => { last = t; loop(t) }) })

  return {
    save,
    run,
    again() { if (performance.now() - shownAt > 450) run() }, // ignores a tap meant for the last move
    toTitle() { reset(); ui.mode('title') },
    lift,
    pause,
    resume,
    setField(f) { save.field = f; store(); SFX.tap() },
    setLevel(l) { save.level = l; store(); SFX.tap() },
    toggleSound() { save.sound = !save.sound; store(); SFX.tap() },
    takeChallenge,
    shareInfo() {
      const url = location.origin + CONFIG.playPath + (g.score ? `#beat-${g.score}-${save.level}-${save.field}` : '')
      const text = `My crew of ${g.peak} scored ${g.score} in Squad Up${save.level === 'hard' ? ' on Hard' : ''}. Can yours beat it?`
      return { url, text, score: g.score }
    },
    destroy() {
      alive = false; cancelAnimationFrame(raf); clearTimeout(hintTimer)
      pad.removeEventListener('pointerdown', onDown); pad.removeEventListener('pointermove', onMove)
      pad.removeEventListener('pointerup', onUp); pad.removeEventListener('pointercancel', onUp); pad.removeEventListener('contextmenu', noMenu)
      removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', onBlur)
      document.removeEventListener('visibilitychange', onHidden)
      observer.disconnect(); audio?.close?.().catch(() => {})
    },
  }
}
