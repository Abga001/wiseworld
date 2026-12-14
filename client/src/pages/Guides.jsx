import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { guideCategories, guides } from '../content/guides'
import s from './Guides.module.css'
import ui from '../styles/ui.module.css'

export default function Guides() {
  const [params, setParams] = useSearchParams()
  const category = params.get('category') || ''
  const featured = guides.find((g) => g.featured)
  const list = guides.filter((g) => (!category || g.category === category) && (category || g !== featured))

  useEffect(() => {
    document.title = 'Guides · WiseWorld'
    return () => {
      document.title = 'WiseWorld'
    }
  }, [])

  return (
    <div className={s.page}>
      <header className={s.head}>
        <h1 className={s.title}>Guides</h1>
        <p className={s.lead}>Practical, honest advice on getting your first role, from CVs and applications to interviews and visas.</p>
      </header>

      {!category && featured && (
        <Link to={`/guides/${featured.slug}`} className={s.featured}>
          <span className={`${s.featuredLabel} caps`}>Start here · {featured.readMins} min read</span>
          <span className={s.featuredTitle}>{featured.title}</span>
          <span className={s.featuredText}>{featured.summary}</span>
          <span className={`${ui.button} ${s.featuredButton}`}>Read the guide</span>
        </Link>
      )}

      <nav className={`${s.filters} caps`} aria-label="Guide categories">
        <button type="button" className={`${s.filter} ${!category ? s.filterOn : ''}`} aria-pressed={!category} onClick={() => setParams({})}>
          All
        </button>
        {guideCategories.map((c) => (
          <button
            key={c}
            type="button"
            className={`${s.filter} ${category === c ? s.filterOn : ''}`}
            aria-pressed={category === c}
            onClick={() => setParams({ category: c })}
          >
            {c}
          </button>
        ))}
      </nav>

      <div className={s.grid}>
        {list.map((g) => (
          <Link key={g.slug} to={`/guides/${g.slug}`} className={s.card}>
            <span className={s.number} aria-hidden="true">
              {String(guides.indexOf(g) + 1).padStart(2, '0')}
            </span>
            <span className={`${s.cardMeta} caps`}>
              {g.category} · {g.readMins} min
            </span>
            <span className={s.cardTitle}>{g.title}</span>
            <span className={s.cardText}>{g.summary}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
