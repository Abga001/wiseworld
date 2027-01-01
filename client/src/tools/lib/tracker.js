// Application tracker data: kept in localStorage under one key, shared by the tracker page
// and the "Save to my tracker" button on opportunity pages.
import { load, save, uid } from './storage.js'

export const KEY = 'ww.tracker'

export const STAGES = [
  { id: 'saved', label: 'Want to apply', colour: '#efefef' },
  { id: 'applied', label: 'Applied', colour: '#dbe6f7' },
  { id: 'interview', label: 'Interview or test', colour: '#fdf0c4' },
  { id: 'offer', label: 'Offer', colour: '#d6efe1' },
  { id: 'closed', label: 'Not this time', colour: '#f6dcd6' },
]

export const TYPES = [
  ['job', 'Job'], ['scheme', 'Graduate scheme'], ['internship', 'Internship'], ['placement', 'Placement'],
  ['work_experience', 'Work experience'], ['apprenticeship', 'Apprenticeship'], ['other', 'Other'],
]

export const blank = () => ({ id: uid(), role: '', org: '', type: 'job', stage: 'saved', deadline: '', link: '', pay: '', notes: '', oppId: '', created: Date.now(), updated: Date.now() })

export function loadAll() { const v = load(KEY, []); return Array.isArray(v) ? v : [] }
export function saveAll(list) { return save(KEY, list) }

/** Add a listing from the site; returns false if it is already there. */
export function addFromOpportunity(item) {
  const list = loadAll()
  if (list.some((a) => a.oppId && a.oppId === (item._id || item.slug))) return false
  const a = blank()
  Object.assign(a, {
    role: item.title || '', org: item.employerName || '', type: TYPES.some(([k]) => k === item.type) ? item.type : 'other',
    deadline: item.closingDate ? String(item.closingDate).slice(0, 10) : '', link: item.slug ? `${location.origin}/o/${item.slug}` : item.applyUrl || '',
    oppId: item._id || item.slug || '',
  })
  list.unshift(a)
  saveAll(list)
  return true
}

export function isTracked(item) {
  const id = item?._id || item?.slug
  return !!id && loadAll().some((a) => a.oppId === id)
}

/** Whole days from today to a YYYY-MM-DD date (negative when it has passed). */
export function daysTo(date) {
  if (!date) return null
  const [y, m, d] = date.split('-').map(Number)
  const today = new Date(); today.setHours(0, 0, 0, 0)
  return Math.round((new Date(y, m - 1, d) - today) / 86400000)
}

export function deadlineLabel(date) {
  const n = daysTo(date)
  if (n === null) return ''
  if (n < 0) return 'Deadline passed'
  if (n === 0) return 'Closes today'
  if (n === 1) return 'Closes tomorrow'
  if (n <= 14) return `Closes in ${n} days`
  return 'Closes ' + new Date(date + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

const esc = (s) => String(s || '').replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n')

/** An all-day calendar reminder for the deadline (and one the day before). */
export function toIcs(a) {
  const d = a.deadline.replace(/-/g, '')
  const next = new Date(a.deadline + 'T12:00:00'); next.setDate(next.getDate() + 1)
  const end = next.toISOString().slice(0, 10).replace(/-/g, '')
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//WiseWorld//Application tracker//EN', 'BEGIN:VEVENT',
    `UID:${a.id}@wiseworld.uk`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${esc('Deadline: ' + a.role + (a.org ? ' at ' + a.org : ''))}`,
    `DESCRIPTION:${esc((a.link ? a.link + '\n' : '') + 'From your WiseWorld application tracker')}`,
    'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Application deadline tomorrow', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n')
}

export function toCsv(list) {
  const cols = [['role', 'Role'], ['org', 'Organisation'], ['type', 'Type'], ['stage', 'Stage'], ['deadline', 'Deadline'], ['pay', 'Pay'], ['link', 'Link'], ['notes', 'Notes']]
  const cell = (v) => /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v
  const stage = (id) => STAGES.find((s) => s.id === id)?.label || id
  const type = (id) => TYPES.find(([k]) => k === id)?.[1] || id
  return [cols.map((c) => c[1]).join(','), ...list.map((a) => cols.map(([k]) => cell(String(k === 'stage' ? stage(a[k]) : k === 'type' ? type(a[k]) : a[k] || ''))).join(','))].join('\n')
}

/** Check a backup file and tidy each entry. */
export function fromBackup(text) {
  const data = JSON.parse(text)
  const list = Array.isArray(data) ? data : data?.applications
  if (!Array.isArray(list)) throw new Error('Not a tracker backup')
  return list.filter((a) => a && typeof a.role === 'string').map((a) => ({ ...blank(), ...a, stage: STAGES.some((s) => s.id === a.stage) ? a.stage : 'saved' }))
}
