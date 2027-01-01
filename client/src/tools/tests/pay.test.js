import test from 'node:test'
import assert from 'node:assert/strict'
import { takeHome, incomeTax, nationalInsurance, personalAllowance, toYearly, belowMinimumWage } from '../lib/pay.js'

test('£30,000 in England: tax, NI and take-home', () => {
  const r = takeHome({ gross: 30000 })
  assert.equal(r.tax, 3486)
  assert.equal(r.ni, 1394.4)
  assert.equal(r.net, 25119.6)
})

test('below the Personal Allowance pays nothing', () => {
  const r = takeHome({ gross: 12000 })
  assert.equal(r.tax, 0); assert.equal(r.ni, 0); assert.equal(r.net, 12000)
})

test('£60,000: higher rate tax and 2% NI above £50,270', () => {
  assert.equal(incomeTax(60000).total, 7540 + (60000 - 50270) * 0.4)
  assert.equal(Math.round(nationalInsurance(60000) * 100) / 100, 3016 + 194.6)
})

test('Personal Allowance tapers over £100,000 and is gone at £125,140', () => {
  assert.equal(personalAllowance(100000), 12570)
  assert.equal(personalAllowance(110000), 7570)
  assert.equal(personalAllowance(125140), 0)
  assert.equal(incomeTax(110000).total, 33432)
})

test('additional rate over £125,140', () => {
  assert.equal(incomeTax(150000).total, 37700 * 0.2 + (125140 - 37700) * 0.4 + (150000 - 125140) * 0.45)
})

test('Scotland £30,000', () => {
  const t = incomeTax(30000, 'scotland')
  assert.equal(Math.round(t.total * 100) / 100, 3451.07)
  assert.deepEqual(t.parts.map((p) => p.name), ['Starter rate', 'Basic rate', 'Intermediate rate'])
})

test('student loans: Plan 2 and postgraduate', () => {
  const r = takeHome({ gross: 35000, plan: 'plan2', postgrad: true })
  assert.equal(r.loan, Math.round(((35000 - 29385) * 0.09 + (35000 - 21000) * 0.06) * 100) / 100)
  assert.equal(takeHome({ gross: 20000, plan: 'plan5' }).loan, 0)
})

test('pension before tax lowers tax, not NI', () => {
  const a = takeHome({ gross: 30000 }), b = takeHome({ gross: 30000, pensionPct: 5 })
  assert.equal(b.pension, 1500); assert.equal(b.ni, a.ni); assert.equal(b.tax, a.tax - 300)
})

test('periods and minimum wage', () => {
  assert.equal(toYearly(2500, 'month'), 30000)
  assert.equal(toYearly(12.71, 'hour', 40), 12.71 * 40 * 52)
  assert.equal(belowMinimumWage(11).length, 1)
  assert.equal(belowMinimumWage(12.71).length, 0)
})
