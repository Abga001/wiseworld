import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { FIELDS } from '../config'
import FormField from '../components/FormField'
import s from './Auth.module.css'
import ui from '../styles/ui.module.css'

export default function Join() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ firstName: '', surname: '', email: '', password: '', field: '', inviteCode: '' })
  const [error, setError] = useState(null)
  const [showInvite, setShowInvite] = useState(false)
  const [busy, setBusy] = useState(false)

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value })
  const fieldError = (key) => (error?.field === key ? error.message : undefined)

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const body = { ...form }
      if (!body.field) delete body.field
      if (!body.inviteCode) delete body.inviteCode
      await api('/auth/register', { method: 'POST', body })
      navigate('/check-email', { state: { email: form.email } })
    } catch (err) {
      if (err.code === 'INVITE_REQUIRED') setShowInvite(true)
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={s.card} aria-labelledby="join-title">
      <h1 id="join-title" className={s.title}>
        Join WiseWorld
      </h1>
      <p className={s.lead}>Free for students and graduates. Find opportunities and get help from people who've been there.</p>

      {error && !error.field && <p className={`${ui.alert} ${ui.alertError}`} role="alert">{error.message}</p>}

      <form className={s.form} onSubmit={handleSubmit} noValidate>
        <div className={s.row}>
          <FormField label="First name" autoComplete="given-name" value={form.firstName} onChange={update('firstName')} error={fieldError('firstName')} required />
          <FormField label="Surname" autoComplete="family-name" value={form.surname} onChange={update('surname')} error={fieldError('surname')} required />
        </div>
        <FormField label="Email" type="email" autoComplete="email" value={form.email} onChange={update('email')} error={fieldError('email')} required />
        <FormField
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters."
          value={form.password}
          onChange={update('password')}
          error={fieldError('password')}
          required
        />
        <FormField label="Your field" as="select" value={form.field} onChange={update('field')} error={fieldError('field')}>
          <option value="">Choose one (optional)</option>
          {FIELDS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </FormField>
        {showInvite ? (
          <FormField label="Invite code" value={form.inviteCode} onChange={update('inviteCode')} hint="We're in a closed beta. Your code is in your invite." />
        ) : (
          <button type="button" className={ui.linkButton} style={{ alignSelf: 'flex-start' }} onClick={() => setShowInvite(true)}>
            I have an invite code
          </button>
        )}
        <button type="submit" className={`${ui.button} ${ui.full}`} disabled={busy}>
          {busy ? 'Creating your account…' : 'Create account'}
        </button>
      </form>
      <p className={s.small}>
        Already a member? <Link to="/login">Log in</Link>
      </p>
    </section>
  )
}
