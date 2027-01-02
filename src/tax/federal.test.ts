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

// Children. Worked from the draft 2026 Schedule 8812 ("Created 4/24/26": $2,200
// a child under 17, $500 for another dependent, 5% of the income over
// $200,000 or $400,000 taken up to the next $1,000, $1,700 a child paid out
// at 15% of earned income over $2,500), its draft instructions of August 18,
// 2026 (the Earned Income Worksheet: wages plus Schedule C profit less
// Schedule 1 line 15) and Rev. Proc. 2025-32 section .06 (the earned income
// credit amounts for 2026).
describe('credits for children, 2026', () => {
  test('take the child tax credit off the income tax and pay out the rest up to $1,700 a child', () => {
    // Head of household, 60,000 of profit: income tax 2,680.67. Two children:
    // 4,400, of which 2,680.67 is used and 1,719.33 is left; 2 x 1,700 allows it.
    const r = estimateFederal({ year: 2026, filingStatus: 'head', netProfit: 60_000, children: 2 })

    expect(cents(r.incomeTax)).toBe(2680.67)
    expect(cents(r.childTaxCredit)).toBe(2680.67)
    expect(cents(r.additionalChildTaxCredit)).toBe(1719.33)
  })

  test('add the earned income credit, which shrinks as income rises', () => {
    // Earned income and adjusted gross income are both 55,761.14. Two
    // children: 7,316 less 21.06% of what is over 23,890.
    const r = estimateFederal({ year: 2026, filingStatus: 'head', netProfit: 60_000, children: 2 })

    expect(cents(r.earnedIncomeCredit)).toBe(603.94)
    // 8,477.73 + 2,680.67 - 2,680.67 - 1,719.33 - 603.94
    expect(cents(r.totalTax)).toBe(6154.46)
  })

  test('leave the tax as it was for a filer without children', () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'head', netProfit: 60_000 })

    expect(r.childTaxCredit).toBe(0)
    expect(r.additionalChildTaxCredit).toBe(0)
    expect(r.earnedIncomeCredit).toBe(0)
    expect(cents(r.totalTax)).toBe(11158.4)
  })

  test('count $500 for an older child, none of it paid out', () => {
    // One child of 17: 500 off 2,680.67 of income tax. One child's earned
    // income credit is gone by 51,593 of income.
    const older = estimateFederal({ year: 2026, filingStatus: 'head', netProfit: 60_000, olderChildren: 1 })
    expect(cents(older.childTaxCredit)).toBe(500)
    expect(older.additionalChildTaxCredit).toBe(0)
    expect(older.earnedIncomeCredit).toBe(0)
    expect(cents(older.totalTax)).toBe(10658.4)

    // A couple, 80,000 of profit, one of each: 2,200 + 500 against 3,550.23
    const both = estimateFederal({ year: 2026, filingStatus: 'joint', netProfit: 80_000, children: 1, olderChildren: 1 })
    expect(cents(both.childTaxCredit)).toBe(2700)
    expect(cents(both.totalTax)).toBe(12153.87)
  })

  test('pay out no more than 15% of earned income over $2,500', () => {
    // 12,000 of profit: earned income 11,152.23, no income tax. One child:
    // 15% of 8,652.23 is 1,297.83, under the 1,700. Earned income credit: 34%
    // of 11,152.23.
    const r = estimateFederal({ year: 2026, filingStatus: 'head', netProfit: 12_000, children: 1 })

    expect(r.childTaxCredit).toBe(0)
    expect(cents(r.additionalChildTaxCredit)).toBe(1297.83)
    expect(cents(r.earnedIncomeCredit)).toBe(3791.76)
    // More comes back than the 1,695.55 of self-employment tax.
    expect(cents(r.totalTax)).toBe(-3394.05)
  })

  test('pay out nothing on earned income of $2,500 or less', () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'head', netProfit: 2_000, children: 1 })

    expect(r.additionalChildTaxCredit).toBe(0)
    // 34% of 1,858.70
    expect(cents(r.earnedIncomeCredit)).toBe(631.96)
  })

  test('cut the child tax credit by $50 for each $1,000, or part of it, over the limit', () => {
    // A couple at 401,061.14: 1,061.14 over counts as 2,000, so 100 comes off.
    const couple = estimateFederal({ year: 2026, filingStatus: 'joint', netProfit: 60_000, spouseWages: 345_300, children: 1 })
    expect(cents(couple.childTaxCredit)).toBe(2100)

    // Single at 235,213.31: 35,213.31 over counts as 36,000, so 1,800 comes off.
    const single = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 250_000, children: 1 })
    expect(cents(single.childTaxCredit)).toBe(400)
    expect(single.additionalChildTaxCredit).toBe(0)
  })

  test("use a couple's higher line for the earned income credit, and the three-child amount", () => {
    // 40,000 of profit: 37,174.09. Three children: 8,231 less 21.06% of what
    // is over 31,160. Income tax 397.93 takes that much of the 6,600; 3 x
    // 1,700 is paid out, since 15% of 34,674.09 is more.
    const r = estimateFederal({ year: 2026, filingStatus: 'joint', netProfit: 40_000, children: 3 })

    expect(cents(r.earnedIncomeCredit)).toBe(6964.43)
    expect(cents(r.childTaxCredit)).toBe(397.93)
    expect(cents(r.additionalChildTaxCredit)).toBe(5100)
    expect(cents(r.totalTax)).toBe(-6412.61)
  })

  test('count an older child for the earned income credit', () => {
    const one = estimateFederal({ year: 2026, filingStatus: 'head', netProfit: 30_000, children: 1 })
    const two = estimateFederal({ year: 2026, filingStatus: 'head', netProfit: 30_000, children: 1, olderChildren: 1 })
    const same = estimateFederal({ year: 2026, filingStatus: 'head', netProfit: 30_000, children: 2 })

    expect(two.earnedIncomeCredit).toBeGreaterThan(one.earnedIncomeCredit)
    // 7,316 less 21.06% of what 27,880.57 is over 23,890
    expect(cents(two.earnedIncomeCredit)).toBe(6475.59)
    expect(two.earnedIncomeCredit).toBe(same.earnedIncomeCredit)
  })

  test('with three children, allow Social Security and Medicare taxes paid, less the earned income credit, when that is more', () => {
    // Schedule 8812 Part II-B. A spouse's 250,000 of wages against a business
    // loss of 220,000 leaves 30,000 earned: 15% of 27,500 is 4,125, under the
    // 5,100. Taxes taken from the wages, 11,439 + 3,625, less the 8,231
    // earned income credit, are 6,833, so the whole 5,100 is paid.
    const r = estimateFederal({ year: 2026, filingStatus: 'joint', netProfit: -220_000, spouseWages: 250_000, children: 3 })

    expect(cents(r.earnedIncomeCredit)).toBe(8231)
    expect(cents(r.additionalChildTaxCredit)).toBe(5100)
  })

  test('give no earned income credit without a child, since that one depends on age', () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 12_000 })

    expect(r.earnedIncomeCredit).toBe(0)
    expect(cents(r.totalTax)).toBe(1695.55)
  })

  test('refuse a number of children that is not a whole number from zero up', () => {
    const base = { year: 2026, filingStatus: 'head', netProfit: 60_000 } as const

    expect(() => estimateFederal({ ...base, children: -1 })).toThrow(RangeError)
    expect(() => estimateFederal({ ...base, children: 1.5 })).toThrow(RangeError)
    expect(() => estimateFederal({ ...base, olderChildren: Number.NaN })).toThrow(RangeError)
  })
})

describe('the plan for the year after, with credits', () => {
  test('asks for nothing when the credits come to more than the tax', () => {
    const r = estimateFederal({ year: 2026, filingStatus: 'head', netProfit: 30_000, children: 2 })
    // 4,238.86 + 298.45 - 298.45 - 3,400 - 6,475.59
    expect(cents(r.totalTax)).toBe(-5636.72)

    const plan = nextYearPayments({ year: 2026, totalTax: r.totalTax, adjustedGrossIncome: r.adjustedGrossIncome })
    expect(plan.required).toBe(false)
  })
})

describe('tips inside wages, 2026', () => {
  const employee = (more: object) => estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 0, ...more })

  test('are deducted like tips on a Form 1099', () => {
    // 45,000 - 16,100 - 20,000 = 8,900 at 10%
    const r = employee({ ownWages: 45_000, wageTips: 20_000 })
    expect(r.tipsDeduction).toBe(20_000)
    expect(cents(r.taxableIncome)).toBe(8_900)
    expect(cents(r.totalTax)).toBe(890)
    // Without them: 28,900 of taxable income, 1,240 + 12% x 16,500
    expect(cents(employee({ ownWages: 45_000 }).totalTax)).toBe(3_220)
  })

  test('count up to the wages they are part of', () => {
    expect(employee({ ownWages: 10_000, wageTips: 15_000 }).tipsDeduction).toBe(10_000)
  })

  test('stop at $25,000', () => {
    // 80,000 - 16,100 - 25,000 = 38,900: 1,240 + 12% x 26,500
    const r = employee({ ownWages: 80_000, wageTips: 30_000 })
    expect(r.tipsDeduction).toBe(25_000)
    expect(cents(r.totalTax)).toBe(4_420)
  })

  test('lose $100 for each $1,000 of income over $150,000', () => {
    // 10 whole thousands over: 25,000 - 1,000. Taxable 120,400:
    // 17,966 + 24% x 14,700
    const r = employee({ ownWages: 160_500, wageTips: 30_000 })
    expect(r.tipsDeduction).toBe(24_000)
    expect(cents(r.totalTax)).toBe(21_494)
  })

  test('on a joint return lower the tax of both wages', () => {
    // 105,000 - 32,200 - 20,000 = 52,800: 2,480 + 12% x 28,000
    const r = estimateFederal({ year: 2026, filingStatus: 'joint', netProfit: 0, ownWages: 45_000, wageTips: 20_000, spouseWages: 60_000 })
    expect(cents(r.totalTax)).toBe(5_840)
  })

  test('a negative amount counts as none, and one that is not a number is refused', () => {
    expect(employee({ ownWages: 45_000, wageTips: -5 }).tipsDeduction).toBe(0)
    expect(() => employee({ ownWages: 45_000, wageTips: Number.NaN })).toThrow(new RangeError('wageTips must be a number'))
  })

  test('share one $25,000 with tips on a Form 1099', () => {
    // Profit 20,000 with 5,000 of tips, wages 30,000 with 12,000 of tips.
    // 17,000 deducted. The business income deduction is what it was without
    // the wage tips: 20% x (20,000 - 1,412.96 - 5,000) = 2,717.41.
    const r = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 20_000, reportedTips: 5_000, ownWages: 30_000, wageTips: 12_000 })
    expect(r.tipsDeduction).toBe(17_000)
    expect(cents(r.businessIncomeDeduction)).toBe(2_717.41)
    expect(cents(r.totalTax)).toBe(4_110.27)
  })

  test('take the business tips off the business income first when the $25,000 is reached', () => {
    // Profit 40,000 with 20,000 of tips, wages 30,000 with 15,000 of tips:
    // 35,000 of tips, 25,000 deducted, 20,000 of it off the business income.
    // 20% x (40,000 - 2,825.91 - 20,000) = 3,434.82. Taxable 22,639.27.
    const r = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 40_000, reportedTips: 20_000, ownWages: 30_000, wageTips: 15_000 })
    expect(r.tipsDeduction).toBe(25_000)
    expect(cents(r.businessIncomeDeduction)).toBe(3_434.82)
    expect(cents(r.totalTax)).toBe(8_120.53)
  })
})
