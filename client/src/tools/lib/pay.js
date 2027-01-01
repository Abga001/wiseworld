// Take-home pay for the 2026 to 2027 UK tax year (6 April 2026 to 5 April 2027).
// Sources: GOV.UK income tax rates, National Insurance rates, Scottish income tax, student loan
// repayment thresholds and National Minimum Wage rates, all checked January 2027.
// Update this block each April. Everything else reads from it.

export const TAX_YEAR = '2026 to 2027'

export const RATES = {
  personalAllowance: 12570,
  taperFrom: 100000, // allowance falls by £1 for every £2 over this
  // Bands on taxable income (after the Personal Allowance). [upper limit, rate]
  bands: {
    ruk: [[37700, 0.2], [125140, 0.4], [Infinity, 0.45]],
    scotland: [[3967, 0.19], [16956, 0.2], [31092, 0.21], [62430, 0.42], [125140, 0.45], [Infinity, 0.48]],
  },
  bandNames: {
    ruk: ['Basic rate', 'Higher rate', 'Additional rate'],
    scotland: ['Starter rate', 'Basic rate', 'Intermediate rate', 'Higher rate', 'Advanced rate', 'Top rate'],
  },
  ni: { primary: 12570, upper: 50270, main: 0.08, above: 0.02 },
  studentLoan: {
    plan1: { label: 'Plan 1', threshold: 26900, rate: 0.09 },
    plan2: { label: 'Plan 2', threshold: 29385, rate: 0.09 },
    plan4: { label: 'Plan 4 (Scotland)', threshold: 33795, rate: 0.09 },
    plan5: { label: 'Plan 5', threshold: 25000, rate: 0.09 },
  },
  postgrad: { label: 'Postgraduate Loan', threshold: 21000, rate: 0.06 },
  minimumWage: [
    { label: '21 and over (National Living Wage)', rate: 12.71 },
    { label: '18 to 20', rate: 10.85 },
    { label: 'Under 18', rate: 8.0 },
    { label: 'Apprentice (under 19, or in the first year)', rate: 8.0 },
  ],
}

const round2 = (n) => Math.round(n * 100) / 100

/** Turn an amount in any period into a yearly figure. */
export function toYearly(amount, period, hoursPerWeek = 37.5, weeksPerYear = 52) {
  const a = Number(amount) || 0
  if (period === 'hour') return a * (Number(hoursPerWeek) || 0) * weeksPerYear
  if (period === 'week') return a * weeksPerYear
  if (period === 'month') return a * 12
  return a
}

export function personalAllowance(adjustedIncome) {
  const { personalAllowance: pa, taperFrom } = RATES
  if (adjustedIncome <= taperFrom) return pa
  return Math.max(0, pa - Math.floor((adjustedIncome - taperFrom) / 2))
}

/** Income tax on a yearly income, band by band. */
export function incomeTax(income, region = 'ruk') {
  const allowance = personalAllowance(income)
  const taxable = Math.max(0, income - allowance)
  const bands = RATES.bands[region] || RATES.bands.ruk
  const names = RATES.bandNames[region] || RATES.bandNames.ruk
  let lower = 0, total = 0
  const parts = []
  bands.forEach(([upper, rate], i) => {
    const slice = Math.max(0, Math.min(taxable, upper) - lower)
    if (slice > 0) { parts.push({ name: names[i], rate, amount: slice, tax: slice * rate }); total += slice * rate }
    lower = upper
  })
  return { allowance, taxable, total, parts }
}

/** Employee Class 1 National Insurance, worked out on the yearly figure. */
export function nationalInsurance(gross) {
  const { primary, upper, main, above } = RATES.ni
  const mid = Math.max(0, Math.min(gross, upper) - primary)
  const top = Math.max(0, gross - upper)
  return mid * main + top * above
}

export function studentLoan(gross, plan, postgrad) {
  let total = 0
  const parts = []
  const p = RATES.studentLoan[plan]
  if (p) { const v = Math.max(0, gross - p.threshold) * p.rate; parts.push({ name: p.label, amount: v }); total += v }
  if (postgrad) { const q = RATES.postgrad, v = Math.max(0, gross - q.threshold) * q.rate; parts.push({ name: q.label, amount: v }); total += v }
  return { total, parts }
}

/**
 * Full yearly breakdown.
 * pensionPct: workplace pension taken before tax (a "net pay arrangement"): it lowers income tax,
 * not National Insurance or student loan repayments.
 * statePension: over State Pension age, so no employee National Insurance.
 */
export function takeHome({ gross, region = 'ruk', plan = 'none', postgrad = false, pensionPct = 0, statePension = false }) {
  const g = Math.max(0, Number(gross) || 0)
  const pension = g * Math.min(100, Math.max(0, Number(pensionPct) || 0)) / 100
  const tax = incomeTax(g - pension, region)
  const ni = statePension ? 0 : nationalInsurance(g)
  const loan = studentLoan(g, plan, postgrad)
  const net = g - pension - tax.total - ni - loan.total
  return {
    gross: round2(g), pension: round2(pension), tax: round2(tax.total), ni: round2(ni), loan: round2(loan.total), net: round2(net),
    allowance: tax.allowance, taxParts: tax.parts.map((p) => ({ ...p, tax: round2(p.tax) })), loanParts: loan.parts.map((p) => ({ ...p, amount: round2(p.amount) })),
    effectiveRate: g ? (g - net - pension) / g : 0,
  }
}

/** Which minimum wage bands an hourly rate falls below. */
export function belowMinimumWage(hourly) {
  return RATES.minimumWage.filter((m) => hourly > 0 && hourly < m.rate)
}
