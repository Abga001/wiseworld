// Get Ahead! — WiseWorld's desk racer. Full-screen page; the game itself is in engine.js.
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { createGetAhead } from './engine.js'
import sheetUrl from './sprites.webp'
import s from './GetAhead.module.css'

const track = (event, data = {}) => window.dispatchEvent(new CustomEvent('getahead', { detail: { event, ...data } }))

export default function GetAhead() {
  const canvas = useRef(null), touch = useRef(null), steer = useRef(null)
  const tL = useRef(null), tR = useRef(null), tGas = useRef(null), tDrift = useRef(null)

  useEffect(() => {
    const prev = document.title
    document.title = 'Get Ahead! | WiseWorld'
    const game = createGetAhead({
      canvas: canvas.current,
      els: { touch: touch.current, steer: steer.current, tL: tL.current, tR: tR.current, tGas: tGas.current, tDrift: tDrift.current },
      sheetUrl,
      onEvent: track,
    })
    return () => { game.destroy(); document.title = prev }
  }, [])

  return (
    <div className={s.page}>
      <canvas ref={canvas} className={s.game} aria-label="Get Ahead! top-down racing game. Arrow keys or WASD to drive, Space to drift, Enter to start." />
      <Link to="/play" className={s.close} aria-label="Back to WiseWorld games">✕</Link>
      <div ref={touch} className={s.touch} aria-hidden="true">
        <div ref={steer} className={s.steer}>
          <div ref={tL} className={s.tb}>◀</div>
          <div ref={tR} className={s.tb}>▶</div>
        </div>
        <div className={s.pedals}>
          <div ref={tDrift} className={s.tb}>BRAKE<br />DRIFT</div>
          <div ref={tGas} className={`${s.tb} ${s.gas}`}>GAS</div>
        </div>
      </div>
    </div>
  )
}
