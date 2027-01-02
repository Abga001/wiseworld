// A game that lives as its own little page in public/embed/<name>/, shown full screen in an iframe.
// Used for games that arrive as finished HTML (Top of the Pile, the WiseWorld life game), so they
// run exactly as they were made. The iframe is on the same site, so the site's security rules still apply.
// - The part after # (dare links such as #beat-32-hard-tech) is passed on to the game.
// - Games can post { type: '<event>', ... } to fire the same window event the other games use,
//   and { type: '<event>-go', url } to open a WiseWorld page without reloading the site.
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import s from './EmbeddedGame.module.css'

export default function EmbeddedGame({ src, title, event, early = false, hideCloseWhilePlaying = false, label }) {
  const frame = useRef(null)
  const { hash } = useLocation()
  const navigate = useNavigate()
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const prev = document.title
    document.title = `${title} | WiseWorld`
    return () => { document.title = prev }
  }, [title])

  useEffect(() => {
    const onMessage = (e) => {
      if (e.origin !== location.origin || e.source !== frame.current?.contentWindow) return
      const d = e.data
      if (!d || typeof d !== 'object') return
      if (d.type === `${event}-go` && typeof d.url === 'string' && d.url.startsWith('/') && !d.url.startsWith('//')) {
        navigate(d.url)
        return
      }
      if (d.type === event) {
        // eslint-disable-next-line no-unused-vars
        const { type, ...detail } = d
        // The game already fires this on its own window; this copy is for the site's own listeners.
        window.dispatchEvent(new CustomEvent(event, { detail }))
        if (detail.event === 'run') setPlaying(true)
        if (detail.event === 'run_end') setPlaying(false)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [event, navigate])

  // A new dare link while the page is open only changes the part after #, so the game hears it as a hashchange.
  const url = src + (hash || '')

  return (
    <div className={`${s.page} ${early ? s.withBar : ''}`}>
      {early && (
        <div className={s.bar} role="note">
          <span className={s.badge}>Early test</span>
          <span className={s.note}>{label || 'Still being built. Saves may reset.'}</span>
          <Link to="/play" className={s.back} aria-label="Back to WiseWorld games">✕</Link>
        </div>
      )}
      <iframe
        ref={frame}
        className={s.frame}
        src={url}
        title={title}
        allow="autoplay; fullscreen; clipboard-write; web-share"
        onLoad={() => frame.current?.focus()}
      />
      {!early && (
        <Link to="/play" className={`${s.close} ${hideCloseWhilePlaying && playing ? s.hidden : ''}`}
          title="Back to games" aria-label="Back to WiseWorld games">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </Link>
      )}
    </div>
  )
}
