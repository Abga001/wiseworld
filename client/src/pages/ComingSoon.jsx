import { Link, useSearchParams } from 'react-router-dom'
import s from './Auth.module.css'
import ui from '../styles/ui.module.css'

/** Placeholder for features in later weeks of the build plan. */
export default function ComingSoon({ title, text }) {
  const [params] = useSearchParams()
  const q = params.get('q')
  return (
    <section className={`${s.card} ${s.wide}`} aria-labelledby="soon-title">
      <h1 id="soon-title" className={s.title}>
        {title}
      </h1>
      {q && <p className={s.lead}>You searched for “{q}”.</p>}
      <p className={s.lead}>{text}</p>
      <Link to="/" className={`${ui.button} ${ui.secondary}`} style={{ alignSelf: 'flex-start' }}>
        Back to home
      </Link>
    </section>
  )
}
