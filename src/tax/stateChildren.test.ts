import { describe, expect, test } from 'vitest'
import { estimateFederal, type FederalInput, type FilingStatus } from './federal'
import { estimateState, stateInputFrom, type StateCode } from './state'

// What each state's return gives for a dependent child, tax year 2026. Each
// figure is the difference a child makes, worked by hand from the amount the
// state prints and the rate the income sits at:
//   a head of household with 60,000 of profit has 55,761.14 of federal
//   adjusted gross income (half of self-employment tax is 4,238.86), 25,288.91
//   of federal taxable income and 2,680.67 of federal income tax.
// Where each amount was read: the top of state.ts.

const cents = (n: number) => Math.round(n * 100) / 100

type Family = Pick<FederalInput, 'children' | 'olderChildren'>
type More = Pick<FederalInput, 'ownWages' | 'spouseWages' | 'reportedTips'>

function tax(state: StateCode, filingStatus: FilingStatus, netProfit: number, family: Family = {}, more: More = {}) {
  const input: FederalInput = { year: 2026, filingStatus, netProfit, ...family, ...more }
  return estimateState(stateInputFrom(state, input, estimateFederal(input))).incomeTax
}

// How much less state tax the family owes than the same filer without it.
const saves = (state: StateCode, filingStatus: FilingStatus, netProfit: number, family: Family, more: More = {}) =>
  cents(tax(state, filingStatus, netProfit, {}, more) - tax(state, filingStatus, netProfit, family, more))

const TWO = { children: 2 }

describe('an exemption for each dependent, the same as the filer has', () => {
  test.each<[StateCode, string, number]>([
    ['IL', '2 x 2,925 at 4.95%', 289.58],
    ['MI', '2 x 5,900 at 4.25%', 501.5],
    ['VA', '2 x 930 at 5.75%', 106.95],
    ['WI', '2 x 700 at 4.4%', 61.6],
    ['OK', '2 x 1,000 at 4.5%', 90],
    ['HI', '2 x 1,144 at 6.8%', 155.58],
    ['RI', '2 x 5,250 at 3.75%', 393.75],
    ['VT', '2 x 5,400 at 3.35%', 361.8],
    ['WV', '2 x 2,000 at 4.22%', 168.8],
  ])('%s: %s', (state, _working, less) => {
    expect(saves(state, 'head', 60_000, TWO)).toBe(less)
  })

  test('counts an older child the same way', () => {
    expect(saves('MI', 'head', 60_000, { olderChildren: 2 })).toBe(501.5)
    expect(saves('VA', 'head', 60_000, { children: 1, olderChildren: 1 })).toBe(106.95)
  })

  test('Illinois: none above $250,000 of income, for a dependent either', () => {
    expect(saves('IL', 'head', 0, TWO, { ownWages: 250_000 })).toBe(289.58)
    expect(saves('IL', 'head', 0, TWO, { ownWages: 250_001 })).toBe(0)
  })

  test('Ohio: the exemption for the income tier, one more for each dependent', () => {
    // 20,000 of profit and 50,000 of wages: income of 68,587.05 is in the
    // 2,150 tier, and the wages sit in the 2.75% step: 2 x 2,150 x 2.75%.
    expect(saves('OH', 'head', 20_000, TWO, { ownWages: 50_000 })).toBe(118.25)
  })

  test('Rhode Island: a dependent loses the exemption in the same fifths as the filer', () => {
    // 270,000 of wages is two steps of 7,450 over 261,000, so 60% is kept:
    // 2 x 0.6 x 5,250 at 5.99%.
    expect(saves('RI', 'head', 0, TWO, { ownWages: 270_000 })).toBe(377.37)
  })
})

describe('an amount off income for each dependent, set for dependents', () => {
  test.each<[StateCode, string, number]>([
    ['GA', '2 x 5,000 at 4.99%', 499],
    ['NY', '2 x 1,000 at 5.4%', 108],
    ['NJ', '2 x 1,500 at 2.45%', 73.5],
    ['MA', '2 x 1,000 at 5%', 100],
    ['KS', '2 x 2,320 at 5.58%', 258.91],
    ['MS', '2 x 1,500 at 4%', 120],
    ['MN', '2 x 5,300 at 5.35%', 567.1],
    ['IN', '2 x (1,000 + 1,500 for a child) at 2.95%', 147.5],
  ])('%s: %s', (state, _working, less) => {
    expect(saves(state, 'head', 60_000, TWO)).toBe(less)
  })

  test('South Carolina: 5,040 each, which here moves the income under the 5.21% step', () => {
    // 33,261.14 of taxable income is 597 + 5.21% of 3,261.14 = 766.91; less
    // 10,080 it is 23,181.14 at 1.99% = 461.30.
    expect(saves('SC', 'head', 60_000, TWO)).toBe(305.6)
  })

  test('Minnesota: 2% less for each $2,500, or part of it, of income over the line, and none past $122,500 over', () => {
    // A head of household with 310,000 of wages is 4,400 over 305,600: two
    // steps, so 96% of 5,300 = 5,088, at 9.85%.
    expect(saves('MN', 'head', 0, { children: 1 }, { ownWages: 310_000 })).toBe(501.17)
    expect(saves('MN', 'head', 0, { children: 1 }, { ownWages: 430_000 })).toBe(0)
  })

  test('Massachusetts: each dependent lifts the income with no tax by $1,000, and the eased range by $1,750', () => {
    // Head of household, two children: no tax up to 14,400 + 2,000.
    expect(tax('MA', 'head', 16_000, TWO)).toBe(0)
    expect(cents(tax('MA', 'head', 16_000))).toBe(160)
    // 20,000: 5% of 20,000 - 2,000 - 6,800 - 2,000 is 460, held to a tenth
    // of the 3,600 over 16,400.
    expect(cents(tax('MA', 'head', 20_000, TWO))).toBe(360)
  })

  test('New Mexico: a share of $2,500 at lower incomes, and $4,000 for each dependent after the first', () => {
    // 60,000 of profit is past the income for the first. Two children:
    // 4,000 x (2 - 1) at 4.3%.
    expect(saves('NM', 'head', 60_000, TWO)).toBe(172)
    expect(saves('NM', 'head', 60_000, { children: 1 })).toBe(0)
    // 40,000 of profit: income 37,174.09, so each person has
    // 2,500 - 10% x 7,174.09 = 1,782.59, at 3.2%.
    expect(saves('NM', 'head', 40_000, { children: 1 })).toBe(57.04)
    // A single filer has no line for the $4,000.
    expect(saves('NM', 'single', 60_000, TWO)).toBe(0)
  })

  test('North Carolina: an amount for each child under 17 that steps down with income', () => {
    // Head of household at 55,761.14: 2,000 a child, at 3.99%.
    expect(saves('NC', 'head', 60_000, TWO)).toBe(159.6)
    // At 27,880.57: 3,000 a child.
    expect(saves('NC', 'head', 30_000, { children: 1 })).toBe(119.7)
    // A couple at 55,761.14: 2,500. A single filer there: 1,000.
    expect(saves('NC', 'joint', 60_000, { children: 1 })).toBe(99.75)
    expect(saves('NC', 'single', 60_000, { children: 1 })).toBe(39.9)
    // None over 105,000 for a head of household, and none for an older child.
    expect(saves('NC', 'head', 0, TWO, { ownWages: 105_001 })).toBe(0)
    expect(saves('NC', 'head', 60_000, { olderChildren: 2 })).toBe(0)
  })
})

describe('a credit against the tax for each dependent', () => {
  test.each<[StateCode, string, number]>([
    ['IA', '2 x 40', 80],
    ['NE', '2 x 176', 352],
    ['DE', '2 x 110', 220],
    ['AZ', '2 x 125', 250],
  ])('%s: %s', (state, _working, less) => {
    expect(saves(state, 'head', 60_000, TWO)).toBe(less)
  })

  test('Arizona: $25 for an older child, and 5% less for each $1,000, or part of it, of income over $200,000', () => {
    expect(saves('AZ', 'head', 60_000, { olderChildren: 1 })).toBe(25)
    // 201,500 of wages is two steps over: 90% of 125.
    expect(saves('AZ', 'head', 0, { children: 1 }, { ownWages: 201_500 })).toBe(112.5)
    expect(saves('AZ', 'head', 0, { children: 1 }, { ownWages: 219_001 })).toBe(0)
    // A couple's line is 400,000.
    expect(saves('AZ', 'joint', 0, { children: 1 }, { ownWages: 300_000 })).toBe(125)
  })

  test('California: $491, losing $6 for each $2,500, or part of it, of income over the line', () => {
    // Head of household, 100,000 of profit: the tax is far more than the credit.
    expect(saves('CA', 'head', 100_000, { children: 1 })).toBe(491)
    // 390,000 of wages is 11,690 over 378,310: five steps, so 491 - 30.
    expect(saves('CA', 'head', 0, { children: 1 }, { ownWages: 390_000 })).toBe(461)
  })

  test('a credit never pays out more than the tax', () => {
    // Iowa on 9,000 of profit: no federal taxable income, so no tax to take it from.
    expect(tax('IA', 'head', 9_000, TWO)).toBe(0)
    expect(tax('CA', 'head', 30_000, TWO)).toBe(0)
  })

  test("Delaware: when a couple files in two columns, a child's credit goes where it is used", () => {
    // The barber's column owes 2,527.87 before credits and the spouse's, on
    // 5,000 of wages, owes nothing: the child's 110 comes off the barber's.
    expect(saves('DE', 'joint', 60_000, { children: 1 }, { spouseWages: 5_000 })).toBe(110)
    expect(saves('DE', 'joint', 60_000, { children: 1 }, { spouseWages: 40_000 })).toBe(110)
  })
})

describe('states whose return has nothing for a dependent', () => {
  test.each<StateCode>(['LA', 'KY', 'PA', 'CT', 'CO', 'MT', 'ND', 'ME', 'TX', 'FL'])('%s', (state) => {
    expect(saves(state, 'head', 60_000, TWO)).toBe(0)
  })
})

describe('Missouri', () => {
  test('takes off a share of the federal tax that is left after the credits for children, so its own tax is higher', () => {
    // Without children 25% of 2,680.67 comes off income: 670.17. With two,
    // the child tax credit and the earned income credit leave no federal tax
    // to take a share of, and 670.17 more is taxed at 4.7%.
    expect(cents(tax('MO', 'head', 60_000))).toBe(643.93)
    expect(cents(tax('MO', 'head', 60_000, TWO))).toBe(675.43)
  })

  test('still takes off what the credits leave', () => {
    // A couple, 150,000 of profit, one child: 2,200 comes off the federal tax
    // before Missouri takes its share. Income of 109,402.84 is in the 5% row:
    // 5% of 2,200 more is taxed, at 4.7%.
    expect(cents(tax('MO', 'joint', 150_000, { children: 1 }) - tax('MO', 'joint', 150_000))).toBe(5.17)
  })
})

describe('Nebraska', () => {
  test('never gives back more than the tax', () => {
    // 30,000 of profit: 443.21 on the schedule, less 176 for the filer. Two
    // children bring 352 more, which is more than what is left.
    expect(cents(tax('NE', 'head', 30_000))).toBe(267.21)
    expect(tax('NE', 'head', 30_000, TWO)).toBe(0)
  })
})
