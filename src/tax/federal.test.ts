import { describe, expect, test } from 'vitest'
import { estimateFederal, nextYearPayments, quarterlyPayments } from './federal'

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

  test("counts the barber's own wages from another job against the Social Security limit", () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 90_000, ownWages: 150_000 })

    expect(cents(r.socialSecurityTax)).toBe(4278)
    expect(cents(r.selfEmploymentTax)).toBe(6688.34)
  })

  // The limit is per person (Schedule SE is one person's form; 26 U.S.C. 1402(b)(1)).
  test("does not count a spouse's wages against that limit", () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'joint', netProfit: 90_000, spouseWages: 150_000 })

    expect(cents(r.socialSecurityTax)).toBe(10306.26)
    expect(cents(r.totalTax)).toBe(42777.53)
  })

  test("leaves a spouse's wages out of a return that is not joint", () => {
    const alone = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 60_000 })
    const withSpouse = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 60_000, spouseWages: 50_000 })

    expect(withSpouse).toEqual(alone)
  })

  test("counts both spouses' pay toward the extra 0.9% Medicare on a joint return", () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'joint', netProfit: 100_000, spouseWages: 200_000 })

    expect(cents(r.additionalMedicareTax)).toBe(381.15)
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

  // Form 8995 line 17 is "the greater of line 15 or line 16" even when less
  // than $400 of income is left; the return then stops at zero.
  test('that $400 shows in full when less income than that is left', () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 15_000 })

    expect(r.businessIncomeDeduction).toBe(400)
    expect(r.taxableIncome).toBe(0)
    expect(r.incomeTax).toBe(0)
  })

  test('a business loss comes off the wages in the household', () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: -5_000, ownWages: 60_000 })

    expect(r.selfEmploymentTax).toBe(0)
    expect(r.adjustedGrossIncome).toBe(55_000)
    expect(r.businessIncomeDeduction).toBe(0)
    expect(cents(r.totalTax)).toBe(4420)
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

describe('inputs that are not numbers', () => {
  const base = { year: 2026, filingStatus: 'single', netProfit: 60_000 } as const

  test.each([
    ['netProfit', { ...base, netProfit: NaN }],
    ['reportedTips', { ...base, reportedTips: NaN }],
    ['ownWages', { ...base, ownWages: NaN }],
    ['spouseWages', { ...base, spouseWages: Infinity }],
  ])('are refused, not turned into a wrong estimate: %s', (_name, input) => {
    expect(() => estimateFederal(input)).toThrow(RangeError)
  })

  test('are refused by the payment plan too', () => {
    expect(() => quarterlyPayments({ year: 2026, totalTax: NaN })).toThrow(RangeError)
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

  // Form 1040-ES worksheet lines 13 to 14b: tax already withheld from a
  // paycheck counts first.
  test('take off tax already withheld from wages', () => {
    const q = quarterlyPayments({ year: 2026, totalTax: 12_000, withheld: 6_000 })

    expect(q.payments.map((p) => p.amount)).toEqual([1200, 1200, 1200, 1200])
  })

  test('are not required when less than $1,000 is left after withholding', () => {
    const q = quarterlyPayments({ year: 2026, totalTax: 6_500, withheld: 6_000 })

    expect(q.required).toBe(false)
  })

  // Worksheet line 14b stops only when the result is "less than $1,000".
  test('are required when exactly $1,000 is left after withholding', () => {
    const q = quarterlyPayments({ year: 2026, totalTax: 1_028.87, withheld: 28.87 })

    expect(q.required).toBe(true)
    expect(q.payments.map((p) => p.amount)).toEqual([224.28, 224.28, 224.28, 224.28])
  })

  // Worksheet line 14a: nothing left to pay, stop.
  test('are not required when withholding already covers the whole amount', () => {
    const q = quarterlyPayments({ year: 2026, totalTax: 10_000.7, withheld: 9_000.63 })

    expect(q).toEqual({ required: false, payments: [] })
  })

  test('round each payment up, so four of them never fall short', () => {
    const q = quarterlyPayments({ year: 2026, totalTax: 1_000.01 })

    expect(q.payments.map((p) => p.amount)).toEqual([225.01, 225.01, 225.01, 225.01])
  })

  test('are not required when last year had no tax at all', () => {
    const q = quarterlyPayments({ year: 2026, totalTax: 12_000, lastYear: { totalTax: 0, adjustedGrossIncome: 9_000 } })

    expect(q.required).toBe(false)
  })
})

// The plan for the year after, from this year's figures. Internal Revenue
// Code section 6654: last year's tax, paid in four parts, is enough however
// the new year turns out ((d)(1)(B)), 110% of it when last year's income was
// over $150,000 ((d)(1)(C)); no payments when less than $1,000 would be owed
// ((e)(1)) or when last year showed no tax ((e)(2)). Dates: (c)(2), moved off
// a Saturday and a holiday by section 7503 (January 15, 2028 is a Saturday
// and the Monday is Martin Luther King Jr. Day).
describe('the payment plan for 2027, from 2026 figures', () => {
  test("is the whole of this year's tax in four equal parts, on the four dates of 2027", () => {
    // $60,000 of profit, single: 8,477.73 of self-employment tax and 3,559.47 of income tax
    const q = nextYearPayments({ year: 2026, totalTax: 12_037.2, adjustedGrossIncome: 55_761.14 })

    expect(q.required).toBe(true)
    expect(q.payments).toEqual([
      { due: '2027-04-15', amount: 3009.3 },
      { due: '2027-06-15', amount: 3009.3 },
      { due: '2027-09-15', amount: 3009.3 },
      { due: '2028-01-18', amount: 3009.3 },
    ])
  })

  test('is enough however much more is earned next year', () => {
    expect(nextYearPayments({ year: 2026, totalTax: 12_037.2, adjustedGrossIncome: 55_761.14 }).coversARise).toBe(true)
  })

  test("is 110% of this year's tax when this year's income was over $150,000", () => {
    const over = nextYearPayments({ year: 2026, totalTax: 50_000, adjustedGrossIncome: 150_000.01 })
    const at = nextYearPayments({ year: 2026, totalTax: 50_000, adjustedGrossIncome: 150_000 })

    expect(over.payments.map((p) => p.amount)).toEqual([13750, 13750, 13750, 13750])
    expect(at.payments.map((p) => p.amount)).toEqual([12500, 12500, 12500, 12500])
  })

  test('takes off tax an employer will withhold from wages', () => {
    const q = nextYearPayments({ year: 2026, totalTax: 12_037.2, adjustedGrossIncome: 95_761.14, withheld: 2_000 })

    expect(q.payments.map((p) => p.amount)).toEqual([2509.3, 2509.3, 2509.3, 2509.3])
  })

  test('asks for nothing when less than $1,000 would be owed after withholding', () => {
    expect(nextYearPayments({ year: 2026, totalTax: 999.99, adjustedGrossIncome: 9_000 })).toEqual({ required: false, payments: [], coversARise: false })
    expect(nextYearPayments({ year: 2026, totalTax: 6_500, adjustedGrossIncome: 60_000, withheld: 5_500.01 }).required).toBe(false)
    expect(nextYearPayments({ year: 2026, totalTax: 1_000, adjustedGrossIncome: 9_000 }).required).toBe(true)
  })

  test('asks for nothing when this year shows no tax', () => {
    expect(nextYearPayments({ year: 2026, totalTax: 0, adjustedGrossIncome: 0 }).required).toBe(false)
  })

  test('rounds each part up to the cent', () => {
    const q = nextYearPayments({ year: 2026, totalTax: 10_000.01, adjustedGrossIncome: 60_000 })

    expect(q.payments.map((p) => p.amount)).toEqual([2500.01, 2500.01, 2500.01, 2500.01])
  })

  test('refuses figures that are not numbers', () => {
    expect(() => nextYearPayments({ year: 2026, totalTax: NaN, adjustedGrossIncome: 0 })).toThrow(RangeError)
    expect(() => nextYearPayments({ year: 2026, totalTax: 5_000, adjustedGrossIncome: NaN })).toThrow(RangeError)
  })
})
