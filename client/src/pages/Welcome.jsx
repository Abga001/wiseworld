import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../context/AuthContext'
import { FIELDS, RIGHT_TO_WORK } from '../config'
import FormField from '../components/FormField'
import s from './Auth.module.css'
import ui from '../styles/ui.module.css'

export default function Welcome() {
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    field: user.field || '',
    specialism: user.specialism || '',
    degree: user.degree || '',
    institution: user.institution || '',
    gradYear: user.gradYear || '',
    city: user.city || '',
    country: user.country || 'United Kingdom',
    rightToWork: user.rightToWork || '',
  })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value })
  const fieldError = (key) => (error?.field === key ? error.message : undefined)

  async function save(skip) {
    setBusy(true)
    setError(null)
    try {
      const body = { completeOnboarding: true }
      if (!skip) {
        Object.entries(form).forEach(([k, v]) => {
          if (v !== '' && v != null) body[k] = k === 'gradYear' ? Number(v) : v
        })
      }
      const { user: me } = await api('/auth/me', { method: 'PATCH', body })
      setUser(me)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={`${s.card} ${s.wide}`} aria-labelledby="welcome-title">
      <h1 id="welcome-title" className={s.title}>
        Welcome, {user.firstName}
      </h1>
      <p className={s.lead}>Tell us a little about you so we can show the right opportunities. You can change this any time.</p>
      {error && !error.field && <p className={`${ui.alert} ${ui.alertError}`} role="alert">{error.message}</p>}

      <form
        className={s.form}
        onSubmit={(e) => {
          e.preventDefault()
          save(false)
        }}
        noValidate
      >
        <fieldset className={s.fieldset}>
          <legend className={s.legend}>Your field</legend>
          <div className={s.choices}>
            {FIELDS.map((f) => (
              <label key={f.value} className={s.choice}>
                <input type="radio" name="field" value={f.value} checked={form.field === f.value} onChange={update('field')} />
                <span>
                  <span className={s.choiceLabel}>{f.label}</span>
                  <span className={s.choiceHint}>{f.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <FormField label="Specialism" placeholder="e.g. Civil engineering, Data science, Pharmacy" value={form.specialism} onChange={update('specialism')} error={fieldError('specialism')} />
        <div className={s.row}>
          <FormField label="Degree" placeholder="e.g. BEng Civil Engineering" value={form.degree} onChange={update('degree')} />
          <FormField label="University" value={form.institution} onChange={update('institution')} />
        </div>
        <div className={s.row}>
          <FormField
            label="Graduation year"
            hint="Still studying? Use your expected year."
            type="number"
            inputMode="numeric"
            min="1950"
            max="2100"
            value={form.gradYear}
            onChange={update('gradYear')}
            error={fieldError('gradYear')}
          />
          <FormField label="City" autoComplete="address-level2" value={form.city} onChange={update('city')} />
        </div>
        <FormField label="Right to work in the UK" as="select" hint="Private. Only used to show you roles with visa sponsorship." value={form.rightToWork} onChange={update('rightToWork')}>
          <option value="">Choose one (optional)</option>
          {RIGHT_TO_WORK.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </FormField>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button type="submit" className={ui.button} disabled={busy}>
            {busy ? 'Saving…' : 'Save and continue'}
          </button>
          <button type="button" className={`${ui.button} ${ui.secondary}`} onClick={() => save(true)} disabled={busy}>
            Skip for now
          </button>
        </div>
      </form>
    </section>
  )
}
