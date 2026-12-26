import { describe, expect, test } from 'vitest'
import { COVERED_STATES, type StateCode } from './state'
import { stateEstimatedPayments, stateNextYearPayments } from './statePayments'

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
//   Iowa            2026 IA 1040ES instructions and Form IA 2210
//   Oklahoma        Form OW-8-ES
//   Connecticut     2026 Form CT-1040ES
//   Colorado        2026 Form DR 0104EP
//   Kansas          2026 Form K-40ES
//   Nebraska        2026 and 2027 Form 1040N-ES
//   New Mexico      Form PIT-ES instructions (the 2025 edition, with 2026 dates)
//   Hawaii          2026 Form N-11 instructions
//   Montana         Publication 1 for 2026, and for 2027
//   Delaware        2026 Form PIT-EST instructions
//   Maine           2026 Form 1040ES-ME
//   Rhode Island    2026 Form RI-1040ES; 2025 Form RI-2210
//   Vermont         2026 Form IN-114 and its instructions
//   West Virginia   Form IT-140ES instructions; 2025 Form IT-210
//   North Dakota    2026 Form ND-1ES
//   Mississippi     2025 Form 80-100 instructions and Form 80-320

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
    ['CO', 'more than $1,000', 1_000, 1_000.01, 175.01],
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
    ['CT', '$1,000 or more', 999.99, 1_000, 225],
    ['IA', '$1,000 or more', 999.99, 1_000, 225],
    ['KS', '$500 or more', 499.99, 500, 112.5],
    ['NE', '$500 or more', 499.99, 500, 112.5],
    ['NM', '$1,000 or more', 999.99, 1_000, 225],
    ['MT', '$500 or more', 499.99, 500, 112.5],
    ['ND', '$1,000 or more', 999.99, 1_000, 225],
    ['ME', '$1,000 or more', 999.99, 1_000, 225],
    ['RI', '$250 or more', 249.99, 250, 50],
    ['VT', '$500 or more', 499.99, 500, 112.5],
    ['WV', '$600 or more', 599.99, 600, 135],
  ] as const)('%s asks for them when the tax still owed is %s', (state, _words, notYet, enough, first) => {
    expect(plan(state, { tax: notYet })).toEqual({ required: false, payments: [] })
    expect(plan(state, { tax: enough }).required).toBe(true)
    expect(amounts(state, { tax: enough })[0]).toBe(first)
  })

  test('have no small-amount line in Georgia, which asks for 70% of the year', () => {
    expect(amounts('GA', { tax: 2_000 })).toEqual([350, 350, 350, 350])
    expect(amounts('GA', { tax: 1 })).toEqual([0.18, 0.18, 0.18, 0.18])
  })

  test("are 70% of the year in Colorado, or 110% of last year's tax over $150,000 of income", () => {
    expect(plan('CO', { tax: 2_000 }).payments).toEqual(USUAL_DATES.map((due) => ({ due, amount: 350 })))
    expect(amounts('CO', { tax: 9_000, lastYear: { tax: 4_000, agi: 150_000 } })).toEqual([1000, 1000, 1000, 1000])
    expect(amounts('CO', { tax: 9_000, lastYear: { tax: 4_000, agi: 150_000.01 } })).toEqual([1100, 1100, 1100, 1100])
  })

  test('are 60% of the year in Hawaii, due on the 20th, from $500 owed', () => {
    expect(plan('HI', { tax: 499.99 }).required).toBe(false)
    expect(plan('HI', { tax: 2_000 }).payments).toEqual([
      { due: '2026-04-20', amount: 300 },
      { due: '2026-06-20', amount: 300 },
      { due: '2026-09-20', amount: 300 },
      { due: '2027-01-20', amount: 300 },
    ])
    expect(amounts('HI', { tax: 9_000, lastYear: { tax: 4_000, agi: 200_000 } })).toEqual([1000, 1000, 1000, 1000])
  })

  test('are 80% of the year in Rhode Island', () => {
    expect(amounts('RI', { tax: 2_000 })).toEqual([400, 400, 400, 400])
  })

  test('starts on April 30 in Delaware, from more than $800 owed', () => {
    expect(plan('DE', { tax: 800 }).required).toBe(false)
    expect(plan('DE', { tax: 2_000 }).payments).toEqual([
      { due: '2026-04-30', amount: 450 },
      { due: '2026-06-15', amount: 450 },
      { due: '2026-09-15', amount: 450 },
      { due: '2027-01-15', amount: 450 },
    ])
    // 110% of last year when that income was over 150,000
    expect(amounts('DE', { tax: 9_000, lastYear: { tax: 4_000, agi: 200_000 } })).toEqual([1100, 1100, 1100, 1100])
  })

  test("asks for nothing in Maine when last year's tax was under $1,000", () => {
    expect(plan('ME', { tax: 3_000, lastYear: { tax: 999.99, agi: 60_000 } }).required).toBe(false)
    expect(amounts('ME', { tax: 3_000, lastYear: { tax: 1_000, agi: 60_000 } })).toEqual([250, 250, 250, 250])
  })

  test("asks for nothing in North Dakota when last year's tax was under $1,000", () => {
    expect(plan('ND', { tax: 3_000, lastYear: { tax: 999.99, agi: 60_000 } }).required).toBe(false)
    expect(amounts('ND', { tax: 3_000, lastYear: { tax: 1_000, agi: 60_000 } })).toEqual([250, 250, 250, 250])
  })

  test("are 80% of the year in Mississippi, asked for when the year's tax is over $200", () => {
    expect(plan('MS', { tax: 200 }).required).toBe(false)
    expect(amounts('MS', { tax: 200.01 })).toEqual([40.01, 40.01, 40.01, 40.01])
    expect(plan('MS', { tax: 2_000 }).payments).toEqual(USUAL_DATES.map((due) => ({ due, amount: 400 })))
    // The line is on the year's tax, not on what is left after withholding
    expect(amounts('MS', { tax: 250, withheld: 100 })).toEqual([25, 25, 25, 25])
    // Nothing once 80% is withheld
    expect(plan('MS', { tax: 2_000, withheld: 1_600 }).required).toBe(false)
  })

  test("take last year's tax in Mississippi when it is less, unless last year had none", () => {
    expect(amounts('MS', { tax: 2_000, lastYear: { tax: 1_200, agi: 200_000 } })).toEqual([300, 300, 300, 300])
    expect(amounts('MS', { tax: 2_000, lastYear: { tax: 0, agi: 20_000 } })).toEqual([400, 400, 400, 400])
  })

  test('are 80% of the year in New Jersey', () => {
    expect(amounts('NJ', { tax: 2_000 })).toEqual([400, 400, 400, 400])
  })

  test('are due at the end of the month in Iowa', () => {
    expect(plan('IA', { tax: 2_400 }).payments).toEqual([
      { due: '2026-04-30', amount: 540 },
      { due: '2026-06-30', amount: 540 },
      { due: '2026-09-30', amount: 540 },
      { due: '2027-01-31', amount: 540 },
    ])
  })

  test("take 110% of last year's tax in Iowa over $150,000 of income, and 100% in Connecticut and Oklahoma", () => {
    const lastYear = { tax: 4_000, agi: 150_000.01 }
    expect(amounts('IA', { tax: 9_000, lastYear })).toEqual([1100, 1100, 1100, 1100])
    expect(amounts('CT', { tax: 9_000, lastYear })).toEqual([1000, 1000, 1000, 1000])
    expect(amounts('OK', { tax: 9_000, lastYear })).toEqual([1000, 1000, 1000, 1000])
    expect(amounts('NE', { tax: 9_000, lastYear })).toEqual([1100, 1100, 1100, 1100])
    expect(amounts('KS', { tax: 9_000, lastYear })).toEqual([1000, 1000, 1000, 1000])
    expect(amounts('NM', { tax: 9_000, lastYear })).toEqual([1000, 1000, 1000, 1000])
    expect(amounts('MT', { tax: 9_000, lastYear })).toEqual([1000, 1000, 1000, 1000])
    expect(amounts('ND', { tax: 9_000, lastYear })).toEqual([1000, 1000, 1000, 1000])
    expect(amounts('ME', { tax: 9_000, lastYear })).toEqual([1000, 1000, 1000, 1000])
    expect(amounts('RI', { tax: 9_000, lastYear })).toEqual([1000, 1000, 1000, 1000])
    expect(amounts('VT', { tax: 9_000, lastYear })).toEqual([1000, 1000, 1000, 1000])
    expect(amounts('WV', { tax: 9_000, lastYear })).toEqual([1000, 1000, 1000, 1000])
  })

  test('are 70% of the year in Oklahoma, asked for from $500 owed and $1,000 of tax', () => {
    expect(amounts('OK', { tax: 3_000 })).toEqual([525, 525, 525, 525])
    // 70% of 3,000 is 2,100; 1,000 is withheld
    expect(amounts('OK', { tax: 3_000, withheld: 1_000 })).toEqual([275, 275, 275, 275])
    expect(plan('OK', { tax: 3_000, withheld: 2_500.01 }).required).toBe(false)
    // No interest is charged when the return shows less than $1,000 of tax
    expect(plan('OK', { tax: 999.99 }).required).toBe(false)
    expect(amounts('OK', { tax: 1_000 })).toEqual([175, 175, 175, 175])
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
    expect(() => plan('OR' as StateCode, { tax: 1_000 })).toThrow(RangeError)
    expect(() => plan('IL', { tax: Number.NaN })).toThrow(RangeError)
    expect(() => plan('IL', { tax: 5_000, agi: Number.NaN })).toThrow(RangeError)
    expect(() => plan('IL', { tax: 5_000, lastYear: { tax: Number.NaN, agi: 1 } })).toThrow(RangeError)
  })
})

// The plan for the year after, from this year's figures: last year's tax is
// enough in every one of these states (the forms listed at the top), so the
// plan rests on a tax that is already known. The rules are this year's until
// each state posts its 2027 form. Dates: the state's usual ones, moved off a
// Saturday and a holiday (May 1, 2027 and January 15, 2028 are Saturdays,
// and January 17, 2028 is Martin Luther King Jr. Day).
const DATES_2027 = ['2027-04-15', '2027-06-15', '2027-09-15', '2028-01-18']

type ThisYear = { tax: number; withheld?: number; agi?: number; status?: 'single' | 'joint' | 'head' }

const next = (state: StateCode, y: ThisYear) =>
  stateNextYearPayments({
    year: 2026,
    state,
    filingStatus: y.status ?? 'single',
    stateTax: y.tax,
    withheld: y.withheld,
    adjustedGrossIncome: y.agi ?? 60_000,
  })

const nextAmounts = (state: StateCode, y: ThisYear) => next(state, y).payments.map((p) => p.amount)

describe('the state payment plan for 2027, from 2026 figures', () => {
  test("is the whole of this year's tax in four equal parts, on the four dates of 2027", () => {
    const p = next('IL', { tax: 2_500 })

    expect(p.required).toBe(true)
    expect(p.coversARise).toBe(true)
    expect(p.payments).toEqual(DATES_2027.map((due) => ({ due, amount: 625 })))
  })

  test('is the whole tax even where a smaller share of the new year would do', () => {
    // Georgia, Louisiana and Colorado ask for 70% of the year, New Jersey and Massachusetts for 80%
    for (const code of ['GA', 'LA', 'CO', 'NJ', 'MA'] as const) expect(nextAmounts(code, { tax: 2_400 })).toEqual([600, 600, 600, 600])
  })

  test("is 110% of this year's tax over $150,000 of income, where the state says so", () => {
    expect(nextAmounts('MI', { tax: 8_000, agi: 150_000.01 })).toEqual([2200, 2200, 2200, 2200])
    expect(nextAmounts('MI', { tax: 8_000, agi: 150_000 })).toEqual([2000, 2000, 2000, 2000])
    expect(nextAmounts('CO', { tax: 8_000, agi: 150_000.01 })).toEqual([2200, 2200, 2200, 2200])
    // Nebraska's 2027 form says so in as many words
    expect(next('NE', { tax: 8_000, agi: 150_000.01 }).payments).toEqual(DATES_2027.map((due) => ({ due, amount: 2200 })))
    expect(nextAmounts('KS', { tax: 8_000, agi: 200_000 })).toEqual([2000, 2000, 2000, 2000])
    // Illinois has no such rule
    expect(nextAmounts('IL', { tax: 8_000, agi: 200_000 })).toEqual([2000, 2000, 2000, 2000])
  })

  test('asks for nothing where the state has no income tax', () => {
    expect(next('TX', { tax: 0 })).toEqual({ required: false, payments: [], coversARise: false })
  })

  test("asks for nothing when this year's tax is under the state's line", () => {
    expect(next('IL', { tax: 1_000 }).required).toBe(false)
    expect(next('IL', { tax: 1_000.01 }).required).toBe(true)
    expect(next('MO', { tax: 0 }).required).toBe(false)
  })

  test('takes off tax an employer will withhold from wages', () => {
    expect(nextAmounts('IL', { tax: 2_500, withheld: 500 })).toEqual([500, 500, 500, 500])
    expect(next('IL', { tax: 2_500, withheld: 1_500 }).required).toBe(false)
  })

  test('falls on the last day of the month in Iowa', () => {
    expect(next('IA', { tax: 2_400 }).payments.map((p) => p.due)).toEqual(['2027-04-30', '2027-06-30', '2027-09-30', '2028-01-31'])
  })

  test('falls on the 20th in Hawaii, or the Monday after', () => {
    // June 20, 2027 is a Sunday
    expect(next('HI', { tax: 2_400 }).payments).toEqual([
      { due: '2027-04-20', amount: 600 },
      { due: '2027-06-21', amount: 600 },
      { due: '2027-09-20', amount: 600 },
      { due: '2028-01-20', amount: 600 },
    ])
  })

  test('starts on April 30 in Delaware', () => {
    expect(next('DE', { tax: 2_400 }).payments.map((p) => p.due)).toEqual(['2027-04-30', '2027-06-15', '2027-09-15', '2028-01-18'])
  })

  test('asks for nothing in Maine when this year stays under $1,000 of tax', () => {
    expect(next('ME', { tax: 999.99 }).required).toBe(false)
    expect(nextAmounts('ME', { tax: 1_000 })).toEqual([250, 250, 250, 250])
  })

  test('asks for nothing in North Dakota when this year stays under $1,000 of tax', () => {
    expect(next('ND', { tax: 999.99 }).required).toBe(false)
    expect(nextAmounts('ND', { tax: 1_000 })).toEqual([250, 250, 250, 250])
  })

  test('is four equal parts in Montana, on the four dates its 2027 publication gives', () => {
    expect(next('MT', { tax: 2_400 }).payments).toEqual(DATES_2027.map((due) => ({ due, amount: 600 })))
  })

  test("asks for nothing in Mississippi when this year's tax is $200 or less", () => {
    expect(next('MS', { tax: 200 }).required).toBe(false)
    expect(next('MS', { tax: 200.01 }).payments).toEqual(DATES_2027.map((due) => ({ due, amount: 50.01 })))
    expect(nextAmounts('MS', { tax: 2_400 })).toEqual([600, 600, 600, 600])
  })

  test('asks for nothing in Oklahoma under $1,000 of tax', () => {
    expect(next('OK', { tax: 999.99 }).required).toBe(false)
    expect(nextAmounts('OK', { tax: 1_000 })).toEqual([250, 250, 250, 250])
  })

  test('starts on May 3 in Virginia, because May 1 is a Saturday', () => {
    expect(next('VA', { tax: 2_400 }).payments.map((p) => p.due)).toEqual(['2027-05-03', '2027-06-15', '2027-09-15', '2028-01-18'])
  })

  test('comes in three parts of 30%, 40% and 30% in California', () => {
    expect(next('CA', { tax: 10_000, agi: 200_000 }).payments).toEqual([
      { due: '2027-04-15', amount: 3300 },
      { due: '2027-06-15', amount: 4400 },
      { due: '2028-01-18', amount: 3300 },
    ])
  })

  test('cannot rest on this year in California from $1,000,000 of income', () => {
    const p = next('CA', { tax: 100_000, agi: 1_000_000 })

    // 90% of the tax, on the guess that next year matches this one
    expect(p.payments.map((x) => x.amount)).toEqual([27_000, 36_000, 27_000])
    expect(p.coversARise).toBe(false)
  })

  test('asks for nothing in Arizona at or under $75,000 of income, $150,000 for a couple', () => {
    expect(next('AZ', { tax: 1_800, agi: 75_000 }).required).toBe(false)
    expect(nextAmounts('AZ', { tax: 1_800, agi: 80_000 })).toEqual([450, 450, 450, 450])
    expect(next('AZ', { tax: 3_000, agi: 150_000, status: 'joint' }).required).toBe(false)
  })

  test('rounds each part up to the cent', () => {
    expect(nextAmounts('IL', { tax: 2_500.01 })).toEqual([625.01, 625.01, 625.01, 625.01])
  })

  test('has a plan for every covered state', () => {
    for (const code of COVERED_STATES) expect(() => next(code, { tax: 3_000, agi: 200_000 })).not.toThrow()
  })

  test('gives every payment a date in 2027 or in January 2028', () => {
    for (const code of COVERED_STATES) {
      for (const p of next(code, { tax: 3_000, agi: 200_000, status: 'joint' }).payments) expect(p.due, code).toMatch(/^(2027-\d\d|2028-01)-\d\d$/)
    }
  })

  test('refuses a state that has not been checked', () => {
    expect(() => next('ZZ' as StateCode, { tax: 3_000 })).toThrow(RangeError)
  })
})
