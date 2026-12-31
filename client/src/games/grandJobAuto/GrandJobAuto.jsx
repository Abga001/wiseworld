// Grand Job Auto: ride round the city, hand in CVs, answer the call, dress for it, nail the interview.
// The city runs on a canvas (engine.js). This component runs the day's missions and draws the screens.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CLOTHES, CONFIG, DRESS, HIRING_PER_DAY, PLACES, REPLY_HIRING, REPLY_NOT, interviewFor,
} from './content'
import { createCity, track } from './engine'
import '../dailyShift/pixelFont.css'
import s from './GrandJobAuto.module.css'

const cx = (...n) => n.filter(Boolean).join(' ')
const pick = (a) => a[(Math.random() * a.length) | 0]
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]] } return a }
export const fmt = (m) => { const h = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0'); return `${((h + 11) % 12) + 1}:${mm}${h < 12 ? 'am' : 'pm'}` }
const EMPLOYERS = Object.keys(PLACES).filter((k) => PLACES[k].employer)
const STORE = 'grandjobauto.v1'
const loadBest = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}') } catch { return {} } }
const saveBest = (b) => { try { localStorage.setItem(STORE, JSON.stringify(b)) } catch { /* private mode */ } }

function Icon({ d, size = 24, stroke = 3 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}><path d={d} /></svg>
}
const CROSS = 'M5 5l14 14M19 5 5 19'
const PHONE = 'M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z'

function newMission() {
  return {
    stage: 'print', cvs: 0, money: CONFIG.startMoney, owned: new Set(), wearing: new Set(),
    applied: [], hiring: new Set(shuffle(EMPLOYERS).slice(0, HIRING_PER_DAY)), called: new Set(),
    interview: null, lastApplyAt: 0, hinted: false, ringing: null,
  }
}
const dressOk = (m, code) => DRESS[code].needs.every((group) => group.some((id) => m.wearing.has(id))) && ![...m.wearing].some((id) => CLOTHES[id].tags.includes('silly'))

/* the on-screen stick */
function Stick({ onMove }) {
  const ref = useRef(null), knob = useRef(null), id = useRef(null)
  const move = (e) => {
    const r = ref.current.getBoundingClientRect()
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2)
    const m = Math.hypot(dx, dy), max = r.width / 2 - 14
    if (m > max) { dx = (dx / m) * max; dy = (dy / m) * max }
    knob.current.style.transform = `translate(${dx}px, ${dy}px)`
    onMove(dx / max, dy / max)
  }
  const end = () => { id.current = null; knob.current.style.transform = ''; onMove(0, 0) }
  return (
    <div
      ref={ref}
      className={s.stick}
      aria-hidden="true"
      onPointerDown={(e) => { id.current = e.pointerId; try { ref.current.setPointerCapture(e.pointerId) } catch { /* ok */ } move(e) }}
      onPointerMove={(e) => { if (id.current === e.pointerId) move(e) }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <span ref={knob} />
    </div>
  )
}

/* ---------- the charity shop ---------- */
function Wardrobe({ m, onChange, code }) {
  const tap = (id) => {
    const item = CLOTHES[id]
    if (m.wearing.has(id)) { m.wearing.delete(id); return onChange() }
    if (!m.owned.has(id)) {
      if (m.money < item.price) return onChange(`Not enough money for the ${item.name.toLowerCase()}.`)
      m.money -= item.price; m.owned.add(id)
    }
    for (const w of [...m.wearing]) if (CLOTHES[w].slot === item.slot) m.wearing.delete(w)
    m.wearing.add(id)
    onChange()
  }
  return (
    <>
      {code && <p className={s.note}>Your interview: <b>{DRESS[code].name}</b>.</p>}
      <div className={s.clothes} role="group" aria-label="Clothes">
        {Object.entries(CLOTHES).map(([id, c]) => (
          <button type="button" key={id} aria-pressed={m.wearing.has(id)} className={m.wearing.has(id) ? s.wearing : undefined} onClick={() => tap(id)}>
            <span className={s.swatch} style={{ background: c.color }} />
            <span>{c.name}</span>
            <span className={s.px}>{m.owned.has(id) ? (m.wearing.has(id) ? 'WEARING' : 'YOURS') : `£${c.price}`}</span>
          </button>
        ))}
      </div>
      <p className={s.small}>Not sure what to wear? Ask when they invite you. It’s a normal question.</p>
    </>
  )
}

/* ---------- the interview ---------- */
function Interview({ m, id, onDone }) {
  const place = PLACES[id]
  const ok = dressOk(m, place.dress)
  const [qs] = useState(() => interviewFor(id, shuffle).map((q) => ({ q: q.q, a: shuffle(q.a.map((a, i) => ({ text: a[0], why: a[1], good: i === 0 }))) })))
  const [step, setStep] = useState(-1) // -1: first impressions
  const [chosen, setChosen] = useState(null)
  const good = useRef(0)
  if (step === -1) {
    return (
      <>
        <h2 className={s.big}>{place.name.toUpperCase()}</h2>
        <p>Interview for <b>{place.role}</b>.</p>
        <p className={cx(s.verdict, ok ? s.yes : s.no)}>{ok ? DRESS[place.dress].good : `They glance at your outfit. ${DRESS[place.dress].tip}`}</p>
        {!ok && <p className={s.small}>You’ll need all three answers right to make up for it.</p>}
        <button type="button" className={cx(s.btn, s.main, s.big)} onClick={() => setStep(0)} autoFocus>START</button>
      </>
    )
  }
  const q = qs[step]
  const next = () => {
    if (step < 2) { setStep(step + 1); setChosen(null) }
    else onDone(good.current >= (ok ? 2 : 3), good.current, ok)
  }
  return (
    <>
      <div className={s.row}><h2 className={s.big}>QUESTION {step + 1}/3</h2></div>
      <p className={s.question}>“{q.q}”</p>
      {q.a.map((a, i) => (
        <button
          type="button"
          key={i}
          className={cx(s.answer, chosen !== null && a.good && s.right, chosen === i && !a.good && s.wrong)}
          disabled={chosen !== null}
          onClick={() => { setChosen(i); if (a.good) good.current++ }}
        >
          “{a.text}”
        </button>
      ))}
      {chosen !== null && (
        <>
          <p className={cx(s.verdict, q.a[chosen].good ? s.yes : s.no)}>{q.a[chosen].why}</p>
          <button type="button" className={cx(s.btn, s.main, s.big)} onClick={next} autoFocus>{step < 2 ? 'NEXT' : 'FINISH'}</button>
        </>
      )}
    </>
  )
}

export default function GrandJobAuto() {
  const boxRef = useRef(null), canvasRef = useRef(null)
  const city = useRef(null)
  const M = useRef(newMission())
  const [, setV] = useState(0)
  const rerender = () => setV((v) => v + 1)
  const [phase, setPhase] = useState('title') // title | play | over
  const [clock, setClock] = useState(CONFIG.dayStart)
  const [near, setNear] = useState(null)
  const [toast, setToast] = useState('')
  const [sheet, setSheetState] = useState(null) // what's open: { kind, ... }
  const sheetRef = useRef(null)
  const setSheet = (v) => { sheetRef.current = v; setSheetState(v) }
  const [result, setResult] = useState(null)
  const [help, setHelp] = useState(false)
  const [live, setLive] = useState('')
  const toastTimer = useRef(0)
  const actionRef = useRef(() => {})

  const say = (t) => { setToast(t); setLive(t); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(''), 2600) }

  /* which doors get a marker */
  function aim() {
    const m = M.current, c = city.current
    if (!c) return
    if (m.stage === 'print' || (m.stage === 'apply' && m.cvs === 0)) c.setTargets(['library'])
    else if (m.stage === 'apply') c.setTargets(EMPLOYERS.filter((id) => !m.applied.includes(id)))
    else if (m.stage === 'interview') c.setTargets(dressOk(m, PLACES[m.interview.id].dress) ? [m.interview.id] : ['charity', m.interview.id])
    else c.setTargets([])
  }

  /* things that happen as the clock ticks */
  function onClock(min) {
    setClock(min)
    const m = M.current
    if (m.stage === 'apply' && !m.ringing && !sheetRef.current && m.applied.length >= CONFIG.applyGoal && min >= m.lastApplyAt + CONFIG.callDelay) {
      const caller = m.applied.find((id) => m.hiring.has(id) && !m.called.has(id))
      if (caller) {
        m.ringing = caller; m.called.add(caller)
        city.current.pause(true); setSheet({ kind: 'call', id: caller }); setLive(`${PLACES[caller].name} is calling`)
      } else if (!m.hinted) {
        m.hinted = true
        say('No call-backs yet. Some places never reply. Hand in a few more.')
      }
    }
    if (m.stage === 'interview' && min > m.interview.at + CONFIG.late) {
      say(`You missed your interview at ${PLACES[m.interview.id].name}.`)
      m.interview = null; m.stage = 'apply'; m.lastApplyAt = min; m.hinted = false
      aim(); rerender()
    }
  }

  function finish(win, extra = {}) {
    const m = M.current, c = city.current
    c.stopDay(); c.setTargets([])
    const replies = m.applied.filter((id) => m.hiring.has(id)).length
    const best = loadBest()
    let newBest = false
    if (win) {
      best.offers = (best.offers || 0) + 1
      if (!best.earliest || c.minute() < best.earliest) { best.earliest = c.minute(); newBest = true }
      saveBest(best)
    }
    track('day_end', { win, time: c.minute(), applied: m.applied.length })
    setSheet(null)
    setResult({ win, time: c.minute(), applied: m.applied.length, replies, newBest, best, ...extra })
    setPhase('over')
  }

  // start the city once (it also runs behind the title screen)
  useEffect(() => {
    const c = createCity({
      canvas: canvasRef.current,
      box: boxRef.current,
      ui: {
        clock: (min) => onClock(min),
        near: (id) => setNear(id),
        crash: () => { city.current.addMinutes(CONFIG.minutes.crash); say(`Watch the road! You lost ${CONFIG.minutes.crash} minutes.`); track('crash') },
        dayOver: () => finish(false),
        action: () => actionRef.current(),
      },
    })
    city.current = c
    if (window.__gja) window.__gja.M = M // tests only (?debug=gja)
    return () => { clearTimeout(toastTimer.current); c.destroy(); city.current = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function newGame() {
    M.current = newMission()
    setResult(null); setSheet(null); setHelp(false); setPhase('play')
    city.current.startDay(); aim()
    say('Head to the library and print some CVs.')
    track('day_start')
  }

  function open(kind, extra = {}) { city.current.pause(true); setSheet({ kind, ...extra }) }
  function close() { city.current.pause(false); setSheet(null); aim() }

  /* going in through a door */
  function enter() {
    const id = near
    if (!id || sheet) return
    const m = M.current, pl = PLACES[id]
    track('enter', { place: id })
    if (id === 'home') return open('info', { title: 'HOME', text: m.cvs ? 'No time to rest. Those CVs won’t hand themselves in.' : 'The printer’s broken again. The library has one.' })
    if (id === 'library') return open('library')
    if (id === 'charity') return open('shop')
    // an employer
    if (m.stage === 'interview' && m.interview.id === id) return open('interview', { id })
    if (m.applied.includes(id)) return open('info', { title: pl.name.toUpperCase(), text: 'You’ve already left a CV here. Give them time.' })
    if (!m.cvs) return open('info', { title: pl.name.toUpperCase(), text: 'You’re out of CVs. Print more at the library.' })
    open('handin', { id })
  }
  actionRef.current = enter

  function handIn(id) {
    const m = M.current
    m.cvs--; m.applied.push(id); m.hinted = false
    // a call can come a while after your latest CV
    if (m.applied.length >= CONFIG.applyGoal) m.lastApplyAt = city.current.minute() + CONFIG.minutes.handIn
    city.current.addMinutes(CONFIG.minutes.handIn)
    const hiring = m.hiring.has(id)
    track('hand_in', { place: id, hiring })
    setSheet({ kind: 'reply', id, text: hiring ? pick(REPLY_HIRING) : null, not: hiring ? null : pick(REPLY_NOT) })
    rerender()
  }

  function answerCall() {
    const m = M.current, id = m.ringing, c = city.current
    m.ringing = null
    m.interview = { id, at: Math.ceil((c.minute() + CONFIG.interviewIn) / 15) * 15 }
    m.stage = 'interview'
    track('call', { place: id })
    setSheet({ kind: 'invite', id })
  }

  function interviewDone(pass, good, dressedRight) {
    const m = M.current, id = m.interview.id
    track('interview', { place: id, pass, good, dressedRight })
    if (pass) return finish(true, { id, role: PLACES[id].role, good, dressedRight })
    m.interview = null; m.stage = 'apply'; m.lastApplyAt = city.current.minute(); m.hinted = false
    setSheet({ kind: 'info', title: 'NOT THIS TIME', text: `${PLACES[id].name} went with someone else. ${good}/3 answers landed. Keep going: another call could still come today.` })
  }

  const m = M.current
  const stageText = () => {
    if (m.stage === 'print' || (m.stage === 'apply' && !m.cvs && m.applied.length < CONFIG.applyGoal)) return 'Print CVs at the library'
    if (m.stage === 'apply') return m.applied.length < CONFIG.applyGoal ? `Hand in CVs: ${m.applied.length}/${CONFIG.applyGoal}` : 'Wait for a call. Hand in more while you wait.'
    if (m.stage === 'interview') return `Interview: ${PLACES[m.interview.id].name}, ${fmt(m.interview.at)}`
    return ''
  }

  /* ---------- the panels that open over the city ---------- */
  function renderSheet() {
    if (!sheet) return null
    const k = sheet.kind
    let body
    if (k === 'info') body = (<><h2 className={s.big}>{sheet.title}</h2><p>{sheet.text}</p><button type="button" className={cx(s.btn, s.dark)} onClick={close} autoFocus>OK</button></>)
    if (k === 'library') body = (
      <>
        <h2 className={s.big}>LIBRARY</h2>
        <p>Free printing. {CONFIG.cvsPerPrint} copies of your CV takes {CONFIG.minutes.print} minutes.</p>
        <p className={s.small}>You have {m.cvs} CV{m.cvs === 1 ? '' : 's'}.</p>
        <button type="button" className={cx(s.btn, s.main, s.big)} autoFocus onClick={() => {
          m.cvs += CONFIG.cvsPerPrint; city.current.addMinutes(CONFIG.minutes.print)
          if (m.stage === 'print') m.stage = 'apply'
          track('print'); close(); say(`${m.cvs} CVs. Now hand them in around town.`)
        }}>PRINT {CONFIG.cvsPerPrint} CVS</button>
        <button type="button" className={s.btn} onClick={close}>Leave</button>
      </>
    )
    if (k === 'handin') {
      const pl = PLACES[sheet.id]
      body = (
        <>
          <h2 className={s.big}>{pl.name.toUpperCase()}</h2>
          <p>They might need a <b>{pl.role.toLowerCase()}</b>.</p>
          <button type="button" className={cx(s.btn, s.main, s.big)} autoFocus onClick={() => handIn(sheet.id)}>HAND IN CV</button>
          <button type="button" className={s.btn} onClick={close}>Leave</button>
        </>
      )
    }
    if (k === 'reply') {
      const pl = PLACES[sheet.id]
      body = (
        <>
          <h2 className={s.big}>{pl.name.toUpperCase()}</h2>
          <p className={s.quote}>“{sheet.text || sheet.not.text}”</p>
          {sheet.not && <p className={s.small}>{sheet.not.tip}</p>}
          <button type="button" className={cx(s.btn, s.dark)} onClick={() => { close(); if (m.applied.length === CONFIG.applyGoal) say('Three in. Keep riding while you wait for a call.') }} autoFocus>OK</button>
        </>
      )
    }
    if (k === 'shop') body = (
      <>
        <div className={s.row}><h2 className={s.big}>CHARITY SHOP</h2><span className={cx(s.chip, s.px)}>£{m.money}</span></div>
        <Wardrobe m={m} code={m.interview && PLACES[m.interview.id].dress} onChange={(msg) => { if (msg) say(msg); rerender() }} />
        <button type="button" className={cx(s.btn, s.main, s.big)} onClick={() => { city.current.addMinutes(CONFIG.minutes.shop); close() }}>DONE</button>
      </>
    )
    if (k === 'call') {
      const pl = PLACES[sheet.id]
      body = (
        <>
          <div className={s.caller}><span className={s.phone}><Icon d={PHONE} size={22} /></span><div><b>{pl.name}</b><span>is calling…</span></div></div>
          <button type="button" className={cx(s.btn, s.green, s.big)} onClick={answerCall} autoFocus>ANSWER</button>
        </>
      )
    }
    if (k === 'invite') {
      const pl = PLACES[sheet.id], iv = m.interview
      body = (
        <>
          <div className={s.caller}><span className={s.phone}><Icon d={PHONE} size={22} /></span><div><b>{pl.name}</b><span>on the phone</span></div></div>
          <p className={s.quote}>“Hi! Thanks for dropping your CV in. We’d love to interview you for the {pl.role.toLowerCase()} job. Can you come in at {fmt(iv.at)} today? {DRESS[pl.dress].name}, please.”</p>
          <p className={s.small}>Need clothes? The charity shop is on the map. You have £{m.money}.</p>
          <button type="button" className={cx(s.btn, s.main, s.big)} onClick={() => { close(); say(`Interview at ${fmt(iv.at)}. Don’t be late.`) }} autoFocus>SEE YOU THEN</button>
        </>
      )
    }
    if (k === 'interview') body = <Interview m={m} id={sheet.id} onDone={interviewDone} />
    return <div className={s.sheet} role="dialog" aria-modal="true">{body}</div>
  }

  const place = near && PLACES[near]
  return (
    <div className={s.page}>
      <main className={s.game} ref={boxRef}>
        <canvas ref={canvasRef} className={s.canvas} role="img" aria-label="A top-down pixel city with roads, shops and offices" />

        {phase === 'title' && (
          <section className={s.title}>
            <div className={s.bar}>
              <Link to="/" className={cx(s.big, s.wordmark)} aria-label="WiseWorld home">WISEWORLD</Link>
              <Link to="/play" className={s.icon} aria-label="Back to all games"><Icon d={CROSS} /></Link>
            </div>
            <h1 className={s.big}>GRAND<br />JOB<br />AUTO</h1>
            <div className={s.stripe} aria-hidden="true"><i /><i /><i /><i /></div>
            <div className={s.foot}>
              {help ? (
                <p className={s.help}>Drive with the stick (or arrow keys). Stop at a door and tap the button to go in. Print CVs at the library, hand them in around town, answer the call-back, dress for the interview and get an offer before {fmt(CONFIG.dayEnd)}. Watch the traffic.</p>
              ) : (
                <p>One city. One stack of CVs. Every door is a way in.</p>
              )}
              <button type="button" className={cx(s.btn, s.main, s.big)} onClick={newGame}>NEW GAME</button>
              <button type="button" className={cx(s.btn, s.ghost)} aria-expanded={help} onClick={() => setHelp(!help)}>{help ? 'Got it' : 'How to play'}</button>
            </div>
          </section>
        )}

        {phase === 'play' && (
          <div className={s.hud}>
            <div className={s.mission}>
              <div className={s.row}>
                <span className={s.px} style={{ color: '#F2B705' }}>{m.stage === 'interview' ? 'INTERVIEW' : 'TODAY'}</span>
                <span className={s.px}>{fmt(clock)}</span>
                <button type="button" className={s.quit} aria-label="Leave the game" onClick={() => { city.current.stopDay(); city.current.setTargets([]); setSheet(null); setPhase('title') }}><Icon d={CROSS} size={18} /></button>
              </div>
              <b>{stageText()}</b>
              {(m.stage === 'apply' || m.stage === 'print') && (
                <div className={s.progress} aria-hidden="true">
                  {Array.from({ length: CONFIG.applyGoal }, (_, i) => <i key={i} className={i < m.applied.length ? s.on : undefined} />)}
                </div>
              )}
            </div>
            <div className={s.chips}>
              <span className={s.chip}><span className={s.px}>CVS</span> {m.cvs}</span>
              <span className={s.chip}><span className={s.px}>£</span>{m.money}</span>
            </div>
            {toast && <div className={s.toast} role="status">{toast}</div>}
            {!sheet && <Stick onMove={(x, y) => city.current.setInput(x, y)} />}
            {!sheet && place && (
              <button type="button" className={cx(s.action, s.big)} onClick={enter}>
                {place.employer && m.stage === 'interview' && m.interview.id === near ? 'GO IN' : 'ENTER'}
                <span>{place.name}</span>
              </button>
            )}
            {renderSheet()}
          </div>
        )}

        {phase === 'over' && result && (
          <section className={cx(s.over, result.win ? s.won : s.lost)}>
            <p className={s.px}>{result.win ? `${fmt(result.time)} · OFFER` : `${fmt(result.time)} · DAY OVER`}</p>
            <h1 className={s.big}>{result.win ? 'YOU’RE HIRED.' : 'DAY OVER.'}</h1>
            <p className={s.lead}>{result.win ? `${PLACES[result.id].name} offered you the ${result.role.toLowerCase()} job.` : 'No offer today. Real job hunts take more than one day too.'}</p>
            <div className={s.card}>
              <div className={s.stats}>
                <div><span>CVs handed in</span><b className={s.big}>{result.applied}</b></div>
                <div><span>Places hiring</span><b className={s.big}>{result.replies}</b></div>
              </div>
              {result.win && result.newBest && <p className={s.best}>New record: your earliest offer yet.</p>}
              {result.win && !result.newBest && result.best.earliest && <p className={s.small}>Your earliest offer: {fmt(result.best.earliest)}.</p>}
              <p>{result.win ? (result.dressedRight ? 'You dressed right and answered well. That’s most of it, honestly.' : 'You got there on your answers. Next time, check the dress code.') : 'Tip: hand in more CVs early. Not everyone replies, so the more doors you try, the sooner one opens.'}</p>
              <button type="button" className={cx(s.btn, s.main, s.big)} onClick={newGame}>PLAY AGAIN</button>
              <Link to="/opportunities" className={cx(s.btn, s.dark)} onClick={() => track('jobs_click')}>Find real jobs on WiseWorld</Link>
              <Link to="/guides/interview-preparation" className={s.btn} onClick={() => track('guide_click')}>Read the interview guide</Link>
            </div>
          </section>
        )}
      </main>
      <div className={s.sr} aria-live="polite">{live}</div>
    </div>
  )
}
