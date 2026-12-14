import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { CONTACT_EMAIL, FIELDS, TYPE_LABELS } from '../config'
import {
  CALENDAR_TYPES,
  TYPE_SINGLE,
  WEEKDAYS,
  addMonths,
  countdown,
  formatEventDate,
  feedUrl,
  googleLink,
  icsLink,
  isMonth,
  kindLabel,
  monthGrid,
  monthName,
  outlookLink,
  parseDay,
  ukToday,
} from '../lib/calendar'
import s from './Calendar.module.css'
import ui from '../styles/ui.module.css'

const FIELD_LABELS = Object.fromEntries(FIELDS.map((f) => [f.value, f.label]))

function AddToCalendar({ event }) {
  return (
    <details className={s.add}>
      <summary className={`${s.addButton} caps`}>Add to calendar</summary>
      <div className={s.addMenu}>
        <a href={googleLink(event)} target="_blank" rel="noopener noreferrer">
          Google Calendar
        </a>
        <a href={outlookLink(event)} target="_blank" rel="noopener noreferrer">
          Outlook
        </a>
        <a href={icsLink(event.entry.key)} download>
          Apple or other (.ics)
        </a>
      </div>
    </details>
  )
}

function DateBlock({ date }) {
  if (isMonth(date)) {
    const [year] = date.split('-')
    return (
      <div className={s.when} aria-hidden="true">
        <span className={`${s.whenBig} ${s.whenMonth}`}>{monthName(date, false).slice(0, 3)}</span>
        <span className="caps">{year}</span>
      </div>
    )
  }
  const d = parseDay(date)
  return (
    <div className={s.when} aria-hidden="true">
      <span className={s.whenBig}>{d.getUTCDate()}</span>
      <span className="caps">{d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })}</span>
    </div>
  )
}

function EventRow({ event }) {
  const soon = countdown(event)
  const kindClass = event.kind === 'opens' ? s.opens : event.kind === 'key' ? s.keyDate : s.closes

  if (event.source === 'job') {
    const { job } = event
    return (
      <li className={s.row}>
        <DateBlock date={event.date} />
        <div className={s.body}>
          <p className={`${s.kind} ${s.closes} caps`}>
            <span className="visually-hidden">{formatEventDate(event.date, { long: true })}: </span>
            Closes{soon && ` · ${soon}`}
          </p>
          <h3 className={s.rowTitle}>
            <Link to={`/o/${job.slug}`}>{job.title}</Link>
          </h3>
          <p className={s.meta}>
            {[job.employerName, TYPE_LABELS[job.type]].filter(Boolean).join(' · ')}
            <span className={`${s.tag} caps`}>Job advert</span>
          </p>
        </div>
      </li>
    )
  }

  const e = event.entry
  const meta = [e.organisation, TYPE_SINGLE[e.type], e.fields.length === 4 ? 'All fields' : e.fields.map((f) => FIELD_LABELS[f]).join(', ')]
  return (
    <li className={s.row}>
      <DateBlock date={event.date} />
      <div className={s.body}>
        <p className={`${s.kind} ${kindClass} caps`}>
          <span className="visually-hidden">{formatEventDate(event.date, { long: true })}: </span>
          {kindLabel(event)}
          {soon && ` · ${soon}`}
        </p>
        <h3 className={s.rowTitle}>
          <a href={e.url} target="_blank" rel="noopener noreferrer">
            {e.title}
          </a>
        </h3>
        <p className={s.meta}>
          {meta.filter(Boolean).join(' · ')}
          {e.startsLabel && ` · Starts ${e.startsLabel}`}
        </p>
        {event.kind === 'key' && <p className={s.keyLabel}>{event.label}</p>}
        {e.summary && <p className={s.summary}>{e.summary}</p>}
        <div className={s.actions}>
          {e.expected && (
            <span className={`${s.tag} ${s.tagExpected} caps`} title="Estimated from last year's timetable">
              Expected date
            </span>
          )}
          <a className={`${s.official} caps`} href={e.url} target="_blank" rel="noopener noreferrer">
            Official site<span aria-hidden="true"> ↗</span>
          </a>
          <AddToCalendar event={event} />
        </div>
      </div>
    </li>
  )
}

function RollingList({ entries }) {
  if (!entries.length) return null
  return (
    <section className={s.rolling} aria-labelledby="rolling-title">
      <h2 id="rolling-title" className={s.sectionTitle}>
        Open now, apply early
      </h2>
      <p className={s.sectionNote}>These close when they have enough applicants, so the sooner the better.</p>
      <ul className={s.rollingList}>
        {entries.map((e) => (
          <li key={e.id} className={s.rollingItem}>
            <p className={`${s.kind} ${s.opens} caps`}>Rolling · {TYPE_SINGLE[e.type]}</p>
            <h3 className={s.rowTitle}>
              <a href={e.url} target="_blank" rel="noopener noreferrer">
                {e.title}
              </a>
            </h3>
            <p className={s.meta}>
              {e.organisation}
              {e.startsLabel && ` · Starts ${e.startsLabel}`}
            </p>
            {e.summary && <p className={s.summary}>{e.summary}</p>}
          </li>
        ))}
      </ul>
    </section>
  )
}

function MonthGrid({ month, events, selected, onSelect }) {
  const today = ukToday()
  const byDay = useMemo(() => {
    const map = {}
    events.forEach((e) => {
      if (!isMonth(e.date)) (map[e.date] ||= []).push(e)
    })
    return map
  }, [events])

  return (
    <div className={s.grid}>
      <div className={s.weekdays} aria-hidden="true">
        {WEEKDAYS.map((d) => (
          <span key={d} className={`${s.weekday} caps`}>
            {d}
          </span>
        ))}
      </div>
      <div className={s.days}>
        {monthGrid(month).map((day) => {
          const list = byDay[day] || []
          const outside = !day.startsWith(month)
          const num = Number(day.slice(8))
          const label = `${formatEventDate(day, { long: true })}${list.length ? `, ${list.length} ${list.length === 1 ? 'date' : 'dates'}` : ''}`
          return (
            <button
              key={day}
              type="button"
              className={[s.cell, outside && s.outside, day === today && s.today, day === selected && s.selected, list.length && s.hasEvents]
                .filter(Boolean)
                .join(' ')}
              aria-label={label}
              aria-pressed={day === selected}
              onClick={() => onSelect(day === selected ? null : day)}
            >
              <span className={s.num}>{num}</span>
              <span className={s.chips} aria-hidden="true">
                {list.slice(0, 2).map((e) => (
                  <span
                    key={e.id}
                    className={`${s.chip} ${e.source === 'job' ? s.chipJob : e.kind === 'opens' ? s.chipOpens : e.kind === 'key' ? s.chipKey : s.chipCloses}`}
                  >
                    {e.source === 'job' ? e.job.title : e.entry.organisation}
                  </span>
                ))}
                {list.length > 2 && <span className={s.moreChip}>+{list.length - 2} more</span>}
              </span>
              {list.length > 0 && (
                <span className={s.dots} aria-hidden="true">
                  {list.slice(0, 3).map((e) => (
                    <i key={e.id} className={e.source === 'job' ? s.chipJob : e.kind === 'opens' ? s.chipOpens : s.chipCloses} />
                  ))}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Subscribe({ type, field }) {
  const [copied, setCopied] = useState(false)
  const url = feedUrl({ type, field })
  const webcal = url.replace(/^https?:/, 'webcal:')
  const what = [field && FIELD_LABELS[field].toLowerCase(), type ? CALENDAR_TYPES.find((t) => t.value === type).label.toLowerCase() : 'deadlines']
    .filter(Boolean)
    .join(' ')

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      window.prompt('Copy this link:', url)
    }
  }

  return (
    <section className={s.subscribe} aria-labelledby="subscribe-title">
      <h2 id="subscribe-title" className={s.subscribeTitle}>
        Never miss a deadline
      </h2>
      <p className={s.subscribeText}>
        Subscribe to {what} in your own calendar. New dates appear on their own, and you get a reminder three days before each one closes.
      </p>
      <div className={s.subscribeButtons}>
        <a className={`${ui.button} ${s.invertButton}`} href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`} target="_blank" rel="noopener noreferrer">
          Google Calendar
        </a>
        <a className={`${ui.button} ${s.invertButton}`} href={webcal}>
          Apple or Outlook
        </a>
        <button type="button" className={`${ui.button} ${s.outlineButton}`} onClick={copy}>
          {copied ? 'Link copied' : 'Copy link'}
        </button>
      </div>
    </section>
  )
}

export default function Calendar() {
  const [params, setParams] = useSearchParams()
  const today = ukToday()
  const view = params.get('view') === 'list' ? 'list' : 'month'
  const type = params.get('type') || ''
  const field = params.get('field') || ''
  const jobs = params.get('jobs') === '1'
  const month = /^\d{4}-\d{2}$/.test(params.get('month') || '') ? params.get('month') : today.slice(0, 7)

  const [data, setData] = useState({ events: [], rolling: [] })
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState(null)
  const [selected, setSelected] = useState(null)
  const request = useRef(0)

  const range = useMemo(() => {
    if (view === 'list') return { from: today, to: `${addMonths(today.slice(0, 7), 12)}-01` }
    const grid = monthGrid(month)
    return { from: grid[0], to: grid[41] }
  }, [view, month, today])

  async function load() {
    const id = ++request.current
    setStatus('loading')
    setError(null)
    try {
      const q = new URLSearchParams({ from: range.from, to: range.to })
      if (type) q.set('type', type)
      if (field) q.set('field', field)
      if (jobs) q.set('jobs', '1')
      const res = await api(`/calendar?${q}`)
      if (id !== request.current) return
      setData(res)
      setStatus('ready')
    } catch (err) {
      if (id !== request.current) return
      setError(err)
      setStatus('error')
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range.from, range.to, type, field, jobs])

  useEffect(() => setSelected(null), [month, view])

  function update(changes) {
    const next = Object.fromEntries(params.entries())
    Object.entries(changes).forEach(([k, v]) => {
      if (v) next[k] = v
      else delete next[k]
    })
    setParams(next)
  }

  // What to list under the grid: the chosen day, or everything in the month.
  const monthEvents = data.events.filter((e) => e.date.startsWith(month))
  const undated = monthEvents.filter((e) => isMonth(e.date))
  const shown = view === 'list' ? data.events : selected ? data.events.filter((e) => e.date === selected) : monthEvents

  // List view: group by month.
  const groups = useMemo(() => {
    if (view !== 'list') return []
    const out = []
    data.events.forEach((e) => {
      const key = e.date.slice(0, 7)
      if (!out.length || out[out.length - 1].key !== key) out.push({ key, events: [] })
      out[out.length - 1].events.push(e)
    })
    return out
  }, [data.events, view])

  const typeLabel = type ? CALENDAR_TYPES.find((t) => t.value === type)?.label : null

  return (
    <div className={s.page}>
      <header className={s.head}>
        <div>
          <h1 className={s.title}>{typeLabel ? `${typeLabel} calendar` : 'Calendar'}</h1>
          <p className={s.lede}>When internships, placements, graduate schemes and NHS training posts open and close. Most only open once a year.</p>
        </div>
        <div className={s.viewToggle} role="group" aria-label="View">
          {['month', 'list'].map((v) => (
            <button key={v} type="button" className={`${s.toggle} caps ${view === v ? s.toggleOn : ''}`} aria-pressed={view === v} onClick={() => update({ view: v === 'month' ? '' : v })}>
              {v === 'month' ? 'Month' : 'List'}
            </button>
          ))}
        </div>
      </header>

      <nav className={s.tabs} aria-label="Programme type">
        <button type="button" className={`${s.tab} caps ${!type ? s.tabOn : ''}`} aria-pressed={!type} onClick={() => update({ type: '' })}>
          All
        </button>
        {CALENDAR_TYPES.map((t) => (
          <button key={t.value} type="button" className={`${s.tab} caps ${type === t.value ? s.tabOn : ''}`} aria-pressed={type === t.value} onClick={() => update({ type: t.value })}>
            {t.label}
          </button>
        ))}
      </nav>

      <div className={s.filterRow}>
        <label className={s.selectWrap}>
          <span className="visually-hidden">Field</span>
          <select className={`${s.select} caps`} value={field} onChange={(e) => update({ field: e.target.value })}>
            <option value="">All fields</option>
            {FIELDS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        <label className={`${s.pill} caps ${jobs ? s.pillOn : ''}`}>
          <input type="checkbox" className="visually-hidden" checked={jobs} onChange={(e) => update({ jobs: e.target.checked ? '1' : '' })} />
          Show job closing dates
        </label>
        <span className={`${s.legend} caps`} aria-hidden="true">
          <span>
            <i className={s.chipCloses} /> Closes
          </span>
          <span>
            <i className={s.chipOpens} /> Opens
          </span>
          {jobs && (
            <span>
              <i className={s.chipJob} /> Job advert
            </span>
          )}
        </span>
      </div>

      {status === 'error' && (
        <div className={`${ui.alert} ${ui.alertError}`} role="alert">
          {error?.message || 'Something went wrong.'}{' '}
          <button type="button" className={ui.linkButton} onClick={load}>
            Try again
          </button>
        </div>
      )}

      {view === 'month' && (
        <>
          <div className={s.monthBar}>
            <button type="button" className={`${s.navButton} caps`} onClick={() => update({ month: addMonths(month, -1) })} aria-label={`Previous month, ${monthName(addMonths(month, -1))}`}>
              ← Prev
            </button>
            <h2 className={s.monthTitle} aria-live="polite">
              {monthName(month)}
            </h2>
            <div className={s.monthNavRight}>
              {month !== today.slice(0, 7) && (
                <button type="button" className={`${s.navButton} caps`} onClick={() => update({ month: '' })}>
                  Today
                </button>
              )}
              <button type="button" className={`${s.navButton} caps`} onClick={() => update({ month: addMonths(month, 1) })} aria-label={`Next month, ${monthName(addMonths(month, 1))}`}>
                Next →
              </button>
            </div>
          </div>

          {undated.length > 0 && (
            <p className={s.undated}>
              <span className="caps">Date to be confirmed this month:</span>{' '}
              {undated.map((e) => `${e.entry.organisation} ${e.kind === 'opens' ? 'opens' : 'closes'}`).join(' · ')}
            </p>
          )}

          <div className={status === 'loading' ? s.dim : undefined}>
            <MonthGrid month={month} events={data.events} selected={selected} onSelect={setSelected} />
          </div>

          <div className={s.dayHead}>
            <h2 className={s.sectionTitle}>{selected ? formatEventDate(selected, { long: true }) : `All dates in ${monthName(month, false)}`}</h2>
            {selected && (
              <button type="button" className={`${ui.linkButton} caps`} onClick={() => setSelected(null)}>
                Show whole month
              </button>
            )}
          </div>
          {status !== 'loading' && shown.length === 0 && (
            <p className={s.emptyLine}>{selected ? 'Nothing on this day.' : `Nothing${typeLabel ? ` for ${typeLabel.toLowerCase()}` : ''} in ${monthName(month, false)}. Try the next month or the list view.`}</p>
          )}
          <ul className={s.list}>
            {shown.map((e) => (
              <EventRow key={e.id} event={e} />
            ))}
          </ul>
        </>
      )}

      {view === 'list' && (
        <>
          {status === 'loading' && <p className={`${s.emptyLine} caps`}>Loading dates…</p>}
          {status === 'ready' && groups.length === 0 && data.rolling.length === 0 && (
            <p className={s.emptyLine}>No dates in the next 12 months for these filters yet.</p>
          )}
          {groups.map((g) => (
            <section key={g.key} className={s.group} aria-labelledby={`m-${g.key}`}>
              <h2 id={`m-${g.key}`} className={s.groupTitle}>
                {monthName(g.key)}
              </h2>
              <ul className={s.list}>
                {g.events.map((e) => (
                  <EventRow key={e.id} event={e} />
                ))}
              </ul>
            </section>
          ))}
        </>
      )}

      <RollingList entries={data.rolling} />

      <Subscribe type={type} field={field} />

      <p className={s.note}>
        Dates marked <strong>Expected</strong> are based on last year’s timetable. Always check the official site before you rely on a date. Spotted a
        deadline we’re missing? Email <a href={`mailto:${CONTACT_EMAIL}?subject=Calendar%20date`}>{CONTACT_EMAIL}</a>.
      </p>
    </div>
  )
}
