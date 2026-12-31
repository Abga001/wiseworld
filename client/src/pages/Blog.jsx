// The blog: newest posts first, filter by tag.
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { formatDate } from '../lib/format'
import gs from './Guides.module.css'
import s from './Blog.module.css'
import ui from '../styles/ui.module.css'

export default function Blog() {
  const [params, setParams] = useSearchParams()
  const tag = params.get('tag') || ''
  const page = Number(params.get('page') || 1)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    document.title = 'Blog · WiseWorld'
    return () => { document.title = 'WiseWorld' }
  }, [])
  useEffect(() => {
    let cancelled = false
    setError(null)
    const q = new URLSearchParams(Object.entries({ tag, page: page > 1 ? page : '' }).filter(([, v]) => v)).toString()
    api(`/posts${q ? `?${q}` : ''}`).then((r) => !cancelled && setData(r)).catch((e) => !cancelled && setError(e))
    return () => { cancelled = true }
  }, [tag, page])

  const [lead, ...rest] = data?.posts || []
  const showLead = lead && page === 1 && !tag

  return (
    <div className={gs.page}>
      <header className={gs.head}>
        <h1 className={gs.title}>Blog</h1>
        <p className={gs.lead}>Stories, tips and news on getting into work, for students, graduates, career changers and anyone looking for their next job.</p>
      </header>

      {data?.tags?.length > 0 && (
        <nav className={`${gs.filters} caps`} aria-label="Topics">
          <button type="button" className={`${gs.filter} ${!tag ? gs.filterOn : ''}`} aria-pressed={!tag} onClick={() => setParams({})}>All</button>
          {data.tags.map((t) => (
            <button key={t} type="button" className={`${gs.filter} ${tag === t ? gs.filterOn : ''}`} aria-pressed={tag === t} onClick={() => setParams({ tag: t })}>{t}</button>
          ))}
        </nav>
      )}

      {error && <div className={`${ui.alert} ${ui.alertError}`} role="alert">{error.message}</div>}
      {!data && !error && <p role="status">Loading…</p>}
      {data && data.posts.length === 0 && (
        <div className={s.empty}>
          <p className={s.emptyTitle}>{tag ? 'Nothing under that topic yet.' : 'The first posts are on their way.'}</p>
          <p>In the meantime, the guides cover CVs, applications, interviews and visas.</p>
          <Link to="/guides" className={`${ui.button} ${ui.secondary}`}>Read the guides</Link>
        </div>
      )}

      {showLead && (
        <Link to={`/blog/${lead.slug}`} className={`${s.lead} ${lead.coverUrl ? s.leadWithImg : ''}`}>
          {lead.coverUrl && <img className={s.leadImg} src={lead.coverUrl} alt={lead.coverAlt} loading="eager" />}
          <span className={s.leadWords}>
            <span className={`${s.meta} caps`}>Latest · {formatDate(lead.publishedAt)} · {lead.readMinutes} min read</span>
            <span className={s.leadTitle}>{lead.title}</span>
            {lead.summary && <span className={s.leadText}>{lead.summary}</span>}
          </span>
        </Link>
      )}

      {data && (showLead ? rest : data.posts).length > 0 && (
        <div className={s.grid}>
          {(showLead ? rest : data.posts).map((p) => (
            <Link key={p.slug} to={`/blog/${p.slug}`} className={s.card}>
              {p.coverUrl ? <img className={s.cardImg} src={p.coverUrl} alt={p.coverAlt} loading="lazy" /> : <span className={s.cardStripe} aria-hidden="true"><i /><i /><i /><i /></span>}
              <span className={s.cardWords}>
                <span className={`${s.meta} caps`}>{formatDate(p.publishedAt)} · {p.readMinutes} min</span>
                <span className={s.cardTitle}>{p.title}</span>
                {p.summary && <span className={s.cardText}>{p.summary}</span>}
              </span>
            </Link>
          ))}
        </div>
      )}

      {data && data.pages > 1 && (
        <nav className={s.pager} aria-label="Pages">
          {page > 1 && <button type="button" className={`${ui.button} ${ui.secondary}`} onClick={() => setParams({ ...(tag && { tag }), page: String(page - 1) })}>Newer posts</button>}
          <span>Page {page} of {data.pages}</span>
          {page < data.pages && <button type="button" className={`${ui.button} ${ui.secondary}`} onClick={() => setParams({ ...(tag && { tag }), page: String(page + 1) })}>Older posts</button>}
        </nav>
      )}
    </div>
  )
}
