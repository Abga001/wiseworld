import { Link } from 'react-router-dom'
import { TYPE_LABELS, TYPE_LETTERS } from '../config'
import { closingLabel, daysUntil, formatSalary } from '../lib/format'
import SourceLabel from './SourceLabel'
import s from './OpportunityCard.module.css'

export default function OpportunityCard({ item }) {
  const salary = formatSalary(item.salary)
  const days = daysUntil(item.closingDate)
  const closingSoon = days !== null && days >= 0 && days <= 14

  return (
    <article className={s.card}>
      <Link to={`/o/${item.slug}`} className={s.link}>
        <span className={s.letter} aria-hidden="true">
          {TYPE_LETTERS[item.type] || 'E'}
        </span>
        <span className={s.body}>
          <span className={`${s.type} caps`}>{TYPE_LABELS[item.type] || 'Job'}</span>
          <span className={s.title}>{item.title}</span>
          <span className={s.meta}>{[item.employerName, item.location?.display].filter(Boolean).join(' · ')}</span>
          {salary && <span className={s.salary}>{salary}</span>}
          <span className={`${s.tags} caps`}>
            {item.visaSponsorship === true && <span className={`${s.tag} ${s.blue}`}>Visa sponsorship</span>}
            {item.workMode && <span className={s.tag}>{item.workMode === 'remote' ? 'Remote' : 'Hybrid'}</span>}
            {item.entryLevel && <span className={s.tag}>Entry level</span>}
            {closingSoon && <span className={`${s.tag} ${s.orange}`}>{closingLabel(item.closingDate)}</span>}
          </span>
        </span>
        <span className={s.arrow} aria-hidden="true">
          →
        </span>
      </Link>
      <SourceLabel source={item.source} className={s.source} />
    </article>
  )
}
