import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../../api'
import { TYPE_LABELS, FIELDS } from '../../config'
import { formatDate } from '../../lib/format'
import AdminShell from './AdminShell'
import s from './Admin.module.css'
import ui from '../../styles/ui.module.css'

const SOURCE_LABELS = { nhs: 'NHS Jobs', reed: 'Reed', adzuna: 'Adzuna', wiseworld: 'Posted by you', employer: 'Employer' }
const STATUS_LABELS = { live: 'Live', closed: 'Closed', removed: 'Hidden' }
const FIELD_LABELS = Object.fromEntries(FIELDS.map((f) => [f.value, f.label]))

export default function AdminListings() {
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState('')
  const [busyId, setBusyId] = useState(null)

  const filters = {
    q: params.get('q') || '',
    status: params.get('status') || 'live',
    source: params.get('source') || '',
    type: params.get('type') || '',
    edited: params.get('edited') || '',
    page: Number(params.get('page') || 1),
  }
  const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v !== '' && v !== null)).toString()

  useEffect(() => {
    let cancelled = false
    setError(null)
    api(`/admin/opportunities?${query}`)
      .then((res) => !cancelled && setData(res))
      .catch((err) => !cancelled && setError(err))
    return () => {
      cancelled = true
    }
  }, [query])

  function setFilter(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next)
  }

  async function change(o, body, done) {
    setBusyId(o.id)
    setMessage('')
    try {
      const res = await api(`/admin/opportunities/${o.id}`, { method: 'PATCH', body })
      setData((d) => ({ ...d, opportunities: d.opportunities.map((x) => (x.id === o.id ? res.opportunity : x)) }))
      setMessage(done)
    } catch (err) {
      setError(err)
    } finally {
      setBusyId(null)
    }
  }

  async function remove(o) {
    if (!window.confirm(`Delete "${o.title}" for good?`)) return
    setBusyId(o.id)
    try {
      await api(`/admin/opportunities/${o.id}`, { method: 'DELETE' })
      setData((d) => ({ ...d, total: d.total - 1, opportunities: d.opportunities.filter((x) => x.id !== o.id) }))
      setMessage(`Deleted "${o.title}".`)
    } catch (err) {
      setError(err)
    } finally {
      setBusyId(null)
    }
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1

  return (
    <AdminShell
      title="Listings"
      actions={
        <Link to="/admin/listings/new" className={ui.button}>
          Post a listing
        </Link>
      }
    >
      <form
        className={s.filters}
        onSubmit={(e) => {
          e.preventDefault()
          setFilter('q', q.trim())
        }}
      >
        <label className={ui.field}>
          <span className={ui.label}>Search title, employer or place</span>
          <input className={ui.input} type="search" value={q} onChange={(e) => setQ(e.target.value)} onBlur={() => setFilter('q', q.trim())} placeholder="e.g. director, Leeds, NHS" />
        </label>
        <label className={ui.field}>
          <span className={ui.label}>Status</span>
          <select className={ui.input} value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
            <option value="live">Live</option>
            <option value="removed">Hidden</option>
            <option value="closed">Closed</option>
            <option value="all">All</option>
          </select>
        </label>
        <label className={ui.field}>
          <span className={ui.label}>Source</span>
          <select className={ui.input} value={filters.source} onChange={(e) => setFilter('source', e.target.value)}>
            <option value="">All sources</option>
            {Object.entries(SOURCE_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className={ui.field}>
          <span className={ui.label}>Type</span>
          <select className={ui.input} value={filters.type} onChange={(e) => setFilter('type', e.target.value)}>
            <option value="">All types</option>
            {Object.entries(TYPE_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
      </form>
      <label className={s.check}>
        <input type="checkbox" checked={filters.edited === '1'} onChange={(e) => setFilter('edited', e.target.checked ? '1' : '')} />
        Only listings I've edited or hidden
      </label>

      {error && (
        <div className={`${ui.alert} ${ui.alertError}`} role="alert">
          {error.message}
        </div>
      )}
      {message && (
        <div className={`${ui.alert} ${ui.alertSuccess}`} role="status">
          {message}
        </div>
      )}
      {!data && !error && <p role="status">Loading…</p>}
      {data && (
        <>
          <p className={s.meta}>
            {data.total.toLocaleString()} listing{data.total === 1 ? '' : 's'}
          </p>
          {data.opportunities.length === 0 && <p className={s.empty}>No listings match these filters.</p>}
          {data.opportunities.map((o) => {
            const own = o.source?.name === 'wiseworld'
            const busy = busyId === o.id
            return (
              <article key={o.id} className={s.row}>
                <div>
                  <Link to={`/admin/listings/${o.id}`} className={s.rowTitle}>
                    {o.title}
                  </Link>
                  <div className={s.meta}>
                    {o.employerName && <span>{o.employerName}</span>}
                    {o.location?.display && <span>{o.location.display}</span>}
                    <span>{TYPE_LABELS[o.type]}</span>
                    {o.field && <span>{FIELD_LABELS[o.field]}</span>}
                    {o.closingDate && <span>Closes {formatDate(o.closingDate)}</span>}
                    <span>{o.viewCount} views</span>
                  </div>
                  <div className={s.badges}>
                    <span className={`${s.badge} ${o.status === 'removed' ? s.badgeRemoved : o.status === 'live' ? s.badgeDark : ''}`}>{STATUS_LABELS[o.status]}</span>
                    <span className={s.badge}>{SOURCE_LABELS[o.source?.name] || o.source?.name}</span>
                    {o.adminLocked && !own && <span className={s.badge}>Edited by you</span>}
                  </div>
                </div>
                <div className={s.rowButtons}>
                  <Link to={`/admin/listings/${o.id}`} className={`${ui.button} ${ui.secondary} ${s.small}`}>
                    Edit
                  </Link>
                  {o.status === 'live' && (
                    <a href={`/o/${o.slug}`} target="_blank" rel="noreferrer" className={`${ui.button} ${ui.secondary} ${s.small}`}>
                      View
                    </a>
                  )}
                  {o.status === 'removed' ? (
                    <button type="button" className={`${ui.button} ${ui.secondary} ${s.small}`} disabled={busy} onClick={() => change(o, { status: 'live' }, `"${o.title}" is live again.`)}>
                      Show
                    </button>
                  ) : (
                    <button type="button" className={`${ui.button} ${ui.secondary} ${s.small}`} disabled={busy} onClick={() => change(o, { status: 'removed' }, `"${o.title}" is hidden from the site.`)}>
                      Hide
                    </button>
                  )}
                  {own && (
                    <button type="button" className={`${ui.button} ${ui.secondary} ${s.small}`} disabled={busy} onClick={() => remove(o)}>
                      Delete
                    </button>
                  )}
                </div>
              </article>
            )
          })}
          {pages > 1 && (
            <div className={s.pager}>
              <button type="button" className={`${ui.button} ${ui.secondary} ${s.small}`} disabled={filters.page <= 1} onClick={() => setFilter('page', String(filters.page - 1))}>
                Previous
              </button>
              <span>
                Page {filters.page} of {pages}
              </span>
              <button type="button" className={`${ui.button} ${ui.secondary} ${s.small}`} disabled={filters.page >= pages} onClick={() => setFilter('page', String(filters.page + 1))}>
                Next
              </button>
            </div>
          )}
        </>
      )}
    </AdminShell>
  )
}
