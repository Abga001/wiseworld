const money = (n) => `£${Math.round(n).toLocaleString('en-GB')}`

/** "£31,049 to £37,796 a year", using the advert's own wording when we have it. */
export function formatSalary(salary) {
  if (!salary) return ''
  if (salary.text) return salary.text
  const { min, max, period, isEstimate } = salary
  if (!min && !max) return ''
  const range = min && max && min !== max ? `${money(min)} to ${money(max)}` : money(min || max)
  const per = period === 'hour' ? ' an hour' : period === 'day' ? ' a day' : period === 'year' ? ' a year' : ''
  return `${range}${per}${isEstimate ? ' (estimate)' : ''}`
}

export function formatDate(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Days until a date (negative once passed), or null. */
export function daysUntil(value) {
  if (!value) return null
  const ms = new Date(value).getTime() - Date.now()
  return Number.isFinite(ms) ? Math.ceil(ms / 86400000) : null
}

export function closingLabel(value) {
  const days = daysUntil(value)
  if (days === null) return ''
  if (days < 0) return 'Closed'
  if (days === 0) return 'Closes today'
  if (days === 1) return 'Closes tomorrow'
  if (days <= 14) return `Closes in ${days} days`
  return `Closes ${formatDate(value)}`
}
