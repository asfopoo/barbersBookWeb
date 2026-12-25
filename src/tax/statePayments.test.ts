import { describe, expect, test } from 'vitest'
import { COVERED_STATES, type StateCode } from './state'
import { stateEstimatedPayments } from './statePayments'

// Expected figures are worked by hand from each state's own 2026 estimated
// tax form and its underpayment form:
//
//   Illinois        Form IL-1040-ES
//   North Carolina  Form NC-40
//   Arizona         A.R.S. 43-581 and Form 221
//   Georgia         Form 500-ES and Form 500 UET
//   Michigan        Form MI-1040ES
//   Pennsylvania    REV-413 (I) and REV-414 (I)
//   Ohio            Form IT 1040 ES
//   California      Form 540-ES instructions
//   New York        Form IT-2105-I
//   New Jersey      Form NJ-1040-ES and Form NJ-2210
//   Virginia        Form 760ES
//   Indiana         Form ES-40 and Schedule IT-2210
//   Missouri        Form MO-1040ES
//   Louisiana       Form IT-540ES instructions; Act 307 of 2026 (70%)
//   Kentucky        Form 740-ES instructions
//   Minnesota       the Department's estimated tax page; Minn. Stat. 289A.25
//   Wisconsin       Form 1-ES instructions
//   South Carolina  Form SC1040ES; S.C. Code 12-6-3910
//   Massachusetts   Draft 2026 Form 1 instructions; M.G.L. c. 62B, s. 14

const USUAL_DATES = ['2026-04-15', '2026-06-15', '2026-09-15', '2027-01-15']

type Year = { tax: number; withheld?: number; agi?: number; status?: 'single' | 'joint' | 'head'; lastYear?: { tax: number; agi: number } }

const plan = (state: StateCode, y: Year) =>
  stateEstimatedPayments({
    year: 2026,
    state,
    filingStatus: y.status ?? 'single',
    stateTax: y.tax,
    withheld: y.withheld,
    adjustedGrossIncome: y.agi ?? 60_000,
    lastYear: y.lastYear && { stateTax: y.lastYear.tax, adjustedGrossIncome: y.lastYear.agi },
  })

const amounts = (state: StateCode, y: Year) => plan(state, y).payments.map((p) => p.amount)

describe('state estimated payments for 2026', () => {
  test('are four equal parts of 90% of the year, on the usual four dates', () => {
    const p = plan('IL', { tax: 2_400 })

    expect(p.required).toBe(true)
    expect(p.payments).toEqual(USUAL_DATES.map((due) => ({ due, amount: 540 })))
  })

  // What is still owed after withholding, and the first payment it leads to.
  test.each([
    ['IL', 'more than $1,000', 1_000, 1_000.01, 225.01],
    ['VA', 'more than $1,000', 1_000, 1_000.01, 225.01],
    ['IN', 'more than $1,000', 1_000, 1_000.01, 225.01],
    ['NC', '$1,000 or more', 999.99, 1_000, 225],
    ['MI', 'more than $500', 500, 500.01, 112.51],
    ['KY', 'more than $500', 500, 500.01, 112.51],
    ['MN', '$500 or more', 499.99, 500, 112.5],
    ['WI', 'at least $500', 499.99, 500, 112.5],
    ['SC', '$100 or more', 99.99, 100, 22.5],
    ['OH', 'more than $500', 500, 500.01, 112.51],
    ['CA', 'at least $500', 499.99, 500, 135],
    ['PA', '$430 or greater', 429.99, 430, 96.75],
    ['NJ', 'more than $400', 400, 400.01, 80.01],
    ['NY', 'at least $300', 299.99, 300, 67.5],
    ['MO', '$100 or more', 99.99, 100, 22.5],
  ] as const)('%s asks for them when the tax still owed is %s', (state, _words, notYet, enough, first) => {
    expect(plan(state, { tax: notYet })).toEqual({ required: false, payments: [] })
    expect(plan(state, { tax: enough }).required).toBe(true)
    expect(amounts(state, { tax: enough })[0]).toBe(first)
  })

  test('have no small-amount line in Georgia, which asks for 70% of the year', () => {
    expect(amounts('GA', { tax: 2_000 })).toEqual([350, 350, 350, 350])
    expect(amounts('GA', { tax: 1 })).toEqual([0.18, 0.18, 0.18, 0.18])
  })

  test('are 80% of the year in New Jersey', () => {
    expect(amounts('NJ', { tax: 2_000 })).toEqual([400, 400, 400, 400])
  })

  test('are 80% of the year in Massachusetts, asked for over $400 owed', () => {
    expect(plan('MA', { tax: 400 }).required).toBe(false)
    expect(amounts('MA', { tax: 2_000 })).toEqual([400, 400, 400, 400])
  })

  test('are 70% of the year in Louisiana, asked for over $1,000 owed, or $2,000 for a couple', () => {
    expect(plan('LA', { tax: 1_000 }).required).toBe(false)
    // 70% of 1,000.01 is 700.007
    expect(amounts('LA', { tax: 1_000.01 })).toEqual([175.01, 175.01, 175.01, 175.01])
    expect(plan('LA', { tax: 1_000.01, status: 'head' }).required).toBe(true)
    expect(plan('LA', { tax: 2_000, status: 'joint' }).required).toBe(false)
    expect(amounts('LA', { tax: 2_000.01, status: 'joint' })).toEqual([350.01, 350.01, 350.01, 350.01])
  })

  test('count what an employer withholds', () => {
    // 90% of 5,000 is 4,500; 2,000 is withheld
    expect(amounts('IL', { tax: 5_000, withheld: 2_000 })).toEqual([625, 625, 625, 625])
    // Only 900 is still owed
    expect(plan('IL', { tax: 5_000, withheld: 4_100 }).required).toBe(false)
  })

  describe("with last year's return", () => {
    const lastYear = { tax: 6_000, agi: 180_000 }

    test("use last year's tax when that is the smaller amount", () => {
      expect(amounts('IL', { tax: 10_000, lastYear })).toEqual([1500, 1500, 1500, 1500])
      // No 110% rule in Wisconsin or Louisiana either
      expect(amounts('WI', { tax: 10_000, lastYear })).toEqual([1500, 1500, 1500, 1500])
      expect(amounts('LA', { tax: 10_000, lastYear })).toEqual([1500, 1500, 1500, 1500])
    })

    test.each(['MI', 'NY', 'IN', 'KY', 'MN', 'SC'] as const)("%s asks for 110% of it when last year's income was over 150,000 dollars", (state) => {
      expect(amounts(state, { tax: 10_000, lastYear })).toEqual([1650, 1650, 1650, 1650])
      expect(amounts(state, { tax: 10_000, lastYear: { tax: 6_000, agi: 150_000 } })).toEqual([1500, 1500, 1500, 1500])
    })

    test('ask for nothing when last year had no tax', () => {
      expect(plan('IL', { tax: 3_000, lastYear: { tax: 0, agi: 20_000 } }).required).toBe(false)
    })

    test('except in Missouri, where last year only counts if it showed tax', () => {
      expect(amounts('MO', { tax: 1_000, lastYear: { tax: 0, agi: 20_000 } })).toEqual([225, 225, 225, 225])
      expect(amounts('MO', { tax: 1_000, lastYear: { tax: 600, agi: 20_000 } })).toEqual([150, 150, 150, 150])
    })
  })

  describe('in California', () => {
    test('are 30%, 40% and 30%, with no September payment', () => {
      expect(plan('CA', { tax: 5_000 }).payments).toEqual([
        { due: '2026-04-15', amount: 1350 },
        { due: '2026-06-15', amount: 1800 },
        { due: '2027-01-15', amount: 1350 },
      ])
    })

    test("use 110% of last year's tax when last year's income was over $150,000", () => {
      expect(amounts('CA', { tax: 10_000, lastYear: { tax: 6_000, agi: 180_000 } })).toEqual([1980, 2640, 1980])
    })

    test("cannot use last year's tax once this year's income reaches $1,000,000", () => {
      const lastYear = { tax: 10_000, agi: 400_000 }

      expect(amounts('CA', { tax: 90_000, agi: 999_999, lastYear })).toEqual([3300, 4400, 3300])
      expect(amounts('CA', { tax: 90_000, agi: 1_000_000, lastYear })).toEqual([24_300, 32_400, 24_300])
    })
  })

  test('start on May 1 in Virginia', () => {
    expect(plan('VA', { tax: 2_000 }).payments).toEqual(
      ['2026-05-01', '2026-06-15', '2026-09-15', '2027-01-15'].map((due) => ({ due, amount: 450 })),
    )
  })

  describe('in Arizona', () => {
    test('are asked for only when income is over $75,000 this year and last', () => {
      expect(plan('AZ', { tax: 1_300, agi: 60_000 }).required).toBe(false)
      expect(plan('AZ', { tax: 1_600, agi: 75_000, lastYear: { tax: 1_500, agi: 80_000 } }).required).toBe(false)
      expect(plan('AZ', { tax: 1_600, agi: 80_000, lastYear: { tax: 1_500, agi: 75_000 } }).required).toBe(false)
      // The smaller of 90% of 1,600 and last year's 1,500
      expect(amounts('AZ', { tax: 1_600, agi: 80_000, lastYear: { tax: 1_500, agi: 80_000 } })).toEqual([360, 360, 360, 360])
    })

    test('use $150,000 for a couple', () => {
      const lastYear = { tax: 3_000, agi: 160_000 }

      expect(plan('AZ', { tax: 3_000, agi: 150_000, status: 'joint', lastYear }).required).toBe(false)
      expect(plan('AZ', { tax: 3_000, agi: 150_001, status: 'joint', lastYear }).required).toBe(true)
      expect(plan('AZ', { tax: 3_000, agi: 150_001, status: 'head', lastYear }).required).toBe(true)
    })

    test("go by this year's income when last year's is not known", () => {
      expect(amounts('AZ', { tax: 1_600, agi: 80_000 })).toEqual([360, 360, 360, 360])
    })

    test('are not asked for when less than $1,000 is owed', () => {
      expect(plan('AZ', { tax: 999.99, agi: 80_000 }).required).toBe(false)
    })
  })

  test('are never asked for where there is no income tax', () => {
    for (const state of ['AK', 'FL', 'NH', 'NV', 'SD', 'TN', 'TX', 'WA', 'WY'] as const) {
      expect(plan(state, { tax: 0 }), state).toEqual({ required: false, payments: [] })
    }
  })

  test('have rules for every state the engine covers', () => {
    for (const state of COVERED_STATES) {
      expect(() => plan(state, { tax: 5_000, agi: 200_000 }), state).not.toThrow()
    }
  })

  test('refuse a state that has not been checked, and an amount that is not a number', () => {
    expect(() => plan('CO' as StateCode, { tax: 1_000 })).toThrow(RangeError)
    expect(() => plan('IL', { tax: Number.NaN })).toThrow(RangeError)
    expect(() => plan('IL', { tax: 5_000, agi: Number.NaN })).toThrow(RangeError)
    expect(() => plan('IL', { tax: 5_000, lastYear: { tax: Number.NaN, agi: 1 } })).toThrow(RangeError)
  })
})
