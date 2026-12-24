import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import FormField from '../components/FormField'
import { MailIcon } from './CheckEmail'
import s from './Auth.module.css'
import ui from '../styles/ui.module.css'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await api('/auth/forgot-password', { method: 'POST', body: { email } })
      setSent(true)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  if (sent) {
    return (
      <section className={s.card} aria-labelledby="sent-title">
        <div className={s.icon}>
          <MailIcon />
        </div>
        <h1 id="sent-title" className={s.title}>
          Check your email
        </h1>
        <p className={s.lead}>
          If an account uses <strong>{email}</strong>, we've sent a link to reset your password. It lasts 60 minutes.
        </p>
        <p className={s.small}>
          <Link to="/login">Back to log in</Link>
        </p>
      </section>
    )
  }

  return (
    <section className={s.card} aria-labelledby="forgot-title">
      <h1 id="forgot-title" className={s.title}>
        Reset your password
      </h1>
      <p className={s.lead}>Enter the email you log in with and we'll send you a link to choose a new password.</p>
      <form className={s.form} onSubmit={handleSubmit} noValidate>
        <FormField
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error?.message}
          required
        />
        <button type="submit" className={`${ui.button} ${ui.full}`} disabled={busy}>
          {busy ? 'Sending…' : 'Send reset link'}
        </button>
      </form>
      <p className={s.small}>
        Remembered it? <Link to="/login">Log in</Link>
      </p>
    </section>
  )
}
