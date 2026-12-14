import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { FIELDS, TYPE_LABELS } from '../config'
import OpportunityCard from '../components/OpportunityCard'
import s from './Opportunities.module.css'
import ui from '../styles/ui.module.css'

const FILTER_KEYS = ['q', 'type', 'field', 'location', 'visa', 'remote', 'entry', 'sort']

const TOGGLES = [
  { key: 'visa', label: 'Visa sponsorship' },
  { key: 'remote', label: 'Remote or hybrid' },
  { key: 'entry', label: 'Entry level only' },
]

function readFilters(params) {
  const f = {}
  FILTER_KEYS.forEach((k) => {
    const v = params.get(k)
    if (v) f[k] = v
  })
  return f
}

export default function Opportunities() {
  const [params, setParams] = useSearchParams()
  const filters = readFilters(params)
  const filterKey = FILTER_KEYS.map((k) => filters[k] || '').join('|')

  const [text, setText] = useState({ q: filters.q || '', location: filters.location || '' })
  const [items, setItems] = useState([])
  const [meta, setMeta] = useState({ page: 0, totalPages: 1, total: 0 })
  const [status, setStatus] = useState('loading') // loading | ready | error | more
  const [error, setError] = useState(null)
  const request = useRef(0)

  // Keep the text boxes in step when the URL changes (e.g. the header search).
  useEffect(() => {
    setText({ q: params.get('q') || '', location: params.get('location') || '' })
  }, [params])

  async function load(page, append) {
    const id = ++request.current
    setStatus(append ? 'more' : 'loading')
    setError(null)
    try {
      const query = new URLSearchParams({ ...readFilters(params), page: String(page), limit: '20' })
      const data = await api(`/opportunities?${query}`)
      if (id !== request.current) return
      setItems((prev) => (append ? [...prev, ...data.items] : data.items))
      setMeta({ page: data.page, totalPages: data.totalPages, total: data.total })
      setStatus('ready')
    } catch (err) {
      if (id !== request.current) return
      setError(err)
      setStatus('error')
    }
  }

  useEffect(() => {
    load(1, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey])

  function update(changes) {
    const next = { ...readFilters(params), ...changes }
    Object.keys(next).forEach((k) => {
      if (!next[k]) delete next[k]
    })
    setParams(next)
  }

  function handleSearch(e) {
    e.preventDefault()
    update({ q: text.q.trim(), location: text.location.trim() })
  }

  const activeCount = ['type', 'field', 'visa', 'remote', 'entry', 'location', 'q'].filter((k) => filters[k]).length
  const heading = filters.type ? `${TYPE_LABELS[filters.type]}s` : 'Opportunities'

  return (
    <div className={s.page}>
      <header className={s.head}>
        <h1 className={s.title}>{heading}</h1>
        <p className={`${s.count} caps`} aria-live="polite">
          {status === 'loading' ? 'Searching…' : `${meta.total.toLocaleString('en-GB')} live ${meta.total === 1 ? 'role' : 'roles'}`}
        </p>
      </header>

      <form className={s.filters} onSubmit={handleSearch} role="search" aria-label="Filter opportunities">
        <div className={s.textRow}>
          <label className={s.box}>
            <span className={`${s.boxLabel} caps`}>What</span>
            <input
              className={s.boxInput}
              placeholder="Job title, skill or employer"
              value={text.q}
              onChange={(e) => setText({ ...text, q: e.target.value })}
            />
          </label>
          <label className={s.box}>
            <span className={`${s.boxLabel} caps`}>Where</span>
            <input
              className={s.boxInput}
              placeholder="City, town or postcode"
              value={text.location}
              onChange={(e) => setText({ ...text, location: e.target.value })}
            />
          </label>
          <button type="submit" className={`${ui.button} ${s.searchButton}`}>
            Search
          </button>
        </div>

        <div className={s.selectRow}>
          <label className={s.selectWrap}>
            <span className="visually-hidden">Type</span>
            <select className={`${s.select} caps`} value={filters.type || ''} onChange={(e) => update({ type: e.target.value })}>
              <option value="">All types</option>
              {Object.entries(TYPE_LABELS)
                .filter(([v]) => v !== 'volunteering')
                .map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
            </select>
          </label>
          <label className={s.selectWrap}>
            <span className="visually-hidden">Field</span>
            <select className={`${s.select} caps`} value={filters.field || ''} onChange={(e) => update({ field: e.target.value })}>
              <option value="">All fields</option>
              {FIELDS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          {TOGGLES.map((t) => (
            <label key={t.key} className={`${s.pill} caps ${filters[t.key] ? s.pillOn : ''}`}>
              <input
                type="checkbox"
                className="visually-hidden"
                checked={Boolean(filters[t.key])}
                onChange={(e) => update({ [t.key]: e.target.checked ? '1' : '' })}
              />
              {t.label}
            </label>
          ))}
          <label className={`${s.selectWrap} ${s.sort}`}>
            <span className="visually-hidden">Sort</span>
            <select className={`${s.select} caps`} value={filters.sort || 'newest'} onChange={(e) => update({ sort: e.target.value === 'newest' ? '' : e.target.value })}>
              <option value="newest">Newest first</option>
              <option value="closing">Closing soonest</option>
            </select>
          </label>
          {activeCount > 0 && (
            <button type="button" className={`${ui.linkButton} caps ${s.clear}`} onClick={() => setParams({})}>
              Clear all
            </button>
          )}
        </div>
      </form>

      {status === 'error' && (
        <div className={`${ui.alert} ${ui.alertError}`} role="alert">
          {error?.message || 'Something went wrong.'}{' '}
          <button type="button" className={ui.linkButton} onClick={() => load(1, false)}>
            Try again
          </button>
        </div>
      )}

      {status === 'loading' && (
        <ul className={s.skeletons} aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className={s.skeleton} />
          ))}
        </ul>
      )}

      {status !== 'loading' && status !== 'error' && items.length === 0 && (
        <div className={s.empty}>
          <h2 className={s.emptyTitle}>Nothing yet</h2>
          <p className={s.emptyText}>
            {activeCount > 0
              ? 'No live roles match those filters. Try removing one or searching a wider area.'
              : 'No roles have been imported yet. Run npm run import in the server folder to pull in NHS and tech listings.'}
          </p>
          {activeCount > 0 && (
            <button type="button" className={`${ui.button} ${ui.secondary}`} onClick={() => setParams({})}>
              Clear filters
            </button>
          )}
        </div>
      )}

      {items.length > 0 && status !== 'loading' && (
        <>
          <div className={s.list}>
            {items.map((item) => (
              <OpportunityCard key={item.id} item={item} />
            ))}
          </div>
          {meta.page < meta.totalPages && (
            <button
              type="button"
              className={`${ui.button} ${ui.secondary} ${ui.full} ${s.more}`}
              onClick={() => load(meta.page + 1, true)}
              disabled={status === 'more'}
            >
              {status === 'more' ? 'Loading…' : 'Show more'}
            </button>
          )}
          <p className={s.note}>
            Every role links to the original advert. You always apply on the employer's or job board's own site, and you should never pay to apply.{' '}
            <Link to="/join">Join free</Link> to save roles and track your applications.
          </p>
        </>
      )}
    </div>
  )
}
