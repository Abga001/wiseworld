// Take-home pay calculator: salary or hourly wage to take-home pay for the current UK tax year.
import { useId, useMemo, useState } from 'react'
import ToolLayout from './ToolLayout.jsx'
import { useStoredState } from './lib/storage.js'
import { RATES, TAX_YEAR, takeHome, toYearly, belowMinimumWage } from './lib/pay.js'
import ui from '../styles/ui.module.css'
import t from './Tools.module.css'
import s from './TakeHomePay.module.css'

const gbp = (n, pence = true) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: pence ? 2 : 0, maximumFractionDigits: pence ? 2 : 0 }).format(n || 0)
const PERIODS = [['year', 'A year'], ['month', 'A month'], ['week', 'A week'], ['hour', 'An hour']]
const SHOW = [['year', 'Yearly', 1], ['month', 'Monthly', 12], ['week', 'Weekly', 52]]
const EXAMPLES = [
  { label: 'Minimum wage, full time', amount: '12.71', period: 'hour', hours: '37.5' },
  { label: '£25,000', amount: '25000', period: 'year' },
  { label: '£32,000 with Plan 2', amount: '32000', period: 'year', plan: 'plan2' },
]
const DEFAULTS = { amount: '25000', period: 'year', hours: '37.5', region: 'ruk', plan: 'none', postgrad: false, pension: '5', statePension: false }

function Chips({ label, value, options, onChange }) {
  return (
    <fieldset className={s.fieldset}>
      <legend className={ui.label}>{label}</legend>
      <div className={t.chips}>
        {options.map(([v, text]) => (
          <button key={v} type="button" className={t.chip} aria-pressed={value === v} onClick={() => onChange(v)}>{text}</button>
        ))}
      </div>
    </fieldset>
  )
}

export default function TakeHomePay() {
  const [f, setF] = useStoredState('ww.pay', DEFAULTS)
  const [show, setShow] = useState('month')
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v?.target ? (v.target.type === 'checkbox' ? v.target.checked : v.target.value) : v }))
  const id = useId()

  const gross = toYearly(f.amount, f.period, f.hours)
  const r = useMemo(() => takeHome({ gross, region: f.region, plan: f.plan, postgrad: f.postgrad, pensionPct: f.pension, statePension: f.statePension }), [gross, f.region, f.plan, f.postgrad, f.pension, f.statePension])
  const div = SHOW.find((x) => x[0] === show)[2]
  const hourly = f.period === 'hour' ? Number(f.amount) : 0
  const low = belowMinimumWage(hourly)
  const rows = [
    ['Pay before deductions', r.gross, 'gross'],
    ['Workplace pension', -r.pension, 'pension'],
    ['Income tax', -r.tax, 'tax'],
    ['National Insurance', -r.ni, 'ni'],
    ['Student loan', -r.loan, 'loan'],
  ]
  const bar = [['net', r.net], ['tax', r.tax], ['ni', r.ni], ['loan', r.loan], ['pension', r.pension]].filter((b) => b[1] > 0)

  return (
    <ToolLayout title="Take-home pay calculator" accent="#1B7F52"
      lead={`See what lands in your bank account after tax, National Insurance, student loan and pension. Uses the ${TAX_YEAR} tax year rates.`}>
      <div className={s.layout}>
        <form className={`${t.panel} ${s.form}`} onSubmit={(e) => e.preventDefault()}>
          <div className={ui.field}>
            <label htmlFor={`${id}-amt`} className={ui.label}>Your pay before tax</label>
            <div className={s.money}>
              <span aria-hidden="true">£</span>
              <input id={`${id}-amt`} className={ui.input} inputMode="decimal" value={f.amount}
                onChange={(e) => set('amount')(e.target.value.replace(/[^0-9.]/g, ''))} aria-describedby={`${id}-amt-hint`} />
            </div>
            <span id={`${id}-amt-hint`} className={ui.hint}>Type the amount from the job advert or your contract.</span>
          </div>
          <Chips label="Paid per" value={f.period} options={PERIODS} onChange={set('period')} />
          {f.period === 'hour' && (
            <div className={ui.field}>
              <label htmlFor={`${id}-hrs`} className={ui.label}>Hours a week</label>
              <input id={`${id}-hrs`} className={ui.input} inputMode="decimal" value={f.hours} onChange={(e) => set('hours')(e.target.value.replace(/[^0-9.]/g, ''))} />
            </div>
          )}
          <Chips label="Where you live" value={f.region} options={[['ruk', 'England, Wales or NI'], ['scotland', 'Scotland']]} onChange={set('region')} />
          <div className={ui.field}>
            <label htmlFor={`${id}-plan`} className={ui.label}>Student loan</label>
            <select id={`${id}-plan`} className={ui.input} value={f.plan} onChange={set('plan')}>
              <option value="none">No student loan</option>
              {Object.entries(RATES.studentLoan).map(([k, p]) => <option key={k} value={k}>{p.label} (repay over {gbp(p.threshold, false)})</option>)}
            </select>
            <label className={s.check}><input type="checkbox" checked={!!f.postgrad} onChange={set('postgrad')} /> I also have a Postgraduate Loan</label>
            <details className={s.help}>
              <summary>Which plan am I on?</summary>
              <ul>
                <li><b>Plan 5:</b> you started an undergraduate course in England on or after 1 August 2023.</li>
                <li><b>Plan 2:</b> you started in England between 1 September 2012 and 31 July 2023, or in Wales from 1 September 2012.</li>
                <li><b>Plan 1:</b> you started in England or Wales before 1 September 2012, or you studied in Northern Ireland.</li>
                <li><b>Plan 4:</b> you applied to the Student Awards Agency Scotland.</li>
              </ul>
              <p>Your plan is shown when you sign in to your student loan account on GOV.UK.</p>
            </details>
          </div>
          <div className={ui.field}>
            <label htmlFor={`${id}-pen`} className={ui.label}>Workplace pension</label>
            <div className={s.pct}>
              <input id={`${id}-pen`} className={ui.input} inputMode="decimal" value={f.pension} onChange={(e) => set('pension')(e.target.value.replace(/[^0-9.]/g, ''))} aria-describedby={`${id}-pen-hint`} />
              <span aria-hidden="true">%</span>
            </div>
            <span id={`${id}-pen-hint`} className={ui.hint}>Most employers start you on 5%. Put 0 if you have opted out.</span>
          </div>
          <label className={s.check}><input type="checkbox" checked={!!f.statePension} onChange={set('statePension')} /> I am over State Pension age</label>
          <div>
            <span className={ui.label}>Try an example</span>
            <div className={`${t.chips} ${s.examples}`}>
              {EXAMPLES.map((x) => (
                <button key={x.label} type="button" className={t.chip} onClick={() => setF((o) => ({ ...o, amount: x.amount, period: x.period, hours: x.hours || o.hours, plan: x.plan || 'none', postgrad: false }))}>{x.label}</button>
              ))}
            </div>
          </div>
        </form>

        <section className={s.results} aria-live="polite" aria-label="Your take-home pay">
          <div className={s.headline}>
            <span className={s.kicker}>You take home</span>
            <span className={s.big}>{gbp(r.net / div, div !== 1)}</span>
            <span className={s.per}>{show === 'year' ? 'a year' : show === 'month' ? 'a month' : 'a week'}</span>
          </div>
          <div className={t.chips} role="group" aria-label="Show amounts">
            {SHOW.map(([k, text]) => <button key={k} type="button" className={t.chip} aria-pressed={show === k} onClick={() => setShow(k)}>{text}</button>)}
          </div>

          {r.gross > 0 && (
            <div className={s.bar} aria-hidden="true">
              {bar.map(([k, v]) => <span key={k} className={s[k]} style={{ flexGrow: v }} />)}
            </div>
          )}

          <table className={s.table}>
            <caption className={t.visuallyHidden}>Breakdown, {show}</caption>
            <tbody>
              {rows.map(([label, v, k]) => (
                <tr key={k}>
                  <th scope="row"><span className={`${s.dot} ${s[k]}`} />{label}</th>
                  <td>{v < 0 ? '−' : ''}{gbp(Math.abs(v) / div)}</td>
                </tr>
              ))}
              <tr className={s.total}>
                <th scope="row"><span className={`${s.dot} ${s.net}`} />Take-home pay</th>
                <td>{gbp(r.net / div)}</td>
              </tr>
            </tbody>
          </table>

          {low.length > 0 && (
            <p className={`${ui.alert} ${ui.alertError}`}>
              {gbp(hourly)} an hour is below the minimum wage for {low.map((m) => m.label.toLowerCase()).join(', ')}. Check the <a href="https://www.gov.uk/national-minimum-wage-rates" target="_blank" rel="noreferrer">current rates on GOV.UK</a>.
            </p>
          )}

          <details className={s.help}>
            <summary>How your tax was worked out</summary>
            <p>Tax-free Personal Allowance: <b>{gbp(r.allowance, false)}</b>{r.allowance < RATES.personalAllowance ? ' (it shrinks by £1 for every £2 earned over £100,000)' : ''}.</p>
            {r.taxParts.length ? (
              <ul>{r.taxParts.map((p) => <li key={p.name}>{p.name} {Math.round(p.rate * 100)}% on {gbp(p.amount, false)}: {gbp(p.tax)}</li>)}</ul>
            ) : <p>You earn less than the Personal Allowance, so you pay no income tax.</p>}
            <p>National Insurance: 8% on pay between £12,570 and £50,270 a year, then 2% above that.</p>
            {r.loanParts.map((p) => <p key={p.name}>{p.name}: {gbp(p.amount)} a year.</p>)}
            <p>Overall, {Math.round(r.effectiveRate * 100)}% of your pay goes on tax, National Insurance and student loan.</p>
          </details>

          <p className={t.small}>
            An estimate for the {TAX_YEAR} tax year, using the standard tax code (1257L) and no other income. National Insurance and student loan are worked out over the year, so a month with overtime can look different.
            Pension is taken before tax (a &ldquo;net pay arrangement&rdquo;). Your payslip is the final word. This is not financial advice.
          </p>
        </section>
      </div>
    </ToolLayout>
  )
}
