// Rush Hour Interview: WiseWorld's lane runner. Full-screen page; engine.js draws everything into the canvas.
import { useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { createRushHour } from './engine.js'
import { ART_MAP } from './artMap.js'
import sheetUrl from './sprites.png'
import s from './RushHour.module.css'

const track = (event, data = {}) => window.dispatchEvent(new CustomEvent('rushhour', { detail: { event, ...data } }))

export default function RushHour() {
  const root = useRef(null), stage = useRef(null), canvas = useRef(null), live = useRef(null), copy = useRef(null)
  const { search } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const prev = document.title
    document.title = 'Rush Hour Interview | WiseWorld'
    const game = createRushHour({
      root: root.current, stage: stage.current, canvas: canvas.current, live: live.current, copyBox: copy.current,
      sheetUrl, artMap: ART_MAP, search, onEvent: track, onJobs: () => navigate('/opportunities'),
    })
    return () => { game.destroy(); document.title = prev }
  }, [search, navigate])

  return (
    <div ref={root} className={s.page} data-state="boot">
      <div ref={stage} className={s.stage}>
        <canvas ref={canvas} className={s.screen} width="320" height="240" tabIndex={0} role="application"
          aria-label="Rush Hour Interview. Arrow keys move and choose, up jumps, down slides, Enter selects, P pauses, M mutes." />
      </div>
      <div ref={live} className={s.live} aria-live="polite" />
      <input ref={copy} className={s.copy} readOnly hidden aria-label="Dare link" />
      <Link to="/play" className={s.close} aria-label="Back to WiseWorld games">✕</Link>
    </div>
  )
}
