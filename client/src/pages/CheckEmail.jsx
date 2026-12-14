import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../api'
import s from './Auth.module.css'
import ui from '../styles/ui.module.css'

export function MailIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  )
}

export default function CheckEmail() {
  const { state } = useLocation()
  const email = state?.email
  const [sent, setSent] = useState(false)

  async function resend() {
    await api('/auth/resend-verification', { method: 'POST', body: { email } }).catch(() => {})
    setSent(true)
  }

  return (
    <section className={s.card} aria-labelledby="check-title">
      <div className={s.icon}>
        <MailIcon />
      </div>
      <h1 id="check-title" className={s.title}>
        Check your email
      </h1>
      <p className={s.lead}>
        We've sent a confirmation link to {email ? <strong>{email}</strong> : 'your inbox'}. Click it to finish joining. It lasts 24 hours.
      </p>
      <p className={s.lead}>Can't see it? Check your spam or promotions folder.</p>
      {sent && <p className={`${ui.alert} ${ui.alertSuccess}`} role="status">We've sent a new link.</p>}
      {email && !sent && (
        <button type="button" className={`${ui.button} ${ui.secondary}`} onClick={resend}>
          Send the link again
        </button>
      )}
      <p className={s.small}>
        Wrong email? <Link to="/join">Start again</Link>
      </p>
    </section>
  )
}
