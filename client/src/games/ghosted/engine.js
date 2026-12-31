// Ghosted game engine: a one-tap runner through a haunted office. Jump, punch the ghosts, beat the auto-replies.
// It owns no page elements except the two canvases and the tap pad. It tells the React screens what changed through `ui`.
import { CONFIG, FIELDS, LEVELS, LINES, LOST, STAGES } from './settings'

const STORE = 'ghosted.v1'
const BEST = { gentle: 'bestGentle', normal: 'best', hard: 'bestHard' }
const W = 195, PX = 46, HERO = { w: 80, h: 80, foot: 76, mid: 41 }, DT = 1 / 120
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pickOne = (a) => a[(Math.random() * a.length) | 0], rnd = (a, b) => a + Math.random() * (b - a)
const DISPLAY = '"Archivo Variable", Archivo, "Arial Black", sans-serif'
const TONE = [['#26224e', '#3a3460', '#7868b0', '#2c2454'], ['#1e344a', '#2f5266', '#5c94a8', '#213c4e'], ['#422448', '#683a68', '#b06ea0', '#4c2a54'], ['#181e30', '#2e3854', '#5a6a90', '#1c2438'], ['#5c3c68', '#966088', '#ffb27a', '#6a4674']]

export function track(event, data = {}) { window.dispatchEvent(new CustomEvent('ghosted', { detail: { event, ...data } })) }
export function readChallenge(hash) {
  const m = (hash || '').match(/^#beat-(\d{1,5})(?:-(gentle|normal|hard))?(?:-(tech|med|eng|biz|special))?$/)
  return m && +m[1] > 0 ? { score: +m[1], level: m[2] || 'normal', field: m[3] } : null
}
export function loadSave() {
  let save = { best: 0, bestGentle: 0, bestHard: 0, sound: true, level: 'normal', field: 'special', tries: 0 }
  try { save = { ...save, ...JSON.parse(localStorage.getItem(STORE) || '{}') } } catch { /* private mode */ }
  if (!LEVELS[save.level]) save.level = 'normal'
  if (!FIELDS[save.field]) save.field = 'special'
  return save
}

export function createGhosted({ canvas, text: over2, box, pad, footHeight, art, ui, save, hash = '' }) {
  const ctx = canvas.getContext('2d'), txt = over2.getContext('2d')
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const level = () => LEVELS[save.level], field = () => FIELDS[save.field]
  const store = () => { try { localStorage.setItem(STORE, JSON.stringify(save)) } catch { /* private mode */ } }
  const challenge = () => readChallenge(hash)
  const target = () => { const c = challenge(); return c && c.level === save.level ? c.score : 0 }
  let alive = true, raf = 0, hintTimer = 0

  let audio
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
    tap: () => beep('square', [700, 700, 0.06, 0.03]), jump: () => beep('triangle', [300, 560, 0.11, 0.08]), swing: () => beep('sawtooth', [420, 160, 0.08, 0.03]),
    hit: (c) => beep('square', [300 + Math.min(c, 12) * 45, 150, 0.07, 0.06], [500 + Math.min(c, 12) * 60, 500 + Math.min(c, 12) * 60, 0.07, 0.035]), smash: () => beep('sawtooth', [220, 70, 0.16, 0.06]),
    reply: () => beep('square', [990, 990, 0.05, 0.03], [1320, 1320, 0.08, 0.03]), coffee: () => beep('square', [660, 660, 0.06], [880, 880, 0.06], [1175, 1175, 0.14]), hurt: () => beep('square', [220, 80, 0.22, 0.07]),
    boss: () => beep('sawtooth', [110, 110, 0.22, 0.06], [98, 98, 0.22, 0.06], [87, 87, 0.4, 0.06]), win: () => beep('square', [523, 523, 0.09], [659, 659, 0.09], [784, 784, 0.09], [1047, 1047, 0.26]), lose: () => beep('square', [300, 280, 0.16], [220, 200, 0.16], [150, 110, 0.4]), good: () => beep('square', [523, 523, 0.07], [784, 784, 0.12]),
  }
  const sfx = (k, a) => SFX[k](a)

  /* Everything is in small dots: the screen is 195 wide. h is height above the floor. The player stays near the left. */
  let H = 422, K = 2, FY = 338
  function resize() {
    const r = box.getBoundingClientRect()
    if (!r.width) return
    H = clamp(Math.round((W * r.height) / r.width), 200, 480); canvas.width = W; canvas.height = H; ctx.imageSmoothingEnabled = false
    const d = Math.min(3, devicePixelRatio || 1); over2.width = Math.round(r.width * d); over2.height = Math.round(r.height * d); K = over2.width / W; FY = Math.round(H * 0.8)
  }
  const IMG = {}
  let g
  const speed = () => (CONFIG.speed + g.stage * CONFIG.speedPerStage) * level().speed
  const stageLength = () => CONFIG.length + g.stage * CONFIG.lengthPerStage

  function reset() {
    g = {
      mode: 'title', t: 0, x: 0, from: 0, next: 230, n: 0, stage: 0, lives: level().lives, score: 0, combo: 0, comboT: 0, best: 0, h: 0, vh: 0, on: true, coyote: 0, charge: true, punch: 0, struck: false, lunge: 0, inv: 0, want: 0, run: 0,
      ghosts: [], solids: [], gaps: [], items: [], bubbles: [], bits: [], boss: null, coffee: 0, shake: 0, by: '', flash: 0,
    }
  }

  /* ---------- what you run into ---------- */
  function ghost(x, h, kind = 'ghost') { g.ghosts.push({ kind, x, h, h0: h, w: rnd(0, 6), hp: 1, say: Math.random() < 0.38 ? pickOne(Math.random() < 0.35 ? field().lines : LINES) : '' }) }
  const cab = (x) => g.solids.push({ t: 'cab', x, w: 38, h: 34 }), desk = (x) => g.solids.push({ t: 'desk', x, w: 84, h: 35 }), shelf = (x, h) => g.solids.push({ t: 'shelf', x, w: 74, h })
  const reply = (x, h) => g.items.push({ t: 'reply', x, h })
  const CHUNKS = {
    one: (x) => { ghost(x + 30, 24); return 60 },
    pair: (x) => { ghost(x + 20, 62); ghost(x + 66, 66); return 90 },
    cab: (x) => { cab(x); reply(x + 19, 62); return 50 },
    cabGhost: (x) => { cab(x); ghost(x + 84, 60); return 110 },
    onTop: (x) => { cab(x); ghost(x + 19, 52); return 60 },
    desk: (x) => { desk(x); reply(x + 24, 52); reply(x + 44, 52); reply(x + 64, 52); ghost(x + 118, 58); return 130 },
    train: (x) => { const n = 3 + (g.stage > 1) + (g.stage > 3); for (let i = 0; i < n; i++) ghost(x + i * 46, 60 + (i % 2) * 18); return n * 46 },
    gap: (x) => { g.gaps.push({ x, w: 44 + g.stage * 3 }); for (let i = 0; i < 3; i++) reply(x + 4 + i * 20, 54 + (i === 1) * 14); return 70 },
    gapGhost: (x) => { g.gaps.push({ x, w: 74 + g.stage * 4 }); ghost(x + 36, 58); return 110 },
    shelf: (x) => { cab(x); shelf(x + 62, 72); for (let i = 0; i < 3; i++) reply(x + 80 + i * 18, 90); ghost(x + 100, 24); return 150 },
    fast: (x) => { ghost(x + 60, 46, 'fast'); if (g.stage > 2) ghost(x + 130, 70, 'fast'); return 80 },
    steps: (x) => { cab(x); g.gaps.push({ x: x + 44, w: 34 }); cab(x + 84); ghost(x + 150, 62); return 170 },
    wall: (x) => { ghost(x + 20, 22); ghost(x + 20, 56); return 60 },
  }
  const MIX = [['one', 'pair', 'cab', 'cabGhost', 'one', 'desk', 'onTop'], ['one', 'pair', 'gap', 'cabGhost', 'train', 'desk', 'shelf', 'fast', 'onTop'], ['pair', 'gap', 'train', 'fast', 'steps', 'shelf', 'wall', 'onTop', 'gapGhost'], ['train', 'fast', 'steps', 'gapGhost', 'wall', 'shelf', 'desk', 'gap', 'cabGhost'], ['train', 'fast', 'steps', 'gapGhost', 'wall', 'shelf', 'train', 'onTop', 'gap']]
  function addChunk() {
    const first = ['one', 'cab', 'pair', 'one', 'cabGhost'], k = g.stage === 0 && g.n < first.length ? first[g.n] : pickOne(MIX[g.stage].filter((c) => c !== g.lastChunk))
    g.lastChunk = k; g.n++
    let x = g.next + CHUNKS[k](g.next)
    if (g.n % 6 === 5 && g.lives < level().lives) { g.items.push({ t: 'coffee', x: x + 30, h: 58 }); x += 40 }
    g.next = x + ((78 + speed() * 0.34 + Math.random() * 40) / level().busy) * (g.stage === 0 && g.n < 5 ? 1.5 : 1)
  }
  function startBoss() {
    const hp = Math.max(2, Math.round([2, 3, 4, 5, 6][g.stage] * level().boss))
    g.boss = { sx: 240, h: 78, hp, max: hp, t: 0, shots: 2, next: 1.5, phase: 'in', hit: 0, w: 0 }
    sfx('boss'); toast(`“${STAGES[g.stage].boss}”`, true)
  }

  /* ---------- things that happen ---------- */
  const toast = (t, low) => { ui.toast(t, low); ui.say(t) }
  const puff = (sx, h, c, n = 8, paper) => { for (let i = 0; i < n; i++) g.bits.push({ x: sx, h, vx: rnd(-90, 110), vh: rnd(20, 170), t: rnd(0.35, 0.8), c, paper }) }
  const pop = (sx, h, t, c = '#F2B705', px = 13) => { g.bits.push({ x: sx, h, vx: 12, vh: 46, t: 0.75, c, text: t, px }) }
  const sx = (e) => e.x - g.x + PX, me = () => PX + g.lunge
  function strike(at, h) {
    g.combo++; g.comboT = 2.4; g.best = Math.max(g.best, g.combo); g.score += Math.min(g.combo, 10); sfx('hit', g.combo)
    if (g.combo > 1) pop(at, h + 22, '×' + g.combo, g.combo > 9 ? '#ff8373' : '#F2B705', Math.min(12 + g.combo, 22))
  }
  function hurt(by) {
    if (g.inv > 0 || g.mode !== 'run') return
    g.lives--; g.by = by; g.inv = 1.6; g.combo = 0; g.vh = 190; g.punch = 0; g.charge = true; g.on = false; g.shake = calm ? 0 : 0.25; sfx('hurt'); puff(me(), g.h + 30, '#fff')
    if (g.lives <= 0) { g.mode = 'end'; g.t2 = 0; sfx('lose') }
  }
  function punch() { g.punch = CONFIG.punch; g.charge = false; g.struck = false; g.vh = 0; g.want = 0; sfx('swing') }
  function tap() {
    if (g.mode !== 'run') return
    g.taps = (g.taps || 0) + 1
    if (g.on || g.coyote > 0) { // on the ground: jump, or punch if something is right in front of you
      const reach = 34 + speed() * 0.13
      const near = g.ghosts.some((e) => { if (e.dead) return false; const d = sx(e) - me(); return d > 8 && d < reach && Math.abs(e.h - (g.h + 26)) < 20 }) ||
        g.bubbles.some((q) => !q.dead && q.sx - me() > 6 && q.sx - me() < reach + 14 && Math.abs(q.h - (g.h + 26)) < 20)
      if (near) return punch()
      g.vh = CONFIG.jump; g.on = false; g.coyote = 0; g.charge = true; sfx('jump')
    } else if (g.charge && g.punch <= 0) punch()
    else g.want = 0.13
  }

  /* one fixed step, so it plays the same on every phone */
  function step(dt) {
    g.t += dt; g.shake = Math.max(0, g.shake - dt); g.flash = Math.max(0, g.flash - dt)
    for (const b of g.bits) { b.t -= dt; b.x += (b.vx - (b.text ? 0 : 40)) * dt; b.h += b.vh * dt; if (!b.text) b.vh -= (b.paper ? 190 : 420) * dt }
    if (g.bits.length) g.bits = g.bits.filter((b) => b.t > 0)
    if (g.mode === 'title') { g.x += 84 * dt; g.run += dt; return }
    if (g.mode === 'end' || g.mode === 'won') {
      g.t2 += dt
      if (g.mode === 'won') { g.x += speed() * dt; g.run += dt; g.h = Math.max(0, g.h - 200 * dt); g.on = g.h === 0 }
      else { g.vh -= CONFIG.gravity * dt; g.h = Math.max(g.by === 'gap' ? -200 : 0, g.h + g.vh * dt) }
      if (g.t2 > (g.mode === 'won' ? 1.9 : 1)) finish()
      return
    }

    const hitting = g.punch > 0
    g.x += speed() * (hitting ? 1.5 : 1) * dt; g.run += dt * level().speed
    g.lunge = hitting ? Math.min(30, g.lunge + 210 * dt) : Math.max(0, g.lunge - 62 * dt)
    g.inv = Math.max(0, g.inv - dt); g.coyote = Math.max(0, g.coyote - dt); g.want = Math.max(0, g.want - dt)
    if (g.comboT > 0 && (g.comboT -= dt) <= 0) g.combo = 0

    /* up and down */
    const was = g.h, X = g.x + g.lunge
    if (hitting) { g.punch -= dt; if (g.punch <= 0) { g.punch = 0; if (g.struck) { g.vh = CONFIG.bounce; g.charge = true } else g.vh = -20 } }
    else { g.vh -= CONFIG.gravity * dt; g.h += g.vh * dt }
    const wasOn = g.on
    g.on = false
    const land = (top) => { g.h = top; g.vh = 0; g.on = true; g.coyote = 0.09; g.charge = true }
    if (!hitting && g.vh <= 0) for (const s of g.solids) if (!s.dead && X + 8 > s.x && X - 8 < s.x + s.w && was >= s.h - 3 && g.h <= s.h) land(s.h)
    const hole = g.gaps.some((q) => X > q.x + 5 && X < q.x + q.w - 5)
    if (!g.on && !hitting && g.vh <= 0 && !hole && was >= -8 && g.h <= 0) land(0)
    if (hitting && wasOn) g.on = false
    if (g.h < -70) { g.inv = 0; hurt('gap'); if (g.mode !== 'run') return; g.h = 96; g.vh = 60 }
    if (g.on && g.want > 0) { g.want = 0; tap() }

    /* filing cabinets */
    for (const s of g.solids) if (s.t === 'cab' && !s.dead) {
      const d = s.x - X
      if (hitting && d < 34 && d > -s.w && Math.abs(g.h - 8) < 26) { s.dead = true; g.struck = true; g.score++; puff(d + me() + 18, 20, '#fff', 12, true); sfx('smash'); if (!calm) g.shake = 0.1 }
      else if (d < 9 && d > -14 && g.h < s.h - 10) { if (g.inv <= 0) { hurt('cab'); if (g.mode !== 'run') return } g.h = s.h; g.vh = Math.max(g.vh, 120) }
    }
    /* ghosts */
    for (const e of g.ghosts) {
      if (e.dead) continue
      e.w += dt
      const fast = e.kind === 'fast', x = sx(e)
      if (fast && x < 250) { e.x -= (62 + g.stage * 6) * dt; e.h = e.h0 + Math.sin(e.w * 4) * 13 } else if (!fast) e.h = e.h0 + Math.sin(e.w * 3) * 3
      const d = x - me()
      if (d < -60) { e.dead = true; continue }
      if (d > 60) continue
      const kill = () => { e.dead = true; puff(x, e.h, fast ? '#b2e2fa' : '#eef2ff', 9); strike(x, e.h); g.flash = 0.05 }
      if (hitting && d > -12 && d < 32 && Math.abs(e.h - (g.h + 28)) < 27) { kill(); g.struck = true; g.punch = Math.min(g.punch, 0.06) }
      else if (g.vh < -30 && Math.abs(d) < 21 && g.h > e.h && g.h < e.h + 22) { kill(); g.vh = CONFIG.bounce + 35; g.charge = true }
      else if (g.inv <= 0 && Math.abs(d) < 14 && e.h + 9 > g.h + 4 && e.h - 9 < g.h + 48) { e.dead = true; hurt('ghost'); if (g.mode !== 'run') return }
    }
    for (const i of g.items) {
      const d = sx(i) - me()
      if (!i.dead && Math.abs(d) < 19 && Math.abs(i.h - (g.h + 28)) < 36) {
        i.dead = true
        if (i.t === 'coffee') { g.lives = Math.min(level().lives, g.lives + 1); sfx('coffee'); toast('Coffee!') } else { g.score++; sfx('reply') }
      }
    }

    if (!g.boss) {
      const done = g.x - g.from
      while (g.next < g.x + 230 && done < stageLength()) addChunk()
      if (done >= stageLength() && g.next < g.x - 30 && !g.ghosts.some((e) => !e.dead)) startBoss()
    } else fight(g.boss, dt)
    if (g.mode !== 'run') return

    for (const q of g.bubbles) {
      if (q.dead) continue
      q.sx -= (78 + g.stage * 7) * level().speed * dt
      const d = q.sx - me()
      if (d < -60) { q.dead = true; continue }
      if (hitting && d > -12 && d < 34 && Math.abs(q.h - (g.h + 28)) < 28) { q.dead = true; g.struck = true; puff(q.sx, q.h, '#fff', 6); g.comboT = Math.max(g.comboT, 1.4); sfx('hit', 0) } // swatting a bubble keeps a combo alive but scores nothing
      else if (Math.abs(d) < 15 && q.h + 7 > g.h + 4 && q.h - 7 < g.h + 46) { q.dead = true; hurt('bubble'); if (g.mode !== 'run') return }
    }
    const keep = g.x - 170
    if (Math.random() < 0.1) {
      g.ghosts = g.ghosts.filter((e) => !e.dead); g.solids = g.solids.filter((s) => !s.dead && s.x + s.w > keep); g.gaps = g.gaps.filter((q) => q.x + q.w > keep)
      g.items = g.items.filter((i) => !i.dead && i.x > keep); g.bubbles = g.bubbles.filter((q) => !q.dead)
    }
  }
  /* the boss hovers and talks at you, then swoops in close: that's your chance */
  function fight(b, dt) {
    b.w += dt; b.hit = Math.max(0, b.hit - dt); b.t += dt
    let tx = 150, th = 84 + Math.sin(b.w * 2) * 16
    if (b.phase === 'in') { if (b.sx < 156) { b.phase = 'talk'; b.next = 0.7; b.shots = 2 + (g.stage > 2) } }
    else if (b.phase === 'talk') {
      b.next -= dt
      if (b.next <= 0) { if (b.shots-- > 0) { b.next = 1.4 - g.stage * 0.06; g.bubbles.push({ sx: Math.max(b.sx - 20, 138), h: Math.random() < 0.55 ? 24 : 62 }) } else { b.phase = 'swoop'; b.t = 0 } }
    } else if (b.phase === 'swoop') { tx = 92; th = 46; if (b.t > 2.4) { b.phase = 'talk'; b.next = 0.8; b.shots = 2 + (g.stage > 2) } }
    else if (b.phase === 'ouch') { tx = 176; th = 96; if (b.t > 0.75) { b.phase = 'talk'; b.next = 0.9; b.shots = 1 + (g.stage > 2) } }
    const k = Math.min(1, dt * (b.phase === 'ouch' ? 7 : 3.4))
    b.sx += (tx - b.sx) * k; b.h += (th - b.h) * k
    const d = b.sx - me()
    if (g.punch > 0 && b.phase !== 'ouch' && d < 46 && d > -30 && Math.abs(b.h - (g.h + 28)) < 44) {
      b.hp--; b.hit = 0.16; b.phase = 'ouch'; b.t = 0; g.struck = true; g.punch = Math.min(g.punch, 0.05)
      strike(b.sx - 14, b.h + 14); pop(b.sx - 26, b.h + 40, 'POW!', '#fff', 17); puff(b.sx - 20, b.h, '#e2d6fa', 14); if (!calm) g.shake = 0.2
      if (b.hp <= 0) {
        g.score += 20 * (g.stage + 1); puff(b.sx, b.h, '#ffd94a', 34); puff(b.sx, b.h, '#fff', 30, true); g.boss = null; g.bubbles = []; sfx('win'); track('boss_beaten', { stage: STAGES[g.stage].name })
        if (g.stage === STAGES.length - 1) { g.mode = 'won'; g.t2 = 0; toast('They replied!') }
        else { g.stage++; g.from = g.x; g.next = g.x + 260; g.inv = Math.max(g.inv, 1); g.lives = Math.min(level().lives, g.lives + 1); g.fade = 0.6; toast(`Up to: ${STAGES[g.stage].name}`) }
      }
    } else if (Math.abs(d) < 26 && Math.abs(b.h - (g.h + 26)) < 34) hurt('boss')
  }

  /* ---------- drawing ---------- */
  function draw() {
    if (!g || !IMG.ghost) return
    const title = g.mode === 'title', T = TONE[g.stage], fy = title ? g.floor || FY : FY
    ctx.save()
    if (g.shake) ctx.translate(Math.round(Math.sin(g.t * 90) * 3), Math.round(Math.cos(g.t * 70) * 2))
    ctx.fillStyle = T[0]; ctx.fillRect(-4, -4, W + 8, H + 8)
    const wall = IMG['wall' + g.stage], o = -Math.round(g.x * 0.5) % 300
    for (let x = o - 300; x < W; x += 300) if (x > -300) ctx.drawImage(wall, x, fy - 340)
    for (let x = (-Math.round(g.x * 0.8) % 110) - 110; x < W + 40; x += 110) {
      const y = Math.min(84, fy - 210)
      if (y < 24) break
      ctx.fillStyle = '#0c0c1c'; ctx.fillRect(x + 20, -4, 1, y); ctx.fillStyle = 'rgba(255,240,170,.07)'
      for (const r of [26, 19, 12]) { ctx.beginPath(); ctx.arc(x + 20, y + 8, r, 0, 7); ctx.fill() }
      ctx.fillStyle = '#d2d8ec'; for (let i = 0; i < 7; i++) ctx.fillRect(x + 20 - 4 - i, y - 7 + i, 9 + i * 2, 1)
      ctx.fillStyle = '#fff0aa'; ctx.fillRect(x + 16, y, 9, 2)
    }
    ctx.fillStyle = T[1]; ctx.fillRect(-4, fy, W + 8, H - fy + 8); ctx.fillStyle = T[2]; ctx.fillRect(-4, fy, W + 8, 3); ctx.fillStyle = T[3]
    for (let x = (-Math.round(g.x) % 24) - 24; x < W + 30; x += 24) for (let y = fy + 5; y < H; y += 1) ctx.fillRect(x - ((y - fy) >> 1), y, 1, 1)
    const at = (v) => Math.round(v - g.x + PX)
    for (const q of g.gaps) {
      const x = at(q.x)
      if (x > W || x + q.w < 0) continue
      ctx.fillStyle = '#07070f'; ctx.fillRect(x, fy, q.w, H - fy + 4); ctx.fillStyle = '#F2B705'; ctx.fillRect(x - 3, fy, 3, 4); ctx.fillRect(x + q.w, fy, 3, 4)
      ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.fillRect((x + q.w / 2) | 0, fy + 4, 1, H)
    }
    for (const s of g.solids) if (!s.dead) { const im = IMG[s.t]; ctx.drawImage(im, at(s.x) - 1, fy - s.h - 1) }
    txt.setTransform(K, 0, 0, K, 0, 0); txt.clearRect(0, 0, W, H + 9)
    const words = [], write = (...a) => words.push(a)
    const glow = (x, y, r) => { ctx.fillStyle = 'rgba(200,214,255,.09)'; for (const q of [r, r * 0.75]) { ctx.beginPath(); ctx.arc(x, y, q, 0, 7); ctx.fill() } }
    for (const i of g.items) if (!i.dead) {
      const im = IMG[i.t === 'coffee' ? 'mug' : 'reply'], x = at(i.x), y = fy - i.h - (calm ? 0 : Math.sin(g.t * 5 + i.x * 0.1) * 2)
      if (x < W + 20) ctx.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height / 2))
    }
    for (const e of g.ghosts) if (!e.dead) {
      const im = IMG[e.kind], x = at(e.x), y = Math.round(fy - e.h)
      if (x > W + 30 || x < -30) continue
      glow(x, y, 22); ctx.drawImage(im, x - (im.width >> 1), y - (im.height >> 1))
      if (e.say) write(e.say, x, y - 23, 7.6, 'say')
    }
    const b = g.boss
    if (b) {
      const im = IMG.big, k = 1.55, w = Math.round(im.width * k), h = Math.round(im.height * k), x = Math.round(b.sx - w / 2), y = Math.round(fy - b.h - h / 2)
      glow(b.sx, fy - b.h, 62); ctx.drawImage(im, x, y, w, h)
      if (b.hit > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6; ctx.drawImage(im, x, y, w, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over' }
      if (b.phase === 'swoop' && Math.floor(g.t * 7) % 2) write('PUNCH IT!', b.sx, y - 9, 12, '#F2B705')
    }
    for (const q of g.bubbles) if (!q.dead) ctx.drawImage(IMG.bubble, Math.round(q.sx - 15), Math.round(fy - q.h - 11))

    /* the player */
    if (title) {
      for (const [dx, h, k] of [[-30, 64, 'ghost'], [-8, 104, 'ghost'], [104, 92, 'fast'], [70, 126, 'ghost']]) {
        const y = fy - h + (calm ? 0 : Math.sin(g.t * 3 + dx) * 4), x = 92 + dx
        glow(x, y, 22); ctx.drawImage(IMG[k], Math.round(x - 13), Math.round(y - 15))
      }
    }
    const hero = IMG['hero_' + save.field], end = g.mode === 'end', air = !g.on && !title
    const fr = end || g.inv > 1.25 ? 11 : g.punch > 0 ? 10 : air ? (g.vh > 0 ? 8 : 9) : calm && title ? 0 : Math.floor(g.run * 13) % 8
    if (!(g.inv > 0 && g.inv < 1.25 && Math.floor(g.t * 14) % 2)) {
      const x = Math.round((title ? 100 : me()) - HERO.mid), y = Math.round(fy - g.h - HERO.foot)
      if (g.punch > 0) { ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 5; i++) ctx.fillRect(x - 6 - i * 3, y + 22 + i * 9, 20, 2) }
      ctx.drawImage(hero, fr * HERO.w, 0, HERO.w, HERO.h, x, y, HERO.w, HERO.h)
      if (g.punch > 0) { ctx.fillStyle = '#ffec82'; const px = x + HERO.w - 2, py = y + 26; for (const [a, c] of [[4, -6], [7, 0], [4, 6]]) ctx.fillRect(px + a - 2, py + c, 5, 2) }
    }
    for (const q of g.bits) {
      const y = fy - q.h
      if (q.text) write(q.text, q.x, y, q.px, q.c)
      else { ctx.fillStyle = q.c; ctx.fillRect(q.x | 0, y | 0, q.paper ? 5 : 3, q.paper ? 6 : 3); if (q.paper) { ctx.fillStyle = '#3f7be0'; ctx.fillRect((q.x | 0) + 1, (y | 0) + 1, 2, 2) } }
    }
    if (g.flash > 0 && !calm) { ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fillRect(-4, -4, W + 8, H + 8) }
    if (g.fade > 0) { ctx.fillStyle = `rgba(12,12,28,${g.fade})`; ctx.fillRect(-4, -4, W + 8, H + 8); g.fade -= 0.02 }
    ctx.restore()
    txt.textAlign = 'center'; txt.textBaseline = 'middle'; txt.lineJoin = 'round'
    for (const [s, x0, y, px, c] of words) {
      if (c === 'say') {
        txt.font = `600 ${px}px Inter, sans-serif`
        const w = txt.measureText(s).width + 7, x = clamp(x0, w / 2 + 2, W + 60)
        txt.fillStyle = '#0c0c1c'; txt.fillRect(x - w / 2 - 1.2, y - px * 0.8 - 1.2, w + 2.4, px * 1.6 + 2.4); txt.fillStyle = '#fff'; txt.fillRect(x - w / 2, y - px * 0.8, w, px * 1.6)
        txt.fillStyle = '#0c0c1c'; txt.fillText(s, x, y + 0.3)
        continue
      }
      txt.font = `900 expanded ${px}px ${DISPLAY}`; txt.lineWidth = px * 0.28; txt.strokeStyle = '#0c0c1c'; txt.strokeText(s, x0, y); txt.fillStyle = c; txt.fillText(s, x0, y)
    }
    paintHud()
  }
  let hudKey = ''
  function paintHud() {
    if (g.mode === 'title') return
    const b = g.boss, p = b ? b.hp / b.max : clamp((g.x - g.from) / stageLength(), 0, 1), key = [g.score, g.stage, p.toFixed(3), !!b, g.lives].join()
    if (key === hudKey) return
    hudKey = key
    ui.hud({ score: g.score, stage: b ? `“${STAGES[g.stage].boss}”` : STAGES[g.stage].name, ask: !!b, bar: p, boss: !!b, lives: g.lives, maxLives: level().lives })
  }

  /* ---------- start and finish ---------- */
  function run() {
    reset(); g.mode = 'run'; hudKey = ''
    ui.mode('run'); ui.hint(true); clearTimeout(hintTimer); hintTimer = setTimeout(() => ui.hint(false), save.tries < 3 ? 7000 : 3000)
    save.tries++; store(); SFX.good(); ui.say(STAGES[0].name)
    track('run', { level: save.level, field: save.field, try: save.tries })
  }
  let shownAt = 0
  function finish() {
    const won = g.mode === 'won'
    g.mode = 'over'; shownAt = performance.now()
    if (won) g.score += 100
    const key = BEST[save.level], isBest = g.score > save[key], t = target(), s = STAGES[g.stage]
    if (isBest) save[key] = g.score
    store()
    if (isBest || won) SFX.win()
    track('run_end', { score: g.score, won, stage: s.name, combo: g.best, by: won ? '' : g.by, level: save.level, field: save.field })
    const title = won ? 'THEY REPLIED!' : t && g.score > t ? 'YOU BEAT IT' : isBest && save.tries > 1 ? 'NEW BEST' : 'GHOSTED'
    const why = won ? 'You’ve got an interview on Monday.' : LOST[g.by]
    const tips = field().tips, tip = tips[(save.tries >> 1) % tips.length], showTip = (won || save.tries % 2 === 0) && box.clientHeight > 640
    const result = {
      title,
      why: t && g.score <= t ? `${why} You need ${t + 1} to win the challenge.` : why,
      sprite: (won || isBest ? 'win_' : 'sad_') + save.field,
      score: g.score, best: save[key], bestLabel: save.level === 'normal' ? 'Your best' : `Your best, ${save.level}`, isBest,
      reached: won ? ['You made it ', 'out', '. Best combo: ', `×${g.best}`, '.'] : ['You reached: ', s.name, '. Best combo: ', `×${g.best}`, '.'],
      ladder: STAGES.map((_, i) => (won || i < g.stage ? 'on' : i === g.stage ? 'half' : '')),
      jobs: field().jobs, jobsLabel: field().button, tip: showTip ? tip : null,
    }
    ui.over(result)
    ui.say(`${title} Score ${g.score}. ${result.reached.join('')}`)
  }

  /* ---------- controls ---------- */
  let paused = false, last = 0, bank = 0
  const onDown = (e) => { e.preventDefault(); tap() }
  const noMenu = (e) => e.preventDefault()
  const kd = (e) => {
    if (g.mode === 'run' && ['Space', 'ArrowUp', 'KeyW', 'KeyX', 'ArrowRight'].includes(e.code) && !e.target.closest?.('button')) { e.preventDefault(); if (!e.repeat) tap() }
  }
  function pause() { if (g.mode === 'run') { paused = true; ui.pause(true) } }
  function resume() { paused = false; ui.pause(false); last = performance.now() }
  const onHidden = () => { if (document.hidden) pause() }
  function lift() { if (g?.mode === 'title') g.floor = Math.round(H - ((footHeight() || 0) * W) / (box.clientWidth || W) - 13) }
  const observer = new ResizeObserver(() => { resize(); lift(); draw() })

  function loop(now) {
    if (!alive) return
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    if (!paused && g.mode !== 'over') { bank += dt; while (bank >= DT) { step(DT); bank -= DT } draw() }
    raf = requestAnimationFrame(loop)
  }
  function takeChallenge(newHash) {
    if (newHash !== undefined) hash = newHash
    const c = challenge()
    if (c) { save.level = c.level; if (c.field) save.field = c.field; store() }
  }

  takeChallenge(); resize(); reset()
  pad.addEventListener('pointerdown', onDown); pad.addEventListener('contextmenu', noMenu)
  addEventListener('keydown', kd)
  document.addEventListener('visibilitychange', onHidden)
  observer.observe(box)
  Promise.all([
    ...Object.entries(art).map(([k, src]) => new Promise((r) => { const i = (IMG[k] = new Image()); i.onload = i.onerror = r; i.src = src })),
    document.fonts?.load(`900 expanded 20px ${DISPLAY}`).catch(() => {}),
  ]).then(() => { if (alive) raf = requestAnimationFrame((t) => { last = t; loop(t) }) })

  return {
    save,
    run,
    again() { if (performance.now() - shownAt > 450) run() }, // ignores a tap meant for the last jump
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
      const text = `I scored ${g.score} in Ghosted${save.level === 'hard' ? ' on Hard' : ''} and made it to ${STAGES[g.stage].name}. They still haven’t replied. Can you beat me?`
      return { url, text, score: g.score }
    },
    destroy() {
      alive = false; cancelAnimationFrame(raf); clearTimeout(hintTimer)
      pad.removeEventListener('pointerdown', onDown); pad.removeEventListener('contextmenu', noMenu)
      removeEventListener('keydown', kd)
      document.removeEventListener('visibilitychange', onHidden)
      observer.disconnect(); audio?.close?.().catch(() => {})
    },
  }
}
