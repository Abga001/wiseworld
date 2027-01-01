// The Tools page: free tools for getting and starting a job. No account; data stays on the device.
import { Link } from 'react-router-dom'
import ui from '../styles/ui.module.css'
import { useTitle } from './lib/storage.js'
import s from './Tools.module.css'

const Icon = ({ d }) => (
  <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="square">
    <path d={d} />
  </svg>
)

const TOOLS = [
  {
    to: '/tools/take-home-pay', name: 'Take-home pay calculator', bg: '#1B7F52', ink: '#fff',
    icon: 'M30 10c-3-3-13-3-13 6v18M11 24h16M11 38h26',
    line: 'What will I actually get paid?',
    about: 'Turn a salary or hourly wage into monthly take-home pay, after tax, National Insurance, student loan and pension.',
    cta: 'Work out my pay',
  },
  {
    to: '/tools/application-tracker', name: 'Application tracker', bg: '#2B5FB4', ink: '#fff',
    icon: 'M8 10h8v8H8zM22 14h18M8 26h8v8H8zM22 30h18M10 30l3 3 5-6',
    line: 'Every application, one place.',
    about: 'Keep track of what you have applied for, where you are up to and which deadlines are coming up.',
    cta: 'Start tracking',
  },
  {
    to: '/tools/cv-builder', name: 'CV builder', bg: '#E8553D', ink: '#fff',
    icon: 'M12 6h18l8 8v28H12zM30 6v8h8M18 22h14M18 29h14M18 36h9',
    line: 'A clean CV in minutes.',
    about: 'Fill in each section with tips as you go, pick a layout, then print it or save it as a PDF.',
    cta: 'Build my CV',
  },
  {
    to: '/tools/star-answers', name: 'STAR answer builder', bg: '#F2B705', ink: '#000',
    icon: 'M24 6l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z',
    line: 'Better interview answers.',
    about: 'Turn something you have done into a strong answer: Situation, Task, Action, Result. Practise the questions employers ask.',
    cta: 'Build an answer',
  },
]

export default function Tools() {
  useTitle('Tools · WiseWorld')
  return (
    <div className={s.page}>
      <header className={s.head}>
        <h1 className={s.title}>Tools</h1>
        <p className={s.lead}>Free tools for getting your first job, or your next one. No account needed, and what you type stays on your device.</p>
      </header>
      <ul className={s.grid}>
        {TOOLS.map((t) => (
          <li key={t.to} className={s.card}>
            <Link to={t.to} className={s.cardTop} style={{ background: t.bg, color: t.ink }} aria-label={t.name}>
              <Icon d={t.icon} />
              <span className={s.cardName}>{t.name}</span>
              <span className={s.cardLine}>{t.line}</span>
            </Link>
            <div className={s.cardBody}>
              <p>{t.about}</p>
              <Link to={t.to} className={`${ui.button} ${ui.full}`}>{t.cta}</Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
