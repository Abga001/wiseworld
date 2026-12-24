import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../context/AuthContext'
import { FIELDS } from '../config'
import { CALENDAR_TYPES, TYPE_SINGLE, formatEventDate } from '../lib/calendar'
import s from './AdminCalendar.module.css'
import ui from '../styles/ui.module.css'

const BLANK = {
  key: '',
  title: '',
  organisation: '',
  type: 'internship',
  fields: [],
  summary: '',
  opensOn: '',
  closesOn: '',
  closesTime: '',
  startsLabel: '',
  url: '',
  rolling: false,
  expected: false,
  status: 'published',
  keyDates: [],
}

const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)

function toForm(entry) {
  const form = { ...BLANK }
  Object.keys(BLANK).forEach((k) => {
    if (entry[k] !== null && entry[k] !== undefined) form[k] = entry[k]
  })
  return form
}

export default function AdminCalendar() {
  const { user } = useAuth()
  const [entries, setEntries] = useState([])
  const [form, setForm] = useState(BLANK)
  const [editingId, setEditingId] = useState(null)
  const [keyTouched, setKeyTouched] = useState(false)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function load() {
    try {
      const res = await api('/calendar/admin/entries')
      setEntries(res.entries)
    } catch (err) {
      setError(err)
    }
  }

  useEffect(() => {
    if (user?.role === 'admin') load()
  }, [user])

  if (user?.role !== 'admin') {
    return (
      <div className={s.page}>
        <h1 className={s.title}>Admins only</h1>
        <p>
          This page is for the people who keep the calendar up to date. To make an account an admin, run <code>npm run make-admin -- you@example.com</code> in the
          server folder.
        </p>
        <Link to="/calendar">Go to the calendar</Link>
      </div>
    )
  }

  function set(name, value) {
    setForm((f) => {
      const next = { ...f, [name]: value }
      if ((name === 'title' || name === 'organisation') && !editingId && !keyTouched) {
        next.key = slugify(`${next.organisation} ${next.title}`)
      }
      return next
    })
  }

  function toggleField(value) {
    setForm((f) => ({ ...f, fields: f.fields.includes(value) ? f.fields.filter((x) => x !== value) : [...f.fields, value] }))
  }

  function startEdit(entry) {
    setEditingId(entry.id)
    setForm(toForm(entry))
    setError(null)
    setMessage('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function reset() {
    setEditingId(null)
    setForm(BLANK)
    setKeyTouched(false)
    setError(null)
  }

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setMessage('')
    try {
      const body = { ...form }
      if (!body.startsLabel) delete body.startsLabel
      const res = editingId
        ? await api(`/calendar/admin/entries/${editingId}`, { method: 'PUT', body })
        : await api('/calendar/admin/entries', { method: 'POST', body })
      setMessage(`Saved “${res.entry.title}”.`)
      reset()
      load()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  async function remove(entry) {
    if (!window.confirm(`Delete “${entry.title}”? This can't be undone.`)) return
    try {
      await api(`/calendar/admin/entries/${entry.id}`, { method: 'DELETE' })
      if (editingId === entry.id) reset()
      load()
    } catch (err) {
      setError(err)
    }
  }

  const fieldError = (name) => (error?.field === name ? error.message : null)

  return (
    <div className={s.page}>
      <header className={s.head}>
        <h1 className={s.title}>Calendar admin</h1>
        <span style={{ display: 'flex', gap: 20 }}>
          <Link to="/admin" className="caps">
            ← Dashboard
          </Link>
          <Link to="/calendar" className="caps">
            View calendar →
          </Link>
        </span>
      </header>

      <form className={s.form} onSubmit={save} noValidate>
        <h2 className={s.formTitle}>{editingId ? 'Edit date' : 'Add a programme'}</h2>

        {error && !error.field && (
          <div className={`${ui.alert} ${ui.alertError}`} role="alert">
            {error.message}
          </div>
        )}
        {message && (
          <div className={`${ui.alert} ${ui.alertSuccess}`} role="status">
            {message}
          </div>
        )}

        <div className={s.twoCol}>
          <label className={ui.field}>
            <span className={ui.label}>Programme title</span>
            <input className={ui.input} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Software Engineering Internship 2027" required />
          </label>
          <label className={ui.field}>
            <span className={ui.label}>Organisation</span>
            <input className={ui.input} value={form.organisation} onChange={(e) => set('organisation', e.target.value)} placeholder="Acme" required />
          </label>
        </div>

        <div className={s.twoCol}>
          <label className={ui.field}>
            <span className={ui.label}>Type</span>
            <select className={ui.input} value={form.type} onChange={(e) => set('type', e.target.value)}>
              {CALENDAR_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.single}
                </option>
              ))}
            </select>
          </label>
          <label className={ui.field}>
            <span className={ui.label}>Official link</span>
            <input className={`${ui.input} ${fieldError('url') ? ui.inputError : ''}`} type="url" value={form.url} onChange={(e) => set('url', e.target.value)} placeholder="https://" required />
            {fieldError('url') && <span className={ui.error}>{fieldError('url')}</span>}
          </label>
        </div>

        <fieldset className={s.fieldset}>
          <legend className={ui.label}>Fields</legend>
          <div className={s.checks}>
            {FIELDS.map((f) => (
              <label key={f.value} className={s.check}>
                <input type="checkbox" checked={form.fields.includes(f.value)} onChange={() => toggleField(f.value)} /> {f.label}
              </label>
            ))}
          </div>
        </fieldset>

        <label className={ui.field}>
          <span className={ui.label}>Short summary</span>
          <span className={ui.hint}>Who it's for, what it pays, anything unusual. Up to 600 characters.</span>
          <textarea className={`${ui.input} ${s.textarea}`} value={form.summary} onChange={(e) => set('summary', e.target.value)} maxLength={600} rows={3} />
        </label>

        <div className={s.dates}>
          <label className={ui.field}>
            <span className={ui.label}>Opens</span>
            <span className={ui.hint}>2027-01-05, or 2027-01 if only the month is known</span>
            <input className={ui.input} value={form.opensOn} onChange={(e) => set('opensOn', e.target.value.trim())} placeholder="YYYY-MM-DD" />
          </label>
          <label className={ui.field}>
            <span className={ui.label}>Closes</span>
            <span className={ui.hint}>Same format</span>
            <input
              className={`${ui.input} ${fieldError('closesOn') ? ui.inputError : ''}`}
              value={form.closesOn}
              onChange={(e) => set('closesOn', e.target.value.trim())}
              placeholder="YYYY-MM-DD"
            />
            {fieldError('closesOn') && <span className={ui.error}>{fieldError('closesOn')}</span>}
          </label>
          <label className={ui.field}>
            <span className={ui.label}>Closing time</span>
            <span className={ui.hint}>UK time, optional</span>
            <input className={ui.input} value={form.closesTime} onChange={(e) => set('closesTime', e.target.value.trim())} placeholder="12:00" />
          </label>
          <label className={ui.field}>
            <span className={ui.label}>Starts</span>
            <span className={ui.hint}>Optional</span>
            <input className={ui.input} value={form.startsLabel} onChange={(e) => set('startsLabel', e.target.value)} placeholder="September 2027" />
          </label>
        </div>

        <div className={s.checks}>
          <label className={s.check}>
            <input type="checkbox" checked={form.rolling} onChange={(e) => set('rolling', e.target.checked)} /> Rolling: may close early
          </label>
          <label className={s.check}>
            <input type="checkbox" checked={form.expected} onChange={(e) => set('expected', e.target.checked)} /> Expected: dates estimated from last year
          </label>
          <label className={s.check}>
            <input type="checkbox" checked={form.status === 'draft'} onChange={(e) => set('status', e.target.checked ? 'draft' : 'published')} /> Draft: hide from the
            public
          </label>
        </div>

        {form.keyDates.length > 0 && (
          <p className={ui.hint}>Extra key dates kept with this entry: {form.keyDates.map((k) => `${k.label} (${k.on})`).join('; ')}</p>
        )}

        <details className={s.advanced}>
          <summary>Advanced: entry ID</summary>
          <label className={ui.field}>
            <span className={ui.hint}>Used in calendar file links. Made from the title; change it only if two entries clash.</span>
            <input
              className={`${ui.input} ${fieldError('key') ? ui.inputError : ''}`}
              value={form.key}
              onChange={(e) => {
                setKeyTouched(true)
                set('key', e.target.value)
              }}
              disabled={Boolean(editingId)}
            />
            {fieldError('key') && <span className={ui.error}>{fieldError('key')}</span>}
          </label>
        </details>

        <div className={s.formButtons}>
          <button type="submit" className={ui.button} disabled={busy}>
            {busy ? 'Saving…' : editingId ? 'Save changes' : 'Add to calendar'}
          </button>
          {editingId && (
            <button type="button" className={`${ui.button} ${ui.secondary}`} onClick={reset}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <h2 className={s.listTitle}>All entries ({entries.length})</h2>
      <ul className={s.entries}>
        {entries.map((e) => (
          <li key={e.id} className={s.entry}>
            <div>
              <p className={`${s.entryMeta} caps`}>
                {TYPE_SINGLE[e.type]}
                {e.status === 'draft' && ' · Draft'}
                {e.expected && ' · Expected'}
                {e.rolling && ' · Rolling'}
              </p>
              <p className={s.entryTitle}>
                {e.title} <span className={s.org}>· {e.organisation}</span>
              </p>
              <p className={s.entryDates}>
                {e.opensOn && `Opens ${formatEventDate(e.opensOn)}`}
                {e.opensOn && e.closesOn && ' · '}
                {e.closesOn && `Closes ${formatEventDate(e.closesOn)}${e.closesTime ? ` ${e.closesTime}` : ''}`}
                {e.checkedAt && ` · Checked ${new Date(e.checkedAt).toLocaleDateString('en-GB')}`}
              </p>
            </div>
            <div className={s.entryButtons}>
              <button type="button" className={`${ui.linkButton} caps`} onClick={() => startEdit(e)}>
                Edit
              </button>
              <button type="button" className={`${ui.linkButton} caps`} onClick={() => remove(e)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
