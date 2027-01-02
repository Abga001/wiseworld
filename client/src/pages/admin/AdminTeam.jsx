// Admin team: register a new admin and see who has access. Only admins can reach this page.
import { useEffect, useState } from 'react'
import { api } from '../../api'
import AdminShell from './AdminShell'
import s from './Admin.module.css'
import ui from '../../styles/ui.module.css'

const BLANK = { firstName: '', surname: '', email: '', password: '' }
const CHARS = 'abcdefghjkmnpqrstuvwxyz23456789' // no look-alikes (i, l, o, 0, 1)

/** 16 random characters in groups of four, e.g. "k7pm-x2qa-vd9r-3nfe": strong, and easy to read out. */
function makePassword() {
  const n = new Uint32Array(16)
  crypto.getRandomValues(n)
  return [...n].map((v) => CHARS[v % CHARS.length]).join('').match(/.{4}/g).join('-')
}

const date = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '')

export default function AdminTeam() {
  const [admins, setAdmins] = useState(null)
  const [me, setMe] = useState('')
  const [form, setForm] = useState(BLANK)
  const [show, setShow] = useState(false)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(null)
  const [busy, setBusy] = useState(false)
  const [removing, setRemoving] = useState('')
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const fieldError = (name) => (error?.field === name ? error.message : null)

  const load = () => api('/admin/admins').then((r) => { setAdmins(r.admins); setMe(r.me) }).catch(setError)
  useEffect(() => { load() }, [])

  async function register(e) {
    e.preventDefault()
    setDone(null)
    setError(null)
    if (!form.firstName.trim()) return setError({ field: 'firstName', message: 'Enter their first name.' })
    if (!form.surname.trim()) return setError({ field: 'surname', message: 'Enter their surname.' })
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return setError({ field: 'email', message: 'Enter a valid email address.' })
    if (form.password.length < 10) return setError({ field: 'password', message: 'Use at least 10 characters for an admin password.' })
    setBusy(true)
    try {
      const r = await api('/admin/admins', { method: 'POST', body: form })
      setDone({ ...r, password: r.created ? form.password : '' })
      setForm(BLANK)
      setShow(false)
      load()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  async function remove(a) {
    setError(null)
    try {
      await api(`/admin/admins/${a.id}`, { method: 'DELETE' })
      setRemoving('')
      setDone({ removed: `${a.firstName} ${a.surname}` })
      load()
    } catch (err) {
      setError(err)
    }
  }

  return (
    <AdminShell title="Admins">
      <div className={s.twoCol}>
        <form className={s.form} onSubmit={register} noValidate>
          <h2 className={s.sectionTitle}>Register an admin</h2>
          <p className={s.note}>
            Admins can post listings, write blog posts, edit the calendar and register other admins. Only add people you trust.
          </p>

          {done?.admin && (
            <div className={`${ui.alert} ${ui.alertSuccess}`} role="status">
              {done.created ? (
                <>
                  <strong>{done.admin.firstName} {done.admin.surname}</strong> is now an admin. Send them these details, ideally by phone or in person rather than by email:
                  <br />Log in at <strong>wiseworld.uk/login</strong> with <strong>{done.admin.email}</strong>
                  <br />Password: <strong>{done.password}</strong>
                  <br />Ask them to change it straight away in Dashboard → Account. This password won&apos;t be shown again.
                </>
              ) : (
                <>
                  <strong>{done.admin.email}</strong> already had an account, so it has been made an admin. They log in with their own password.
                </>
              )}
            </div>
          )}
          {done?.removed && (
            <div className={`${ui.alert} ${ui.alertSuccess}`} role="status">
              {done.removed} is no longer an admin and has been logged out.
            </div>
          )}
          {error && !error.field && (
            <div className={`${ui.alert} ${ui.alertError}`} role="alert">{error.message}</div>
          )}

          <div className={s.grid2}>
            <label className={ui.field}>
              <span className={ui.label}>First name</span>
              <input className={`${ui.input} ${fieldError('firstName') ? ui.inputError : ''}`} value={form.firstName} onChange={set('firstName')} autoComplete="off" required maxLength={60} aria-invalid={!!fieldError('firstName')} />
              {fieldError('firstName') && <span className={ui.error}>{fieldError('firstName')}</span>}
            </label>
            <label className={ui.field}>
              <span className={ui.label}>Surname</span>
              <input className={`${ui.input} ${fieldError('surname') ? ui.inputError : ''}`} value={form.surname} onChange={set('surname')} autoComplete="off" required maxLength={60} aria-invalid={!!fieldError('surname')} />
              {fieldError('surname') && <span className={ui.error}>{fieldError('surname')}</span>}
            </label>
          </div>
          <label className={ui.field}>
            <span className={ui.label}>Email</span>
            <span className={ui.hint}>If they already have a WiseWorld account, it becomes an admin and keeps its password.</span>
            <input className={`${ui.input} ${fieldError('email') ? ui.inputError : ''}`} type="email" value={form.email} onChange={set('email')} autoComplete="off" required aria-invalid={!!fieldError('email')} />
            {fieldError('email') && <span className={ui.error}>{fieldError('email')}</span>}
          </label>
          <div className={ui.field}>
            <label htmlFor="admin-password" className={ui.label}>Starting password</label>
            <span className={ui.hint}>At least 10 characters. They should change it after their first login.</span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input id="admin-password" className={`${ui.input} ${fieldError('password') ? ui.inputError : ''}`} style={{ flex: '1 1 220px' }}
                type={show ? 'text' : 'password'} value={form.password} onChange={set('password')} autoComplete="new-password" required minLength={10} aria-invalid={!!fieldError('password')} />
              <button type="button" className={`${ui.button} ${ui.secondary}`} onClick={() => { setForm((f) => ({ ...f, password: makePassword() })); setShow(true) }}>Make one</button>
              <button type="button" className={`${ui.button} ${ui.secondary}`} onClick={() => setShow((v) => !v)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
            </div>
            {fieldError('password') && <span className={ui.error}>{fieldError('password')}</span>}
          </div>
          <div className={s.formButtons}>
            <button type="submit" className={ui.button} disabled={busy}>{busy ? 'Registering…' : 'Register admin'}</button>
          </div>
        </form>

        <section aria-labelledby="admins-title">
          <h2 id="admins-title" className={s.sectionTitle}>Current admins</h2>
          {!admins ? <p className={s.note}>Loading…</p> : (
            <table className={s.table}>
              <thead><tr><th>Name</th><th>Since</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
              <tbody>
                {admins.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <strong>{a.firstName} {a.surname}</strong>{a.id === me && ' (you)'}
                      <div className={s.small}>{a.email}</div>
                    </td>
                    <td className={s.small}>{date(a.since)}</td>
                    <td>
                      {a.id !== me && (removing === a.id ? (
                        <span className={s.rowButtons}>
                          <button type="button" className={`${ui.button} ${ui.secondary}`} onClick={() => remove(a)}>Yes, remove</button>
                          <button type="button" className={ui.linkButton} onClick={() => setRemoving('')}>Cancel</button>
                        </span>
                      ) : (
                        <button type="button" className={ui.linkButton} onClick={() => setRemoving(a.id)} aria-label={`Remove admin access for ${a.firstName} ${a.surname}`}>Remove</button>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className={s.note}>Removing someone keeps their account but takes away the dashboard, and logs them out.</p>
        </section>
      </div>
    </AdminShell>
  )
}
