import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../context/AuthContext'
import FormField from '../components/FormField'
import s from './Auth.module.css'
import ui from '../styles/ui.module.css'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const navigate = useNavigate()
  const { setUser } = useAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (password !== confirm) {
      setError({ field: 'confirm', message: "The passwords don't match." })
      return
    }
    setBusy(true)
    setError(null)
    try {
      const { user } = await api('/auth/reset-password', { method: 'POST', body: { token, password } })
      setUser(user)
      navigate(user.role === 'admin' ? '/admin' : '/', { replace: true })
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  if (!token) {
    return (
      <section className={s.card}>
        <h1 className={s.title}>That link didn't work</h1>
        <p className={s.lead}>This link is missing its code. Use the link from your email, or ask for a new one.</p>
        <Link to="/forgot-password" className={ui.button}>
          Get a new link
        </Link>
      </section>
    )
  }

  return (
    <section className={s.card} aria-labelledby="reset-title">
      <h1 id="reset-title" className={s.title}>
        Choose a new password
      </h1>
      {error && !['password', 'confirm'].includes(error.field) && (
        <p className={`${ui.alert} ${ui.alertError}`} role="alert">
          {error.message} {error.code === 'TOKEN_INVALID' && <Link to="/forgot-password">Get a new link</Link>}
        </p>
      )}
      <form className={s.form} onSubmit={handleSubmit} noValidate>
        <FormField
          label="New password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters. You'll be logged out everywhere else."
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={error?.field === 'password' ? error.message : undefined}
          required
        />
        <FormField
          label="Type it again"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={error?.field === 'confirm' ? error.message : undefined}
          required
        />
        <button type="submit" className={`${ui.button} ${ui.full}`} disabled={busy}>
          {busy ? 'Saving…' : 'Save new password'}
        </button>
      </form>
    </section>
  )
}
