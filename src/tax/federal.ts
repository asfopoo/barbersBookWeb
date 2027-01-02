// Federal tax estimate for a self-employed barber. An estimate, not tax advice:
// it follows the worksheet the IRS gives for estimates (Form 1040-ES) and the
// forms that feed it, and leaves out everything a barber's own return may add
// (itemized deductions, retirement and health insurance deductions, and every
// credit but the three for children below).
//
// Children: the child tax credit, the credit for other dependents and the
// additional child tax credit follow Schedule 8812 line by line; the earned
// income credit follows section 32 of the Internal Revenue Code with the
// year's amounts. Left out: the earned income credit of a filer with no
// child (it depends on the filer's age, which nothing here knows), the credit
// for child care costs, and the table the IRS prints for the earned income
// credit, which goes by $50 steps of income and can differ from the formula
// by a few dollars. The estimate takes it that each child lived with the
// filer for more than half the year and has a Social Security number, and
// that there is no investment income.
//
// Every figure below was read from the IRS documents named beside it. The
// quotes are kept in big-bets-research/job1-tax/notes-part2-federal-facts-2026.md.

export type FilingStatus = 'single' | 'joint' | 'head'

export type Bracket = readonly [over: number, base: number, rate: number]

type YearRules = {
  // Schedule SE
  netEarningsFactor: number
  selfEmploymentFloor: number
  socialSecurityRate: number
  socialSecurityWageBase: number
  medicareRate: number
  // Form 8959
  additionalMedicareRate: number
  additionalMedicareOver: Record<FilingStatus, number>
  // Rev. Proc. for the year; Form 1040-ES Tax Rate Schedules
  standardDeduction: Record<FilingStatus, number>
  brackets: Record<FilingStatus, readonly Bracket[]>
  // Schedule 1-A, the deduction for tips
  tipsCap: number
  tipsPhaseOutOver: Record<FilingStatus, number>
  tipsPhaseOutStep: number
  tipsPhaseOutPerStep: number
  // Form 8995, the deduction for business income
  businessIncomeRate: number
  businessIncomeThreshold: Record<FilingStatus, number>
  businessIncomePhaseIn: Record<FilingStatus, number>
  businessIncomeMinimum: number
  businessIncomeMinimumNeeds: number
  // Schedule 8812
  childTaxCredit: number
  otherDependentCredit: number
  childCreditPhaseOutOver: Record<FilingStatus, number>
  childCreditPhaseOutStep: number
  childCreditPhaseOutPerStep: number
  childCreditPaidOutUpTo: number
  childCreditEarnedIncomeOver: number
  childCreditEarnedIncomeRate: number
  // Schedule 8812 Part II-B, for three or more children
  taxesPaidRouteFromChildren: number
  employeeSocialSecurityRate: number
  employeeMedicareRate: number
  // Section 32: by the number of children, one, two, and three or more
  earnedIncomeCredit: readonly EarnedIncomeCreditRow[]
  earnedIncomeCreditPhaseOutOver: Record<FilingStatus, number>
  // Form 1040-ES
  estimateDue: readonly [string, string, string, string]
  estimateNotNeededUnder: number
  estimateShareOfThisYear: number
  estimateHigherIncomeOver: number
  estimateHigherIncomeShare: number
}

// The credit is `rate` times earned income, `most` at the top, and loses
// `lost` of each dollar of income over the line for the filing status.
type EarnedIncomeCreditRow = { rate: number; most: number; lost: number }

const RULES: Record<2026, YearRules> = {
  2026: {
    netEarningsFactor: 0.9235, // Schedule SE line 4a
    selfEmploymentFloor: 400, // Schedule SE line 4c
    socialSecurityRate: 0.124, // Schedule SE line 10
    socialSecurityWageBase: 184_500, // Schedule SE line 7
    medicareRate: 0.029, // Schedule SE line 11
    additionalMedicareRate: 0.009,
    additionalMedicareOver: { single: 200_000, joint: 250_000, head: 200_000 },
    standardDeduction: { single: 16_100, joint: 32_200, head: 24_150 }, // Rev. Proc. 2025-32, 4.14
    brackets: {
      // Schedule X
      single: [
        [0, 0, 0.1],
        [12_400, 1_240, 0.12],
        [50_400, 5_800, 0.22],
        [105_700, 17_966, 0.24],
        [201_775, 41_024, 0.32],
        [256_225, 58_448, 0.35],
        [640_600, 192_979.25, 0.37],
      ],
      // Schedule Y-1
      joint: [
        [0, 0, 0.1],
        [24_800, 2_480, 0.12],
        [100_800, 11_600, 0.22],
        [211_400, 35_932, 0.24],
        [403_550, 82_048, 0.32],
        [512_450, 116_896, 0.35],
        [768_700, 206_583.5, 0.37],
      ],
      // Schedule Z
      head: [
        [0, 0, 0.1],
        [17_700, 1_770, 0.12],
        [67_450, 7_740, 0.22],
        [105_700, 16_155, 0.24],
        [201_750, 39_207, 0.32],
        [256_200, 56_631, 0.35],
        [640_600, 191_171, 0.37],
      ],
    },
    tipsCap: 25_000, // section 224(b)(1)
    tipsPhaseOutOver: { single: 150_000, joint: 300_000, head: 150_000 }, // section 224(b)(2)
    tipsPhaseOutStep: 1_000,
    tipsPhaseOutPerStep: 100,
    businessIncomeRate: 0.2,
    businessIncomeThreshold: { single: 201_750, joint: 403_500, head: 201_750 }, // Rev. Proc. 2025-32, 4.26
    businessIncomePhaseIn: { single: 75_000, joint: 150_000, head: 75_000 },
    businessIncomeMinimum: 400, // Form 8995 line 16, new for 2026
    businessIncomeMinimumNeeds: 1_000,
    childTaxCredit: 2_200, // Schedule 8812 line 5; Rev. Proc. 2025-32, 4.05(1)
    otherDependentCredit: 500, // line 7
    childCreditPhaseOutOver: { single: 200_000, joint: 400_000, head: 200_000 }, // line 9
    childCreditPhaseOutStep: 1_000, // line 10
    childCreditPhaseOutPerStep: 50, // line 11: 5%
    childCreditPaidOutUpTo: 1_700, // line 16b; Rev. Proc. 2025-32, 4.05(2)
    childCreditEarnedIncomeOver: 2_500, // line 19
    childCreditEarnedIncomeRate: 0.15, // line 20
    taxesPaidRouteFromChildren: 3, // "On line 16b, is the amount $5,100 or more?"
    employeeSocialSecurityRate: 0.062, // Form W-2 box 4
    employeeMedicareRate: 0.0145, // Form W-2 box 6
    // Rev. Proc. 2025-32, 4.06(1): the maximum credits (reached at 13,020 of
    // earned income with one child, 18,290 with more) and the threshold
    // phaseout amounts. The rates are section 32(b)(1).
    earnedIncomeCredit: [
      { rate: 0.34, most: 4_427, lost: 0.1598 },
      { rate: 0.4, most: 7_316, lost: 0.2106 },
      { rate: 0.45, most: 8_231, lost: 0.2106 },
    ],
    earnedIncomeCreditPhaseOutOver: { single: 23_890, joint: 31_160, head: 23_890 },
    estimateDue: ['2026-04-15', '2026-06-15', '2026-09-15', '2027-01-15'],
    estimateNotNeededUnder: 1_000,
    estimateShareOfThisYear: 0.9,
    estimateHigherIncomeOver: 150_000,
    estimateHigherIncomeShare: 1.1,
  },
}

export type TaxYear = keyof typeof RULES

export type FederalInput = {
  year: TaxYear
  filingStatus: FilingStatus
  // What the business made after its expenses and the shop's cut (Schedule C
  // line 31). Tips are part of it. A loss is a negative number.
  netProfit: number
  // The part of that profit that is tips shown in the tip box of a Form 1099.
  // For 2026 no other tips of a self-employed person count: cash that no form
  // reports does not qualify.
  reportedTips?: number
  // The barber's own wages on a W-2 from another job. They use up the same
  // Social Security limit as the business does.
  ownWages?: number
  // The part of ownWages that is tips, as the W-2 (box 12, code TP) or Form
  // 4137 shows them.
  wageTips?: number
  // A spouse's wages on a joint return. The Social Security limit is per
  // person, so these do not touch the barber's.
  spouseWages?: number
  // Children under 17 at the end of the year: the child tax credit.
  children?: number
  // Children who are 17 or 18, or full-time students under 24: the smaller
  // credit for other dependents. Both kinds count for the earned income
  // credit.
  olderChildren?: number
}

export type FederalEstimate = {
  socialSecurityTax: number
  medicareTax: number
  selfEmploymentTax: number
  additionalMedicareTax: number
  adjustedGrossIncome: number
  standardDeduction: number
  tipsDeduction: number
  businessIncomeDeduction: number
  taxableIncome: number
  // The tax on taxable income, before any credit (Form 1040 line 16).
  incomeTax: number
  // What the child tax credit and the credit for other dependents take off
  // that tax (line 19). Never more than the tax.
  childTaxCredit: number
  // The part of the child tax credit that is paid even with no income tax to
  // take it from (line 28), and the earned income credit (line 27a).
  additionalChildTaxCredit: number
  earnedIncomeCredit: number
  // Self-employment tax and income tax, less the three credits. Below zero
  // when the credits that are paid out come to more than the tax.
  totalTax: number
}

export const atLeastZero = (n: number) => Math.max(0, n)

// Money is compared in whole cents: 1028.87 - 28.87 is not exactly 1000 in
// the way computers store fractions.
export const inCents = (n: number) => Math.round(n * 100)

// A missing amount is zero. Anything that is not a number is refused: NaN
// would otherwise pass through the comparisons and come out as a believable,
// wrong estimate.
export function amount(name: string, value: number | undefined): number {
  if (value === undefined) return 0
  if (!Number.isFinite(value)) throw new RangeError(`${name} must be a number`)
  return value
}

// A count of people: a whole number from zero up. A missing count is zero.
export function count(name: string, value: number | undefined): number {
  if (value === undefined) return 0
  if (!Number.isInteger(value) || value < 0) throw new RangeError(`${name} must be a whole number, zero or more`)
  return value
}

export function fromSchedule(taxableIncome: number, brackets: readonly Bracket[]): number {
  let tax = 0
  for (const [over, base, rate] of brackets) {
    if (taxableIncome > over) tax = base + rate * (taxableIncome - over)
  }
  return tax
}

export function estimateFederal(input: FederalInput): FederalEstimate {
  const rules = RULES[input.year]
  const status = input.filingStatus
  const netProfit = amount('netProfit', input.netProfit)
  const ownWages = atLeastZero(amount('ownWages', input.ownWages))
  // A spouse's wages belong only on a joint return. The value is still
  // checked on any return, so a bad one is never passed over in silence.
  const givenSpouseWages = atLeastZero(amount('spouseWages', input.spouseWages))
  const spouseWages = status === 'joint' ? givenSpouseWages : 0
  const wages = ownWages + spouseWages
  const reportedTips = atLeastZero(amount('reportedTips', input.reportedTips))
  const wageTips = Math.min(atLeastZero(amount('wageTips', input.wageTips)), ownWages)
  const children = count('children', input.children)
  const olderChildren = count('olderChildren', input.olderChildren)

  // Schedule SE. Tips stay in: the deduction for tips comes later and does not
  // lower this tax.
  const netEarnings = netProfit * rules.netEarningsFactor
  const owesSelfEmploymentTax = netEarnings >= rules.selfEmploymentFloor
  const socialSecurityTax = owesSelfEmploymentTax
    ? rules.socialSecurityRate * Math.min(netEarnings, atLeastZero(rules.socialSecurityWageBase - ownWages))
    : 0
  const medicareTax = owesSelfEmploymentTax ? rules.medicareRate * netEarnings : 0
  const selfEmploymentTax = socialSecurityTax + medicareTax
  const halfOfSelfEmploymentTax = selfEmploymentTax / 2

  // Form 8959: wages and self-employment income are counted together, both
  // spouses' on a joint return.
  const additionalMedicareTax =
    rules.additionalMedicareRate *
    atLeastZero(wages + (owesSelfEmploymentTax ? netEarnings : 0) - rules.additionalMedicareOver[status])

  const adjustedGrossIncome = wages + netProfit - halfOfSelfEmploymentTax
  const standardDeduction = rules.standardDeduction[status]

  // Schedule 1-A: tips of the business, no more than it made after half of the
  // self-employment tax, and tips inside wages. Then the cap on the two
  // together, then the reduction for higher incomes.
  const tipsWithinProfit = Math.min(reportedTips, atLeastZero(netProfit - halfOfSelfEmploymentTax))
  const tipsReduction =
    rules.tipsPhaseOutPerStep *
    Math.floor(atLeastZero(adjustedGrossIncome - rules.tipsPhaseOutOver[status]) / rules.tipsPhaseOutStep)
  const tipsDeduction = atLeastZero(Math.min(tipsWithinProfit + wageTips, rules.tipsCap) - tipsReduction)

  const beforeBusinessIncomeDeduction = atLeastZero(adjustedGrossIncome - standardDeduction - tipsDeduction)

  // Form 8995. Deducted tips of the business are not business income for this
  // purpose, and are counted ahead of tips inside wages when not all of both
  // are deducted. Above the threshold the deduction is limited by wages paid
  // and property owned; a barber working alone has neither, so it shrinks to
  // nothing across the range.
  const businessIncome = atLeastZero(netProfit - halfOfSelfEmploymentTax - Math.min(tipsDeduction, tipsWithinProfit))
  const overThreshold = atLeastZero(beforeBusinessIncomeDeduction - rules.businessIncomeThreshold[status])
  const shareKept = atLeastZero(1 - overThreshold / rules.businessIncomePhaseIn[status])
  let businessIncomeDeduction = Math.min(
    rules.businessIncomeRate * businessIncome * shareKept,
    rules.businessIncomeRate * beforeBusinessIncomeDeduction,
  )
  if (businessIncome >= rules.businessIncomeMinimumNeeds) {
    businessIncomeDeduction = Math.max(businessIncomeDeduction, rules.businessIncomeMinimum)
  }

  // Form 1040 line 15 stops at zero.
  const taxableIncome = atLeastZero(beforeBusinessIncomeDeduction - businessIncomeDeduction)
  const incomeTax = fromSchedule(taxableIncome, rules.brackets[status])

  // Schedule 8812 Part I. Line 13, the limit, is the income tax: this estimate
  // has no other credit to take off first.
  const overLimit = atLeastZero(adjustedGrossIncome - rules.childCreditPhaseOutOver[status])
  const childCreditBeforeLimit = atLeastZero(
    rules.childTaxCredit * children +
      rules.otherDependentCredit * olderChildren -
      rules.childCreditPhaseOutPerStep * Math.ceil(inCents(overLimit) / inCents(rules.childCreditPhaseOutStep)),
  )
  const childTaxCredit = Math.min(childCreditBeforeLimit, incomeTax)

  // The Earned Income Worksheet of Schedule 8812 and Worksheet B of the
  // earned income credit come to the same figure for a barber: wages and the
  // business's profit or loss, less the deduction for half of
  // self-employment tax. Deducted tips stay in.
  const earnedIncome = atLeastZero(wages + netProfit - halfOfSelfEmploymentTax)

  // Section 32, for a filer with a child. The income that shrinks the credit
  // is adjusted gross income or earned income, whichever is more.
  const row = rules.earnedIncomeCredit[Math.min(children + olderChildren, rules.earnedIncomeCredit.length) - 1]
  const earnedIncomeCredit = row
    ? atLeastZero(
        Math.min(row.most, row.rate * earnedIncome) -
          row.lost * atLeastZero(Math.max(adjustedGrossIncome, earnedIncome) - rules.earnedIncomeCreditPhaseOutOver[status]),
      )
    : 0

  // Schedule 8812 Part II-A: what the income tax did not take up, to $1,700 a
  // child, held to 15% of earned income over $2,500. Part II-B: with three or
  // more children, Social Security and Medicare taxes paid less the earned
  // income credit count in place of the 15% when they come to more. Additional
  // Medicare Tax taken from wages is left out of line 21.
  const leftOver = childCreditBeforeLimit - childTaxCredit
  const paidOutAtMost = Math.min(leftOver, rules.childCreditPaidOutUpTo * children)
  let allowedByIncome = rules.childCreditEarnedIncomeRate * atLeastZero(earnedIncome - rules.childCreditEarnedIncomeOver)
  if (children >= rules.taxesPaidRouteFromChildren && allowedByIncome < paidOutAtMost) {
    const fromWages = (pay: number) =>
      rules.employeeSocialSecurityRate * Math.min(pay, rules.socialSecurityWageBase) + rules.employeeMedicareRate * pay
    const taxesPaid = fromWages(ownWages) + fromWages(spouseWages) + halfOfSelfEmploymentTax
    allowedByIncome = Math.max(allowedByIncome, atLeastZero(taxesPaid - earnedIncomeCredit))
  }
  const additionalChildTaxCredit = Math.min(paidOutAtMost, allowedByIncome)

  return {
    socialSecurityTax,
    medicareTax,
    selfEmploymentTax,
    additionalMedicareTax,
    adjustedGrossIncome,
    standardDeduction,
    tipsDeduction,
    businessIncomeDeduction,
    taxableIncome,
    incomeTax,
    childTaxCredit,
    additionalChildTaxCredit,
    earnedIncomeCredit,
    totalTax:
      incomeTax - childTaxCredit + selfEmploymentTax + additionalMedicareTax - additionalChildTaxCredit - earnedIncomeCredit,
  }
}

export type QuarterlyInput = {
  year: TaxYear
  // This year's estimated tax: income tax plus self-employment tax.
  totalTax: number
  // Income tax an employer will take out of wages this year.
  withheld?: number
  // Last year's return, when the barber has it. It must cover all 12 months.
  lastYear?: { totalTax: number; adjustedGrossIncome: number }
}

export type QuarterlyPlan = {
  required: boolean
  payments: { due: string; amount: number }[]
}

// Form 1040-ES: pay the smaller of 90% of this year's tax or 100% of last
// year's (110% when last year's income was over $150,000), in four parts.
export function quarterlyPayments(input: QuarterlyInput): QuarterlyPlan {
  const rules = RULES[input.year]
  const totalTax = amount('totalTax', input.totalTax)
  const withheld = atLeastZero(amount('withheld', input.withheld))
  const lastYear = input.lastYear && {
    totalTax: amount('lastYear.totalTax', input.lastYear.totalTax),
    adjustedGrossIncome: amount('lastYear.adjustedGrossIncome', input.lastYear.adjustedGrossIncome),
  }
  const none: QuarterlyPlan = { required: false, payments: [] }
  if (inCents(totalTax - withheld) < inCents(rules.estimateNotNeededUnder)) return none
  if (lastYear && lastYear.totalTax <= 0) return none

  let forTheYear = rules.estimateShareOfThisYear * totalTax
  if (lastYear) {
    const share = lastYear.adjustedGrossIncome > rules.estimateHigherIncomeOver ? rules.estimateHigherIncomeShare : 1
    forTheYear = Math.min(forTheYear, share * lastYear.totalTax)
  }
  const stillOwed = forTheYear - withheld
  if (inCents(stillOwed) <= 0) return none
  // Each payment is rounded up to the cent, so four of them never fall short.
  // The small subtraction keeps a whole-cent amount from being pushed up by
  // the way computers store fractions.
  const each = Math.ceil((stillOwed / 4) * 100 - 1e-6) / 100
  return { required: true, payments: rules.estimateDue.map((due) => ({ due, amount: each })) }
}

// A plan for the year after. `coversARise` is true when the payments are
// enough however much more is earned in the new year, because they rest on
// this year's tax, which is already known.
export type NextYearPlan = QuarterlyPlan & { coversARise: boolean }

export type NextYearInput = {
  // The year the figures are for. The plan is for the year after.
  year: TaxYear
  // This year's tax: income tax plus self-employment tax.
  totalTax: number
  adjustedGrossIncome: number
  // Income tax an employer will take out of wages in the new year.
  withheld?: number
}

// The four dates of the year after: section 6654(c)(2) of the Internal
// Revenue Code, moved off a Saturday and a holiday by section 7503. January
// 15, 2028 is a Saturday and the Monday is Martin Luther King Jr. Day. To be
// read against the 2027 Form 1040-ES once the IRS posts it.
const NEXT_YEAR_DUE: Record<TaxYear, readonly [string, string, string, string]> = {
  2026: ['2027-04-15', '2027-06-15', '2027-09-15', '2028-01-18'],
}

// What to pay through the year after so that no penalty is due however that
// year turns out: all of this year's tax, 110% of it when this year's income
// was over $150,000 (section 6654(d)(1)(B) and (C)). Nothing is asked when
// less than $1,000 would be owed on an income like this year's ((e)(1)), or
// when this year shows no tax ((e)(2)). These lines are in the statute, the
// same from one year to the next, so the plan needs no rates for the new year.
export function nextYearPayments(input: NextYearInput): NextYearPlan {
  const rules = RULES[input.year]
  const totalTax = amount('totalTax', input.totalTax)
  const income = amount('adjustedGrossIncome', input.adjustedGrossIncome)
  const withheld = atLeastZero(amount('withheld', input.withheld))
  const none: NextYearPlan = { required: false, payments: [], coversARise: false }
  if (totalTax <= 0) return none
  if (inCents(totalTax - withheld) < inCents(rules.estimateNotNeededUnder)) return none

  const share = income > rules.estimateHigherIncomeOver ? rules.estimateHigherIncomeShare : 1
  const stillOwed = share * totalTax - withheld
  if (inCents(stillOwed) <= 0) return none
  const each = Math.ceil((stillOwed / 4) * 100 - 1e-6) / 100
  return { required: true, payments: NEXT_YEAR_DUE[input.year].map((due) => ({ due, amount: each })), coversARise: true }
}
