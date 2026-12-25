import { describe, expect, test } from 'vitest'
import { estimateFederal, quarterlyPayments } from './federal'

// Each case was worked line by line from the 2026 forms (Schedule SE, Schedule
// 1-A, Form 8995, the 2026 Tax Rate Schedules in Form 1040-ES), not by this
// code. Sources and quotes: big-bets-research/job1-tax/notes-part2.
const cents = (n: number) => Math.round(n * 100) / 100

describe('self-employment tax, 2026', () => {
  test('is 15.3% of 92.35% of the profit', () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 60_000 })

    expect(cents(r.socialSecurityTax)).toBe(6870.84)
    expect(cents(r.medicareTax)).toBe(1606.89)
    expect(cents(r.selfEmploymentTax)).toBe(8477.73)
  })

  test('is nothing when 92.35% of the profit is under $400', () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 430 })

    expect(r.selfEmploymentTax).toBe(0)
    expect(r.totalTax).toBe(0)
  })

  test('still applies just above that floor, even with no income tax', () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 900 })

    expect(cents(r.selfEmploymentTax)).toBe(127.17)
    expect(r.incomeTax).toBe(0)
    expect(cents(r.totalTax)).toBe(127.17)
  })

  test('stops the Social Security part at $184,500 and adds 0.9% Medicare over $200,000', () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 250_000 })

    expect(cents(r.socialSecurityTax)).toBe(22878)
    expect(cents(r.medicareTax)).toBe(6695.38)
    expect(cents(r.additionalMedicareTax)).toBe(277.88)
  })

  test("counts a household's wages against the Social Security limit", () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'joint', netProfit: 90_000, wages: 150_000 })

    expect(cents(r.socialSecurityTax)).toBe(4278)
    expect(cents(r.selfEmploymentTax)).toBe(6688.34)
  })
})

describe('income tax, 2026', () => {
  test('single, $60,000 profit, no tips', () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 60_000 })

    expect(cents(r.adjustedGrossIncome)).toBe(55761.14)
    expect(r.standardDeduction).toBe(16_100)
    expect(cents(r.businessIncomeDeduction)).toBe(7932.23)
    expect(cents(r.taxableIncome)).toBe(31728.91)
    expect(cents(r.incomeTax)).toBe(3559.47)
    expect(cents(r.totalTax)).toBe(12037.2)
  })

  test('married filing jointly, $80,000 profit', () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'joint', netProfit: 80_000 })

    expect(r.standardDeduction).toBe(32_200)
    expect(cents(r.incomeTax)).toBe(3550.23)
    expect(cents(r.totalTax)).toBe(14853.87)
  })

  test('the business income deduction shrinks above $201,750 of taxable income for a barber with no employees', () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 250_000 })

    expect(cents(r.businessIncomeDeduction)).toBe(36151.78)
    expect(cents(r.incomeTax)).toBe(36508.77)
    expect(cents(r.totalTax)).toBe(66360.02)
  })

  test('the business income deduction is at least $400 when the business made $1,000 or more', () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 18_000 })

    expect(r.businessIncomeDeduction).toBe(400)
    expect(cents(r.taxableIncome)).toBe(228.34)
  })

  test('nothing is ever below zero', () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'head', netProfit: 0 })

    expect(r).toMatchObject({ selfEmploymentTax: 0, taxableIncome: 0, incomeTax: 0, totalTax: 0 })
  })
})

describe('the deduction for tips, 2026', () => {
  test('takes tips reported on a Form 1099 off taxable income, but not off self-employment tax', () => {
    const without = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 60_000 })
    const withTips = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 60_000, reportedTips: 12_000 })

    expect(withTips.tipsDeduction).toBe(12_000)
    expect(withTips.selfEmploymentTax).toBe(without.selfEmploymentTax)
    expect(cents(withTips.businessIncomeDeduction)).toBe(5532.23)
    expect(cents(withTips.incomeTax)).toBe(2407.47)
    expect(cents(without.totalTax - withTips.totalTax)).toBe(1152)
  })

  test('is nothing for tips that no Form 1099 shows', () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 60_000 })

    expect(r.tipsDeduction).toBe(0)
  })

  test('cannot be more than the business made after half of the self-employment tax', () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 5_000, reportedTips: 12_000 })

    expect(cents(r.tipsDeduction)).toBe(4646.76)
    expect(cents(r.totalTax)).toBe(706.48)
  })

  test('stops at $25,000, then loses $100 for each full $1,000 of income over $150,000', () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 200_000, reportedTips: 30_000 })

    expect(r.tipsDeduction).toBe(21_500)
    expect(cents(r.totalTax)).toBe(49302.61)
  })

  test('head of household, $45,000 profit with $6,000 of reported tips', () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'head', netProfit: 45_000, reportedTips: 6_000 })

    expect(r.tipsDeduction).toBe(6_000)
    expect(cents(r.incomeTax)).toBe(933.67)
    expect(cents(r.totalTax)).toBe(7291.97)
  })
})

describe('quarterly estimated payments for 2026', () => {
  test('are four equal parts of 90% of the year, on the four IRS dates', () => {
    const q = quarterlyPayments({ year: 2026, totalTax: 12_000 })

    expect(q.required).toBe(true)
    expect(q.payments).toEqual([
      { due: '2026-04-15', amount: 2700 },
      { due: '2026-06-15', amount: 2700 },
      { due: '2026-09-15', amount: 2700 },
      { due: '2027-01-15', amount: 2700 },
    ])
  })

  test("use last year's tax when that is the smaller amount", () => {
    const q = quarterlyPayments({ year: 2026, totalTax: 12_000, lastYear: { totalTax: 8_000, adjustedGrossIncome: 50_000 } })

    expect(q.payments.map((p) => p.amount)).toEqual([2000, 2000, 2000, 2000])
  })

  test("use 110% of last year's tax when last year's income was over $150,000", () => {
    const q = quarterlyPayments({ year: 2026, totalTax: 60_000, lastYear: { totalTax: 40_000, adjustedGrossIncome: 180_000 } })

    expect(q.payments.map((p) => p.amount)).toEqual([11000, 11000, 11000, 11000])
  })

  test('are not required when the year comes to less than $1,000', () => {
    const q = quarterlyPayments({ year: 2026, totalTax: 999 })

    expect(q.required).toBe(false)
    expect(q.payments).toEqual([])
  })

  test('are not required when last year had no tax at all', () => {
    const q = quarterlyPayments({ year: 2026, totalTax: 12_000, lastYear: { totalTax: 0, adjustedGrossIncome: 9_000 } })

    expect(q.required).toBe(false)
  })
})
