import { describe, expect, test } from 'vitest'
import { estimateTaxes } from './estimate'
import type { StateCode } from './state'

// One call from the calculator page's answers to everything it shows. The
// figures are worked by hand from the 2026 federal rules (the sources are
// listed in federal.test.ts) and each state's own (state.test.ts):
//
//   $60,000 of profit, single: self-employment tax 8,477.73, federal income
//   tax 3,559.47, so 12,037.20 for the year.
//   $40,000 of wages and nothing else, single: 40,000 - 16,100 = 23,900 of
//   taxable income, 1,240 + 12% x 11,500 = 2,620.00.
//   Both together: adjusted gross income 95,761.14; business income deduction
//   20% x 55,761.14 = 11,152.23; taxable income 68,508.91; income tax
//   5,800 + 22% x 18,108.91 = 9,783.96; with self-employment tax, 18,261.69.

const cents = (n: number) => Math.round(n * 100) / 100

describe('the whole estimate for a year', () => {
  test('adds self-employment tax, federal income tax and state income tax', () => {
    const texas = estimateTaxes({ year: 2026, state: 'TX', filingStatus: 'single', netProfit: 60_000 })
    const massachusetts = estimateTaxes({ year: 2026, state: 'MA', filingStatus: 'single', netProfit: 60_000 })

    expect(cents(texas.totalTax)).toBe(12_037.2)
    // Massachusetts: 5% of 53,600 is 2,680.00
    expect(cents(massachusetts.totalTax)).toBe(14_717.2)
  })

  test('carries the federal and the state estimate it was built from', () => {
    const e = estimateTaxes({ year: 2026, state: 'MA', filingStatus: 'single', netProfit: 60_000 })

    expect(cents(e.federal.selfEmploymentTax)).toBe(8_477.73)
    expect(cents(e.federal.incomeTax)).toBe(3_559.47)
    expect(cents(e.state.incomeTax)).toBe(2_680)
  })

  test('hands a state the federal figures it starts from', () => {
    // Colorado: 4.4% of 31,728.91 of federal taxable income is 1,396.07
    const profit = estimateTaxes({ year: 2026, state: 'CO', filingStatus: 'single', netProfit: 60_000 })
    expect(cents(profit.state.incomeTax)).toBe(1396.07)
    expect(cents(profit.totalTax)).toBe(13_433.27)

    // 350,000 of wages: 333,900 of federal taxable income, and Colorado puts
    // back 15,100 of the standard deduction: 4.4% of 349,000
    const wages = estimateTaxes({ year: 2026, state: 'CO', filingStatus: 'single', netProfit: 0, ownWages: 350_000 })
    expect(cents(wages.state.incomeTax)).toBe(15_356)
  })

  test('holds Nebraska to the federal income tax, which tips can bring to nothing', () => {
    const plain = estimateTaxes({ year: 2026, state: 'NE', filingStatus: 'single', netProfit: 60_000 })
    expect(cents(plain.state.incomeTax)).toBe(1657.59)
    expect(cents(plain.totalTax)).toBe(13_694.79)

    // 30,000 of profit, 12,000 of it tips: 27,880.57 - 16,100 - 12,000 leaves
    // no federal taxable income, so no federal income tax and no Nebraska tax
    const tipped = estimateTaxes({ year: 2026, state: 'NE', filingStatus: 'single', netProfit: 30_000, reportedTips: 12_000 })
    expect(tipped.federal.incomeTax).toBe(0)
    expect(tipped.state.incomeTax).toBe(0)
  })

  test('works Rhode Island, Vermont and West Virginia from federal adjusted gross income', () => {
    const of = (state: 'RI' | 'VT' | 'WV') => estimateTaxes({ year: 2026, state, filingStatus: 'single', netProfit: 60_000 })

    expect(cents(of('RI').state.incomeTax)).toBe(1474.17)
    expect(cents(of('RI').totalTax)).toBe(13_511.37)
    // Vermont's figure holds its Child Care Contribution, 60.95
    expect(cents(of('VT').state.incomeTax)).toBe(1485.07)
    expect(cents(of('VT').totalTax)).toBe(13_522.27)
    expect(cents(of('WV').state.incomeTax)).toBe(1687.22)
    expect(cents(of('WV').totalTax)).toBe(13_724.42)
  })

  test('works Mississippi from profit less half of self-employment tax', () => {
    // 4% x (55,761.14 - 2,300 - 6,000 - 10,000) = 1,498.45
    const e = estimateTaxes({ year: 2026, state: 'MS', filingStatus: 'single', netProfit: 60_000 })
    expect(cents(e.state.incomeTax)).toBe(1498.45)
    expect(cents(e.totalTax)).toBe(13_535.64)
    // A couple with 40,000 of the spouse's wages: each has an untaxed 10,000
    const couple = estimateTaxes({ year: 2026, state: 'MS', filingStatus: 'joint', netProfit: 60_000, spouseWages: 40_000 })
    expect(cents(couple.state.incomeTax)).toBe(2366.45)
  })

  test('works Delaware and Maine from federal adjusted gross income', () => {
    const de = estimateTaxes({ year: 2026, state: 'DE', filingStatus: 'single', netProfit: 60_000 })
    expect(cents(de.state.incomeTax)).toBe(2417.87)
    expect(cents(de.totalTax)).toBe(14_455.07)
    const me = estimateTaxes({ year: 2026, state: 'ME', filingStatus: 'single', netProfit: 60_000 })
    expect(cents(me.state.incomeTax)).toBe(2085.88)
    expect(cents(me.totalTax)).toBe(14_123.08)
  })

  test('leaves the business income deduction out in Montana and keeps it in North Dakota', () => {
    // Montana: 4.7% x (55,761.14 - 16,100) = 1,864.07
    const mt = estimateTaxes({ year: 2026, state: 'MT', filingStatus: 'single', netProfit: 60_000 })
    expect(cents(mt.state.incomeTax)).toBe(1864.07)
    expect(cents(mt.totalTax)).toBe(13_901.27)
    // North Dakota: federal taxable income 31,728.91 is under 49,575
    const nd = estimateTaxes({ year: 2026, state: 'ND', filingStatus: 'single', netProfit: 60_000 })
    expect(nd.state.incomeTax).toBe(0)
    expect(cents(nd.totalTax)).toBe(12_037.2)
    // Wages of 120,000: 103,900 of federal taxable income; 1.95% x 54,325
    expect(cents(estimateTaxes({ year: 2026, state: 'ND', filingStatus: 'single', netProfit: 0, ownWages: 120_000 }).state.incomeTax)).toBe(1059.34)
  })

  test('hands New Mexico the federal standard deduction it takes off', () => {
    // 55,761.14 - 16,100 = 39,661.14; 1,165.50 + 4.7% x 6,161.14 = 1,455.07
    const e = estimateTaxes({ year: 2026, state: 'NM', filingStatus: 'single', netProfit: 60_000 })
    expect(cents(e.state.incomeTax)).toBe(1455.07)
    expect(cents(e.totalTax)).toBe(13_492.27)
  })

  test('names the local taxes that are not in the figure', () => {
    expect(estimateTaxes({ year: 2026, state: 'KY', filingStatus: 'single', netProfit: 60_000 }).state.notInThisEstimate).toEqual(['ky-local-occupational-tax'])
  })
})

describe('the share of profit to put away', () => {
  test('is the year\'s tax over the profit when the business is the only income', () => {
    const e = estimateTaxes({ year: 2026, state: 'MA', filingStatus: 'single', netProfit: 60_000 })

    expect(cents(e.fromTheBusiness.tax)).toBe(14_717.2)
    // 14,717.20 / 60,000
    expect(e.fromTheBusiness.shareOfProfit).toBeCloseTo(0.24529, 5)
  })

  test('counts only what the business adds when there are wages too', () => {
    const e = estimateTaxes({ year: 2026, state: 'TX', filingStatus: 'single', netProfit: 60_000, ownWages: 40_000 })

    expect(cents(e.totalTax)).toBe(18_261.69)
    // 18,261.69 less the 2,620.00 the wages alone would bring
    expect(cents(e.fromTheBusiness.tax)).toBe(15_641.69)
    expect(e.fromTheBusiness.shareOfProfit).toBeCloseTo(0.26069, 5)
  })

  test('is zero when the business made nothing or lost money', () => {
    expect(estimateTaxes({ year: 2026, state: 'TX', filingStatus: 'single', netProfit: 0 }).fromTheBusiness.shareOfProfit).toBe(0)
    expect(estimateTaxes({ year: 2026, state: 'TX', filingStatus: 'single', netProfit: -5_000, ownWages: 40_000 }).fromTheBusiness.shareOfProfit).toBe(0)
  })
})

describe('what to put away', () => {
  const withWages = { year: 2026, state: 'TX', filingStatus: 'single', netProfit: 60_000, ownWages: 40_000 } as const

  test('is the year\'s tax when the business is the only income', () => {
    const e = estimateTaxes({ year: 2026, state: 'MA', filingStatus: 'single', netProfit: 60_000 })

    expect(cents(e.putAway.tax)).toBe(14_717.2)
    expect(e.putAway.shareOfProfit).toBeCloseTo(0.24529, 5)
    expect(e.putAway.byWhatIsLeft).toBe(false)
  })

  test('is what the business adds while more than that is left to pay', () => {
    // Nothing was taken out of the wages: all 18,261.69 is left to pay, and
    // the business adds 15,641.69 of it.
    const e = estimateTaxes(withWages)

    expect(cents(e.putAway.tax)).toBe(15_641.69)
    expect(e.putAway.shareOfProfit).toBeCloseTo(0.26069, 5)
    expect(e.putAway.byWhatIsLeft).toBe(false)
  })

  test('is no more than what is left to pay after the paychecks', () => {
    // The wages alone bring 2,620.00 of tax and 5,000.00 was taken out of
    // them: 2,380.00 would have come back. 18,261.69 less 5,000.00 is left.
    const e = estimateTaxes({ ...withWages, federalWithheld: 5_000 })

    expect(cents(e.putAway.tax)).toBe(13_261.69)
    // 13,261.69 / 60,000
    expect(e.putAway.shareOfProfit).toBeCloseTo(0.22103, 5)
    expect(e.putAway.byWhatIsLeft).toBe(true)
  })

  test('does not take money back from one side off what the other is still owed', () => {
    // A couple in Massachusetts: 20,000.00 came out of the spouse's
    // paychecks for the IRS, 5,729.20 more than the year's federal tax, and
    // 1,500.00 for the state, 2,860.00 short. The IRS part comes back after
    // the return. Massachusetts is still owed, and that is what to put away.
    const e = estimateTaxes({
      year: 2026,
      state: 'MA',
      filingStatus: 'joint',
      netProfit: 60_000,
      spouseWages: 40_000,
      federalWithheld: 20_000,
      stateWithheld: 1_500,
    })

    expect(cents(e.leftToPay.federal)).toBe(-5_729.2)
    expect(cents(e.leftToPay.state)).toBe(2_860)
    expect(cents(e.putAway.tax)).toBe(2_860)
    // 2,860.00 / 60,000
    expect(e.putAway.shareOfProfit).toBeCloseTo(0.04767, 5)
    expect(e.putAway.byWhatIsLeft).toBe(true)
  })

  test('nor a credit the state pays out off what the IRS is owed', () => {
    // Minnesota pays its credit for children past the tax: a single parent
    // of three with no paycheck owes the IRS 908.29 and gets 2,922.01 back
    // from the state.
    const e = estimateTaxes({ year: 2026, state: 'MN', filingStatus: 'head', netProfit: 55_000, children: 3 })

    expect(cents(e.leftToPay.federal)).toBe(908.29)
    expect(cents(e.leftToPay.state)).toBe(-2_922.01)
    expect(cents(e.putAway.tax)).toBe(908.29)
    expect(e.putAway.byWhatIsLeft).toBe(true)
  })

  test('is nothing when the paychecks already paid the year', () => {
    const e = estimateTaxes({ ...withWages, federalWithheld: 20_000 })

    expect(e.putAway.shareOfProfit).toBe(0)
    expect(e.putAway.byWhatIsLeft).toBe(true)
  })
})

describe('what is left to pay with the return', () => {
  test('is the tax less what employers took out of wages, federal and state apart', () => {
    const e = estimateTaxes({
      year: 2026,
      state: 'MA',
      filingStatus: 'single',
      netProfit: 60_000,
      federalWithheld: 3_000,
      stateWithheld: 500,
    })

    expect(cents(e.leftToPay.federal)).toBe(9_037.2)
    expect(cents(e.leftToPay.state)).toBe(2_180)
  })

  test('goes below zero when more was taken out than the tax comes to', () => {
    const e = estimateTaxes({ year: 2026, state: 'TX', filingStatus: 'single', netProfit: 0, ownWages: 40_000, federalWithheld: 3_000 })

    expect(cents(e.leftToPay.federal)).toBe(-380)
  })
})

describe('the plan for the year after', () => {
  test('is the federal plan and the state plan, each from its own tax', () => {
    const e = estimateTaxes({ year: 2026, state: 'MA', filingStatus: 'single', netProfit: 60_000 })

    expect(e.nextYear.federal.payments).toEqual([
      { due: '2027-04-15', amount: 3009.3 },
      { due: '2027-06-15', amount: 3009.3 },
      { due: '2027-09-15', amount: 3009.3 },
      { due: '2028-01-18', amount: 3009.3 },
    ])
    expect(e.nextYear.state.payments.map((p) => p.amount)).toEqual([670, 670, 670, 670])
  })

  test('takes off what employers will take out of wages', () => {
    const e = estimateTaxes({ year: 2026, state: 'TX', filingStatus: 'single', netProfit: 60_000, ownWages: 40_000, federalWithheld: 3_000 })

    // (18,261.69 - 3,000) / 4, rounded up
    expect(e.nextYear.federal.payments.map((p) => p.amount)).toEqual([3815.43, 3815.43, 3815.43, 3815.43])
    expect(e.nextYear.state.required).toBe(false)
  })
})

// A head of household with two children under 17 who kept $30,000 (the
// figures are worked in stateCredits.test.ts): Michigan's tax is 522.75 and
// its earned income credit 1,942.68.
describe("the state's credits on top of its return", () => {
  const parent = { year: 2026, filingStatus: 'head', netProfit: 30_000, children: 2 } as const

  test("come off the year's tax and what is left for the return, below zero when more is paid out", () => {
    const e = estimateTaxes({ ...parent, state: 'MI' })

    expect(cents(e.state.totalTax)).toBe(-1419.93)
    expect(cents(e.totalTax)).toBe(cents(e.federal.totalTax + e.state.totalTax))
    expect(cents(e.leftToPay.state)).toBe(-1419.93)
  })

  test('count the young children the state asks about', () => {
    const georgia = (youngChildren: number) => estimateTaxes({ ...parent, netProfit: 60_000, state: 'GA', youngChildren }).state.credits

    expect(georgia(0)).toBe(0)
    expect(georgia(2)).toBe(500)
  })

  test('lower the payments for the year after', () => {
    // Missouri at $45,000: tax of more than the $100 from which it asks for
    // payments, all of it taken off by its working family credit.
    const e = estimateTaxes({ ...parent, netProfit: 45_000, state: 'MO' })

    expect(e.state.incomeTax).toBeGreaterThan(100)
    expect(cents(e.state.totalTax)).toBe(0)
    expect(e.nextYear.state.required).toBe(false)
  })

  test('are part of what the business adds', () => {
    // Without the business there is no earned income, so no credit either:
    // the business adds the tax less the credit.
    const e = estimateTaxes({ ...parent, state: 'MI' })

    expect(cents(e.fromTheBusiness.tax)).toBe(cents(e.totalTax))
  })
})

test('refuses a state that has not been checked', () => {
  expect(() => estimateTaxes({ year: 2026, state: 'ZZ' as StateCode, filingStatus: 'single', netProfit: 60_000 })).toThrow(RangeError)
})

test('counts tips inside wages on the federal return and in a state that follows it', () => {
  // Arizona: 2.5% of what the federal return taxes. 8,900 x 2.5% = 222.50.
  const withTips = estimateTaxes({ year: 2026, state: 'AZ', filingStatus: 'single', netProfit: 0, ownWages: 45_000, wageTips: 20_000 })
  const without = estimateTaxes({ year: 2026, state: 'AZ', filingStatus: 'single', netProfit: 0, ownWages: 45_000 })
  expect(cents(withTips.totalTax)).toBe(1_112.5)
  expect(cents(without.totalTax)).toBe(3_942.5)
  // California taxes tips in full: its part does not move.
  const california = (more: object) => estimateTaxes({ year: 2026, state: 'CA', filingStatus: 'single', netProfit: 0, ownWages: 45_000, ...more }).state.totalTax
  expect(california({ wageTips: 20_000 })).toBe(california({}))
})
