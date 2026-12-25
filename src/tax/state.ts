import { amount, atLeastZero, inCents, type FederalEstimate, type FederalInput, type FilingStatus } from './federal'

// State income tax for a full-year resident, tax year 2026. This is an
// estimate, not tax advice.
//
// A state is added only after its figures were read from its own documents
// for the year and worked by hand (state.test.ts). A state that is not here is
// refused, not guessed at. What each row rests on:
//   Illinois        2026 Form IL-1040-ES (R-09/26): "Multiply Line 3 by 4.95%".
//                   Booklet IL-700-T (R-12/25): "the exemption allowance is
//                   $2,925". No exemption above $250,000 of federal adjusted
//                   gross income ($500,000 on a joint return).
//   North Carolina  N.C. Gen. Stat. 105-153.7: "In 2026 3.99%". 105-153.5:
//                   standard deduction 12,750 / 25,500 / 19,125.
//   Arizona         2026 Form 140 line 46: "Multiply line 45 by 2.5%"; its
//                   instructions: standard deduction 16,100 / 32,200 / 24,150;
//                   Other Subtractions line T, "Qualified tips deduction".
//   Georgia         2026 IT-511 booklet: "Effective January 1, 2026, the
//                   income tax rate is 4.99%"; standard deduction $15,000,
//                   $30,000 on a joint return. House Bill 463: "any amount up
//                   to $1,750.00 received in cash tips", by "an individual" in
//                   a tipped occupation. That a self-employed barber's tips
//                   count is read from those words; the Department has not
//                   said so in terms.
//   Michigan        Treasury notice: "4.25% Income Tax Rate for Individuals
//                   and Fiduciaries in 2026 Tax Year". 2026 withholding guide:
//                   "Personal Exemption Amount: $5,900". Schedule 1 line 2
//                   adds back the "deduction for taxes on or measured by
//                   income, including self-employment tax". MCL 206.30(1)(ee)
//                   takes off the federal deduction for qualified tips.
//   Pennsylvania    REV-413 (I) for 2026: "3.07 percent (0.0307)". Its own
//                   classes of income, each standing alone; PA Schedule C
//                   profit with no deduction for self-employment tax.
//   Ohio            Draft 2026 IT 1040 booklet: nothing up to $26,050 of
//                   nonbusiness income, then "$332.00 plus 2.750% of the
//                   amount in excess"; exemption $2,400 / $2,150 / $1,900 by
//                   income, none from $500,000. Schedule of Business Income:
//                   the first $250,000 of business income is deducted and the
//                   rest taxed at 3%. The return is a draft until January.
//   No income tax   Alaska, Florida, Nevada, New Hampshire, South Dakota,
//                   Tennessee, Texas, Washington, Wyoming.
// Sources and quotes: big-bets-research/job1-tax/state-facts.
//
// Left out on purpose, for every state: dependents (an exemption, deduction
// or credit for each, depending on the state), itemized deductions, age and
// blindness amounts, credits (among them Pennsylvania's tax forgiveness and
// Ohio's joint filing credit), and the whole-dollar rounding of a return.
// City, school district and other local income taxes are named, never worked
// out. None of these states allows the federal business income deduction.

type ByStatus = Record<FilingStatus, number>

// One person's figures, checked, as every state sees them.
type Figures = {
  status: FilingStatus
  adjustedGrossIncome: number
  federalTips: number
  netProfit: number
  wages: number
  reportedTips: number
  halfOfSelfEmploymentTax: number
}

type Worked = { taxableIncome: number; incomeTax: number }

type StateRules = {
  // The flat rate on taxable income. Zero where earned income is not taxed.
  rate: number
  standardDeduction?: ByStatus
  // An amount for the filer and one more for a spouse on a joint return. In
  // some states it is lost whole (no phase-out) above a federal adjusted
  // gross income.
  exemption?: { each: number; notAbove?: ByStatus }
  // The state takes off the tips deducted on the federal return.
  subtractsFederalTips?: boolean
  // The state takes off tips received, up to its own limit, whatever the
  // federal deduction came to.
  subtractsTipsUpTo?: number
  // The state does not allow the federal deduction for half of
  // self-employment tax, and puts it back.
  addsBackHalfOfSelfEmploymentTax?: boolean
  // A state that does not work from one income figure at one rate.
  ownWay?: (figures: Figures, rate: number) => Worked
  // Taxes in the state that this estimate does not work out: a tax on a
  // business measured by receipts or another base, or an income tax charged
  // by a city, school district or municipality. Named so a page can say so;
  // never silently dropped.
  notInThisEstimate?: readonly OtherStateTax[]
}

export type OtherStateTax =
  | 'wa-business-and-occupation-tax'
  | 'tn-business-tax'
  | 'nh-business-profits-tax'
  | 'mi-city-income-tax'
  | 'oh-city-income-tax'
  | 'oh-school-district-income-tax'
  | 'pa-local-income-tax'

const people = (status: FilingStatus) => (status === 'joint' ? 2 : 1)

// Pennsylvania taxes each class of income by itself: a loss in one cannot
// lower another. A barber has two, profit and wages. Nothing comes off.
function pennsylvania(f: Figures, rate: number): Worked {
  const taxableIncome = atLeastZero(f.netProfit) + f.wages
  return { taxableIncome, incomeTax: taxableIncome * rate }
}

// Ohio IT 1040 with its Schedule of Business Income, line by line.
// The rate is the one on income that is not business income.
function ohio(f: Figures, rate: number): Worked {
  // Schedule of Business Income line 11: the profit, held to federal adjusted
  // gross income. Line 13: the deduction, one limit for a couple.
  const businessIncome = atLeastZero(Math.min(f.netProfit, f.adjustedGrossIncome))
  const deduction = Math.min(businessIncome, 250_000)
  const ohioIncome = f.adjustedGrossIncome - deduction // IT 1040 line 3

  // The exemption goes by income before that deduction.
  const before = inCents(ohioIncome + deduction)
  const each = before >= inCents(500_000) ? 0 : before > inCents(80_000) ? 1_900 : before > inCents(40_000) ? 2_150 : 2_400
  const taxBase = atLeastZero(ohioIncome - each * people(f.status)) // line 5

  const business = Math.min(businessIncome - deduction, taxBase) // line 6
  const other = taxBase - business // line 7
  const onOther = inCents(other) > inCents(26_050) ? 332 + rate * (other - 26_050) : 0 // line 8a

  return { taxableIncome: taxBase, incomeTax: onOther + 0.03 * business }
}

const NO_INCOME_TAX: StateRules = { rate: 0 }

const STATE_RULES = {
  2026: {
    AK: NO_INCOME_TAX,
    AZ: {
      rate: 0.025,
      standardDeduction: { single: 16_100, joint: 32_200, head: 24_150 },
      subtractsFederalTips: true,
    },
    FL: NO_INCOME_TAX,
    GA: {
      rate: 0.0499,
      standardDeduction: { single: 15_000, joint: 30_000, head: 15_000 },
      subtractsTipsUpTo: 1_750,
    },
    IL: {
      rate: 0.0495,
      exemption: { each: 2_925, notAbove: { single: 250_000, joint: 500_000, head: 250_000 } },
    },
    // 24 cities charge an income tax of their own, Detroit the highest.
    MI: {
      rate: 0.0425,
      exemption: { each: 5_900 },
      subtractsFederalTips: true,
      addsBackHalfOfSelfEmploymentTax: true,
      notInThisEstimate: ['mi-city-income-tax'],
    },
    NC: {
      rate: 0.0399,
      standardDeduction: { single: 12_750, joint: 25_500, head: 19_125 },
    },
    // Business Profits Tax, once receipts pass the filing threshold.
    NH: { rate: 0, notInThisEstimate: ['nh-business-profits-tax'] },
    NV: NO_INCOME_TAX,
    // Most cities tax the profit, and about a third of school districts do.
    OH: { rate: 0.0275, ownWay: ohio, notInThisEstimate: ['oh-city-income-tax', 'oh-school-district-income-tax'] },
    // A local earned income tax nearly everywhere; Philadelphia has its own.
    PA: { rate: 0.0307, ownWay: pennsylvania, notInThisEstimate: ['pa-local-income-tax'] },
    SD: NO_INCOME_TAX,
    // Business tax, from $100,000 of receipts in a county or city.
    TN: { rate: 0, notInThisEstimate: ['tn-business-tax'] },
    TX: NO_INCOME_TAX,
    // Business and occupation tax on gross receipts.
    WA: { rate: 0, notInThisEstimate: ['wa-business-and-occupation-tax'] },
    WY: NO_INCOME_TAX,
  },
} as const satisfies Record<number, Record<string, StateRules>>

export type StateCode = keyof (typeof STATE_RULES)[2026]

export const COVERED_STATES = Object.keys(STATE_RULES[2026]) as StateCode[]

export type StateInput = {
  year: 2026
  state: StateCode
  filingStatus: FilingStatus
  // From estimateFederal for the same person and year.
  federalAdjustedGrossIncome: number
  federalTipsDeduction: number
  // Half of self-employment tax, as deducted on the federal return.
  halfOfSelfEmploymentTax: number
  // What the federal estimate started from: the profit, the wages on the
  // return (both spouses' when joint), and the tips shown on a Form 1099.
  netProfit: number
  wages: number
  reportedTips: number
}

// The figures above, from one person's federal input and estimate, so a page
// cannot pair a state with figures that do not belong together.
export function stateInputFrom(state: StateCode, input: FederalInput, federal: FederalEstimate): StateInput {
  const spouseWages = input.filingStatus === 'joint' ? atLeastZero(input.spouseWages ?? 0) : 0
  return {
    year: input.year,
    state,
    filingStatus: input.filingStatus,
    federalAdjustedGrossIncome: federal.adjustedGrossIncome,
    federalTipsDeduction: federal.tipsDeduction,
    halfOfSelfEmploymentTax: federal.selfEmploymentTax / 2,
    netProfit: input.netProfit,
    wages: atLeastZero(input.ownWages ?? 0) + spouseWages,
    reportedTips: atLeastZero(input.reportedTips ?? 0),
  }
}

export type StateEstimate = {
  taxableIncome: number
  incomeTax: number
  notInThisEstimate: readonly OtherStateTax[]
}

export function estimateState(input: StateInput): StateEstimate {
  const rules: StateRules | undefined = STATE_RULES[input.year]?.[input.state]
  if (!rules) throw new RangeError(`No checked rules for ${input.state} in ${input.year}`)

  const figures: Figures = {
    status: input.filingStatus,
    adjustedGrossIncome: amount('federalAdjustedGrossIncome', input.federalAdjustedGrossIncome),
    federalTips: atLeastZero(amount('federalTipsDeduction', input.federalTipsDeduction)),
    netProfit: amount('netProfit', input.netProfit),
    wages: atLeastZero(amount('wages', input.wages)),
    reportedTips: atLeastZero(amount('reportedTips', input.reportedTips)),
    halfOfSelfEmploymentTax: atLeastZero(amount('halfOfSelfEmploymentTax', input.halfOfSelfEmploymentTax)),
  }

  const worked = rules.ownWay ? rules.ownWay(figures, rules.rate) : oneRate(rules, figures)

  return { ...worked, notInThisEstimate: rules.notInThisEstimate ?? [] }
}

// One income figure, built on federal adjusted gross income, at one rate.
function oneRate(rules: StateRules, f: Figures): Worked {
  if (rules.rate === 0) return { taxableIncome: 0, incomeTax: 0 }

  const income = f.adjustedGrossIncome + (rules.addsBackHalfOfSelfEmploymentTax ? f.halfOfSelfEmploymentTax : 0)
  const tips = (rules.subtractsFederalTips ? f.federalTips : 0) + Math.min(f.reportedTips, rules.subtractsTipsUpTo ?? 0)
  const standardDeduction = rules.standardDeduction?.[f.status] ?? 0
  const limit = rules.exemption?.notAbove?.[f.status]
  const exemptions =
    rules.exemption && (limit === undefined || inCents(f.adjustedGrossIncome) <= inCents(limit))
      ? rules.exemption.each * people(f.status)
      : 0

  const taxableIncome = atLeastZero(income - tips - standardDeduction - exemptions)

  return { taxableIncome, incomeTax: taxableIncome * rules.rate }
}
