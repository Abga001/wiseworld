// Job Hunters: WiseWorld's survivors game. Full-screen page; engine.js runs the arena and fills the menus.
import { useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { createJobHunters } from './engine.js'
import sheetUrl from './sprites.webp'
import s from './JobHunters.module.css'

const track = (event, data = {}) => window.dispatchEvent(new CustomEvent('jobhunters', { detail: { event, ...data } }))

export default function JobHunters() {
  const root = useRef(null), canvas = useRef(null)
  const { search } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const prev = document.title
    document.title = 'Job Hunters | WiseWorld'
    const game = createJobHunters({
      root: root.current, canvas: canvas.current, sheetUrl, search,
      onEvent: track, onJobs: () => navigate('/opportunities'),
    })
    return () => { game.destroy(); document.title = prev }
  }, [search, navigate])

  return (
    <div ref={root} className={s.page} data-state="home">
      <canvas ref={canvas} id="game" aria-label="Job Hunters arena. Drag, or use WASD or the arrow keys, to move. Attacks are automatic." />
      <div id="hud" hidden>
        <div id="strip">
          <div id="time" /><div id="level" />
          <div id="bars"><progress id="hp" aria-label="Health" /><progress id="xp" aria-label="Experience" /></div>
          <div id="kills" />
          <button id="pause" aria-label="Pause">Ⅱ</button>
        </div>
        <div id="stack" /><div id="toast" />
      </div>
      <div id="overlay"><main id="menu">Loading Job Hunters…</main></div>
      <Link to="/play" className={s.close} aria-label="Back to WiseWorld games">✕</Link>
    </div>
  )
}
