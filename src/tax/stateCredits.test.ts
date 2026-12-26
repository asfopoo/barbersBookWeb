import { describe, expect, it } from 'vitest'
import { estimateFederal, type FederalInput } from './federal'
import { estimateState, stateInputFrom, youngChildUnder, type StateCode } from './state'

// What a state gives on top of its return, worked by hand from the state's
// own 2026 words (quoted in big-bets-research/job1-tax/state-facts/
// parent-credits-2026.md). The federal earned income credit itself is worked
// by hand in federal.test.ts; here a state's share is held to that figure.

const work = (state: StateCode, input: Omit<FederalInput, 'year'>, youngChildren?: number) => {
  const all: FederalInput = { year: 2026, ...input }
  const federal = estimateFederal(all)
  return { federal, state: estimateState(stateInputFrom(state, { ...all, youngChildren }, federal)) }
}

// A head of household with two children under 17 who kept $30,000. Half of
// self-employment tax is 30,000 x 0.9235 x 0.0765 = 2,119.43, so earned
// income and adjusted gross income are both 27,880.57, and the federal earned
// income credit is 7,316 - 21.06% x (27,880.57 - 23,890) = 6,475.59.
const PARENT = { filingStatus: 'head', netProfit: 30_000, children: 2 } as const

describe('credits on top of a state return', () => {
  it('the federal figure the shares below start from', () => {
    expect(work('TX', PARENT).federal.earnedIncomeCredit).toBeCloseTo(6_475.59, 2)
  })

  it('leaves a state without one as it was', () => {
    const { state } = work('NC', PARENT)
    expect(state.credits).toBe(0)
    expect(state.totalTax).toBe(state.incomeTax)
  })

  it('gives nothing in a state with no income tax', () => {
    const { state } = work('TX', PARENT)
    expect(state.credits).toBe(0)
    expect(state.totalTax).toBe(0)
  })

  it.each([
    ['CO', 0.25],
    ['HI', 0.4],
    ['IA', 0.15],
    ['IN', 0.1],
    ['KS', 0.17],
    ['LA', 0.05],
    ['MI', 0.3],
    ['MT', 0.2],
    ['NE', 0.1],
    ['NM', 0.25],
    ['RI', 0.16],
  ] as const)('%s pays out its share of the federal earned income credit', (code, share) => {
    const { federal, state } = work(code, PARENT)
    expect(state.credits).toBeCloseTo(share * federal.earnedIncomeCredit, 2)
    expect(state.totalTax).toBeCloseTo(state.incomeTax - state.credits, 2)
  })

  it('pays out past the tax, so the total can fall below zero', () => {
    // Michigan: (27,880.57 + 2,119.43 added back - 3 x 5,900) x 4.25% = 522.75,
    // less 30% of 6,475.59 = 1,942.68.
    const { state } = work('MI', PARENT)
    expect(state.incomeTax).toBeCloseTo(522.75, 2)
    expect(state.totalTax).toBeCloseTo(522.75 - 1_942.68, 2)
  })

  it('says how much of the credits is paid out whatever the tax is', () => {
    const michigan = work('MI', PARENT).state
    expect(michigan.creditsPaidOut).toBe(michigan.credits)
    const missouri = work('MO', { ...PARENT, netProfit: 60_000 }).state
    expect(missouri.credits).toBeGreaterThan(0)
    expect(missouri.creditsPaidOut).toBe(0)
  })

  it('gives no share without children, because the federal credit then depends on age', () => {
    for (const code of ['CO', 'KS', 'MI', 'CT', 'WI', 'IL', 'NJ', 'MN'] as const) {
      expect(work(code, { filingStatus: 'single', netProfit: 12_000 }).state.credits).toBe(0)
    }
  })

  it('Connecticut adds $250 for a filer with a child', () => {
    const { federal, state } = work('CT', PARENT)
    expect(state.credits).toBeCloseTo(0.4 * federal.earnedIncomeCredit + 250, 2)
    expect(state.credits).toBeCloseTo(2_840.23, 2)
  })

  it('Wisconsin goes by the number of children: 4%, 11%, 34%', () => {
    const share = (children: number, olderChildren = 0) => {
      const { federal, state } = work('WI', { filingStatus: 'head', netProfit: 30_000, children, olderChildren })
      return state.credits / federal.earnedIncomeCredit
    }
    expect(share(1)).toBeCloseTo(0.04, 6)
    expect(share(2)).toBeCloseTo(0.11, 6)
    expect(share(3)).toBeCloseTo(0.34, 6)
    expect(share(4)).toBeCloseTo(0.34, 6)
    expect(share(1, 1)).toBeCloseTo(0.11, 6)
  })
})

describe('credits that only take tax off', () => {
  it('Missouri: 20% of the federal credit, never more than the tax', () => {
    // At $45,000 the federal credit is 7,316 - 21.06% x (41,820.85 - 23,890)
    // = 3,539.76, and a fifth of it is more than Missouri's tax.
    const { federal, state } = work('MO', { ...PARENT, netProfit: 45_000 })
    expect(state.incomeTax).toBeGreaterThan(0)
    expect(0.2 * federal.earnedIncomeCredit).toBeGreaterThan(state.incomeTax)
    expect(state.credits).toBeCloseTo(state.incomeTax, 2)
    expect(state.totalTax).toBeCloseTo(0, 2)

    // At $60,000 the federal credit is 7,316 - 21.06% x (55,761.14 - 23,890)
    // = 603.90 and Missouri's fifth of it, 120.78, fits inside the tax.
    const higher = work('MO', { ...PARENT, netProfit: 60_000 })
    expect(higher.federal.earnedIncomeCredit).toBeCloseTo(603.9, 1)
    expect(higher.state.credits).toBeCloseTo(120.78, 1)
    expect(higher.state.totalTax).toBeCloseTo(higher.state.incomeTax - 120.78, 1)
  })

  it('Ohio: 30%, and a barber under $250,000 usually has no Ohio tax for it to lower', () => {
    const { state } = work('OH', PARENT)
    expect(state.incomeTax).toBe(0)
    expect(state.credits).toBe(0)

    // With $40,000 of wages on top: the tax is on the wages, and the credit
    // comes off it.
    const withWages = work('OH', { filingStatus: 'head', netProfit: 5_000, ownWages: 40_000, children: 2 })
    expect(withWages.state.incomeTax).toBeGreaterThan(0)
    expect(withWages.state.credits).toBeCloseTo(Math.min(0.3 * withWages.federal.earnedIncomeCredit, withWages.state.incomeTax), 2)
    expect(withWages.state.totalTax).toBeGreaterThanOrEqual(0)
  })

  it('South Carolina: 125% of the federal credit, $200 at most', () => {
    const { state } = work('SC', { ...PARENT, netProfit: 60_000 })
    expect(state.incomeTax).toBeGreaterThan(200)
    expect(state.credits).toBe(200)

    // 125% of a federal credit of 100 would be 125: a couple with two
    // children at the far end of the credit's range. 7,316 - 21.06% x
    // (earned - 31,160) = 100 at earned income of 65,424.01.
    const joint = work('SC', { filingStatus: 'joint', netProfit: 0, ownWages: 65_424.01, children: 2 })
    expect(joint.federal.earnedIncomeCredit).toBeCloseTo(100, 1)
    expect(joint.state.credits).toBeCloseTo(125, 1)
  })

  it('Georgia: $250 for each child under 6, never more than the tax', () => {
    expect(youngChildUnder('GA')).toBe(6)
    const none = work('GA', { ...PARENT, netProfit: 60_000 }, 0)
    const one = work('GA', { ...PARENT, netProfit: 60_000 }, 1)
    const two = work('GA', { ...PARENT, netProfit: 60_000 }, 2)
    expect(none.state.credits).toBe(0)
    expect(one.state.credits).toBe(250)
    expect(two.state.credits).toBe(500)

    // (27,880.57 - 15,000 - 2 x 5,000) x 4.99% = 143.74 of tax, all of it
    // covered by one child's $250.
    const low = work('GA', PARENT, 1)
    expect(low.state.incomeTax).toBeCloseTo(143.74, 2)
    expect(low.state.credits).toBeCloseTo(143.74, 2)
    expect(low.state.totalTax).toBeCloseTo(0, 2)
  })

  it('Kentucky: the family size credit takes off a share of the tax', () => {
    // Family of three, threshold 27,320. 27,880.57 is 102.05% of it: 90%.
    // Tax (27,880.57 - 3,360) x 3.5% = 858.22; 90% is 772.40.
    const { state } = work('KY', PARENT)
    expect(state.incomeTax).toBeCloseTo(858.22, 2)
    expect(state.credits).toBeCloseTo(772.4, 2)
    expect(state.totalTax).toBeCloseTo(85.82, 2)
  })

  it('Kentucky: all of the tax at or under the threshold, none past 133% of it', () => {
    // Single, $16,000: adjusted gross income 16,000 - 1,130.36 = 14,869.64,
    // under 15,960 for a family of one.
    const single = work('KY', { filingStatus: 'single', netProfit: 16_000 })
    expect(single.state.incomeTax).toBeGreaterThan(0)
    expect(single.state.totalTax).toBeCloseTo(0, 2)

    // Family of four or more: 33,000 x 133% = 43,890. A couple with two
    // children and 45,000 of income is past it.
    const past = work('KY', { filingStatus: 'joint', netProfit: 0, ownWages: 45_000, children: 2 })
    expect(past.state.credits).toBe(0)
    // And a family larger than four still uses the threshold for four.
    const large = work('KY', { filingStatus: 'joint', netProfit: 0, ownWages: 45_000, children: 5 })
    expect(large.state.credits).toBe(0)
    // 36,000 is 109.1% of 33,000: 70%.
    const part = work('KY', { filingStatus: 'joint', netProfit: 0, ownWages: 36_000, children: 2 })
    expect(part.state.credits).toBeCloseTo(0.7 * part.state.incomeTax, 2)
  })

  it('Oklahoma: 5% of the federal child tax credit off the tax, up to $100,000 of income', () => {
    // At $60,000 the federal child tax credit is 4,400 in all (used and paid
    // out), so 220 comes off. There is no earned income credit at that
    // income under the 2020 rules Oklahoma uses.
    const { federal, state } = work('OK', { ...PARENT, netProfit: 60_000 })
    expect(federal.childTaxCredit + federal.additionalChildTaxCredit).toBeCloseTo(4_400, 2)
    expect(state.credits).toBeCloseTo(220, 2)

    const over = work('OK', { ...PARENT, netProfit: 120_000 })
    expect(over.federal.adjustedGrossIncome).toBeGreaterThan(100_000)
    expect(over.state.credits).toBe(0)
  })

  it('Oklahoma: pays out 5% of the federal earned income credit as it stood for 2020', () => {
    // Form 511-EIC: "in effect for the 2020 income tax year". With two
    // children that was 5,920 at most, less 21.06% of income over 19,330:
    // 5,920 - 21.06% x (27,880.57 - 19,330) = 4,119.25, and 5% is 205.96.
    // The child credit, 5% of the federal one, comes off the tax besides.
    const two = work('OK', PARENT)
    const childCredit = 0.05 * (two.federal.childTaxCredit + two.federal.additionalChildTaxCredit)
    expect(two.state.incomeTax).toBeGreaterThan(childCredit)
    expect(two.state.credits - childCredit).toBeCloseTo(205.96, 2)

    // One child, $15,000 kept: earned income 13,940.28 is past the 10,540
    // where the 2020 credit tops out at 3,584. 5% is 179.20.
    expect(work('OK', { filingStatus: 'head', netProfit: 15_000, children: 1 }).state.credits).toBeCloseTo(179.2, 2)

    // A couple with three children and 30,000 of wages: 6,660 less 21.06% of
    // the 4,780 over 25,220 = 5,653.33, and 5% is 282.67.
    const couple = work('OK', { filingStatus: 'joint', netProfit: 0, ownWages: 30_000, children: 3 })
    expect(couple.state.credits - Math.min(couple.state.incomeTax, 0.05 * (couple.federal.childTaxCredit + couple.federal.additionalChildTaxCredit))).toBeCloseTo(282.67, 2)
  })
})

describe('Pennsylvania', () => {
  it('forgives a share of the tax by income and dependents, and pays out 10% of the federal credit', () => {
    // Unmarried with two dependents: all of it up to 25,500, then 10 points
    // less for each $250 or part of it. 26,000 is two steps over: 80%.
    // Tax 26,000 x 3.07% = 798.20; forgiven 638.56.
    // Federal credit: earned 26,000 - 1,836.77 = 24,163.23;
    // 7,316 - 21.06% x 273.23 = 7,258.46; a tenth is 725.85.
    const { federal, state } = work('PA', { ...PARENT, netProfit: 26_000 })
    expect(state.incomeTax).toBeCloseTo(798.2, 2)
    expect(federal.earnedIncomeCredit).toBeCloseTo(7_258.46, 1)
    expect(state.credits).toBeCloseTo(638.56 + 725.85, 1)
    expect(state.totalTax).toBeCloseTo(798.2 - 638.56 - 725.85, 1)
  })

  it('steps down at each $250 and ends $2,250 over', () => {
    const forgiven = (netProfit: number) => {
      const { state, federal } = work('PA', { ...PARENT, netProfit })
      return (state.credits - 0.1 * federal.earnedIncomeCredit) / state.incomeTax
    }
    expect(forgiven(25_500)).toBeCloseTo(1, 6)
    expect(forgiven(25_500.01)).toBeCloseTo(0.9, 6)
    expect(forgiven(25_750)).toBeCloseTo(0.9, 6)
    expect(forgiven(27_750)).toBeCloseTo(0.1, 6)
    expect(forgiven(27_750.01)).toBeCloseTo(0, 6)
  })

  it('starts a couple at $13,000 and a filer alone at $6,500', () => {
    const couple = work('PA', { filingStatus: 'joint', netProfit: 13_000 })
    expect(couple.state.totalTax).toBeCloseTo(0, 2)
    const alone = work('PA', { filingStatus: 'single', netProfit: 6_500 })
    expect(alone.state.totalTax).toBeCloseTo(0, 2)
    const aloneOver = work('PA', { filingStatus: 'single', netProfit: 9_000 })
    expect(aloneOver.state.credits).toBe(0)
  })
})

describe('where the filer takes the better of two', () => {
  it('Delaware: 20% off the tax, or 4.5% paid out', () => {
    // Enough tax for the 20%: it wins.
    const higher = work('DE', { ...PARENT, netProfit: 50_000 })
    expect(higher.state.incomeTax).toBeGreaterThan(0.2 * higher.federal.earnedIncomeCredit)
    expect(higher.state.credits).toBeCloseTo(0.2 * higher.federal.earnedIncomeCredit, 2)

    // No tax to take it off: the 4.5% is paid out.
    const low = work('DE', { ...PARENT, netProfit: 12_000 })
    expect(low.state.incomeTax).toBe(0)
    expect(low.state.credits).toBeCloseTo(0.045 * low.federal.earnedIncomeCredit, 2)
    expect(low.state.totalTax).toBeLessThan(0)
  })

  it('Virginia: 20% of the federal credit paid out, or $300 a person off the tax at low income', () => {
    const parent = work('VA', PARENT)
    expect(parent.state.credits).toBeCloseTo(0.2 * parent.federal.earnedIncomeCredit, 2)

    // Single, no children, $14,000: adjusted gross income 13,010.93, under
    // the 15,960 line for one person. Tax on 13,010.93 - 8,750 - 930 =
    // 3,330.93 is 60 + 3% x 330.93 = 69.93, and the $300 covers it.
    const alone = work('VA', { filingStatus: 'single', netProfit: 14_000 })
    expect(alone.state.incomeTax).toBeCloseTo(69.93, 2)
    expect(alone.state.credits).toBeCloseTo(69.93, 2)
    expect(alone.state.totalTax).toBeCloseTo(0, 2)

    // Over the line for one person: nothing.
    const over = work('VA', { filingStatus: 'single', netProfit: 18_000 })
    expect(over.state.credits).toBe(0)
  })
})

describe('credits for children', () => {
  it('Illinois: 20% of the federal credit, and 40% more of that with a child under 12', () => {
    expect(youngChildUnder('IL')).toBe(12)
    expect(work('IL', PARENT, 0).state.credits).toBeCloseTo(1_295.12, 2)
    expect(work('IL', PARENT, 1).state.credits).toBeCloseTo(1_813.16, 2)
    expect(work('IL', PARENT, 2).state.credits).toBeCloseTo(1_813.16, 2)
  })

  it('Massachusetts: 40% of the federal credit and $440 for each child under 13', () => {
    expect(youngChildUnder('MA')).toBe(13)
    const none = work('MA', PARENT, 0)
    expect(none.state.credits).toBeCloseTo(0.4 * none.federal.earnedIncomeCredit, 2)
    expect(work('MA', PARENT, 2).state.credits).toBeCloseTo(0.4 * none.federal.earnedIncomeCredit + 880, 2)
    // The $440 does not need earnings in the range of the federal credit.
    expect(work('MA', { ...PARENT, netProfit: 150_000 }, 1).state.credits).toBe(440)
  })

  it('Maine: 25% of the federal credit, and $305 a dependent, doubled under 6', () => {
    // The amount rises with prices and the 2026 one is not printed yet: this
    // is the $305 of the 2025 instructions.
    expect(youngChildUnder('ME')).toBe(6)
    const base = work('ME', PARENT, 0)
    expect(base.state.credits).toBeCloseTo(0.25 * base.federal.earnedIncomeCredit + 610, 2)
    expect(work('ME', PARENT, 1).state.credits).toBeCloseTo(0.25 * base.federal.earnedIncomeCredit + 915, 2)
    const withOlder = work('ME', { ...PARENT, olderChildren: 1 }, 0)
    expect(withOlder.state.credits).toBeCloseTo(0.25 * withOlder.federal.earnedIncomeCredit + 915, 2)
  })

  it('Maine: the dependent credit loses $20 for each $500, or part of it, over the line', () => {
    // Head of household, wages of 126,200: 1,200 over 125,000 is three steps,
    // so 60 comes off 610.
    const { state } = work('ME', { filingStatus: 'head', netProfit: 0, ownWages: 126_200, children: 2 }, 0)
    expect(state.credits).toBeCloseTo(550, 2)
    const gone = work('ME', { filingStatus: 'head', netProfit: 0, ownWages: 141_000, children: 2 }, 0)
    expect(gone.state.credits).toBe(0)
  })

  it('Minnesota: 4% of earnings up to $9,690, $1,800 a child, less 12% of income over the line', () => {
    // 387.60 + 3,600 = 3,987.60, and 27,880.57 is under 32,680.
    expect(work('MN', PARENT).state.credits).toBeCloseTo(3_987.6, 2)
    // At $60,000: earned 55,761.14 (the greater of the two income figures);
    // 12% x (55,761.14 - 32,680) = 2,769.74; 3,987.60 - 2,769.74 = 1,217.86.
    expect(work('MN', { ...PARENT, netProfit: 60_000 }).state.credits).toBeCloseTo(1_217.86, 1)
    // A couple starts losing it at 38,770.
    const couple = work('MN', { filingStatus: 'joint', netProfit: 0, ownWages: 40_000, children: 1 })
    expect(couple.state.credits).toBeCloseTo(387.6 + 1_800 - 0.12 * (40_000 - 38_770), 2)
  })

  it('Minnesota: older children bring $1,020, $2,330 or $2,770, and alone lose 9%', () => {
    const older = (olderChildren: number, netProfit = 20_000) =>
      work('MN', { filingStatus: 'head', netProfit, olderChildren }).state.credits
    expect(older(1)).toBeCloseTo(387.6 + 1_020, 2)
    expect(older(2)).toBeCloseTo(387.6 + 2_330, 2)
    expect(older(3)).toBeCloseTo(387.6 + 2_770, 2)
    expect(older(4)).toBeCloseTo(387.6 + 2_770, 2)
    // 40,000 kept: earned 37,174.09; 9% x (37,174.09 - 32,680) = 404.47.
    expect(older(1, 40_000)).toBeCloseTo(387.6 + 1_020 - 404.47, 1)
    const mixed = work('MN', { filingStatus: 'head', netProfit: 40_000, children: 1, olderChildren: 1 }).state.credits
    expect(mixed).toBeCloseTo(387.6 + 1_020 + 1_800 - 0.12 * (37_174.09 - 32_680), 1)
  })

  it('New Jersey: 40% of the federal credit, and a credit for each child under 6 by taxable income', () => {
    expect(youngChildUnder('NJ')).toBe(6)
    // Taxable income 30,000 - 1,000 - 2 x 1,500 = 26,000: $1,250 a child.
    const none = work('NJ', PARENT, 0)
    expect(none.state.taxableIncome).toBe(26_000)
    expect(none.state.credits).toBeCloseTo(0.4 * none.federal.earnedIncomeCredit, 2)
    expect(work('NJ', PARENT, 1).state.credits).toBeCloseTo(0.4 * none.federal.earnedIncomeCredit + 1_250, 2)

    const child = (netProfit: number) => {
      const { federal, state } = work('NJ', { ...PARENT, netProfit }, 1)
      return state.credits - 0.4 * federal.earnedIncomeCredit
    }
    expect(child(34_000)).toBeCloseTo(1_250, 2) // taxable 30,000
    expect(child(38_000)).toBeCloseTo(1_000, 2) // 34,000
    expect(child(50_000)).toBeCloseTo(750, 2) // 46,000
    expect(child(60_000)).toBeCloseTo(500, 2) // 56,000
    expect(child(80_000)).toBeCloseTo(250, 2) // 76,000
    expect(child(84_000)).toBeCloseTo(250, 2) // 80,000
    expect(child(84_001)).toBeCloseTo(0, 2)
  })

  it('Vermont: 38% of the federal credit, and $1,000 for each child of 6 or under', () => {
    expect(youngChildUnder('VT')).toBe(7)
    const none = work('VT', PARENT, 0)
    expect(none.state.credits).toBeCloseTo(0.38 * none.federal.earnedIncomeCredit, 2)
    expect(work('VT', PARENT, 2).state.credits).toBeCloseTo(0.38 * none.federal.earnedIncomeCredit + 2_000, 2)
    // Wages of 130,500: 5,500 over 125,000 is six steps of $20 off each
    // child's $1,000.
    const high = work('VT', { filingStatus: 'head', netProfit: 0, ownWages: 130_500, children: 2 }, 2)
    expect(high.state.credits).toBeCloseTo(2 * (1_000 - 120), 2)
    const gone = work('VT', { filingStatus: 'head', netProfit: 0, ownWages: 175_000, children: 2 }, 2)
    expect(gone.state.credits).toBe(0)
  })
})

describe('New York', () => {
  it('gives a small household credit off the tax at low incomes, to anyone', () => {
    // Single, $15,000: adjusted gross income 13,940.28, in the $45 row.
    const { state } = work('NY', { filingStatus: 'single', netProfit: 15_000 })
    expect(state.incomeTax).toBeGreaterThan(45)
    expect(state.credits).toBe(45)
    expect(work('NY', { filingStatus: 'single', netProfit: 32_000 }).state.credits).toBe(0)
  })

  it('pays out 30% of the federal credit less the household credit used, and the child credit', () => {
    // Three people at 27,880.57: household credit 50. So the tax falls by 50,
    // the earned income credit is 30% x 6,475.59 - 50 = 1,892.68, and two
    // children from 4 to 16 bring 500 each.
    const { state } = work('NY', PARENT, 0)
    expect(state.incomeTax).toBeGreaterThan(50)
    expect(state.credits).toBeCloseTo(50 + 1_892.68 + 1_000, 2)
    expect(youngChildUnder('NY')).toBe(4)
    expect(work('NY', PARENT, 1).state.credits).toBeCloseTo(50 + 1_892.68 + 1_500, 2)
  })

  it('shrinks the child credit by $16.50 for each whole $1,000 over the line', () => {
    // Wages of 80,500 count as 80,000: five thousands over 75,000.
    const { state } = work('NY', { filingStatus: 'head', netProfit: 0, ownWages: 80_500, children: 2 }, 0)
    expect(state.credits).toBeCloseTo(1_000 - 82.5, 2)
    const couple = work('NY', { filingStatus: 'joint', netProfit: 0, ownWages: 110_900, children: 1 }, 1)
    expect(couple.state.credits).toBeCloseTo(1_000, 2)
  })

  it('sizes the household credit for a larger family', () => {
    // A couple with six children, wages of 21,000: 8 people in the row to
    // 22,000 is 120 + 10.
    const { state } = work('NY', { filingStatus: 'joint', netProfit: 0, ownWages: 21_000, children: 6 }, 0)
    expect(state.incomeTax).toBe(0)
    // No tax for it to lower, so it is not used, and the earned income credit
    // is paid whole.
    expect(state.credits).toBeCloseTo(0.3 * work('NY', { filingStatus: 'joint', netProfit: 0, ownWages: 21_000, children: 6 }).federal.earnedIncomeCredit + 6 * 500, 2)
  })
})

describe('South Carolina', () => {
  it('takes as much again off income for a dependent under 6 (Schedule ADJ line c)', () => {
    expect(youngChildUnder('SC')).toBe(6)
    // A head of household who kept $90,000: adjusted gross income 83,641.71.
    // 23,641.71 over 60,000 cuts the 22,500 deduction by 6,440, to 16,060.
    // Taxable with two dependents: 83,641.71 - 16,060 - 10,080 = 57,501.71,
    // tax 597 + 5.21% x 27,501.71 = 2,029.84. One of them under 6 takes
    // 5,040 more off: 5.21% of it is 262.58.
    const none = work('SC', { ...PARENT, netProfit: 90_000 }, 0).state
    const one = work('SC', { ...PARENT, netProfit: 90_000 }, 1).state
    expect(none.incomeTax).toBeCloseTo(2_029.84, 2)
    expect(none.taxableIncome - one.taxableIncome).toBeCloseTo(5_040, 2)
    expect(none.incomeTax - one.incomeTax).toBeCloseTo(262.58, 2)
  })
})

describe('young children', () => {
  it('are asked about only where a state credit turns on a younger age', () => {
    expect(youngChildUnder('TX')).toBeUndefined()
    expect(youngChildUnder('PA')).toBeUndefined()
    expect(youngChildUnder('MN')).toBeUndefined()
  })

  it('never number more than the children under 17', () => {
    expect(work('GA', { ...PARENT, netProfit: 60_000 }, 5).state.credits).toBe(500)
    expect(work('GA', { filingStatus: 'head', netProfit: 60_000, olderChildren: 2 }, 2).state.credits).toBe(0)
  })

  it('refuses a count that is not a whole number from zero up', () => {
    expect(() => work('GA', PARENT, -1)).toThrow(RangeError)
    expect(() => work('GA', PARENT, 1.5)).toThrow(RangeError)
  })
})
