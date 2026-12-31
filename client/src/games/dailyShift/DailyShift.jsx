// Daily Shift: ten tiny job games, a new mix every day.
// Screens: home -> (pick) -> command card -> round -> ... -> results.
import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CONFIG, GUIDES, KINDS, subText } from './content'
import { GAMES } from './games'
import {
  clamp, CROSS, dayKey, Icon, loadSave, makePractice, makeShift, Pic, SFX, shake, sound,
  SPEAKER_OFF, SPEAKER_ON, Sprite, storeSave, track, useLater, yesterday,
} from './shared'
import './pixelFont.css'
import s from './DailyShift.module.css'

const cx = (...n) => n.filter(Boolean).join(' ')

/* ---------- start screen ---------- */
function Home({ save, persist, onClockIn, onPick }) {
  const done = save.today?.day === dayKey() ? save.today : null
  const alive = save.last === dayKey() || save.last === yesterday()
  return (
    <section className={cx(s.screen, s.home)}>
      <div className={s.art}>
        <Pic name="hub" />
        <div className={s.bar}>
          <Link to="/" className={cx(s.big, s.wordmark)} style={{ fontSize: 18 }} aria-label="WiseWorld home">WISEWORLD</Link>
          <button type="button" className={s.icon} aria-label={save.sound ? 'Turn sound off' : 'Turn sound on'}
            onClick={() => { save.sound = !save.sound; persist(); SFX.tap() }}>
            <Icon d={save.sound ? SPEAKER_ON : SPEAKER_OFF} size={28} />
          </button>
        </div>
        <h1 className={s.big}>DAILY<br />SHIFT</h1>
      </div>
      <div className={s.foot}>
        <p style={{ fontSize: 17, lineHeight: '24px' }}>
          {done ? <>Today’s shift: <b>{done.score}/10</b>. A new one starts tomorrow.</> : 'Ten tiny job games. New mix every day.'}
          {alive && save.streak > 1 && <> <b>{save.streak} days in a row.</b></>}
        </p>
        <button type="button" className={cx(s.btn, s.main, s.big)} style={{ background: 'var(--yellow)', color: '#000' }} onClick={() => onClockIn(!done)}>
          {done ? 'EXTRA SHIFT' : 'CLOCK IN'}
        </button>
        <div className={s.two}>
          <button type="button" className={s.btn} onClick={() => { SFX.tap(); onPick() }}>Pick one game</button>
          <button type="button" className={s.btn} aria-pressed={!save.relaxed} onClick={() => { save.relaxed = !save.relaxed; persist(); SFX.tap() }}>
            {save.relaxed ? 'Timer: off' : 'Timer: on'}
          </button>
        </div>
      </div>
    </section>
  )
}

/* ---------- pick one game to practise ---------- */
function Pick({ onBack, onPractise }) {
  return (
    <section className={cx(s.screen, s.pick)}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 10px 12px 20px' }}>
        <h1 className={s.big} style={{ fontSize: 24 }}>PICK ONE</h1>
        <button type="button" className={s.icon} aria-label="Back" onClick={onBack}><Icon d={CROSS} /></button>
      </div>
      <div className={s.list}>
        {Object.entries(KINDS).map(([k, g]) => (
          <button type="button" key={k} style={{ background: g.bg, color: g.ink, gridColumn: k === 'boss' ? '1/-1' : undefined }} onClick={() => onPractise(k)}>
            <span className={s.big}>{g.word}</span>
            <span>{g.about}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

/* ---------- the shouted command ---------- */
function Command({ shift, onGo, say }) {
  const { k, item } = shift.rounds[shift.i], g = KINDS[k]
  const later = useLater()
  const gone = useRef(false)
  const go = () => { if (!gone.current) { gone.current = true; onGo() } }
  useEffect(() => {
    SFX.go(); say(`${g.word} ${subText(k, item)}`)
    later(k === 'boss' ? 2400 : 1900, go)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const words = g.word.split(' ')
  return (
    <button type="button" className={cx(s.screen, s.card)} style={{ background: g.bg, color: g.ink }} onClick={go}>
      <span className={s.px}>{shift.practice ? 'PRACTICE' : k === 'boss' ? '10/10' : `${shift.i + 1}/10`}</span>
      <span className={cx(s.big, s.word)} style={{ fontSize: `${g.size}cqw` }}>
        {words.map((w, i) => <span key={i}>{i > 0 && <br />}{w}</span>)}
      </span>
      <span className={s.sub}>{subText(k, item)}</span>
      <span className={s.runner}><Sprite name="run" k={1.25} fps={14} /></span>
    </button>
  )
}

function Mugs({ shift, coffees }) {
  if (shift.practice) return null
  return Array.from({ length: CONFIG.coffees }, (_, i) => (
    <span key={i} className={i < coffees ? undefined : s.gone}><Pic name="mug" k={0.7} /></span>
  ))
}

/* ---------- one round: the timer, the game, then what happened ---------- */
function Round({ shift, relaxed, say, onQuit, onNext, onAgain }) {
  const { k, item } = shift.rounds[shift.i], g = KINDS[k], Game = GAMES[k]
  const total = (CONFIG.seconds[k] || 0) * (shift.i >= 5 && shift.i < 9 ? CONFIG.speedUp : 1)
  const timed = !!total && !relaxed
  const later = useLater()
  const fuse = useRef(null), fuseBar = useRef(null), nextRef = useRef(null)
  const st = useRef({ left: total, over: false, ticks: new Set(), timeout: null })
  const [over, setOver] = useState(false)
  const [coffees, setCoffees] = useState(shift.coffees)
  const [after, setAfter] = useState(null)

  const api = useMemo(() => ({
    timed, total, later,
    isOver: () => st.current.over,
    onTick: (fn) => { st.current.ticks.add(fn); return () => st.current.ticks.delete(fn) },
    onTimeout: (fn) => { st.current.timeout = fn },
    cost: (sec) => { st.current.left -= sec; shake(fuse.current) },
    end: (won, msg, reveal) => {
      if (st.current.over) return
      st.current.over = true
      reveal?.()
      setOver(true)
      const last = shift.practice || shift.i === 9
      if (won) { shift.score++; SFX.win() } else { shift.coffees--; SFX.lose() }
      shift.log.push({ k, won })
      track('round_end', { kind: k, won, round: shift.i + 1 })
      setCoffees(shift.coffees)
      const dead = !shift.practice && shift.coffees <= 0
      const title = won ? ['NICE.', 'CLEAN.', 'GOT IT.', 'SMOOTH.'][shift.i % 4] : 'NOT QUITE.'
      later(won ? 350 : 1500, () => { setAfter({ won, msg, title, dead, last }); say(`${title} ${msg}`) })
    },
  }), []) // eslint-disable-line react-hooks/exhaustive-deps

  // the clock: one frame loop for the round. It stops when the tab is hidden.
  useEffect(() => {
    let id, last = performance.now(), on = true
    const frame = (now) => {
      if (!on) return
      const dt = document.hidden ? 0 : Math.min(0.1, (now - last) / 1000)
      last = now
      const r = st.current
      if (!r.over) {
        r.ticks.forEach((f) => f(dt))
        if (timed && !r.over) {
          r.left -= dt
          if (fuseBar.current) fuseBar.current.style.transform = `scaleX(${clamp(r.left / total, 0, 1)})`
          if (r.left <= 0) { if (r.timeout) r.timeout(); else api.end(false, 'Out of time.') }
        }
      }
      id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    return () => { on = false; cancelAnimationFrame(id) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (after) nextRef.current?.focus({ preventScroll: true, focusVisible: false }) }, [after])

  return (
    <section className={cx(s.screen, s.play, !timed && s.relaxed, over && s.done)} style={{ background: g.bg, color: g.ink }}>
      <div className={s.top}>
        <div className={s.mugs} role="img" aria-label={shift.practice ? 'Practice' : `${coffees} coffees left`}><Mugs shift={shift} coffees={coffees} /></div>
        <span className={s.px}>{shift.practice ? '' : `${shift.i + 1}/10`}</span>
        <button type="button" className={s.icon} aria-label="Leave the game" onClick={onQuit}><Icon d={CROSS} /></button>
      </div>
      {k !== 'boss' && (
        <>
          <div className={s.fuse} ref={fuse} aria-hidden="true"><i ref={fuseBar} /></div>
          <div className={s.head}>
            <h1 className={s.big} style={{ fontSize: `min(${g.size * 0.62}cqw,8cqh)`, lineHeight: 1 }}>{g.word}</h1>
            <p className={s.sub}>{subText(k, item)}</p>
          </div>
        </>
      )}
      <div className={s.area} style={k === 'boss' ? { padding: 0 } : k === 'dodge' ? { padding: 0, marginTop: 12 } : undefined} inert={over || undefined}>
        <Game item={item} api={api} relaxed={relaxed} say={say} />
      </div>
      {after && (
        <div className={s.after}>
          <div className={s.row}>
            {after.won ? <Pic name="win" k={1} /> : <Sprite name="sad" k={1} fps={5} />}
            <div><h2 className={s.big}>{after.title}</h2><p>{after.msg}</p></div>
          </div>
          {shift.practice ? (
            <div className={s.two}>
              <button type="button" className={s.btn} ref={nextRef} onClick={onAgain}>Again</button>
              <button type="button" className={s.btn} onClick={() => { SFX.tap(); onNext(false) }}>Other games</button>
            </div>
          ) : (
            <button type="button" className={s.btn} ref={nextRef} onClick={() => { SFX.tap(); onNext(after.dead || after.last) }}>
              {after.dead ? 'Out of coffee. See your score' : after.last ? 'See your score' : 'Next'}
            </button>
          )}
        </div>
      )}
    </section>
  )
}

/* ---------- score ---------- */
function finishShift(shift, save) {
  const { score, log, daily } = shift
  const first = daily && save.today?.day !== dayKey()
  if (first) { save.streak = save.last === yesterday() ? save.streak + 1 : 1; save.last = dayKey(); save.today = { day: dayKey(), score } }
  save.best = Math.max(save.best, score)
  track('shift_end', { score, daily })
  const line = score === 10 ? 'Perfect shift. They want you in charge.' : score >= 8 ? 'You got the job. Nice work.' : score >= 5 ? 'Good shift. They’ll call you.' : 'Rough shift. Tomorrow’s a new one.'
  const wins = [...new Set(log.filter((l) => l.won).map((l) => l.k))]
  const lost = log.filter((l) => !l.won).map((l) => l.k)
  const miss = [...new Set(lost)].filter((k) => !wins.includes(k)).concat(lost).find((k) => KINDS[k].guide)
  return { score, log, daily, line, wins, miss, guide: miss && GUIDES[KINDS[miss].guide], streak: save.streak, best: save.best }
}

function Results({ r, onAgain, say }) {
  const [label, setLabel] = useState('Share score')
  const [copy, setCopy] = useState('')
  useEffect(() => { say(`Shift over. ${r.score} out of 10. ${r.line}`) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  async function share() {
    const date = r.daily ? ', ' + new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''
    const text = `Daily Shift${date}: ${r.score}/10\n${r.log.map((l) => (l.won ? '🟩' : '🟥')).join('')}\n${location.origin}${CONFIG.playPath}`
    track('share')
    if (navigator.share) { try { return await navigator.share({ text }) } catch (e) { if (e.name === 'AbortError') return } }
    try { await navigator.clipboard.writeText(text); setLabel('Copied'); say('Score copied') } catch { setCopy(text) }
  }
  const good = r.score >= 5
  return (
    <section className={cx(s.screen, s.over)}>
      <div className={s.hero}>
        <p className={s.px} style={{ top: 24, width: 'auto', fontSize: 12 }}>{r.log.length < 10 ? 'OUT OF COFFEE' : 'SHIFT OVER'}</p>
        <h1 className={s.big}>{r.score}/10</h1>
        <p>{r.line}</p>
        <Sprite name={good ? 'win' : 'sad'} k={good ? 1.35 : 1.8} fps={good ? 10 : 5} />
      </div>
      <div className={s.body}>
        {r.wins.length > 0 && (
          <>
            <h2 className={s.big}>WHAT YOU PRACTISED</h2>
            <ul>
              {r.wins.slice(0, 4).map((k) => (
                <li key={k}><span style={{ color: 'var(--green)', flex: 'none' }}><Icon d="m4 12 6 6L20 6" size={22} /></span><span>{KINDS[k].learnt}</span></li>
              ))}
            </ul>
          </>
        )}
        {r.guide && (
          <Link className={s.guide} to={r.guide.url} onClick={() => track('guide_click', { url: r.guide.url })}>
            <span>You missed one: {KINDS[r.miss].about.toLowerCase()}</span>
            <b>{r.guide.name}</b>
          </Link>
        )}
        <Link className={cx(s.btn, s.main, s.big, s.cta)} to={CONFIG.jobs} onClick={() => track('jobs_click', { url: CONFIG.jobs })}>
          SEE WHAT’S CLOSING SOON
        </Link>
        <div className={s.two}>
          <button type="button" className={s.btn} onClick={share}>{label}</button>
          <button type="button" className={s.btn} onClick={() => { SFX.tap(); onAgain() }}>Play again</button>
        </div>
        {copy && <div><textarea rows="4" readOnly aria-label="Your score to copy" value={copy} onFocus={(e) => e.target.select()} autoFocus /></div>}
        {r.streak > 1 && r.daily && <p style={{ textAlign: 'center', fontWeight: 600 }}>{r.streak} days in a row. Best score: {r.best}/10</p>}
      </div>
    </section>
  )
}

/* ---------- the whole game ---------- */
export default function DailyShift() {
  const save = useRef(null)
  if (!save.current) { save.current = loadSave(); sound.on = save.current.sound }
  const [, bump] = useReducer((x) => x + 1, 0)
  const persist = () => { storeSave(save.current); sound.on = save.current.sound; bump() }
  const shift = useRef(null)
  const [screen, setScreen] = useState({ name: 'home', n: 0 })
  const [live, setLive] = useState('')
  const go = (name, extra = {}) => setScreen((sc) => ({ name, n: sc.n + 1, ...extra }))

  const clockIn = (daily) => { shift.current = makeShift(daily); track('shift_start', { daily, relaxed: save.current.relaxed }); go('command') }
  const practise = (k) => { shift.current = makePractice(k); track('practice_start', { kind: k }); go('command') }
  const next = (finished) => {
    const sh = shift.current
    if (sh.practice) return go('pick')
    if (finished) { const r = finishShift(sh, save.current); persist(); return go('results', { r }) }
    sh.i++; go('command')
  }

  let view
  if (screen.name === 'home') view = <Home save={save.current} persist={persist} onClockIn={clockIn} onPick={() => go('pick')} />
  else if (screen.name === 'pick') view = <Pick onBack={() => go('home')} onPractise={practise} />
  else if (screen.name === 'command') view = <Command shift={shift.current} say={setLive} onGo={() => go('round')} />
  else if (screen.name === 'round') {
    view = <Round shift={shift.current} relaxed={save.current.relaxed} say={setLive} onQuit={() => go('home')} onNext={next} onAgain={() => practise(shift.current.practice)} />
  } else view = <Results r={screen.r} say={setLive} onAgain={() => go('home')} />

  return (
    <div className={s.page}>
      <main className={s.game}>
        <div key={screen.n} style={{ display: 'contents' }}>{view}</div>
      </main>
      <div className={s.sr} aria-live="polite">{live}</div>
    </div>
  )
}
