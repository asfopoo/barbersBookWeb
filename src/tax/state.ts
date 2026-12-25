import { amount, atLeastZero, inCents, type FilingStatus } from './federal'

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
//   No income tax   Alaska, Florida, Nevada, New Hampshire, South Dakota,
//                   Tennessee, Texas, Washington, Wyoming.
// Sources and quotes: big-bets-research/job1-tax/state-facts.
//
// Left out on purpose, for every state: dependents (Illinois gives an
// exemption for each, North Carolina a child deduction, Arizona a credit),
// itemized deductions, age and blindness amounts, and credits that need
// special facts. All three states start from federal adjusted gross income,
// so half of self-employment tax is already off, and none allows the federal
// business income deduction.

type ByStatus = Record<FilingStatus, number>

type StateRules = {
  // The flat rate on taxable income. Zero where earned income is not taxed.
  rate: number
  standardDeduction?: ByStatus
  // An amount for the filer and one more for a spouse on a joint return,
  // lost whole (no phase-out) above a federal adjusted gross income.
  exemption?: { each: number; notAbove: ByStatus }
  // The state takes off the tips deducted on the federal return.
  subtractsFederalTips?: boolean
  // State taxes on a business that this estimate does not work out, because
  // they are measured by receipts or by another base. Named so a page can
  // say so; never silently dropped.
  notInThisEstimate?: readonly OtherStateTax[]
}

export type OtherStateTax = 'wa-business-and-occupation-tax' | 'tn-business-tax' | 'nh-business-profits-tax'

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
    IL: {
      rate: 0.0495,
      exemption: { each: 2_925, notAbove: { single: 250_000, joint: 500_000, head: 250_000 } },
    },
    NC: {
      rate: 0.0399,
      standardDeduction: { single: 12_750, joint: 25_500, head: 19_125 },
    },
    // Business Profits Tax, once receipts pass the filing threshold.
    NH: { rate: 0, notInThisEstimate: ['nh-business-profits-tax'] },
    NV: NO_INCOME_TAX,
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
  // Both come from estimateFederal for the same person and year.
  federalAdjustedGrossIncome: number
  federalTipsDeduction: number
}

export type StateEstimate = {
  taxableIncome: number
  incomeTax: number
  notInThisEstimate: readonly OtherStateTax[]
}

export function estimateState(input: StateInput): StateEstimate {
  const rules: StateRules | undefined = STATE_RULES[input.year]?.[input.state]
  if (!rules) throw new RangeError(`No checked rules for ${input.state} in ${input.year}`)

  const status = input.filingStatus
  const adjustedGrossIncome = amount('federalAdjustedGrossIncome', input.federalAdjustedGrossIncome)
  const federalTips = atLeastZero(amount('federalTipsDeduction', input.federalTipsDeduction))

  const tips = rules.subtractsFederalTips ? federalTips : 0
  const standardDeduction = rules.standardDeduction?.[status] ?? 0
  const exemptions =
    rules.exemption && inCents(adjustedGrossIncome) <= inCents(rules.exemption.notAbove[status])
      ? rules.exemption.each * (status === 'joint' ? 2 : 1)
      : 0

  const taxableIncome = rules.rate === 0 ? 0 : atLeastZero(adjustedGrossIncome - tips - standardDeduction - exemptions)

  return {
    taxableIncome,
    incomeTax: taxableIncome * rules.rate,
    notInThisEstimate: rules.notInThisEstimate ?? [],
  }
}
