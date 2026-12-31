// The screens shared by Squad Up and Ghosted: start, score bar, pause and the end card.
// Each game passes its own engine (which draws the game on a canvas), pictures and words.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import s from './Arcade.module.css'

const cx = (...n) => n.filter(Boolean).join(' ')
const SPEAKER_ON = 'M3 9v6h4l5 4V5L7 9zM16 8q4 4 0 8', SPEAKER_OFF = 'M3 9v6h4l5 4V5L7 9zM16 9l6 6M22 9l-6 6'

function Sprite({ sprites, name }) {
  const sp = sprites[name], win = name.startsWith('win')
  return (
    <div className={s.spr} style={{
      width: sp.w, height: sp.h, backgroundImage: `url(${sp.src})`, '--end': `${-sp.w * sp.n}px`,
      animationDuration: `${sp.n / (win ? 10 : 5)}s`, animationTimingFunction: `steps(${sp.n})`, marginTop: win ? -54 : undefined,
    }} />
  )
}

/**
 * game: { create, loadSave, readChallenge, track, art, sprites, fields, levels }
 * copy: { title: [lines], go, line, hint, pick, change, label }
 * look: CSS values for this game's title size and where the sound button and messages sit
 */
export default function ArcadeShell({ game, copy, look }) {
  const { hash } = useLocation()
  const boxRef = useRef(null), canvasRef = useRef(null), textRef = useRef(null), padRef = useRef(null), footRef = useRef(null), againRef = useRef(null)
  const engine = useRef(null), toastTimer = useRef(0)
  const [prefs, setPrefs] = useState(() => game.loadSave())
  const [mode, setMode] = useState('title')
  const [hud, setHud] = useState({ score: 0, stage: '', ask: false, bar: 0, boss: false })
  const [toast, setToast] = useState(null)
  const [hint, setHint] = useState(false)
  const [paused, setPaused] = useState(false)
  const [result, setResult] = useState(null)
  const [live, setLive] = useState('')
  const [shareLabel, setShareLabel] = useState('Dare a friend')
  const [copyText, setCopyText] = useState('')
  const refresh = useCallback(() => setPrefs({ ...engine.current.save }), [])

  useEffect(() => {
    const e = game.create({
      canvas: canvasRef.current, text: textRef.current, box: boxRef.current, pad: padRef.current,
      footHeight: () => footRef.current?.offsetHeight || 0,
      art: game.art, save: game.loadSave(), hash: window.location.hash,
      ui: {
        mode: (m) => { setMode(m); if (m === 'run') { setResult(null); setPaused(false) } },
        hud: (h) => setHud(h),
        toast: (t, low) => { setToast({ t, low }); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(null), low ? 2600 : 1700) },
        hint: (on) => setHint(on),
        pause: (p) => setPaused(p),
        over: (r) => { setResult(r); setShareLabel('Dare a friend'); setCopyText(''); setMode('over') },
        say: (t) => setLive(t),
      },
    })
    engine.current = e
    setPrefs({ ...e.save })
    return () => { clearTimeout(toastTimer.current); e.destroy(); engine.current = null }
  }, [game])

  // a dare link (#beat-420-hard-tech) picks the friend's level and player
  useEffect(() => { if (engine.current) { engine.current.takeChallenge(hash); refresh() } }, [hash, refresh])
  // the title screen lifts the runner above the bottom panel
  useEffect(() => { if (mode === 'title') requestAnimationFrame(() => engine.current?.lift()) }, [mode, prefs.field])
  useEffect(() => { if (mode === 'over') againRef.current?.focus({ preventScroll: true }) }, [mode])

  const e = () => engine.current
  const challenge = game.readChallenge(hash)
  const target = challenge && challenge.level === prefs.level ? challenge.score : 0

  async function share() {
    const { url, text, score } = e().shareInfo()
    game.track('share', { score })
    if (navigator.share) { try { return await navigator.share({ text, url }) } catch (err) { if (err.name === 'AbortError') return } }
    const all = `${text}\n${url}`
    try { await navigator.clipboard.writeText(all); setShareLabel('Copied') } catch { setCopyText(all) }
  }

  return (
    <div className={s.page}>
      <main className={s.game} ref={boxRef} style={look}>
        <canvas ref={canvasRef} className={s.canvas} role="img" aria-label={copy.label} />
        <canvas ref={textRef} className={cx(s.canvas, s.text)} aria-hidden="true" />
        <div ref={padRef} className={s.pad} />

        {(mode === 'run') && (
          <div className={s.hud}>
            {hud.maxLives > 0 && (
              <div className={s.lives} role="img" aria-label={`${hud.lives} coffees left`}>
                {Array.from({ length: hud.maxLives }, (_, i) => <img key={i} src={game.art.mug} alt="" className={i < hud.lives ? undefined : s.gone} />)}
              </div>
            )}
            <div className={s.topbar}>
              <div className={s.line}>
                <span className={cx(s.stage, hud.ask && s.ask)}>{hud.stage}</span>
                <span className={cx(s.score, s.big)}>{hud.score}</span>
              </div>
              <div className={s.track}><div className={cx(s.bar, hud.boss && s.bossBar)} style={{ width: `${hud.bar * 100}%` }} /></div>
            </div>
            <button type="button" className={s.stop} aria-label="Pause" onClick={() => e().pause()}>
              <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M5 4h5v16H5zM14 4h5v16h-5z" /></svg>
            </button>
            {toast && <div className={cx(s.toast, toast.low && s.low)}>{toast.t}</div>}
            {hint && <div className={s.hint}>{copy.hint}</div>}
          </div>
        )}

        {mode === 'title' && (
          <section>
            <h1 className={cx(s.title, s.big, s.shadow)}>{copy.title.map((l, i) => <span key={i}>{i > 0 && <br />}{l}</span>)}</h1>
            <Link to="/play" className={s.close} aria-label="Back to all games">
              <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 5l14 14M19 5L5 19" /></svg>
            </Link>
            <button type="button" className={s.sound} aria-label={prefs.sound ? 'Turn sound off' : 'Turn sound on'} onClick={() => { e().toggleSound(); refresh() }}>
              <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d={prefs.sound ? SPEAKER_ON : SPEAKER_OFF} /></svg>
            </button>
            <div className={s.foot} ref={footRef}>
              <p>{target ? `Your friend scored ${target}${challenge.level === 'normal' ? '' : ' on ' + game.levels[challenge.level].name}. Beat it.` : copy.line}</p>
              <div className={s.who5} role="group" aria-label={copy.pick}>
                {Object.entries(game.fields).map(([k, f]) => (
                  <button type="button" key={k} aria-pressed={prefs.field === k} onClick={() => { e().setField(k); refresh(); setLive(f.name) }}>
                    <img alt="" width="54" height="54" src={game.art['face_' + k]} />
                    <span>{f.name}</span>
                  </button>
                ))}
              </div>
              <div className={s.levels} role="group" aria-label="How hard">
                {Object.entries(game.levels).map(([k, l]) => (
                  <button type="button" key={k} aria-pressed={prefs.level === k} onClick={() => { e().setLevel(k); refresh() }}>{l.name}</button>
                ))}
              </div>
              <button type="button" className={cx(s.btn, s.main)} onClick={() => e().run()}>{copy.go}</button>
            </div>
          </section>
        )}

        {paused && mode === 'run' && (
          <button type="button" className={cx(s.pause, s.big)} autoFocus onClick={() => e().resume()}>TAP TO CARRY ON</button>
        )}

        {mode === 'over' && result && (
          <section className={s.over}>
            <div className={s.top}>
              <h1 className={cx(s.big, s.shadow)}>{result.title}</h1>
              <p>{result.why}</p>
            </div>
            <div className={s.who}><Sprite key={result.sprite} sprites={game.sprites} name={result.sprite} /></div>
            <div className={s.card}>
              <div className={s.two}>
                <div className={s.stat}><span>Score</span><b className={s.big}>{result.score}</b></div>
                <div className={cx(s.stat, result.isBest && s.new)}><span>{result.bestLabel}</span><b className={s.big}>{result.best}</b></div>
              </div>
              <div>
                <p className={s.reached}>{result.reached.map((part, i) => (i % 2 ? <b key={i}>{part}</b> : <span key={i}>{part}</span>))}</p>
                <div className={s.ladder} aria-hidden="true">{result.ladder.map((c, i) => <i key={i} className={c ? s[c] : undefined} />)}</div>
              </div>
              <button type="button" ref={againRef} className={cx(s.btn, s.main)} onClick={() => e().again()}>GO AGAIN</button>
              <Link to={result.jobs} className={cx(s.btn, s.jobs)} onClick={() => game.track('jobs_click', { url: result.jobs })}>{result.jobsLabel}</Link>
              <div className={s.two}>
                <button type="button" className={s.btn} onClick={share}>{shareLabel}</button>
                <button type="button" className={s.btn} onClick={() => { setResult(null); e().toTitle() }}>{copy.change}</button>
              </div>
              {copyText && <textarea className={s.copy} rows="3" readOnly aria-label="Dare to copy" value={copyText} onFocus={(ev) => ev.target.select()} autoFocus />}
              {result.tip && (
                <p className={s.tip}>{result.tip.text} <Link to={result.tip.url} onClick={() => game.track('guide_click', { url: result.tip.url })}>{result.tip.link}</Link></p>
              )}
            </div>
          </section>
        )}
      </main>
      <div className={s.sr} aria-live="polite">{live}</div>
    </div>
  )
}
