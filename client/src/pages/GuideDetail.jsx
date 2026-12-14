import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { getGuide, guides } from '../content/guides'
import s from './GuideDetail.module.css'
import ui from '../styles/ui.module.css'

// Internal links stay in the app; external links open in a new tab.
function SmartLink({ href = '', children, ...props }) {
  if (href.startsWith('/')) return <Link to={href}>{children}</Link>
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
      {children}
    </a>
  )
}

export default function GuideDetail() {
  const { slug } = useParams()
  const guide = getGuide(slug)
  const index = guides.indexOf(guide)
  const next = guide ? guides[(index + 1) % guides.length] : null

  useEffect(() => {
    if (guide) document.title = `${guide.title} · WiseWorld guides`
    window.scrollTo(0, 0)
    return () => {
      document.title = 'WiseWorld'
    }
  }, [guide])

  if (!guide) {
    return (
      <section className={s.page}>
        <h1 className={s.title}>Guide not found</h1>
        <Link to="/guides" className={`${ui.button} ${ui.secondary}`} style={{ alignSelf: 'flex-start' }}>
          All guides
        </Link>
      </section>
    )
  }

  return (
    <article className={s.page}>
      <Link to="/guides" className={`${s.back} caps`}>
        ← All guides
      </Link>

      <header className={s.head}>
        <p className={`${s.meta} caps`}>
          Guide {String(index + 1).padStart(2, '0')} · {guide.category} · {guide.readMins} min read
        </p>
        <h1 className={s.title}>{guide.title}</h1>
        <p className={s.lead}>{guide.summary}</p>
      </header>

      <div className={s.prose}>
        <Markdown remarkPlugins={[remarkGfm]} components={{ a: SmartLink }}>
          {guide.body}
        </Markdown>
      </div>

      <aside className={s.cta}>
        <p className={s.ctaTitle}>Put it into practice</p>
        <p className={s.ctaText}>Find work experience, internships, schemes and first jobs, and get help from people who've just been through it.</p>
        <div className={s.ctaButtons}>
          <Link to="/opportunities" className={`${ui.button} ${ui.signal}`}>
            Browse opportunities
          </Link>
          <Link to="/join" className={`${ui.button} ${s.ctaSecondary}`}>
            Join free
          </Link>
        </div>
      </aside>

      {next && next !== guide && (
        <Link to={`/guides/${next.slug}`} className={s.next}>
          <span className="caps">Next guide</span>
          <span className={s.nextTitle}>{next.title} →</span>
        </Link>
      )}
    </article>
  )
}
