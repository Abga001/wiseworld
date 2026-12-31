// Paper Plane: a one-tap flying game. Your CV is the plane.
// The game itself runs on a canvas (engine.js). This component draws the screens around it.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ART, SPRITES } from './art'
import { createPaperPlane, loadSave, readChallenge, track } from './engine'
import { FIELDS, LEVELS, STAGES } from './settings'
import s from './PaperPlane.module.css'

const cx = (...names) => names.filter(Boolean).join(' ')

function Speaker({ on }) {
  return (
    <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
      <path d={on ? 'M3 9v6h4l5 4V5L7 9zM16 8q4 4 0 8' : 'M3 9v6h4l5 4V5L7 9zM16 9l6 6M22 9l-6 6'} />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
      <path d="M5 5l14 14M19 5L5 19" />
    </svg>
  )
}

/* an animated sprite sheet: n frames side by side */
function Sprite({ name }) {
  const sp = SPRITES[name]
  const win = name.startsWith('win')
  return (
    <div
      className={s.spr}
      style={{
        width: sp.w,
        height: sp.h,
        backgroundImage: `url(${sp.src})`,
        '--end': `${-sp.w * sp.n}px`,
        animationDuration: `${sp.n / (win ? 10 : 5)}s`,
        animationTimingFunction: `steps(${sp.n})`,
        marginTop: win ? -54 : undefined,
      }}
    />
  )
}

export default function PaperPlane() {
  const { hash } = useLocation()
  const gameRef = useRef(null)
  const canvasRef = useRef(null)
  const footRef = useRef(null)
  const againRef = useRef(null)
  const engine = useRef(null)
  const toastTimer = useRef(0)
  const floatId = useRef(0)

  const [prefs, setPrefs] = useState(() => loadSave())
  const [mode, setMode] = useState('title') // title | fly | over
  const [score, setScore] = useState(0)
  const [skills, setSkills] = useState({ count: 0, shield: false })
  const [toast, setToast] = useState('')
  const [hint, setHint] = useState(true)
  const [floats, setFloats] = useState([])
  const [result, setResult] = useState(null)
  const [paused, setPaused] = useState(false)
  const [live, setLive] = useState('')
  const [shareLabel, setShareLabel] = useState('Dare a friend')
  const [copyText, setCopyText] = useState('')

  const refresh = useCallback(() => setPrefs({ ...engine.current.save }), [])

  // Start the engine once; stop it when leaving the page.
  useEffect(() => {
    const ui = {
      mode: (m) => setMode(m),
      score: (n) => setScore(n),
      skills: (count, shield) => setSkills({ count, shield }),
      toast: (t) => {
        setToast(t)
        clearTimeout(toastTimer.current)
        toastTimer.current = setTimeout(() => setToast(''), 1500)
      },
      hint: (on) => setHint(on),
      float: (f) => {
        const id = ++floatId.current
        setFloats((all) => [...all, { ...f, id }])
        setTimeout(() => setFloats((all) => all.filter((x) => x.id !== id)), 900)
      },
      over: (r) => {
        setResult(r)
        setShareLabel('Dare a friend')
        setCopyText('')
        setMode('over')
      },
      pause: (p) => setPaused(p),
      say: (t) => setLive(t),
    }
    const game = createPaperPlane({
      canvas: canvasRef.current,
      box: gameRef.current,
      footHeight: () => footRef.current?.offsetHeight || 0,
      art: ART,
      ui,
      save: loadSave(),
      hash: window.location.hash,
    })
    engine.current = game
    setPrefs({ ...game.save })
    return () => {
      clearTimeout(toastTimer.current)
      game.destroy()
      engine.current = null
    }
  }, [])

  // A dare link (#beat-23-hard-tech) picks the friend's level and player.
  useEffect(() => {
    if (!engine.current) return
    engine.current.takeChallenge(hash)
    refresh()
  }, [hash, refresh])

  useEffect(() => {
    if (mode === 'over') againRef.current?.focus({ preventScroll: true })
  }, [mode])

  const game = () => engine.current
  const challenge = readChallenge(hash)
  const target = challenge && challenge.level === prefs.level ? challenge.score : 0

  const pick = (f) => { game().setField(f); refresh(); setLive(FIELDS[f].name) }
  const pickLevel = (l) => { game().setLevel(l); refresh() }
  const toggleSound = () => { game().toggleSound(); refresh() }
  const changePlayer = () => { setMode('title'); setResult(null); requestAnimationFrame(() => game().toTitle()) }

  async function share() {
    const { url, text, score: sc } = game().shareInfo()
    track('share', { score: sc })
    if (navigator.share) {
      try { return await navigator.share({ text, url }) } catch (e) { if (e.name === 'AbortError') return }
    }
    const all = `${text}\n${url}`
    try { await navigator.clipboard.writeText(all); setShareLabel('Copied') } catch { setCopyText(all) }
  }

  return (
    <div className={s.page}>
      <main className={s.game} ref={gameRef}>
        <canvas
          ref={canvasRef}
          className={s.canvas}
          role="img"
          aria-label="A paper plane flying between office blocks and hanging red tape"
          onPointerDown={(e) => { e.preventDefault(); game()?.flap() }}
          onContextMenu={(e) => e.preventDefault()}
        />

        {mode === 'fly' && (
          <div className={s.hud}>
            <div className={cx(s.skills, skills.shield && s.full)} role="img" aria-label="Skills collected">
              {[0, 1, 2, 3, 4].map((i) => <i key={i} className={skills.shield || i < skills.count ? s.on : undefined} />)}
            </div>
            <div key={score} className={cx(s.score, s.big, s.shadow, score > 0 && s.pop)}>{score}</div>
            {toast && <div className={s.toast}>{toast}</div>}
            {hint && <div className={s.hint}>Tap anywhere to flap</div>}
            {floats.map((f) => (
              <div key={f.id} className={s.float} style={{ left: `${f.x}%`, top: `${f.y}%` }}>{f.text}</div>
            ))}
          </div>
        )}

        {mode === 'title' && (
          <section>
            <h1 className={cx(s.title, s.big, s.shadow)}>PAPER<br />PLANE</h1>
            <Link to="/play" className={cx(s.corner, s.close)} aria-label="Back to all games"><CloseIcon /></Link>
            <button type="button" className={cx(s.corner, s.sound)} onClick={toggleSound} aria-label={prefs.sound ? 'Turn sound off' : 'Turn sound on'}>
              <Speaker on={prefs.sound} />
            </button>
            <div className={s.foot} ref={footRef}>
              <p>
                {target
                  ? `Your friend scored ${target}${challenge.level === 'normal' ? '' : ' on ' + LEVELS[challenge.level].name}. Beat it.`
                  : 'Pick your player. Tap to fly.'}
              </p>
              <div className={s.who5} role="group" aria-label="Choose your player">
                {Object.entries(FIELDS).map(([k, f]) => (
                  <button type="button" key={k} aria-pressed={prefs.field === k} onClick={() => pick(k)}>
                    <img alt="" width="54" height="54" src={ART['face_' + k]} />
                    <span>{f.name}</span>
                  </button>
                ))}
              </div>
              <div className={s.levels} role="group" aria-label="How hard">
                {Object.entries(LEVELS).map(([k, l]) => (
                  <button type="button" key={k} aria-pressed={prefs.level === k} onClick={() => pickLevel(k)}>{l.name}</button>
                ))}
              </div>
              <button type="button" className={cx(s.btn, s.main)} onClick={() => game().fly(true)}>THROW IT</button>
            </div>
          </section>
        )}

        {paused && (
          <button type="button" className={cx(s.pause, s.big)} onPointerDown={(e) => { e.preventDefault(); setPaused(false); game().resume() }}>
            TAP TO CARRY ON
          </button>
        )}

        {mode === 'over' && result && (
          <section className={s.over}>
            <div className={s.top}>
              <h1 className={cx(s.big, s.shadow)}>{result.title}</h1>
              <p>{result.why}</p>
            </div>
            <div className={s.who}><Sprite key={result.sprite} name={result.sprite} /></div>
            <div className={s.card}>
              <div className={s.two}>
                <div className={s.stat}><span>Score</span><b className={s.big}>{result.score}</b></div>
                <div className={cx(s.stat, result.isBest && s.new)}><span>{result.bestLabel}</span><b className={s.big}>{result.best}</b></div>
              </div>
              <div>
                <p className={s.reached}>Your CV got to: <b>{result.stageName}</b>{result.next}</p>
                <div className={s.ladder} aria-hidden="true">
                  {STAGES.map((_, i) => <i key={i} className={i <= result.stage ? s.on : undefined} />)}
                </div>
              </div>
              <button type="button" ref={againRef} className={cx(s.btn, s.main)} onClick={() => game().again()}>FLY AGAIN</button>
              <Link to={result.jobs} className={cx(s.btn, s.jobs)} onClick={() => track('jobs_click', { url: result.jobs })}>
                {result.jobsLabel}
              </Link>
              <div className={s.two}>
                <button type="button" className={s.btn} onClick={share}>{shareLabel}</button>
                <button type="button" className={s.btn} onClick={changePlayer}>Change player</button>
              </div>
              {copyText && (
                <div className={s.shared}>
                  <textarea rows="3" readOnly aria-label="Challenge to copy" value={copyText} onFocus={(e) => e.target.select()} autoFocus />
                </div>
              )}
              {result.tip && (
                <p className={s.tip}>
                  {result.tip.text}{' '}
                  <Link to={result.tip.url} onClick={() => track('guide_click', { url: result.tip.url })}>{result.tip.link}</Link>
                </p>
              )}
            </div>
          </section>
        )}
      </main>
      <div className={s.sr} aria-live="polite">{live}</div>
    </div>
  )
}
