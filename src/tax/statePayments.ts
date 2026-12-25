// State estimated tax payments for a self-employed barber: who is asked to
// pay during the year, how much, and by which dates. One row a state, each
// read from the state's own 2026 estimated tax form and underpayment form:
//
//   Illinois        Form IL-1040-ES: "exceed $1,000"; 90% of this year or
//                   100% of last year.
//   North Carolina  Form NC-40: "will be $1,000 or more".
//   Arizona         A.R.S. 43-581: only with Arizona gross income over
//                   $75,000 ("$150,000 if a joint return is filed") in this
//                   year and the one before. Form 221: nothing under $1,000.
//   Georgia         Form 500 UET: "70% of the Amount Shown" for this year or
//                   100% of last year; no small-amount line.
//   Michigan        Form MI-1040ES: "more than $500"; 110% of last year when
//                   its income was over $150,000.
//   Pennsylvania    REV-414 (I) line 17: "$430 or greater".
//   Ohio            Form IT 1040 ES: "more than $500".
//   California      Form 540-ES: "at least $500"; 30%, 40% and 30% ("There is
//                   not a required 3rd installment payment"); 110% of last
//                   year over $150,000; this year's tax only from $1,000,000
//                   of income.
//   New York        Form IT-2105-I: "at least $300"; 110% over $150,000.
//   New Jersey      Form NJ-1040-ES: "more than $400". Form NJ-2210: 80% of
//                   this year or 100% of last year.
//   Virginia        Form 760ES: "more than $1,000"; the first payment is due
//                   May 1.
//   Indiana         Form ES-40: "more than $1,000"; 110% over $150,000.
//   Missouri        Form MO-1040ES: "$100.00 or more"; last year's tax counts
//                   only if that return "showed a tax liability".
//   Louisiana       Form IT-540ES: "exceed $1,000 for a single filer or
//                   $2,000 for joint filers". Act 307 of 2026 put 70% in
//                   place of 90% for this year's tax, from 2026.
//   Kentucky        Form 740-ES: "$500 or less, no payment is required"; 110%
//                   of last year over $150,000.
//   Minnesota       The Department's estimated tax page: "$500 or more"; Minn.
//                   Stat. 289A.25: 110% over $150,000.
//   Wisconsin       Form 1-ES: "at least $500"; no 110% rule.
//   Massachusetts   Draft 2026 Form 1 instructions: "more than $400".
//                   M.G.L. c. 62B, s. 14: 80% of this year's tax.
//   South Carolina  Form SC1040ES: "$100 or more"; 110% of last year over
//                   $150,000. S.C. Code 12-6-3910 follows the federal rules
//                   with a small amount of one hundred dollars.
//
// The amount is the smallest that keeps the state from charging a penalty or
// interest, the same idea as the federal plan. Left out: the methods for
// income that comes unevenly through the year, the rules for farmers and
// fishermen, and local taxes that are paid with the state's vouchers (Indiana
// counties, New York City, Yonkers). The income tests use federal adjusted
// gross income, which is the state's own figure or close to it for a barber.

import { amount, atLeastZero, inCents, type FilingStatus, type QuarterlyPlan } from './federal'
import type { StateCode } from './state'

type Part = readonly [due: string, share: number]

type PaymentRules = {
  // Payments are asked for when the tax still owed after withholding is at
  // least `from`, or more than `over`.
  owed: { from: number } | { over: number | Record<FilingStatus, number> }
  // The share of this year's tax that is enough.
  shareOfThisYear: number
  // Last year's tax is enough too: all of it, or this much more of it when
  // last year's income was over the line.
  higherIncome?: { over: number; shareOfLastYear: number }
  // Last year's tax does not count when that return showed no tax.
  lastYearMustHaveOwed?: boolean
  // Last year's tax does not count from this much income this year.
  thisYearOnlyFrom?: number
  // No payments unless income is over this, this year and last.
  onlyWithIncomeOver?: Record<FilingStatus, number>
  parts?: readonly Part[]
}

const QUARTERS: readonly Part[] = [
  ['2026-04-15', 0.25],
  ['2026-06-15', 0.25],
  ['2026-09-15', 0.25],
  ['2027-01-15', 0.25],
]

const OVER_150_000 = { over: 150_000, shareOfLastYear: 1.1 }

// null: the state has no income tax, so there is nothing to pay ahead.
const PAYMENT_RULES: Record<2026, Record<StateCode, PaymentRules | null>> = {
  2026: {
    AK: null,
    AZ: {
      owed: { from: 1_000 },
      shareOfThisYear: 0.9,
      onlyWithIncomeOver: { single: 75_000, joint: 150_000, head: 75_000 },
    },
    CA: {
      owed: { from: 500 },
      shareOfThisYear: 0.9,
      higherIncome: OVER_150_000,
      thisYearOnlyFrom: 1_000_000,
      parts: [
        ['2026-04-15', 0.3],
        ['2026-06-15', 0.4],
        ['2027-01-15', 0.3],
      ],
    },
    FL: null,
    GA: { owed: { over: 0 }, shareOfThisYear: 0.7 },
    IL: { owed: { over: 1_000 }, shareOfThisYear: 0.9 },
    IN: { owed: { over: 1_000 }, shareOfThisYear: 0.9, higherIncome: OVER_150_000 },
    KY: { owed: { over: 500 }, shareOfThisYear: 0.9, higherIncome: OVER_150_000 },
    LA: { owed: { over: { single: 1_000, joint: 2_000, head: 1_000 } }, shareOfThisYear: 0.7 },
    MA: { owed: { over: 400 }, shareOfThisYear: 0.8 },
    MI: { owed: { over: 500 }, shareOfThisYear: 0.9, higherIncome: OVER_150_000 },
    MN: { owed: { from: 500 }, shareOfThisYear: 0.9, higherIncome: OVER_150_000 },
    MO: { owed: { from: 100 }, shareOfThisYear: 0.9, lastYearMustHaveOwed: true },
    NC: { owed: { from: 1_000 }, shareOfThisYear: 0.9 },
    NH: null,
    NJ: { owed: { over: 400 }, shareOfThisYear: 0.8 },
    NV: null,
    NY: { owed: { from: 300 }, shareOfThisYear: 0.9, higherIncome: OVER_150_000 },
    OH: { owed: { over: 500 }, shareOfThisYear: 0.9 },
    PA: { owed: { from: 430 }, shareOfThisYear: 0.9 },
    SC: { owed: { from: 100 }, shareOfThisYear: 0.9, higherIncome: OVER_150_000 },
    SD: null,
    TN: null,
    TX: null,
    VA: {
      owed: { over: 1_000 },
      shareOfThisYear: 0.9,
      parts: [['2026-05-01', 0.25], ...QUARTERS.slice(1)],
    },
    WA: null,
    WI: { owed: { from: 500 }, shareOfThisYear: 0.9 },
    WY: null,
  },
}

export type StatePaymentsInput = {
  year: 2026
  state: StateCode
  filingStatus: FilingStatus
  // This year's state income tax, as estimated.
  stateTax: number
  // State income tax an employer will take out of wages this year.
  withheld?: number
  // This year's federal adjusted gross income.
  adjustedGrossIncome: number
  // Last year's state return, when the barber has it. It must cover all 12
  // months.
  lastYear?: { stateTax: number; adjustedGrossIncome: number }
}

export function stateEstimatedPayments(input: StatePaymentsInput): QuarterlyPlan {
  const rules = PAYMENT_RULES[input.year]?.[input.state]
  if (rules === undefined) throw new RangeError(`No checked payment rules for ${input.state} in ${input.year}`)
  const stateTax = atLeastZero(amount('stateTax', input.stateTax))
  const withheld = atLeastZero(amount('withheld', input.withheld))
  const income = amount('adjustedGrossIncome', input.adjustedGrossIncome)
  const lastYear = input.lastYear && {
    stateTax: atLeastZero(amount('lastYear.stateTax', input.lastYear.stateTax)),
    income: amount('lastYear.adjustedGrossIncome', input.lastYear.adjustedGrossIncome),
  }
  const none: QuarterlyPlan = { required: false, payments: [] }
  if (rules === null) return none

  const owed = inCents(stateTax - withheld)
  const line = 'from' in rules.owed ? rules.owed.from : typeof rules.owed.over === 'number' ? rules.owed.over : rules.owed.over[input.filingStatus]
  const enoughOwed = 'from' in rules.owed ? owed >= inCents(line) : owed > inCents(line)
  if (!enoughOwed) return none

  if (rules.onlyWithIncomeOver) {
    const line = rules.onlyWithIncomeOver[input.filingStatus]
    if (income <= line || (lastYear && lastYear.income <= line)) return none
  }

  let forTheYear = rules.shareOfThisYear * stateTax
  const lastYearCounts =
    lastYear &&
    !(rules.lastYearMustHaveOwed && lastYear.stateTax <= 0) &&
    !(rules.thisYearOnlyFrom !== undefined && income >= rules.thisYearOnlyFrom)
  if (lastYearCounts) {
    const share = rules.higherIncome && lastYear.income > rules.higherIncome.over ? rules.higherIncome.shareOfLastYear : 1
    forTheYear = Math.min(forTheYear, share * lastYear.stateTax)
  }
  const stillOwed = forTheYear - withheld
  if (inCents(stillOwed) <= 0) return none

  // Each payment is rounded up to the cent, so together they never fall
  // short. The small subtraction keeps a whole-cent amount from being pushed
  // up by the way computers store fractions.
  const parts = rules.parts ?? QUARTERS
  return { required: true, payments: parts.map(([due, share]) => ({ due, amount: Math.ceil(stillOwed * share * 100 - 1e-6) / 100 })) }
}
