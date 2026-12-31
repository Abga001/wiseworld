// The six tiny games and the boss round.
// Each gets `item` (its words from content.js) and `api`:
//   api.end(won, message, reveal?)  finish the round (reveal shows the right answer)
//   api.cost(seconds)               lose time for a wrong tap
//   api.onTick(fn)                  called every frame with the seconds since the last one
//   api.onTimeout(fn)               what happens when the time runs out
//   api.isOver()                    true once the round has ended
//   api.later(ms, fn)               a timeout that is cancelled with the round
import { useEffect, useRef, useState } from 'react'
import { ART, SPRITES } from './art'
import { CONTENT, ICONS } from './content'
import { calm, clamp, CROSS, Icon, Pic, SFX, shake, shuffle, Sprite } from './shared'
import s from './DailyShift.module.css'

const cx = (...n) => n.filter(Boolean).join(' ')

/* ---------- TRIM: swipe two junk lines off a CV ---------- */
function TrimRow({ text, junk, revealed, api, onCut }) {
  const ref = useRef(null)
  const drag = useRef({ x0: null, dx: 0 })
  const [gone, setGone] = useState(false)
  const cut = (dir) => {
    if (api.isOver() || gone) return
    setGone(true)
    ref.current.style.transform = `translateX(${dir * 110}%) rotate(${dir * 8}deg)`
    onCut()
  }
  const down = (e) => {
    drag.current = { x0: e.clientX, dx: 0 }
    ref.current.classList.remove(s.back)
    try { ref.current.setPointerCapture(e.pointerId) } catch { /* not supported */ }
  }
  const move = (e) => {
    const d = drag.current
    if (d.x0 === null) return
    d.dx = e.clientX - d.x0
    ref.current.style.transform = `translateX(${d.dx}px) rotate(${d.dx / 40}deg)`
  }
  const up = (e) => {
    const d = drag.current
    if (d.x0 === null) return
    d.x0 = null
    if (Math.abs(d.dx) > 60 || (e.type === 'pointerup' && Math.abs(d.dx) < 6)) cut(d.dx < 0 ? -1 : 1)
    else { ref.current.classList.add(s.back); ref.current.style.transform = '' }
  }
  return (
    <div className={cx(s.slot, revealed && junk && s.junk)}>
      <button
        ref={ref}
        type="button"
        className={gone ? s.gone : undefined}
        disabled={gone}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClick={(e) => { if (e.detail === 0) cut(1) }} // keyboard and screen readers
      >
        {text}
      </button>
    </div>
  )
}

function Trim({ item, api }) {
  const [rows] = useState(() => shuffle([...item.keep.map((t) => ({ t })), ...item.junk.map((t) => ({ t, junk: true }))]))
  const [revealed, setRevealed] = useState(false)
  const found = useRef(0)
  const reveal = () => setRevealed(true)
  useEffect(() => api.onTimeout(() => api.end(false, 'Out of time.', reveal)), []) // eslint-disable-line react-hooks/exhaustive-deps
  const onCut = (row) => {
    if (!row.junk) return api.later(200, () => api.end(false, `“${row.t}” was worth keeping.`, reveal))
    SFX.good()
    if (++found.current === 2) api.later(250, () => api.end(true, item.why))
  }
  return (
    <div className={s.cv}>
      <h2 className={s.big}>{item.name.toUpperCase()}</h2>
      {rows.map((r, i) => <TrimRow key={i} text={r.t} junk={r.junk} revealed={revealed} api={api} onCut={() => onCut(r)} />)}
    </div>
  )
}

/* ---------- SPOT: tap the wrong word ---------- */
function Spot({ item, api }) {
  const words = item.text.split(' ')
  const wrong = item.text.match(/\*(.+?)\*/)[1]
  const [revealed, setRevealed] = useState(false)
  const misses = useRef(0)
  const reveal = () => setRevealed(true)
  useEffect(() => api.onTimeout(() => api.end(false, `Out of time. “${wrong}” should be “${item.fix}”.`, reveal)), []) // eslint-disable-line react-hooks/exhaustive-deps
  const tap = (bad, e) => {
    if (api.isOver()) return
    if (bad) return api.end(true, `“${wrong}” should be “${item.fix}”. Read it out loud and you’ll catch more.`, reveal)
    SFX.bad(); shake(e.currentTarget); api.cost(2)
    if (++misses.current === 3) api.end(false, `“${wrong}” should be “${item.fix}”.`, reveal)
  }
  return (
    <>
      <div className={s.sentence}>
        {words.map((w, i) => {
          const bad = w.includes('*')
          const space = i < words.length - 1 ? ' ' : ''
          if (bad && revealed) return <span key={i}><s>{wrong}</s> <b className={s.right}>{item.fix}</b>{space}</span>
          return <span key={i}><button type="button" onClick={(e) => tap(bad, e)}>{w.replaceAll('*', '')}</button>{space}</span>
        })}
      </div>
      <div className={s.pose} style={{ justifyContent: 'flex-start' }}><Sprite name="idle" k={1.5} fps={8} /></div>
    </>
  )
}

/* ---------- DRESS: pick the three right things to wear ---------- */
function Dress({ item, api }) {
  const [all] = useState(() => shuffle([...item.right, ...item.wrong]))
  const [state, setState] = useState({}) // icon -> 'on' | 'bad'
  const n = useRef(0)
  const reveal = () => setState((st) => ({ ...st, ...Object.fromEntries(item.right.map((k) => [k, 'on'])) }))
  useEffect(() => api.onTimeout(() => api.end(false, 'Out of time. ' + item.why, reveal)), []) // eslint-disable-line react-hooks/exhaustive-deps
  const tap = (k) => {
    if (api.isOver() || state[k] === 'on') return
    if (!item.right.includes(k)) { setState((st) => ({ ...st, [k]: 'bad' })); return api.end(false, item.why, reveal) }
    setState((st) => ({ ...st, [k]: 'on' })); SFX.good()
    if (++n.current === 3) api.end(true, item.why)
  }
  return (
    <>
      <div className={s.pose}><Sprite name="wave" k={1.6} fps={8} /></div>
      <div className={s.tiles}>
        {all.map((k) => (
          <button type="button" key={k} className={s[state[k]]} aria-pressed={state[k] === 'on' ? true : undefined} onClick={() => tap(k)}>
            <Pic name={k} k={2} />
            <span>{ICONS[k]}</span>
          </button>
        ))}
      </div>
    </>
  )
}

/* ---------- STACK: put an interview answer in order ---------- */
const STAR = ['Situation', 'Task', 'Action', 'Result']
const TILT = [-1.2, 1, -0.6]
function Stack({ item, api }) {
  const [cards] = useState(() => shuffle([1, 2, 3]))
  const [at, setAt] = useState(1) // the next card needed
  const [revealed, setRevealed] = useState(false)
  const atRef = useRef(1), misses = useRef(0)
  const reveal = () => setRevealed(true)
  useEffect(() => api.onTimeout(() => api.end(false, 'Out of time. Try situation, task, action, then result.', reveal)), []) // eslint-disable-line react-hooks/exhaustive-deps
  const tap = (c, e) => {
    if (api.isOver()) return
    if (c === atRef.current) {
      atRef.current++; setAt(atRef.current); SFX.good()
      if (atRef.current === 4) api.end(true, 'Situation, task, action, result. It works for almost any question.')
      return
    }
    SFX.bad(); shake(e.currentTarget); api.cost(2)
    if (++misses.current === 2) api.end(false, 'Try situation, task, action, then result.', reveal)
  }
  const filled = (i) => i === 0 || revealed || i < at
  return (
    <>
      <p style={{ fontSize: 18, lineHeight: '24px', fontWeight: 600, marginBottom: 12 }}>“{item.q}”</p>
      <div className={s.slots}>
        {STAR.map((name, i) => (
          <div key={name} className={filled(i) ? s.full : undefined}>
            <b className={s.px}>{i + 1}</b>
            <span>{filled(i) ? item.star[i] : name}</span>
          </div>
        ))}
      </div>
      <div className={s.cards}>
        {cards.map((c, i) => (
          <button type="button" key={c} className={revealed || c < at ? s.used : undefined} style={{ transform: `rotate(${TILT[i]}deg)` }} onClick={(e) => tap(c, e)}>
            {item.star[c]}
          </button>
        ))}
      </div>
    </>
  )
}

/* ---------- SEND: close the excuses and send before midnight ---------- */
const SPOTS = [[0, 0], [34, 14], [8, 38], [30, 48], [2, 22]]
function Send({ item: items, api }) {
  const more = useRef(shuffle(CONTENT.send.filter((x) => !items.includes(x))))
  const [spots] = useState(() => shuffle(SPOTS))
  const z = useRef(0)
  const make = (it) => { const [x, y] = spots[z.current % spots.length]; z.current++; return { id: z.current, it, x, y, z: z.current, baited: false } }
  const [pops, setPops] = useState(() => items.map(make))
  const [closed, setClosed] = useState(false)
  const clock = useRef(null), sendRef = useRef(null)
  const t = useRef(api.total)
  useEffect(() => {
    api.onTimeout(() => api.end(false, 'It closed at midnight. Some roles close even earlier, so go early.', () => setClosed(true)))
    if (!api.timed) return undefined
    return api.onTick((dt) => {
      t.current -= dt
      const sec = 60 - clamp(Math.ceil(t.current), 1, 59)
      if (clock.current) clock.current.textContent = `23:59:${String(sec).padStart(2, '0')}`
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const left = pops.length
  const close = (id) => { if (api.isOver()) return; setPops((p) => p.filter((x) => x.id !== id)); SFX.tap() }
  const bait = (id, e) => {
    if (api.isOver()) return
    SFX.bad(); shake(e.currentTarget.closest('.' + s.pop))
    const extra = more.current.length ? make(more.current.pop()) : null
    setPops((p) => [...p.map((x) => (x.id === id ? { ...x, baited: true } : x)), ...(extra ? [extra] : [])])
  }
  const send = () => {
    if (api.isOver()) return
    if (left) { SFX.bad(); shake(sendRef.current) } else api.end(true, 'Sent beats perfect. Aim to finish a day early next time.')
  }
  return (
    <>
      <div className={cx(s.clock, s.px)} ref={clock}>{closed ? 'CLOSED' : '23:59:51'}</div>
      <div className={s.mess}>
        <div style={{ position: 'absolute', left: '50%', bottom: 0, translate: '-50%' }}><Pic name="jump" k={1.6} /></div>
        {pops.map((p) => (
          <div key={p.id} className={s.pop} style={{ left: `${p.x}%`, top: `${p.y}%`, zIndex: p.z }}>
            <div className={s.bar}><button type="button" aria-label={`Close: ${p.it.say}`} onClick={() => close(p.id)}><Icon d={CROSS} /></button></div>
            <p>{p.it.say}</p>
            <button type="button" className={s.bait} disabled={p.baited} onClick={(e) => bait(p.id, e)}>{p.baited ? 'Oh no, another one' : p.it.bait}</button>
          </div>
        ))}
      </div>
      <button type="button" ref={sendRef} className={cx(s.btn, s.send, s.big)} aria-disabled={!!left} onClick={send}>
        {left ? `${left} EXCUSE${left > 1 ? 'S' : ''} LEFT` : 'SEND IT'}
      </button>
    </>
  )
}

/* ---------- DODGE: one advert is a scam, drive into the other lane ---------- */
function Dodge({ item, api }) {
  const [safe] = useState(() => (Math.random() < 0.5 ? 0 : 1))
  const [lane, setLane] = useState(null)
  const [revealed, setRevealed] = useState(false)
  const canvas = useRef(null)
  const st = useRef({ lane: null, commit: 0, x: 0, pos: 0, speed: 1 })
  const reveal = () => setRevealed(true)

  useEffect(() => {
    const c = canvas.current, W = 195
    const H = (c.height = Math.round((W * c.clientHeight) / c.clientWidth) || 240)
    c.width = W
    const p = c.getContext('2d'); p.imageSmoothingEnabled = false
    const img = (src) => { const i = new Image(); i.src = src; return i }
    const city = img(ART.city.src), car = img(SPRITES.rear.src)
    const hz = Math.max(70, Math.round(H * 0.4))
    const draw = () => {
      const { x, pos } = st.current
      p.fillStyle = '#4d86ea'; p.fillRect(0, 0, W, hz); p.drawImage(city, 0, hz - 120)
      for (let y = hz; y < H; y++) {
        const d = (y - hz + 1) / (H - hz), zz = 1 / (d + 0.06), w = 8 + d * 100, cx0 = 97.5 - x * d * 10, a = Math.floor(zz * 3 + pos) & 1
        p.fillStyle = a ? '#4fc24f' : '#43b045'; p.fillRect(0, y, W, 1)
        p.fillStyle = a ? '#f05040' : '#fafaff'; p.fillRect(cx0 - w * 1.1, y, w * 2.2, 1)
        p.fillStyle = '#60647e'; p.fillRect(cx0 - w, y, w * 2, 1)
        if (a) { p.fillStyle = '#fafaff'; p.fillRect(cx0 - Math.max(0.5, d * 2.5), y, Math.max(1, d * 5), 1) }
      }
      const sp = SPRITES.rear, k = 0.95
      p.drawImage(car, 0, 0, sp.w, sp.h, Math.round(97.5 + x * 44 - (sp.w * k) / 2), Math.round(H - (92 * W) / c.clientWidth - sp.h * k + ((pos * 3) & 1)), sp.w * k, sp.h * k)
    }
    let finished = false
    const done = (ok, m) => { if (finished) return; finished = true; api.end(ok, m, reveal) }
    const off = api.onTick((dt) => {
      const g = st.current
      if (!calm) g.pos += dt * 9 * g.speed
      g.x += ((g.lane === null ? 0 : g.lane ? 1 : -1) - g.x) * Math.min(1, dt * 9)
      draw()
      if (g.commit) { g.commit += dt; g.speed = 1 + g.commit * 1.5; if (g.commit > 1.1) done(g.lane === safe, item.why) }
    })
    api.onTimeout(() => { const g = st.current; if (g.lane === null) done(false, 'You have to pick a lane. ' + item.why); else done(g.lane === safe, item.why) })
    city.onload = draw; car.onload = draw; draw()
    const key = (e) => { if (e.key === 'ArrowLeft') steer(0); if (e.key === 'ArrowRight') steer(1) }
    addEventListener('keydown', key)
    return () => { off(); removeEventListener('keydown', key) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function steer(i) {
    const g = st.current
    if (api.isOver() || g.commit > 1) return
    g.lane = i; g.commit = g.commit || 0.001; setLane(i); SFX.tap()
  }
  return (
    <>
      <canvas ref={canvas} className={s.road} aria-hidden="true" />
      <div className={s.ads}>
        {[0, 1].map((i) => <div key={i} className={revealed ? (i === safe ? s.safe : s.scam) : undefined}>{i === safe ? item.safe : item.scam}</div>)}
      </div>
      <div className={cx(s.two, s.steer)}>
        <button type="button" aria-label="Left lane" className={lane === 0 ? s.on : undefined} onClick={() => steer(0)}><Icon d="M15 4 7 12l8 8" size={40} /></button>
        <button type="button" aria-label="Right lane" className={lane === 1 ? s.on : undefined} onClick={() => steer(1)}><Icon d="m9 4 8 8-8 8" size={40} /></button>
      </div>
    </>
  )
}

/* ---------- BOSS: hold to talk, let go in the green ---------- */
const ZONES = [[0.5, 0.8], [0.5, 0.74], [0.52, 0.72]]
const SECS = [4.2, 3.6, 3.1]
function Boss({ item: items, api, relaxed, say }) {
  const [n, setN] = useState(0)
  const [v, setV] = useState(0)
  const [talking, setTalking] = useState(false)
  const [pips, setPips] = useState([])
  const [verdict, setVerdict] = useState('')
  const g = useRef({ n: 0, v: 0, talking: false, lock: false, downAt: 0, good: 0 })
  const hold = useRef(null)

  useEffect(() => { say(items[0].q) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() =>
    api.onTick((dt) => {
      const b = g.current
      if (!b.talking) return
      b.v = Math.min(1, b.v + dt / (SECS[b.n] * (relaxed ? 1.6 : 1)))
      setV(b.v)
      if (b.v >= 1) end()
    }), []) // eslint-disable-line react-hooks/exhaustive-deps

  function start() { const b = g.current; if (b.lock || api.isOver()) return; b.talking = true; setTalking(true) }
  function end() {
    const b = g.current
    if (!b.talking) return
    b.talking = false; b.lock = true; setTalking(false)
    const [a, z] = ZONES[b.n], ok = b.v >= a && b.v <= z
    if (ok) { b.good++; SFX.good() } else SFX.bad()
    setPips((p) => [...p, ok])
    const m = ok ? 'Good answer.' : b.v < a ? 'Too short. They want an example.' : 'You rambled. Stop once you’ve made your point.'
    setVerdict(m); say(m)
    api.later(1300, () => {
      if (api.isOver()) return
      if (++b.n < 3) { b.v = 0; b.lock = false; setN(b.n); setV(0); setVerdict(''); say(items[b.n].q) }
      else api.end(b.good >= 2, b.good >= 2
        ? `${b.good} out of 3. Make your point, give an example, then stop.`
        : `${b.good} out of 3. You needed two. Make your point, give an example, then stop.`)
    })
  }
  /* hold and release, or tap once to start and once to stop */
  const down = () => { if (g.current.talking) return end(); g.current.downAt = performance.now(); start() }
  const up = () => { if (g.current.talking && performance.now() - g.current.downAt > 250) end() }

  const it = items[n], [a, z] = ZONES[n]
  const cut = (str, f) => str.slice(0, Math.ceil(str.length * clamp(f, 0, 1)))
  return (
    <div className={cx(s.screen, s.boss)}>
      <div className={s.panel}><Pic name="panel" /></div>
      <div className={s.in}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 className={s.big} style={{ fontSize: 'min(5cqw,20px)' }}>THE INTERVIEW</h1>
          <div className={s.pips} role="img" aria-label="Three questions. Get two right.">
            {[0, 1, 2].map((i) => <i key={i} className={pips[i] === undefined ? undefined : pips[i] ? s.y : s.n} />)}
          </div>
        </div>
        <p className={s.q}>{verdict || it.q}</p>
        <p className={s.say}>
          {cut(it.good, v / a)}
          {v > z && <> <em>{cut(it.ramble, (v - z) / (1 - z))}</em></>}
        </p>
        <div className={s.meter} aria-hidden="true">
          <div className={s.zone} style={{ left: `${a * 100}%`, width: `${(z - a) * 100}%` }} />
          <div className={s.needle} style={{ left: `${v * 100}%` }} />
        </div>
        <button
          type="button"
          ref={hold}
          className={cx(s.hold, s.big, talking && s.down)}
          onPointerDown={(e) => { e.preventDefault(); hold.current.focus({ focusVisible: false }); try { hold.current.setPointerCapture(e.pointerId) } catch { /* ok */ } down() }}
          onPointerUp={up}
          onPointerCancel={up}
          onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); down() } }}
          onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); up() } }}
          onContextMenu={(e) => e.preventDefault()}
        >
          <b style={{ fontSize: 'min(6cqw,24px)', fontWeight: 900 }}>HOLD TO TALK</b>
          <span>Let go in the green</span>
        </button>
      </div>
    </div>
  )
}

export const GAMES = { trim: Trim, spot: Spot, dress: Dress, stack: Stack, send: Send, dodge: Dodge, boss: Boss }
