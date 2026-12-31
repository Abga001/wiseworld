// Dashboard: every blog post, newest change first.
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../../api'
import { formatDate } from '../../lib/format'
import AdminShell from './AdminShell'
import s from './Admin.module.css'
import ui from '../../styles/ui.module.css'

export default function AdminPosts() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') || 'all'
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    setError(null)
    api(`/admin/posts?status=${status}`).then((r) => !cancelled && setData(r)).catch((e) => !cancelled && setError(e))
    return () => { cancelled = true }
  }, [status])

  return (
    <AdminShell title="Blog" actions={<Link to="/admin/blog/new" className={ui.button}>Write a post</Link>}>
      <div className={s.filters}>
        <label className={ui.field}>
          <span className={ui.label}>Show</span>
          <select className={ui.input} value={status} onChange={(e) => setParams(e.target.value === 'all' ? {} : { status: e.target.value })}>
            <option value="all">All posts</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
          </select>
        </label>
      </div>
      {error && <div className={`${ui.alert} ${ui.alertError}`} role="alert">{error.message}</div>}
      {!data && !error && <p role="status">Loading…</p>}
      {data && data.posts.length === 0 && <p className={s.empty}>No posts yet. <Link to="/admin/blog/new">Write the first one</Link>.</p>}
      {data?.posts.map((p) => (
        <div key={p.id} className={s.row}>
          <div>
            <Link to={`/admin/blog/${p.id}`} className={s.rowTitle}>{p.title}</Link>
            <div className={s.meta}>
              <span>/blog/{p.slug}</span>
              <span>{p.status === 'published' ? `Published ${formatDate(p.publishedAt)}` : `Edited ${formatDate(p.updatedAt)}`}</span>
              <span>{p.readMinutes} min read</span>
            </div>
            <div className={s.badges}>
              <span className={`${s.badge} ${p.status === 'published' ? s.badgeDark : ''}`}>{p.status === 'published' ? 'Published' : 'Draft'}</span>
              {p.tags.map((t) => <span key={t} className={s.badge}>{t}</span>)}
            </div>
          </div>
          <div className={s.rowButtons}>
            <Link to={`/admin/blog/${p.id}`} className={`${ui.button} ${ui.secondary}`}>Edit</Link>
            {p.status === 'published' && <a href={`/blog/${p.slug}`} target="_blank" rel="noreferrer" className={`${ui.button} ${ui.secondary}`}>View ↗</a>}
          </div>
        </div>
      ))}
    </AdminShell>
  )
}
