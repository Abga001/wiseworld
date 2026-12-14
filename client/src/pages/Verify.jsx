import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../context/AuthContext'
import FormField from '../components/FormField'
import s from './Auth.module.css'
import ui from '../styles/ui.module.css'

export default function Verify() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const navigate = useNavigate()
  const { setUser } = useAuth()
  const [error, setError] = useState(token ? null : 'This link is missing its code. Use the link from your email.')
  const [email, setEmail] = useState('')
  const [resent, setResent] = useState(false)
  const started = useRef(false)

  useEffect(() => {
    if (!token || started.current) return
    started.current = true // avoid double-submitting in React strict mode
    api('/auth/verify-email', { method: 'POST', body: { token } })
      .then(({ user }) => {
        setUser(user)
        navigate(user.onboardedAt ? '/' : '/welcome', { replace: true })
      })
      .catch((err) => setError(err.message))
  }, [token, navigate, setUser])

  async function resend(e) {
    e.preventDefault()
    await api('/auth/resend-verification', { method: 'POST', body: { email } }).catch(() => {})
    setResent(true)
  }

  if (!error) {
    return (
      <section className={s.card}>
        <p role="status" className={s.lead}>
          Confirming your email…
        </p>
      </section>
    )
  }

  return (
    <section className={s.card} aria-labelledby="verify-title">
      <h1 id="verify-title" className={s.title}>
        That link didn't work
      </h1>
      <p className={`${ui.alert} ${ui.alertError}`} role="alert">
        {error}
      </p>
      {resent ? (
        <p className={`${ui.alert} ${ui.alertSuccess}`} role="status">
          If that account needs confirming, a new link is on its way.
        </p>
      ) : (
        <form className={s.form} onSubmit={resend}>
          <FormField label="Your email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <button type="submit" className={ui.button}>
            Send a new link
          </button>
        </form>
      )}
      <p className={s.small}>
        Already confirmed? <Link to="/login">Log in</Link>
      </p>
    </section>
  )
}
