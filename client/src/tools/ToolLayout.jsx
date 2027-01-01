// Shared frame for every tool page: back link, title, one-line intro and the privacy note.
import { Link } from 'react-router-dom'
import { useTitle } from './lib/storage.js'
import s from './Tools.module.css'

export default function ToolLayout({ title, lead, accent = '#000', stored = true, children, wide = false }) {
  useTitle(`${title} · WiseWorld`)
  return (
    <div className={`${s.page} ${wide ? s.wide : ''}`}>
      <Link to="/tools" className={s.back}>← All tools</Link>
      <header className={s.toolHead} style={{ '--accent': accent }}>
        <h1 className={s.toolTitle}>{title}</h1>
        {lead && <p className={s.lead}>{lead}</p>}
        {stored && <p className={s.privacy}>Saved on this device only. Nothing is sent to WiseWorld.</p>}
      </header>
      {children}
    </div>
  )
}
