// It's a Match! WiseWorld's match-3 game. Full-screen page; the board itself runs in engine.js.
import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { createMatch } from './engine.js'
import sheetUrl from './sprites.webp'
import s from './Match.module.css'

const track = (event, data = {}) => window.dispatchEvent(new CustomEvent('match', { detail: { event, ...data } }))

export default function Match() {
  const canvas = useRef(null)
  const els = useRef({})
  const { search } = useLocation()
  const el = (id) => (node) => { els.current[id] = node }

  useEffect(() => {
    const prev = document.title
    document.title = "It's a Match! | WiseWorld"
    const game = createMatch({ canvas: canvas.current, els: els.current, sheetUrl, search, onEvent: track })
    return () => { game.destroy(); document.title = prev }
    // a new challenge link (?d=&s=) restarts the game
  }, [search])

  return (
    <div ref={el('root')} className={s.page}>
      <canvas ref={canvas} className={s.board} tabIndex={0}
        aria-label="8 by 8 match board. Move with arrow keys and press Enter to select two neighbours." />
      <main className={s.main}>
        <section ref={el('menu')} className={s.menu}>
          <h1 className={s.logo}><span>It&rsquo;s a</span> <strong>MATCH!</strong><small>WISEWORLD</small></h1>
          <button ref={el('daily')} className={`${s.btn} ${s.primary}`}>Daily Match<small ref={el('goal')} /></button>
          <button ref={el('classic')} className={s.btn}>Classic<small>Endless play · No time limit</small></button>
          <p>Swap neighbours to match 3 or more.<br />Match 4 for a beam or 5, L or T for a WISE Orb.</p>
        </section>

        <div ref={el('hud')} className={`${s.glass} ${s.hud}`} hidden>
          <div><b ref={el('mode')} /><small ref={el('date')} /></div>
          <div className={s.points}>
            <small>SCORE &nbsp; <b ref={el('combo')} className={s.combo} /></small>
            <b ref={el('score')} className={s.score} />
          </div>
          <div ref={el('clock')} className={s.clock}>
            <div><b ref={el('time')} /><small ref={el('unit')} /></div>
          </div>
        </div>
        <div ref={el('tip')} className={`${s.glass} ${s.tip}`} hidden />

        <section ref={el('end')} className={`${s.glass} ${s.panel}`} hidden>
          <small ref={el('outcome')} />
          <h2 ref={el('rank')} />
          <b ref={el('total')} className={s.total} />
          <p ref={el('stats')} />
          <button ref={el('again')} className={`${s.btn} ${s.primary}`}>Play Again</button>
          <button ref={el('share')} className={s.btn}>Dare a Friend</button>
          <input ref={el('copy')} className={s.copy} readOnly hidden aria-label="Challenge link" />
          <Link to="/opportunities" className={s.btn}>Find real opportunities →</Link>
          <button ref={el('home')} className={s.btn}>Main menu</button>
        </section>
      </main>

      <nav className={s.nav}>
        <button ref={el('stop')} className={s.btn} hidden title="End run" aria-label="End run">
          <svg viewBox="0 0 24 24"><path d="M5 21V3q4-3 8 0t7 0v11q-4 3-8 0t-7 0" /></svg>
        </button>
        <button ref={el('bloom')} className={s.btn} title="Bloom" aria-label="Bloom" aria-pressed="true">
          <svg viewBox="0 0 24 24"><path d="M10 3Q11 12 20 13Q11 14 10 23Q9 14 1 13Q9 12 10 3M19 1v6m-3-3h6" /></svg>
        </button>
        <button ref={el('sound')} className={s.btn} title="Sound" aria-label="Sound" aria-pressed="true">
          <svg viewBox="0 0 24 24">
            <path d="M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8M19 5q7 7 0 14" />
            <path ref={el('slash')} d="M2 2L22 22" style={{ display: 'none' }} />
          </svg>
        </button>
        <Link to="/play" className={s.btn} title="Back to games" aria-label="Back to WiseWorld games">
          <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </Link>
      </nav>
    </div>
  )
}
