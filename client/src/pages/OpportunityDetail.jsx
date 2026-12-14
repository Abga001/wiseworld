import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../context/AuthContext'
import { FIELDS, TYPE_LABELS } from '../config'
import { closingLabel, daysUntil, formatDate, formatSalary } from '../lib/format'
import SourceLabel from '../components/SourceLabel'
import s from './OpportunityDetail.module.css'
import ui from '../styles/ui.module.css'

function Fact({ label, value }) {
  if (!value) return null
  return (
    <div className={s.fact}>
      <dt className="caps">{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

export default function OpportunityDetail() {
  const { slug } = useParams()
  const { user } = useAuth()
  const [item, setItem] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let live = true
    setItem(null)
    setError(null)
    api(`/opportunities/${encodeURIComponent(slug)}`)
      .then(({ opportunity }) => {
        if (!live) return
        setItem(opportunity)
        document.title = `${opportunity.title} · WiseWorld`
      })
      .catch((err) => live && setError(err))
    return () => {
      live = false
      document.title = 'WiseWorld'
    }
  }, [slug])

  if (error) {
    return (
      <section className={s.page}>
        <h1 className={s.title}>{error.status === 404 ? 'Role not found' : 'Something went wrong'}</h1>
        <p className={s.lead}>{error.message}</p>
        <Link to="/opportunities" className={`${ui.button} ${ui.secondary}`}>
          Back to opportunities
        </Link>
      </section>
    )
  }

  if (!item) {
    return (
      <section className={s.page}>
        <p role="status" className={s.lead}>
          Loading…
        </p>
      </section>
    )
  }

  const closed = item.status === 'closed' || (daysUntil(item.closingDate) ?? 1) < 0
  const fieldLabel = FIELDS.find((f) => f.value === item.field)?.label
  const APPLY_LABELS = { nhs: 'Apply on NHS Jobs', reed: 'Apply on Reed', adzuna: 'View and apply' }
  const applyLabel = APPLY_LABELS[item.source?.name] || 'Apply'

  return (
    <article className={s.page}>
      <Link to="/opportunities" className={`${s.back} caps`}>
        ← All opportunities
      </Link>

      <div className={s.layout}>
        <div className={s.main}>
          <p className={`${s.kicker} caps`}>
            {[TYPE_LABELS[item.type], fieldLabel].filter(Boolean).join(' · ')}
          </p>
          <h1 className={s.title}>{item.title}</h1>
          {item.employerName && <p className={s.employer}>{item.employerName}</p>}

          <div className={`${s.tags} caps`}>
            {item.visaSponsorship === true && <span className={`${s.tag} ${s.blue}`}>Visa sponsorship mentioned</span>}
            {item.workMode && <span className={s.tag}>{item.workMode === 'remote' ? 'Remote' : 'Hybrid'}</span>}
            {item.entryLevel && <span className={s.tag}>Entry level</span>}
            {!closed && item.closingDate && daysUntil(item.closingDate) <= 14 && (
              <span className={`${s.tag} ${s.orange}`}>{closingLabel(item.closingDate)}</span>
            )}
          </div>

          {closed && (
            <p className={`${ui.alert} ${ui.alertError}`} role="status">
              This role has closed. <Link to="/opportunities">See live roles</Link>
            </p>
          )}

          {item.summary && (
            <section className={s.summary} aria-labelledby="about-role">
              <h2 id="about-role" className={s.sectionTitle}>
                About the role
              </h2>
              <p className={s.summaryText}>{item.summary}</p>
              <p className={s.small}>This is a short summary. The full advert is on the original site.</p>
            </section>
          )}

          {item.visaSponsorship === true && (
            <p className={s.visaNote}>
              The advert mentions visa sponsorship. Always confirm with the employer that this role can be sponsored before you apply.
            </p>
          )}
          {item.visaSponsorship === false && (
            <p className={s.visaNote}>The advert says visa sponsorship isn't available for this role.</p>
          )}
        </div>

        <aside className={s.side}>
          <dl className={s.facts}>
            <Fact label="Location" value={item.location?.display || item.location?.postcode} />
            <Fact label="Salary" value={formatSalary(item.salary)} />
            <Fact label="Contract" value={item.contractType} />
            <Fact label="Hours" value={item.hours} />
            <Fact label="Posted" value={formatDate(item.postedAt)} />
            <Fact label="Closing date" value={formatDate(item.closingDate)} />
          </dl>

          {!closed && (
            <a href={item.applyUrl} target="_blank" rel="noopener noreferrer" className={`${ui.button} ${ui.signal} ${ui.full}`}>
              {applyLabel} ↗
            </a>
          )}
          {!user && (
            <Link to="/join" className={`${ui.button} ${ui.secondary} ${ui.full}`}>
              Join to save this role
            </Link>
          )}
          <p className={s.small}>You'll apply on the original site. Never pay to apply for a job.</p>
          <SourceLabel source={item.source} />
        </aside>
      </div>
    </article>
  )
}
