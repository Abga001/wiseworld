// Paper Plane game engine: physics, drawing and sound on a canvas.
// It owns no page elements. It tells the React screens what changed through `ui`.
import { CONFIG, FIELDS, LEVELS, STAGES, STREET_CRASH } from './settings'

const STORE = 'paperplane.v1'
const BEST = { gentle: 'bestGentle', normal: 'best', hard: 'bestHard' }
const THEMES = ['day', 'sunset', 'night', 'dawn']
const COL = { day: '#96bae8', sunset: '#b06ea0', night: '#323878', dawn: '#be96be' }
const W = 195, PX = 58, STREET = 14, DT = 1 / 120
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const lerp = (a, b, t) => a + (b - a) * t
const ANGLE = (v) => (v < -110 ? 0 : v < -60 ? 1 : v < -20 ? 2 : v < 30 ? 3 : v < 80 ? 4 : v < 130 ? 5 : v < 180 ? 6 : v < 225 ? 7 : 8)
const themeOf = (s) => THEMES[STAGES.filter((x) => x.at && s >= x.at).length % 4]
const sway = (o, t) => o.move * Math.sin(t * 1.9 + o.phase)

export function track(event, data = {}) {
  window.dispatchEvent(new CustomEvent('paperplane', { detail: { event, ...data } }))
}

/* a friend's challenge: #beat-23-hard-tech. It only counts on the level it was set on */
export function readChallenge(hash) {
  const m = (hash || '').match(/^#beat-(\d{1,3})(?:-(gentle|normal|hard))?(?:-(tech|med|eng|biz|special))?$/)
  return m && +m[1] > 0 ? { score: +m[1], level: m[2] || 'normal', field: m[3] } : null
}

export function loadSave() {
  let save = { best: 0, bestGentle: 0, bestHard: 0, sound: true, level: 'normal', field: 'special', tries: 0 }
  try { save = { ...save, ...JSON.parse(localStorage.getItem(STORE) || '{}') } } catch { /* private mode */ }
  if (save.gentle) save.level = 'gentle' // from the first version
  delete save.gentle
  if (!LEVELS[save.level]) save.level = 'normal'
  if (!FIELDS[save.field]) save.field = 'special'
  return save
}

/**
 * canvas: the <canvas>. box: the game area (for its size).
 * footHeight(): height in CSS pixels of the start screen's bottom panel, or 0.
 * ui: { mode, score, skills, toast, hint, float, over, pause, say } callbacks.
 */
export function createPaperPlane({ canvas, box, footHeight, art, ui, save, hash = '' }) {
  const ctx = canvas.getContext('2d')
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const IMG = {}
  const level = () => LEVELS[save.level]
  const field = () => FIELDS[save.field]
  const store = () => { try { localStorage.setItem(STORE, JSON.stringify(save)) } catch { /* private mode */ } }
  const challenge = () => readChallenge(hash)
  const target = () => { const c = challenge(); return c && c.level === save.level ? c.score : 0 }

  let H = 422, g, raf = 0, last = 0, bank = 0, paused = false, shownAt = 0, alive = true, audio

  /* ---------- sound ---------- */
  function beep(type, ...notes) {
    if (!save.sound) return
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)()
      if (audio.state === 'suspended') audio.resume()
      let t = audio.currentTime
      for (const [f, to, len, vol = 0.05] of notes) {
        const o = audio.createOscillator(), gn = audio.createGain()
        o.type = type
        o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len)
        gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.001, t + len)
        o.connect(gn).connect(audio.destination); o.start(t); o.stop(t + len); t += len * 0.8
      }
    } catch { /* no sound available */ }
  }
  const SFX = {
    flap: () => beep('triangle', [320, 520, 0.09, 0.09]),
    point: () => beep('square', [740, 740, 0.06, 0.035], [990, 990, 0.09, 0.035]),
    coin: () => beep('square', [1050, 1050, 0.05, 0.03], [1400, 1400, 0.1, 0.03]),
    stage: () => beep('square', [523, 523, 0.08], [659, 659, 0.08], [784, 784, 0.08], [1047, 1047, 0.18]),
    saved: () => beep('square', [260, 620, 0.2]),
    crash: () => beep('sawtooth', [240, 60, 0.32, 0.07]),
    best: () => beep('square', [784, 784, 0.09], [988, 988, 0.09], [1175, 1175, 0.09], [1568, 1568, 0.24]),
  }

  /* ---------- size: everything is drawn 195 dots wide, then scaled up ---------- */
  function resize() {
    const r = box.getBoundingClientRect()
    if (!r.width) return
    H = clamp(Math.round((W * r.height) / r.width), 200, 480)
    canvas.width = W; canvas.height = H; ctx.imageSmoothingEnabled = false
  }

  function reset() {
    g = { mode: 'title', t: 0, y: Math.round(H * 0.5) - 8, vy: 0, x: 0, score: 0, skills: 0, shield: false, safe: 0, flaps: 0, towers: [], roof: 0, trail: [], stage: 0, theme: 'day', old: 'day', fade: 1, spin: 0, shake: 0, by: '', nextY: H * 0.47 }
    const foot = ((footHeight() || 0) * W) / (box.clientWidth || W)
    g.roofY = Math.round(Math.min(H * 0.57, H - foot - 7))
  }

  const speed = () => Math.min(CONFIG.speedMax, CONFIG.speed + g.score * CONFIG.speedPerPoint) * level().speed
  const gapNow = () => Math.min(lerp(Math.min(CONFIG.gap, H * 0.36), Math.min(CONFIG.gapMin, H * 0.3), Math.min(1, g.score / CONFIG.gapHardestAt)) * level().gap, H * 0.45)

  function addTower(x) {
    const gap = gapNow(), edge = 34 + gap / 2, n = (g.made = (g.made || 0) + 1), reach = Math.min(66 + g.score * 1.2, 96, 14 + n * 16) // gentle for the first few towers
    const lo = Math.max(edge, g.nextY - reach), hi = Math.min(H - STREET - edge, g.nextY + reach), mid = lerp(lo, hi, Math.random())
    g.nextY = mid
    const move = level().moving !== undefined && n > level().moving && n % 3 !== 0 ? Math.min(13, 5 + n * 0.4) : 0
    const skills = field().skills
    g.towers.push({
      x, top: Math.round(mid - gap / 2), bot: Math.round(mid + gap / 2), c: n % 3, move, phase: Math.random() * 6.28, dy: 0,
      coin: n % 2 === 0 ? { y: clamp(mid + (Math.random() - 0.5) * gap * 0.5, 24, H - 40), name: skills[(Math.random() * skills.length) | 0] } : null,
    })
  }

  const paintSkills = () => ui.skills(g.skills, g.shield)

  function toast(t) { ui.toast(t); ui.say(t) }

  function fly(fromTitle) {
    const keep = g
    ui.mode('fly') // hides the start screen first, so the roof sits at the right height
    reset()
    if (fromTitle && keep) g.t = keep.t
    g.mode = 'fly'; g.x = 0; g.roof = 0; g.y = g.roofY - 74; g.vy = -CONFIG.flap * 0.8
    addTower(W + 100)
    ui.score(0); ui.hint(true); paintSkills()
    save.tries++; store(); SFX.flap()
    track('fly', { level: save.level, field: save.field, try: save.tries })
  }

  function flap() {
    if (g.mode !== 'fly') return
    g.vy = -CONFIG.flap; g.flaps++; SFX.flap()
    if (g.flaps === 3) ui.hint(false)
  }

  function hit(by) {
    if (g.safe > 0) { if (by === 'street') { g.vy = -CONFIG.flap * 1.15; g.y = H - STREET - 8 } return }
    if (g.shield) { g.shield = false; g.skills = 0; g.safe = 2; g.vy = -CONFIG.flap * 1.1; paintSkills(); SFX.saved(); toast('Saved by your skills!'); return }
    g.mode = 'crash'; g.by = by; g.t2 = 0; g.shake = calm ? 0 : 0.3; g.vy = by === 'street' ? -90 : -60; SFX.crash()
  }

  function point() {
    g.score++; ui.score(g.score)
    const s = STAGES.findLastIndex((x) => g.score >= x.at)
    if (s > g.stage) {
      g.stage = s; g.old = g.theme; g.theme = themeOf(g.score); g.fade = calm ? 1 : 0; SFX.stage()
      toast(s === STAGES.length - 1 ? field().offer : `${STAGES[s].name}!`)
    } else SFX.point()
    if (g.score === target() + 1 && target()) toast('Challenge beaten!')
  }

  /* one small fixed step, so it plays the same on every phone */
  function step(dt) {
    g.t += dt; g.fade = Math.min(1, g.fade + dt); g.shake = Math.max(0, g.shake - dt)
    if (g.mode === 'title' || g.mode === 'over') return
    if (g.mode === 'crash') {
      g.t2 += dt; g.vy = Math.min(300, g.vy + CONFIG.gravity * dt); g.y = Math.min(H - STREET - 6, g.y + g.vy * dt); g.spin = Math.min(9, g.spin + dt * 16)
      if (g.t2 > 0.75) over()
      return
    }
    const v = speed()
    g.x += v * dt; g.roof -= v * dt; g.safe = Math.max(0, g.safe - dt)
    g.vy = Math.min(CONFIG.maxFall, g.vy + CONFIG.gravity * dt); g.y += g.vy * dt
    if (g.y < 9) { g.y = 9; g.vy = Math.max(0, g.vy) }
    g.trail.push({ x: PX - 18, y: g.y + 2 })
    for (const p of g.trail) p.x -= v * dt
    while (g.trail.length && g.trail[0].x < -6) g.trail.shift()
    for (const o of g.towers) {
      o.x -= v * dt
      if (o.move) o.dy = sway(o, g.t)
      /* the plane counts as a small box, so near misses are kind */
      if (PX + 13 > o.x + 2 && PX - 12 < o.x + 42) { if (g.y - 5 < o.top + o.dy) hit('top'); else if (g.y + 6 > o.bot + o.dy) hit('bottom') }
      if (g.mode !== 'fly') return
      const k = o.coin
      if (k && !k.got && Math.abs(o.x + 23 - PX) < 22 && Math.abs(k.y + o.dy - g.y) < 17) {
        k.got = true
        ui.float({ x: clamp(((PX + 20) / W) * 100, 18, 82), y: ((g.y - 12) / H) * 100, text: k.name })
        if (!g.shield) {
          g.skills++
          if (g.skills >= CONFIG.skillsForSave) { g.shield = true; SFX.saved(); toast('Skilled up: one free crash') }
          else { SFX.coin(); if (g.skills === 1 && save.tries < 6) toast('5 skills = 1 free crash') }
          paintSkills()
        } else SFX.coin()
      }
      if (!o.done && o.x + 46 < PX - 12) { o.done = true; point() }
    }
    if (g.towers.length && g.towers[0].x < -60) g.towers.shift()
    const lastTower = g.towers.at(-1)
    if (lastTower.x < W + 10) addTower(lastTower.x + CONFIG.spacing * level().spacing)
    if (g.y > H - STREET - 6) hit('street')
  }

  /* ---------- drawing ---------- */
  function backdrop(n, a) {
    ctx.globalAlpha = a
    const sky = IMG['sky_' + n]
    ctx.drawImage(sky, 0, 0, 2, 480, 0, 0, W, H)
    if (!sky.pat) {
      const c = document.createElement('canvas'); c.width = W; c.height = 480
      const q = c.getContext('2d'); q.fillStyle = q.createPattern(sky, 'repeat'); q.fillRect(0, 0, W, 480); sky.pat = c
    }
    ctx.drawImage(sky.pat, 0, 480 - H, W, H, 0, 0, W, H)
    ctx.fillStyle = n === 'night' ? '#f4f0ff' : '#fff8d6'; ctx.beginPath()
    const cx = 145, cy = Math.round(H * 0.24), r = n === 'night' ? 18 : 25
    for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); ctx.fillRect(cx - w, cy + y, w * 2, 1) }
    if (n === 'night') { ctx.fillStyle = '#fff'; for (let i = 0; i < 26; i++) ctx.fillRect((i * 73) % W, (i * 47) % ((H * 0.5) | 0), 1, 1) }
    for (const [k, f, up] of [['far', 0.1, 26], ['mid', 0.22, 4]]) {
      const im = IMG[k + '_' + n], o = Math.round(-g.x * f) % 260
      for (let x = o; x < W; x += 260) ctx.drawImage(im, x, H - STREET - 130 - up)
      if (up > 20) { ctx.fillStyle = COL[n]; ctx.fillRect(0, H - STREET - up, W, up) }
    }
    ctx.globalAlpha = 1
  }

  function draw() {
    if (!g || !IMG.plane) return
    ctx.save()
    if (g.shake) ctx.translate(Math.round(Math.sin(g.t * 90) * 3), Math.round(Math.cos(g.t * 70) * 2))
    if (g.fade < 1) backdrop(g.old, 1)
    backdrop(g.theme, g.fade)
    ;[[20, 0.3, 0.16], [130, 0.42, 0.24], [215, 0.22, 0.2], [300, 0.5, 0.3]].forEach(([x, y, f]) => {
      const p = (((x - g.x * f - (calm ? 0 : g.t * 3)) % 330) + 330) % 330 - 62
      ctx.drawImage(IMG.cloud, Math.round(p), Math.round(H * y))
    })
    ctx.fillStyle = '#60647e'; ctx.fillRect(-4, H - STREET, W + 8, STREET + 4)
    ctx.fillStyle = '#0c0c1c'; ctx.fillRect(-4, H - STREET, W + 8, 1)
    ctx.fillStyle = '#fafaff'; for (let x = -Math.round(g.x) % 24; x < W; x += 24) ctx.fillRect(x, H - 7, 12, 2)
    if (g.roof > -130) {
      const x = Math.round(g.roof) - 18
      ctx.drawImage(IMG.roof, x, g.roofY)
      const d = IMG['wave_' + save.field]
      ctx.drawImage(d, x + 20, g.roofY - d.height + 2)
    }
    for (const o of g.towers) {
      const x = Math.round(o.x)
      ctx.drawImage(IMG['tower_' + save.field + o.c], x - 1, Math.round(o.bot + o.dy))
      const h = IMG['hang_' + save.field]
      ctx.drawImage(h, x, Math.round(o.top + o.dy) - h.height + 4)
      if (o.coin && !o.coin.got) ctx.drawImage(IMG.coin, x + 14, Math.round(o.coin.y + o.dy - 9 + (calm ? 0 : Math.sin(g.t * 5) * 2)))
    }
    ctx.fillStyle = '#fff'
    g.trail.forEach((p) => { if (Math.floor((p.x + g.x) / 7) % 2 === 0) ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 1) })
    if (!(g.safe > 0 && Math.floor(g.t * 12) % 2)) {
      let x = PX, y = g.y, a = ANGLE(g.vy)
      if (g.mode === 'title') { x = 146; y = g.roofY - 78 + (calm ? 0 : Math.sin(g.t * 2.4) * 5); a = Math.sin(g.t * 2.4 + 1) > 0.3 ? 4 : 3 }
      if (g.mode === 'crash' || g.mode === 'over') a = Math.max(a, Math.floor(g.spin))
      ctx.drawImage(IMG.plane, a * 52, 0, 52, 52, Math.round(x - 26), Math.round(y - 26), 52, 52)
    }
    ctx.restore()
  }

  /* ---------- the end of a flight ---------- */
  function over() {
    g.mode = 'over'; shownAt = performance.now()
    const key = BEST[save.level], isBest = g.score > save[key], t = target(), s = STAGES[g.stage], next = STAGES[g.stage + 1]
    if (isBest) { save[key] = g.score; store(); SFX.best() }
    track('crash', { score: g.score, stage: s.name, by: g.by, level: save.level, field: save.field })
    const title = t && g.score > t ? 'YOU BEAT IT' : isBest ? 'NEW BEST' : next && next.at - g.score <= 2 ? 'SO CLOSE' : g.score === 0 ? 'OOPS' : 'CRUMPLED'
    const why = g.by === 'street' ? STREET_CRASH : field()[g.by]
    const tips = field().tips
    const tip = tips[((save.tries / 3) | 0) % tips.length]
    const showTip = save.tries % 3 === 0 && box.clientHeight > 640
    ui.over({
      title,
      why: t && g.score <= t ? `${why} You need ${t + 1} to win the challenge.` : why,
      sprite: (isBest ? 'win_' : 'sad_') + save.field,
      score: g.score,
      best: save[key],
      bestLabel: save.level === 'normal' ? 'Your best' : `Your best, ${save.level}`,
      isBest,
      stage: g.stage,
      stageName: s.name,
      next: next ? `. ${next.name} is at ${next.at}.` : '. Well flown.',
      jobs: field().jobs,
      jobsLabel: field().button,
      tip: showTip ? tip : null,
    })
    ui.say(`${title}. Score ${g.score}. Your CV got to ${s.name}.`)
  }

  /* ---------- loop and events ---------- */
  function loop(now) {
    if (!alive) return
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    if (!paused) { bank += dt; while (bank >= DT) { step(DT); bank -= DT } draw() }
    raf = requestAnimationFrame(loop)
  }
  function resume() { paused = false; ui.pause(false); last = performance.now(); if (g.mode === 'fly') flap() }
  const onKey = (e) => {
    if (!['Space', 'ArrowUp', 'KeyW'].includes(e.code) || g.mode !== 'fly') return
    e.preventDefault()
    if (e.repeat) return
    if (paused) resume(); else flap()
  }
  const onHidden = () => { if (document.hidden && g.mode === 'fly') { paused = true; ui.pause(true) } }
  const observer = new ResizeObserver(() => { resize(); if (g?.mode === 'title') reset(); draw() })

  function takeChallenge(newHash) {
    if (newHash !== undefined) hash = newHash
    const c = challenge()
    if (c) { save.level = c.level; if (c.field) save.field = c.field; store() }
  }

  takeChallenge(); resize(); reset()
  addEventListener('keydown', onKey)
  document.addEventListener('visibilitychange', onHidden)
  observer.observe(box)
  Promise.all(Object.entries(art).map(([k, src]) => new Promise((r) => { const i = (IMG[k] = new Image()); i.onload = i.onerror = r; i.src = src }))).then(() => {
    if (alive) raf = requestAnimationFrame((t) => { last = t; loop(t) })
  })

  return {
    save,
    fly: (fromTitle) => fly(fromTitle),
    flap,
    resume,
    again() { if (performance.now() - shownAt > 450) fly() }, // ignores a tap meant for the last flap
    toTitle() { reset() },
    setField(f) { save.field = f; store(); SFX.coin() },
    setLevel(l) { save.level = l; store(); SFX.coin() },
    toggleSound() { save.sound = !save.sound; store(); SFX.coin() },
    takeChallenge,
    challenge,
    target,
    shareInfo() {
      const url = location.origin + CONFIG.playPath + (g.score ? `#beat-${g.score}-${save.level}-${save.field}` : '')
      const text = `My CV flew ${g.score} and got to “${STAGES[g.stage].name}” in Paper Plane${save.level === 'hard' ? ' on Hard' : ''}. Can yours get further?`
      return { url, text, score: g.score }
    },
    destroy() {
      alive = false
      cancelAnimationFrame(raf)
      removeEventListener('keydown', onKey)
      document.removeEventListener('visibilitychange', onHidden)
      observer.disconnect()
      audio?.close?.().catch(() => {})
    },
  }
}
