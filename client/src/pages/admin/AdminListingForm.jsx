import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../api'
import { TYPE_LABELS, FIELDS } from '../../config'
import AdminShell from './AdminShell'
import s from './Admin.module.css'
import ui from '../../styles/ui.module.css'

const BLANK = {
  title: '',
  type: 'internship',
  field: 'computing',
  employerName: '',
  location: { display: '', postcode: '' },
  workMode: '',
  applyUrl: '',
  closingDate: '',
  salary: { text: '', min: '', max: '', period: '' },
  contractType: '',
  hours: '',
  summary: '',
  entryLevel: true,
  visaSponsorship: '',
  status: 'live',
}

const SOURCE_LABELS = { nhs: 'NHS Jobs', reed: 'Reed', adzuna: 'Adzuna', wiseworld: 'WiseWorld', employer: 'an employer' }

/** "2027-01-31T22:59:00Z" → "2027-01-31" in UK time, for the date box. */
function toDateInput(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date(value))
}

function toForm(o) {
  return {
    ...BLANK,
    title: o.title || '',
    type: o.type || 'job',
    field: o.field || 'computing',
    employerName: o.employerName || '',
    location: { display: o.location?.display || '', postcode: o.location?.postcode || '' },
    workMode: o.workMode || '',
    applyUrl: (o.applyUrl || '').replace(/^mailto:/, ''),
    closingDate: toDateInput(o.closingDate),
    salary: {
      text: o.salary?.text || '',
      min: o.salary?.min ?? '',
      max: o.salary?.max ?? '',
      period: o.salary?.period || '',
    },
    contractType: o.contractType || '',
    hours: o.hours || '',
    summary: o.summary || '',
    entryLevel: Boolean(o.entryLevel),
    visaSponsorship: o.visaSponsorship === true ? 'yes' : o.visaSponsorship === false ? 'no' : '',
    status: o.status || 'live',
  }
}

function toBody(f) {
  return {
    ...f,
    workMode: f.workMode || null,
    salary: { ...f.salary, period: f.salary.period || null },
    visaSponsorship: f.visaSponsorship === 'yes' ? true : f.visaSponsorship === 'no' ? false : null,
  }
}

export default function AdminListingForm() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const [form, setForm] = useState(BLANK)
  const [listing, setListing] = useState(null)
  const [loading, setLoading] = useState(!isNew)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setMessage('')
    setError(null)
    if (isNew) {
      setForm(BLANK)
      setListing(null)
      setLoading(false)
      return
    }
    setLoading(true)
    api(`/admin/opportunities/${id}`)
      .then((res) => {
        setListing(res.opportunity)
        setForm(toForm(res.opportunity))
      })
      .catch(setError)
      .finally(() => setLoading(false))
  }, [id, isNew])

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))
  const setIn = (group, key, value) => setForm((f) => ({ ...f, [group]: { ...f[group], [key]: value } }))
  const fieldError = (name) => (error?.field === name ? error.message : null)

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setMessage('')
    try {
      if (isNew) {
        const res = await api('/admin/opportunities', { method: 'POST', body: toBody(form) })
        navigate(`/admin/listings/${res.opportunity.id}`, { replace: true })
        setMessage('Posted. It is live on the site now.')
      } else {
        const res = await api(`/admin/opportunities/${id}`, { method: 'PUT', body: toBody(form) })
        setListing(res.opportunity)
        setForm(toForm(res.opportunity))
        setMessage('Saved.')
      }
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  async function handBack() {
    setBusy(true)
    try {
      const res = await api(`/admin/opportunities/${id}`, { method: 'PATCH', body: { adminLocked: false } })
      setListing(res.opportunity)
      setMessage('Handed back. The next import will update this listing from the feed again.')
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!window.confirm(`Delete "${listing.title}" for good?`)) return
    setBusy(true)
    try {
      await api(`/admin/opportunities/${id}`, { method: 'DELETE' })
      navigate('/admin/listings?source=wiseworld', { replace: true })
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }

  const imported = listing && listing.source?.name !== 'wiseworld'

  return (
    <AdminShell
      title={isNew ? 'Post a listing' : 'Edit listing'}
      actions={
        listing?.status === 'live' && (
          <a href={`/o/${listing.slug}`} target="_blank" rel="noreferrer" className="caps">
            View on site ↗
          </a>
        )
      }
    >
      {loading && <p role="status">Loading…</p>}
      {!loading && (
        <form className={s.form} onSubmit={save} noValidate>
          {message && (
            <div className={`${ui.alert} ${ui.alertSuccess}`} role="status">
              {message}
            </div>
          )}
          {error && !error.field && (
            <div className={`${ui.alert} ${ui.alertError}`} role="alert">
              {error.message}
            </div>
          )}
          {error?.field && (
            <div className={`${ui.alert} ${ui.alertError}`} role="alert">
              Please check the highlighted box.
            </div>
          )}

          {imported && (
            <div className={s.note}>
              This listing comes from <strong>{SOURCE_LABELS[listing.source.name] || listing.source.name}</strong>.{' '}
              {listing.adminLocked
                ? 'You have changed it, so imports leave it alone.'
                : 'When you save, your changes are protected from the next import.'}
              {listing.adminLocked && (
                <>
                  {' '}
                  <button type="button" className={ui.linkButton} onClick={handBack} disabled={busy}>
                    Hand it back to the feed
                  </button>{' '}
                  to undo that.
                </>
              )}
            </div>
          )}

          <label className={ui.field}>
            <span className={ui.label}>Title</span>
            <input className={`${ui.input} ${fieldError('title') ? ui.inputError : ''}`} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Summer Lab Internship 2027" required maxLength={200} />
            {fieldError('title') && <span className={ui.error}>{fieldError('title')}</span>}
          </label>

          <div className={s.grid2}>
            <label className={ui.field}>
              <span className={ui.label}>Type</span>
              <select
                className={ui.input}
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value, entryLevel: e.target.value !== 'job' ? true : f.entryLevel }))}
              >
                {Object.entries(TYPE_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Field</span>
              <select className={ui.input} value={form.field} onChange={(e) => set('field', e.target.value)}>
                {FIELDS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className={s.grid2}>
            <label className={ui.field}>
              <span className={ui.label}>Employer</span>
              <input className={ui.input} value={form.employerName} onChange={(e) => set('employerName', e.target.value)} maxLength={200} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Apply link or email</span>
              <input className={`${ui.input} ${fieldError('applyUrl') ? ui.inputError : ''}`} value={form.applyUrl} onChange={(e) => set('applyUrl', e.target.value)} placeholder="https://… or careers@employer.com" required />
              {fieldError('applyUrl') && <span className={ui.error}>{fieldError('applyUrl')}</span>}
            </label>
          </div>

          <div className={s.grid3}>
            <label className={ui.field}>
              <span className={ui.label}>Location</span>
              <input className={ui.input} value={form.location.display} onChange={(e) => setIn('location', 'display', e.target.value)} placeholder="Leeds" />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Postcode</span>
              <input className={ui.input} value={form.location.postcode} onChange={(e) => setIn('location', 'postcode', e.target.value)} maxLength={12} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Where they work</span>
              <select className={ui.input} value={form.workMode} onChange={(e) => set('workMode', e.target.value)}>
                <option value="">Not stated</option>
                <option value="onsite">On site</option>
                <option value="hybrid">Hybrid</option>
                <option value="remote">Remote</option>
              </select>
            </label>
          </div>

          <div className={s.grid3}>
            <label className={ui.field}>
              <span className={ui.label}>Lowest pay (£)</span>
              <input className={`${ui.input} ${fieldError('salary.min') ? ui.inputError : ''}`} inputMode="numeric" value={form.salary.min} onChange={(e) => setIn('salary', 'min', e.target.value)} placeholder="24000" />
              {fieldError('salary.min') && <span className={ui.error}>{fieldError('salary.min')}</span>}
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Highest pay (£)</span>
              <input className={ui.input} inputMode="numeric" value={form.salary.max} onChange={(e) => setIn('salary', 'max', e.target.value)} placeholder="28000" />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Per</span>
              <select className={ui.input} value={form.salary.period} onChange={(e) => setIn('salary', 'period', e.target.value)}>
                <option value="">—</option>
                <option value="year">Year</option>
                <option value="day">Day</option>
                <option value="hour">Hour</option>
              </select>
            </label>
          </div>
          <label className={ui.field}>
            <span className={ui.label}>Pay as advertised</span>
            <span className={ui.hint}>Optional, e.g. "£24,000 plus benefits" or "Unpaid, travel expenses covered".</span>
            <input className={ui.input} value={form.salary.text} onChange={(e) => setIn('salary', 'text', e.target.value)} maxLength={120} />
          </label>

          <div className={s.grid3}>
            <label className={ui.field}>
              <span className={ui.label}>Closing date</span>
              <input className={`${ui.input} ${fieldError('closingDate') ? ui.inputError : ''}`} type="date" value={form.closingDate} onChange={(e) => set('closingDate', e.target.value)} />
              {fieldError('closingDate') && <span className={ui.error}>{fieldError('closingDate')}</span>}
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Contract</span>
              <input className={ui.input} value={form.contractType} onChange={(e) => set('contractType', e.target.value)} placeholder="Permanent, 10 weeks…" maxLength={80} />
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Hours</span>
              <input className={ui.input} value={form.hours} onChange={(e) => set('hours', e.target.value)} placeholder="Full time" maxLength={80} />
            </label>
          </div>

          <label className={ui.field}>
            <span className={ui.label}>Summary</span>
            <span className={ui.hint}>What it is, who it's for, and anything useful to know. Up to 2,000 characters.</span>
            <textarea className={`${ui.input} ${s.textarea}`} value={form.summary} onChange={(e) => set('summary', e.target.value)} maxLength={2000} />
          </label>

          <div className={s.grid2}>
            <label className={ui.field}>
              <span className={ui.label}>Visa sponsorship</span>
              <select className={ui.input} value={form.visaSponsorship} onChange={(e) => set('visaSponsorship', e.target.value)}>
                <option value="">Not mentioned</option>
                <option value="yes">Available</option>
                <option value="no">Not available</option>
              </select>
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Status</span>
              <select className={ui.input} value={form.status} onChange={(e) => set('status', e.target.value)}>
                <option value="live">Live on the site</option>
                <option value="closed">Closed</option>
                <option value="removed">Hidden</option>
              </select>
            </label>
          </div>
          <label className={s.check}>
            <input type="checkbox" checked={form.entryLevel} onChange={(e) => set('entryLevel', e.target.checked)} />
            Entry level (open to new grads)
          </label>

          <div className={s.formButtons}>
            <button type="submit" className={ui.button} disabled={busy}>
              {busy ? 'Saving…' : isNew ? 'Post listing' : 'Save changes'}
            </button>
            <Link to="/admin/listings" className={`${ui.button} ${ui.secondary}`}>
              Back to listings
            </Link>
            {listing && !imported && (
              <button type="button" className={`${ui.button} ${ui.secondary}`} onClick={remove} disabled={busy}>
                Delete
              </button>
            )}
          </div>
        </form>
      )}
    </AdminShell>
  )
}
