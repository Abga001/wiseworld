import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../context/AuthContext'
import FormField from '../components/FormField'
import s from './Auth.module.css'
import ui from '../styles/ui.module.css'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next')
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState(null)
  const [resent, setResent] = useState(false)
  const [busy, setBusy] = useState(false)

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const user = await login(form.email, form.password)
      const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '/'
      navigate(user.onboardedAt ? safeNext : '/welcome', { replace: true })
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  async function resend() {
    await api('/auth/resend-verification', { method: 'POST', body: { email: form.email } }).catch(() => {})
    setResent(true)
  }

  return (
    <section className={s.card} aria-labelledby="login-title">
      <h1 id="login-title" className={s.title}>
        Welcome back
      </h1>

      {error && (
        <div className={`${ui.alert} ${ui.alertError}`} role="alert">
          {error.message}
          {error.code === 'EMAIL_NOT_VERIFIED' && !resent && (
            <>
              {' '}
              <button type="button" className={ui.linkButton} onClick={resend}>
                Send a new link
              </button>
            </>
          )}
        </div>
      )}
      {resent && (
        <p className={`${ui.alert} ${ui.alertSuccess}`} role="status">
          We've sent a new confirmation link. Check your email.
        </p>
      )}

      <form className={s.form} onSubmit={handleSubmit} noValidate>
        <FormField label="Email" type="email" autoComplete="email" value={form.email} onChange={update('email')} required />
        <FormField label="Password" type="password" autoComplete="current-password" value={form.password} onChange={update('password')} required />
        <Link to="/forgot-password" style={{ alignSelf: 'flex-start', fontSize: 15 }}>
          Forgot your password?
        </Link>
        <button type="submit" className={`${ui.button} ${ui.full}`} disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p className={s.small}>
        New here? <Link to="/join">Join free</Link>
      </p>
    </section>
  )
}
