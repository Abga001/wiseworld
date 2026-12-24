import { useState } from 'react'
import { api } from '../../api'
import { useAuth } from '../../context/AuthContext'
import AdminShell from './AdminShell'
import s from './Admin.module.css'
import ui from '../../styles/ui.module.css'

const BLANK = { currentPassword: '', newPassword: '', confirm: '' }

export default function AdminAccount() {
  const { user } = useAuth()
  const [form, setForm] = useState(BLANK)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const fieldError = (name) => (error?.field === name ? error.message : null)

  async function save(e) {
    e.preventDefault()
    setMessage('')
    if (form.newPassword !== form.confirm) {
      setError({ field: 'confirm', message: "The new passwords don't match." })
      return
    }
    setBusy(true)
    setError(null)
    try {
      await api('/auth/change-password', {
        method: 'POST',
        body: { currentPassword: form.currentPassword, newPassword: form.newPassword },
      })
      setForm(BLANK)
      setMessage('Password changed. Any other devices you were logged in on have been logged out.')
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminShell title="Account">
      <form className={s.form} onSubmit={save} noValidate style={{ maxWidth: 520 }}>
        <p className={s.note}>
          Logged in as <strong>{user?.email}</strong>.
        </p>
        <h2 className={s.sectionTitle}>Change password</h2>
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
        <label className={ui.field}>
          <span className={ui.label}>Current password</span>
          <input className={`${ui.input} ${fieldError('currentPassword') ? ui.inputError : ''}`} type="password" autoComplete="current-password" value={form.currentPassword} onChange={set('currentPassword')} required />
          {fieldError('currentPassword') && <span className={ui.error}>{fieldError('currentPassword')}</span>}
        </label>
        <label className={ui.field}>
          <span className={ui.label}>New password</span>
          <span className={ui.hint}>At least 8 characters. A few random words works well.</span>
          <input className={`${ui.input} ${fieldError('newPassword') ? ui.inputError : ''}`} type="password" autoComplete="new-password" value={form.newPassword} onChange={set('newPassword')} required minLength={8} />
          {fieldError('newPassword') && <span className={ui.error}>{fieldError('newPassword')}</span>}
        </label>
        <label className={ui.field}>
          <span className={ui.label}>New password again</span>
          <input className={`${ui.input} ${fieldError('confirm') ? ui.inputError : ''}`} type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} required />
          {fieldError('confirm') && <span className={ui.error}>{fieldError('confirm')}</span>}
        </label>
        <div className={s.formButtons}>
          <button type="submit" className={ui.button} disabled={busy}>
            {busy ? 'Saving…' : 'Change password'}
          </button>
        </div>
      </form>
    </AdminShell>
  )
}
