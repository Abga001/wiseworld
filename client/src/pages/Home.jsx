import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../context/AuthContext'
import { kindLabel, parseDay } from '../lib/calendar'
import healthcareLarge from '../assets/hero/healthcare.webp'
import healthcareSmall from '../assets/hero/healthcare-640.webp'
import computingLarge from '../assets/hero/computing.webp'
import computingSmall from '../assets/hero/computing-640.webp'
import { guides } from '../content/guides'
import s from './Home.module.css'
import ui from '../styles/ui.module.css'

// Photos behind the W I S E letters. Drop files named w, i, s and e (.webp, .jpg or .png)
// into src/assets/wise/ and they're picked up automatically; a missing one shows grey.
const WISE_PHOTOS = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/wise/*.{webp,jpg,jpeg,png}', { eager: true, import: 'default' })).map(([path, url]) => [
    path.split('/').pop().split('.')[0].toLowerCase(),
    url,
  ])
)

const WISE = [
  { letter: 'W', type: 'work_experience', title: 'Work experience', text: 'Short placements and shadowing. Try a field first.' },
  { letter: 'I', type: 'internship', title: 'Internships', text: 'Paid summer and year-round internships.' },
  { letter: 'S', type: 'scheme', title: 'Schemes', text: 'Graduate schemes and rotations, visa sponsorship marked.' },
  { letter: 'E', type: 'job', title: 'Employment', text: 'Entry-level and first jobs, with notes from people just ahead.' },
]

/** A hero photo that fades in once it has loaded, so it never pops in half-drawn. */
function HeroPhoto({ small, large, className, delay = 0 }) {
  const [loaded, setLoaded] = useState(false)
  // A cached image can finish loading before React attaches onLoad, so check on mount too.
  const ref = (img) => {
    if (img && img.complete && img.naturalWidth > 0 && !loaded) setLoaded(true)
  }
  return (
    <div className={`${s.heroPhoto} ${className}`}>
      <img
        ref={ref}
        src={large}
        srcSet={`${small} 640w, ${large} 1182w`}
        sizes="(max-width: 760px) 50vw, 34vw"
        alt=""
        decoding="async"
        fetchPriority="high"
        onLoad={() => setLoaded(true)}
        className={loaded ? s.photoIn : undefined}
        style={{ transitionDelay: `${delay}ms` }}
      />
    </div>
  )
}

/** The next few dated deadlines, from the calendar. */
function NextDeadlines() {
  const [events, setEvents] = useState(null)

  useEffect(() => {
    let live = true
    api('/calendar')
      .then((res) => {
        if (live) setEvents(res.events.filter((e) => e.precision === 'day' && e.kind !== 'key').slice(0, 4))
      })
      .catch(() => live && setEvents([]))
    return () => {
      live = false
    }
  }, [])

  if (!events || events.length === 0) return null
  return (
    <section className={s.section} aria-labelledby="deadlines-title">
      <div className={s.guidesHead}>
        <h2 id="deadlines-title" className={s.sectionTitle}>
          Coming up
        </h2>
        <Link to="/calendar" className="caps" style={{ fontSize: 14 }}>
          Full calendar
        </Link>
      </div>
      <ul className={s.deadlines}>
        {events.map((e) => {
          const d = parseDay(e.date)
          return (
            <li key={e.id} className={s.deadline}>
              <span className={s.deadlineDate}>
                {d.getUTCDate()} {d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })}
              </span>
              <span className={`${s.deadlineKind} ${e.kind === 'opens' ? s.deadlineOpens : ''} caps`}>{kindLabel(e)}</span>
              <a href={e.entry.url} className={s.deadlineTitle} target="_blank" rel="noopener noreferrer">
                {e.entry.title}
              </a>
              <span className={s.deadlineOrg}>{e.entry.organisation}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default function Home() {
  const { user } = useAuth()

  return (
    <>
      <section className={s.hero} aria-labelledby="hero-title">
        <HeroPhoto small={healthcareSmall} large={healthcareLarge} className={s.photoLeft} />
        <HeroPhoto small={computingSmall} large={computingLarge} className={s.photoRight} delay={250} />
        <div className={s.heroInner}>
          <h1 id="hero-title" className={s.heroTitle}>
            {user ? `Welcome back, ${user.firstName}` : 'Find your way in'}
          </h1>
          <p className={s.heroLead}>
            Work experience, internships, schemes and first jobs for computing, engineering, science and healthcare students and graduates.
          </p>
          <div className={s.heroButtons}>
            <Link to="/opportunities" className={`${ui.button} ${s.heroButton}`}>
              Search roles
            </Link>
            <Link to="/calendar" className={`${ui.button} ${s.heroButton}`}>
              Deadline calendar
            </Link>
          </div>
        </div>
      </section>

      <section className={s.section} aria-labelledby="types-title">
        <h2 id="types-title" className={s.sectionTitle}>
          Every way in
        </h2>
        <div className={s.grid}>
          {WISE.map((w) => (
            <Link key={w.type} to={`/opportunities?type=${w.type}`} className={s.tile}>
              <span className={`${s.tileArt} ${WISE_PHOTOS[w.letter.toLowerCase()] ? s.tileHasPhoto : ''}`} aria-hidden="true">
                {WISE_PHOTOS[w.letter.toLowerCase()] && (
                  <img className={s.tilePhoto} src={WISE_PHOTOS[w.letter.toLowerCase()]} alt="" loading="lazy" decoding="async" />
                )}
                <span className={s.tileLetter}>{w.letter}</span>
              </span>
              <h3 className={s.tileTitle}>{w.title}</h3>
              <p className={s.tileText}>{w.text}</p>
            </Link>
          ))}
        </div>
      </section>

      <NextDeadlines />

      <section className={s.section} aria-labelledby="guides-title">
        <div className={s.guidesHead}>
          <h2 id="guides-title" className={s.sectionTitle}>
            Guides
          </h2>
          <Link to="/guides" className="caps" style={{ fontSize: 14 }}>
            All guides
          </Link>
        </div>
        <ol className={s.guideList}>
          {guides.slice(0, 4).map((g, i) => (
            <li key={g.slug}>
              <Link to={`/guides/${g.slug}`} className={s.guideRow}>
                <span className={s.guideNum}>{String(i + 1).padStart(2, '0')}</span>
                <span className={s.guideTitle}>{g.title}</span>
                <span className={`${s.guideMeta} caps`}>
                  {g.category} · {g.readMins} min
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className={s.section} aria-labelledby="tools-title">
        <h2 id="tools-title" className={s.sectionTitle}>
          Tools
        </h2>
        <p className={s.heroLead} style={{ color: 'var(--ink-soft)' }}>
          Work out your take-home pay, track your applications, build a CV and prepare interview answers. Free, and nothing leaves your device.
        </p>
        <div className={s.closingButtons}>
          <Link to="/tools/take-home-pay" className={`${ui.button} ${ui.secondary} ${ui.full}`}>
            Take-home pay
          </Link>
          <Link to="/tools/cv-builder" className={`${ui.button} ${ui.secondary} ${ui.full}`}>
            CV builder
          </Link>
          <Link to="/tools" className={`${ui.button} ${ui.full}`}>
            All the tools
          </Link>
        </div>
      </section>

      <section className={s.section} aria-labelledby="play-title">
        <h2 id="play-title" className={s.sectionTitle}>
          Play
        </h2>
        <p className={s.heroLead} style={{ color: 'var(--ink-soft)' }}>
          Quick games about getting your first job: a new Daily Shift every day, Paper Plane, It's a Match!, Rush Hour Interview and the new Top of the Pile.
        </p>
        <div className={s.closingButtons}>
          <Link to="/play/daily-shift" className={`${ui.button} ${ui.secondary} ${ui.full}`}>
            Daily Shift
          </Link>
          <Link to="/play/paper-plane" className={`${ui.button} ${ui.secondary} ${ui.full}`}>
            Paper Plane
          </Link>
          <Link to="/play" className={`${ui.button} ${ui.full}`}>
            All the games
          </Link>
        </div>
      </section>

      <section className={s.closing} aria-labelledby="closing-title">
        <h2 id="closing-title" className={s.statement}>
          Don&rsquo;t miss the date.
        </h2>
        <p className={s.heroLead} style={{ color: 'var(--ink-soft)' }}>
          Most internships, placements and graduate schemes open once a year. See every deadline in one place.
        </p>
        <div className={s.closingButtons}>
          <Link to="/opportunities" className={`${ui.button} ${ui.signal} ${ui.full}`}>
            Latest opportunities
          </Link>
          <Link to="/calendar" className={`${ui.button} ${ui.secondary} ${ui.full}`}>
            Deadline calendar
          </Link>
        </div>
      </section>
    </>
  )
}
