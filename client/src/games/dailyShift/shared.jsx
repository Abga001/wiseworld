// Daily Shift helpers: saving, sound, the daily mix, pictures and small hooks.
import { useCallback, useEffect, useRef } from 'react'
import { ART, SPRITES } from './art'
import { CONFIG, CONTENT } from './content'
import css from './DailyShift.module.css'

export const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

/* ---------- saved choices and scores (on the player's device only) ---------- */
const STORE = 'dailyshift.v1'
export function loadSave() {
  let save = { best: 0, streak: 0, last: '', today: null, sound: true, relaxed: false }
  try { save = { ...save, ...JSON.parse(localStorage.getItem(STORE) || '{}') } } catch { /* private mode */ }
  return save
}
export const storeSave = (save) => { try { localStorage.setItem(STORE, JSON.stringify(save)) } catch { /* private mode */ } }
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d) }

export function track(event, data = {}) {
  window.dispatchEvent(new CustomEvent('dailyshift', { detail: { event, ...data } }))
}

/* ---------- sound: short beeps, no files ---------- */
let audio
export const sound = { on: true }
function beep(...notes) {
  if (!sound.on) return
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)()
    if (audio.state === 'suspended') audio.resume()
    let t = audio.currentTime
    for (const [f, len] of notes) {
      const o = audio.createOscillator(), g = audio.createGain()
      o.type = 'square'; o.frequency.value = f
      g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + len)
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len); t += len * 0.8
    }
  } catch { /* no sound available */ }
}
export const SFX = {
  tap: () => beep([520, 0.06]),
  good: () => beep([660, 0.08], [880, 0.1]),
  bad: () => beep([180, 0.14]),
  win: () => beep([523, 0.09], [659, 0.09], [784, 0.09], [1047, 0.2]),
  lose: () => beep([300, 0.14], [220, 0.14], [150, 0.28]),
  go: () => beep([392, 0.07], [784, 0.12]),
}

/* ---------- random, but the same for everyone on the same day ---------- */
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const shuffle = (a, r = Math.random) => {
  a = [...a]
  for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]] }
  return a
}

export function makeShift(daily) {
  const r = rng(daily ? (+dayKey().replaceAll('-', '') * 7919) | 0 : (Math.random() * 2 ** 31) | 0)
  const six = ['trim', 'spot', 'dress', 'stack', 'send', 'dodge']
  let order
  do { order = [...shuffle(six, r), ...shuffle(six, r).slice(0, 3)] } while (order[5] === order[6])
  const deck = {}
  for (const k in CONTENT) deck[k] = shuffle(CONTENT[k], r)
  const next = (k) => (k === 'send' ? deck.send.splice(0, 3) : deck[k].shift())
  return {
    daily, practice: null, i: 0, score: 0, coffees: CONFIG.coffees, log: [],
    rounds: [...order.map((k) => ({ k, item: next(k) })), { k: 'boss', item: deck.boss.slice(0, 3) }],
  }
}

export function makePractice(k) {
  const d = shuffle(CONTENT[k])
  return { practice: k, i: 0, score: 0, coffees: CONFIG.coffees, log: [], rounds: [{ k, item: k === 'boss' || k === 'send' ? d.slice(0, 3) : d[0] }] }
}

/* ---------- pictures ---------- */
export function Pic({ name, k = 2, className, style }) {
  const a = ART[name]
  return <img src={a.src} width={a.w * k} height={a.h * k} alt="" className={className} style={style} draggable="false" />
}

export function Sprite({ name, k = 2, fps = 9, className, style }) {
  const s = SPRITES[name], w = s.w * k
  return (
    <div
      className={[css.spr, className].filter(Boolean).join(' ')}
      style={{
        flex: 'none', width: w, height: s.h * k, backgroundImage: `url(${s.src})`, backgroundSize: `${w * s.n}px ${s.h * k}px`,
        '--end': `${-w * s.n}px`, animationDuration: `${s.n / fps}s`, animationTimingFunction: `steps(${s.n})`, ...style,
      }}
    />
  )
}

export function Icon({ d, size = 24 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5">
      <path d={d} />
    </svg>
  )
}
export const CROSS = 'M5 5l14 14M19 5 5 19'
export const SPEAKER_ON = 'M3 9v6h4l5 4V5L7 9zM16 8q4 4 0 8'
export const SPEAKER_OFF = 'M3 9v6h4l5 4V5L7 9zM16 9l6 6M22 9l-6 6'

/* a little shake for a wrong tap */
export function shake(el) {
  if (!el || calm || !el.animate) return
  el.animate([{ translate: '0' }, { translate: '-8px' }, { translate: '8px' }, { translate: '-5px' }, { translate: '0' }], { duration: 300 })
}

/* timeouts that are cancelled when the screen goes away */
export function useLater() {
  const ids = useRef([])
  useEffect(() => () => { ids.current.forEach(clearTimeout); ids.current = [] }, [])
  return useCallback((ms, fn) => { ids.current.push(setTimeout(fn, ms)) }, [])
}
