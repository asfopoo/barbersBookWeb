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
//   Vermont         2026 Form IN-114 instructions: "100% of last year's tax
//                   liability or 2) 90% of this year's"; nothing charged
//                   when what is due "is less than $500".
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
//   West Virginia   Form IT-140ES instructions (2023, still the posted
//                   edition): "at least $600"; 2025 Form IT-210: 90% of this
//                   year or 100% of last year.
//   Wisconsin       Form 1-ES: "at least $500"; no 110% rule.
//   Massachusetts   Draft 2026 Form 1 instructions: "more than $400".
//                   M.G.L. c. 62B, s. 14: 80% of this year's tax.
//   Iowa            2026 IA 1040ES: "$1,000 or more"; due at the end of the
//                   month ("Installment 4 01/31/2027"); 110% of last year
//                   over $150,000. Form IA 2210: 90% of this year.
//   Oklahoma        Form OW-8-ES: "$500 or more"; "70% of your current year's
//                   tax liability"; no interest "if the tax shown on the
//                   return is less than $1,000".
//   Connecticut     2026 Form CT-1040ES: $1,000 or more; 90% of this year or
//                   100% of last year.
//   Colorado        2026 Form DR 0104EP: "more than $1,000"; "70% of the
//                   actual net Colorado tax liability"; 110% of last year
//                   over $150,000.
//   Kansas          2026 Form K-40ES: "$500 or more"; 90% of this year or
//                   100% of last year.
//   Delaware        2026 Form PIT-EST instructions: owed "can reasonably be
//                   expected to exceed $800.00"; 90% of this year, or 100%
//                   of last year, "110%" over "$150,000"; "April 30, June
//                   15, September 15, and January 15".
//   Maine           2026 Form 1040ES-ME: "$1,000 or more and if your tax
//                   liability for the prior year was also $1,000 or more";
//                   90% of this year or all of last year.
//   Montana         Publication 1 for 2026: "If the result is less than
//                   $500, stop here"; 90% of this year or 100% of last year.
//                   Publication 1 for 2027 keeps the rules and the days.
//   North Dakota    2026 Form ND-1ES: only when last year's net tax was
//                   "equal to or more than $1,000" and this year's balance is
//                   too; 90% of this year or 100% of last year. It also
//                   asks that federal estimated tax be due, which it is for
//                   anyone self-employed who owes this much.
//   Nebraska        2026 Form 1040N-ES: "by $500 or more"; 90% of this year;
//                   110% of last year over $150,000. The 2027 form is posted
//                   and says the same, with "April 15, 2027, June 15, 2027,
//                   September 15, 2027, and January 15, 2028".
//   New Mexico      Form PIT-ES instructions (the 2025 edition, which gives
//                   the 2026 dates): no penalty "under $1,000"; 90% of this
//                   year or 100% of last year.
//   Hawaii          2026 Form N-11 instructions: "at least $500"; 60% of
//                   this year or 100% of last year; due on the 20th, and the
//                   same rules and days for 2027.
//   Rhode Island    2026 Form RI-1040ES: "$250 or more"; an installment is
//                   short when under "80%" of it is paid. 2025 Form RI-2210:
//                   or last year's tax, if less.
//   Mississippi     2025 Form 80-100 instructions (the newest): payments
//                   when under "80 percent (80%)" of the tax is withheld
//                   "and if your annual tax liability exceeds $200.00". 2025
//                   Form 80-320: "the lesser of" 80% of this year and last
//                   year's tax; "If line 3 is zero", 80% of this year.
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

import { amount, atLeastZero, inCents, type FilingStatus, type NextYearPlan, type QuarterlyPlan } from './federal'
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
  // No payments when the year's tax is under this.
  onlyWithTaxFrom?: number
  // No payments unless the year's tax is over this.
  onlyWithTaxOver?: number
  // No payments when the tax of the year before was under this.
  onlyWithLastYearTaxFrom?: number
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

// The same dates a year on, moved off a Saturday and a holiday: May 1, 2027
// and January 15, 2028 are Saturdays, and January 17, 2028 is Martin Luther
// King Jr. Day. To be read against each state's 2027 form once it is posted.
const A_YEAR_ON: Record<string, string> = {
  '2026-04-15': '2027-04-15',
  '2026-05-01': '2027-05-03',
  '2026-06-15': '2027-06-15',
  '2026-09-15': '2027-09-15',
  '2027-01-15': '2028-01-18',
  '2026-04-30': '2027-04-30',
  '2026-06-30': '2027-06-30',
  '2026-09-30': '2027-09-30',
  '2027-01-31': '2028-01-31',
  '2026-04-20': '2027-04-20',
  '2026-06-20': '2027-06-21',
  '2026-09-20': '2027-09-20',
  '2027-01-20': '2028-01-20',
}

const MONTH_ENDS: readonly Part[] = [
  ['2026-04-30', 0.25],
  ['2026-06-30', 0.25],
  ['2026-09-30', 0.25],
  ['2027-01-31', 0.25],
]

const THE_20TH: readonly Part[] = [
  ['2026-04-20', 0.25],
  ['2026-06-20', 0.25],
  ['2026-09-20', 0.25],
  ['2027-01-20', 0.25],
]

const FROM_APRIL_30: readonly Part[] = [
  ['2026-04-30', 0.25],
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
    CO: { owed: { over: 1_000 }, shareOfThisYear: 0.7, higherIncome: OVER_150_000 },
    CT: { owed: { from: 1_000 }, shareOfThisYear: 0.9 },
    DE: { owed: { over: 800 }, shareOfThisYear: 0.9, higherIncome: OVER_150_000, parts: FROM_APRIL_30 },
    FL: null,
    GA: { owed: { over: 0 }, shareOfThisYear: 0.7 },
    HI: { owed: { from: 500 }, shareOfThisYear: 0.6, parts: THE_20TH },
    IA: { owed: { from: 1_000 }, shareOfThisYear: 0.9, higherIncome: OVER_150_000, parts: MONTH_ENDS },
    IL: { owed: { over: 1_000 }, shareOfThisYear: 0.9 },
    IN: { owed: { over: 1_000 }, shareOfThisYear: 0.9, higherIncome: OVER_150_000 },
    KS: { owed: { from: 500 }, shareOfThisYear: 0.9 },
    KY: { owed: { over: 500 }, shareOfThisYear: 0.9, higherIncome: OVER_150_000 },
    LA: { owed: { over: { single: 1_000, joint: 2_000, head: 1_000 } }, shareOfThisYear: 0.7 },
    MA: { owed: { over: 400 }, shareOfThisYear: 0.8 },
    ME: { owed: { from: 1_000 }, shareOfThisYear: 0.9, onlyWithLastYearTaxFrom: 1_000 },
    MI: { owed: { over: 500 }, shareOfThisYear: 0.9, higherIncome: OVER_150_000 },
    MN: { owed: { from: 500 }, shareOfThisYear: 0.9, higherIncome: OVER_150_000 },
    MO: { owed: { from: 100 }, shareOfThisYear: 0.9, lastYearMustHaveOwed: true },
    MS: { owed: { over: 0 }, shareOfThisYear: 0.8, onlyWithTaxOver: 200, lastYearMustHaveOwed: true },
    MT: { owed: { from: 500 }, shareOfThisYear: 0.9 },
    NC: { owed: { from: 1_000 }, shareOfThisYear: 0.9 },
    ND: { owed: { from: 1_000 }, shareOfThisYear: 0.9, onlyWithLastYearTaxFrom: 1_000 },
    NE: { owed: { from: 500 }, shareOfThisYear: 0.9, higherIncome: OVER_150_000 },
    NH: null,
    NJ: { owed: { over: 400 }, shareOfThisYear: 0.8 },
    NM: { owed: { from: 1_000 }, shareOfThisYear: 0.9 },
    NV: null,
    NY: { owed: { from: 300 }, shareOfThisYear: 0.9, higherIncome: OVER_150_000 },
    OH: { owed: { over: 500 }, shareOfThisYear: 0.9 },
    OK: { owed: { from: 500 }, shareOfThisYear: 0.7, onlyWithTaxFrom: 1_000 },
    PA: { owed: { from: 430 }, shareOfThisYear: 0.9 },
    RI: { owed: { from: 250 }, shareOfThisYear: 0.8 },
    SC: { owed: { from: 100 }, shareOfThisYear: 0.9, higherIncome: OVER_150_000 },
    SD: null,
    TN: null,
    TX: null,
    VA: {
      owed: { over: 1_000 },
      shareOfThisYear: 0.9,
      parts: [['2026-05-01', 0.25], ...QUARTERS.slice(1)],
    },
    VT: { owed: { from: 500 }, shareOfThisYear: 0.9 },
    WA: null,
    WI: { owed: { from: 500 }, shareOfThisYear: 0.9 },
    WV: { owed: { from: 600 }, shareOfThisYear: 0.9 },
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

  if (!enoughOwed(rules, input.filingStatus, stateTax - withheld)) return none
  if (rules.onlyWithTaxFrom !== undefined && inCents(stateTax) < inCents(rules.onlyWithTaxFrom)) return none
  if (rules.onlyWithTaxOver !== undefined && inCents(stateTax) <= inCents(rules.onlyWithTaxOver)) return none
  if (rules.onlyWithLastYearTaxFrom !== undefined && lastYear && inCents(lastYear.stateTax) < inCents(rules.onlyWithLastYearTaxFrom)) {
    return none
  }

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

  return { required: true, payments: inParts(stillOwed, rules.parts ?? QUARTERS) }
}

function enoughOwed(rules: PaymentRules, status: FilingStatus, stillOwed: number): boolean {
  const owed = inCents(stillOwed)
  if ('from' in rules.owed) return owed >= inCents(rules.owed.from)
  const line = typeof rules.owed.over === 'number' ? rules.owed.over : rules.owed.over[status]
  return owed > inCents(line)
}

// Each payment is rounded up to the cent, so together they never fall short.
// The small subtraction keeps a whole-cent amount from being pushed up by the
// way computers store fractions.
function inParts(stillOwed: number, parts: readonly Part[]): QuarterlyPlan['payments'] {
  return parts.map(([due, share]) => ({ due, amount: Math.ceil(stillOwed * share * 100 - 1e-6) / 100 }))
}

export type StateNextYearInput = {
  // The year the figures are for. The plan is for the year after.
  year: 2026
  state: StateCode
  filingStatus: FilingStatus
  // This year's state income tax, as estimated.
  stateTax: number
  // State income tax an employer will take out of wages in the new year.
  withheld?: number
  // This year's federal adjusted gross income.
  adjustedGrossIncome: number
}

// What to pay through the year after so that the state charges no penalty
// however that year turns out: all of this year's tax, or more of it where
// the state says so for a higher income. Every state above takes last year's
// tax as enough, with one exception: California from $1,000,000 of income,
// where the plan is its share of this year's tax, on the guess that the new
// year matches this one, and `coversARise` says so. Nothing is asked when an
// income like this year's would stay under the state's line. The rules are
// this year's until each state posts its 2027 form.
export function stateNextYearPayments(input: StateNextYearInput): NextYearPlan {
  const rules = PAYMENT_RULES[input.year]?.[input.state]
  if (rules === undefined) throw new RangeError(`No checked payment rules for ${input.state} in ${input.year}`)
  const stateTax = atLeastZero(amount('stateTax', input.stateTax))
  const withheld = atLeastZero(amount('withheld', input.withheld))
  const income = amount('adjustedGrossIncome', input.adjustedGrossIncome)
  const none: NextYearPlan = { required: false, payments: [], coversARise: false }
  if (rules === null) return none
  if (!enoughOwed(rules, input.filingStatus, stateTax - withheld)) return none
  if (rules.onlyWithTaxFrom !== undefined && inCents(stateTax) < inCents(rules.onlyWithTaxFrom)) return none
  if (rules.onlyWithTaxOver !== undefined && inCents(stateTax) <= inCents(rules.onlyWithTaxOver)) return none
  // For next year, the year before is this one.
  if (rules.onlyWithLastYearTaxFrom !== undefined && inCents(stateTax) < inCents(rules.onlyWithLastYearTaxFrom)) return none
  if (rules.onlyWithIncomeOver && income <= rules.onlyWithIncomeOver[input.filingStatus]) return none

  const coversARise = !(rules.thisYearOnlyFrom !== undefined && income >= rules.thisYearOnlyFrom)
  let share = rules.shareOfThisYear
  if (coversARise) share = rules.higherIncome && income > rules.higherIncome.over ? rules.higherIncome.shareOfLastYear : 1
  const stillOwed = share * stateTax - withheld
  if (inCents(stillOwed) <= 0) return none

  const parts = (rules.parts ?? QUARTERS).map(([due, part]): Part => [A_YEAR_ON[due], part])
  return { required: true, payments: inParts(stillOwed, parts), coversARise }
}
