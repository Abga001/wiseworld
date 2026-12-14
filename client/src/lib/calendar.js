// Date helpers for the calendar. Dates are plain 'YYYY-MM-DD' (or 'YYYY-MM') strings,
// worked out in UTC so a deadline never moves a day because of the viewer's time zone.

export const CALENDAR_TYPES = [
  { value: 'internship', label: 'Internships', single: 'Internship' },
  { value: 'spring_week', label: 'Spring weeks', single: 'Spring week' },
  { value: 'placement', label: 'Placements', single: 'Placement' },
  { value: 'scheme', label: 'Graduate schemes', single: 'Graduate scheme' },
  { value: 'training_post', label: 'Training posts', single: 'Training post' },
  { value: 'research_placement', label: 'Research and lab', single: 'Research placement' },
]

export const TYPE_SINGLE = Object.fromEntries(CALENDAR_TYPES.map((t) => [t.value, t.single]))

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function ukToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date())
}

export function parseDay(day) {
  return new Date(`${day}T00:00:00Z`)
}

export function toDay(date) {
  return date.toISOString().slice(0, 10)
}

export function addDays(day, n) {
  const d = parseDay(day)
  d.setUTCDate(d.getUTCDate() + n)
  return toDay(d)
}

export function addMonths(month, n) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + n, 1))
  return toDay(d).slice(0, 7)
}

export function monthName(month, withYear = true) {
  const [y, m] = month.split('-').map(Number)
  return withYear ? `${MONTHS[m - 1]} ${y}` : MONTHS[m - 1]
}

export function isMonth(value) {
  return /^\d{4}-\d{2}$/.test(value || '')
}

/** The six-week grid for a month, starting on a Monday. */
export function monthGrid(month) {
  const first = `${month}-01`
  const weekday = (parseDay(first).getUTCDay() + 6) % 7 // Monday = 0
  const start = addDays(first, -weekday)
  return Array.from({ length: 42 }, (_, i) => addDays(start, i))
}

/** "Wed 10 Dec", or "January 2027" for month-only dates. */
export function formatEventDate(value, { long = false } = {}) {
  if (isMonth(value)) return monthName(value)
  return parseDay(value).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: long ? 'long' : 'short',
    ...(long ? { year: 'numeric' } : {}),
  })
}

export function daysFromToday(day) {
  return Math.round((parseDay(day) - parseDay(ukToday())) / 86400000)
}

/** "Closes 12:00", "Expected to open", etc. */
export function kindLabel(event) {
  const month = event.precision === 'month'
  if (event.kind === 'opens') return month ? 'Expected to open' : 'Opens'
  if (event.kind === 'key') return 'Key date'
  if (month) return 'Expected to close'
  return event.time ? `Closes ${event.time}` : 'Closes'
}

export function countdown(event) {
  if (event.precision === 'month' || event.kind !== 'closes') return ''
  const days = daysFromToday(event.date)
  if (days < 0) return 'Closed'
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days <= 21) return `In ${days} days`
  return ''
}

// ---------- add to calendar ----------

function eventTitle(event) {
  const e = event.entry
  const name = `${e.title} (${e.organisation})`
  if (event.kind === 'opens') return `Opens: ${name}`
  if (event.kind === 'key') return `${event.label}: ${name}`
  return `${event.time ? `Closes ${event.time}` : 'Closes'}: ${name}`
}

function eventDetails(event) {
  const e = event.entry
  return [e.summary, e.expected ? 'Estimated from last year. Check the official site.' : '', `Official site: ${e.url}`, 'From the WiseWorld calendar']
    .filter(Boolean)
    .join('\n\n')
}

export function googleLink(event) {
  const start = event.precision === 'month' ? `${event.date}-01` : event.date
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: eventTitle(event),
    dates: `${start.replace(/-/g, '')}/${addDays(start, 1).replace(/-/g, '')}`,
    details: eventDetails(event),
  })
  return `https://calendar.google.com/calendar/render?${params}`
}

export function outlookLink(event) {
  const start = event.precision === 'month' ? `${event.date}-01` : event.date
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: eventTitle(event),
    startdt: start,
    enddt: addDays(start, 1),
    allday: 'true',
    body: eventDetails(event),
  })
  return `https://outlook.live.com/calendar/0/action/compose?${params}`
}

const API_BASE = import.meta.env.VITE_API_URL || ''

export function icsLink(entryKey) {
  return `${API_BASE}/api/calendar/entries/${entryKey}.ics`
}

/** Feed address for subscribing, with the current filters. */
export function feedUrl({ type, field }) {
  const params = new URLSearchParams()
  if (type) params.set('type', type)
  if (field) params.set('field', field)
  const base = API_BASE || window.location.origin
  const qs = params.toString()
  return `${base}/api/calendar/feed.ics${qs ? `?${qs}` : ''}`
}
