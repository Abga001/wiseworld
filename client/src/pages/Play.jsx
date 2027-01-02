// The games page: every WiseWorld game in one place.
// Card pictures are screenshots of each game's start screen (800x800 webp in public/play-thumbs).
// The WiseStation cases (*-case.webp) are still there for the parked games and for adverts.
import { Link } from 'react-router-dom'
import ui from '../styles/ui.module.css'
import s from './Play.module.css'

const GAMES = [
  {
    to: '/play/daily-shift', thumb: '/play-thumbs/daily-shift.webp', name: 'Daily Shift', bg: '#F2B705', ink: '#000',
    line: 'Ten tiny job games, a new mix every day.',
    about: 'Trim a CV, spot the typo, dodge a scam advert and survive the boss interview. Keep your streak going.',
  },
  {
    to: '/play/paper-plane', thumb: '/play-thumbs/paper-plane.webp', name: 'Paper Plane', bg: '#2B5FB4', ink: '#fff',
    line: 'Your CV is a paper plane. Tap to keep it flying.',
    about: 'Pick your field, collect skills and get from Sent to Offer. Then dare a friend to beat your score.',
  },
  {
    to: '/play/match', thumb: '/play-thumbs/its-a-match.webp', name: "It's a Match!", bg: '#2B5FB4', ink: '#fff', isNew: true,
    line: 'Match three. Get ahead.',
    about: "Swap briefcases, CVs and grad caps to build combos. Beat today's 60-second target or play endless Classic.",
  },
  {
    to: '/play/rush-hour', thumb: '/play-thumbs/rush-hour.webp', name: 'Rush Hour Interview', bg: '#1a5c3a', ink: '#fff', isNew: true,
    line: "You're late. Run.",
    about: 'Dodge taxis, jump the cones and slide under scaffolding to reach a hospital shift, a site induction or an interview before the doors close.',
  },
  {
    to: '/play/top-of-the-pile', thumb: '/play-thumbs/top-of-the-pile.webp', name: 'Top of the Pile', bg: '#3a2a1c', ink: '#f6e9c8', isNew: true,
    line: 'Tap to stack the CVs. Don\u2019t let them tear.',
    about: 'One tap drops each CV on the pile. Whatever hangs over gets torn off. Climb from Reception to outer space, then dare a friend.',
  },
  {
    to: '/play/wiseworld', thumb: '/play-thumbs/wiseworld.webp', name: 'WiseWorld', bg: '#2a1b12', ink: '#fff3d8', badge: 'EARLY TEST',
    line: 'A little town to work your way up in.',
    about: 'Wait tables, make deliveries and get hired, then save up for a bike, a scooter and a car. Still being built: things may break and saves may be reset.',
  },
]

// Parked for now: the games still work at their addresses, they are just not listed.
// To bring one back, move its entry up into GAMES (and add it back to public/sitemap.xml).
// eslint-disable-next-line no-unused-vars
const PARKED = [
  {
    to: '/play/ghosted', thumb: '/play-thumbs/ghosted-case.webp', name: 'Ghosted', bg: '#241a52', ink: '#fff', isNew: true,
    line: 'They never replied. Punch back.',
    about: 'Race through a haunted office at night, punch the ghosts who left you on read and beat the giant auto-replies.',
  },
  {
    to: '/play/squad-up', thumb: '/play-thumbs/squad-up-case.webp', name: 'Squad Up', bg: '#1B7F52', ink: '#fff', isNew: true,
    line: 'Build your crew. Beat the interviewer.',
    about: 'Pick the gates that grow your crew, throw CVs at the ghosts and take on five giant interviewers.',
  },
  {
    to: '/play/get-ahead', thumb: '/play-thumbs/get-ahead-case.webp', name: 'Get Ahead!', bg: '#E8553D', ink: '#fff', isNew: true,
    line: 'Race across the desk. Three laps to the top.',
    about: 'Pick a car, hit the boost pads, drift round the pencils and coffee spills, and beat three rivals to the finish line.',
  },
  {
    to: '/play/job-hunters', thumb: '/play-thumbs/job-hunters-case.webp', name: 'Job Hunters', bg: '#8f2a1c', ink: '#fff', isNew: true,
    line: 'Survive four minutes. Skill up. Get hired.',
    about: 'Rejection emails, scam adverts and interview panels swarm in. Your attacks fire on their own, so pick skills and combine them to evolve.',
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
              <span className={s.thumb}>
                <img src={g.thumb} alt={`${g.name} game case`} width="800" height="800" loading="lazy" />
                {(g.badge || g.isNew) && <span className={`${s.new} ${g.badge ? s.test : ''}`}>{g.badge || 'NEW'}</span>}
              </span>
              <span className={s.words}>
                <span className={s.name}>{g.name}</span>
                <span className={s.line}>{g.line}</span>
              </span>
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
