// The games page: every WiseWorld game in one place.
import { Link } from 'react-router-dom'
import ui from '../styles/ui.module.css'
import s from './Play.module.css'

const GAMES = [
  {
    to: '/play/daily-shift', name: 'Daily Shift', bg: '#F2B705', ink: '#000',
    line: 'Ten tiny job games, a new mix every day.',
    about: 'Trim a CV, spot the typo, dodge a scam advert and survive the boss interview. Keep your streak going.',
  },
  {
    to: '/play/paper-plane', name: 'Paper Plane', bg: '#2B5FB4', ink: '#fff',
    line: 'Your CV is a paper plane. Tap to keep it flying.',
    about: 'Pick your field, collect skills and get from Sent to Offer. Then dare a friend to beat your score.',
  },
  {
    to: '/play/ghosted', name: 'Ghosted', bg: '#241a52', ink: '#fff', isNew: true,
    line: 'They never replied. Punch back.',
    about: 'Race through a haunted office at night, punch the ghosts who left you on read and beat the giant auto-replies.',
  },
  {
    to: '/play/squad-up', name: 'Squad Up', bg: '#1B7F52', ink: '#fff', isNew: true,
    line: 'Build your crew. Beat the interviewer.',
    about: 'Pick the gates that grow your crew, throw CVs at the ghosts and take on five giant interviewers.',
  },
  {
    to: '/play/grand-job-auto', name: 'Grand Job Auto', bg: '#E8553D', ink: '#000', isNew: true,
    line: 'One city. One stack of CVs. Every door is a way in.',
    about: 'Ride round town, hand in your CV, answer the call-back, dress for it and land the job before 5:30pm.',
  },
]

export default function Play() {
  return (
    <div className={s.page}>
      <header className={s.head}>
        <h1 className={s.title}>Play</h1>
        <p className={s.lead}>Quick games about getting your first job. Free, no account, and your scores stay on your phone.</p>
      </header>
      <ul className={s.grid}>
        {GAMES.map((g) => (
          <li key={g.to} className={s.card}>
            <Link to={g.to} className={s.art} style={{ background: g.bg, color: g.ink }} aria-label={`Play ${g.name}`}>
              {g.isNew && <span className={s.new}>NEW</span>}
              <span className={s.name}>{g.name}</span>
              <span className={s.line}>{g.line}</span>
            </Link>
            <div className={s.body}>
              <p>{g.about}</p>
              <Link to={g.to} className={`${ui.button} ${ui.full}`}>Play {g.name}</Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
