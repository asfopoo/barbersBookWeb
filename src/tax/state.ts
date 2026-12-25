import {
  amount,
  atLeastZero,
  fromSchedule,
  inCents,
  type Bracket,
  type FederalEstimate,
  type FederalInput,
  type FilingStatus,
} from './federal'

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
//   California      2026 Tax Rate Schedules X, Y and Z. Tax News, October
//                   2026: standard deduction $5,900 / $11,800, exemption
//                   credit $158. One figure is last year's: the income above
//                   which that credit shrinks, which the state has not printed
//                   for 2026. Last year's is lower, so the estimate can only
//                   come out high, by $24 at most ($84 on a joint return).
//   New York        2026 instructions for Form IT-201: standard deduction
//                   $8,000 / $16,050 / $11,200, the rate schedules, and tax
//                   computation worksheets 1 to 16 for New York adjusted gross
//                   income over $107,650. Form IT-225, S-145: qualified tips
//                   "not to exceed $25,000, to the extent allowed as a federal
//                   deduction".
//   Indiana         2026 Form IT-40 line 8: "multiply line 7 by 2.95% (.0295)";
//                   a $1,000 exemption each; Tips Deduction, code 649, "equal
//                   to the amount reported on IRS Schedule 1-A".
//   Virginia        2026 Form 760 instructions: standard deduction $8,750,
//                   $17,500 joint; $930 an exemption; 2%, 3%, 5% and "5.75% for
//                   income over $17,000"; under $11,950 of income ($23,900
//                   joint) "your tax is $0.00"; the Spouse Tax Adjustment
//                   worksheet, which "cannot exceed $259".
//   New Jersey      2026 NJ-1040 instructions: its own categories of income;
//                   a business loss makes "no entry"; a $1,000 exemption
//                   each; no return is required at or below $10,000 of income
//                   ($20,000 joint or head of household). Rate tables A and B
//                   as printed on 2026 Form NJ-1040-ES.
//   Missouri        2026 Form MO-1040 booklet: a subtraction "in the amount of
//                   20 percent for Missouri-source business income"; a share
//                   of federal income tax (35% to 0% by income, at most $5,000,
//                   $10,000 on a combined return); the federal standard
//                   deduction; $1,400 more for a head of household; a
//                   couple's income split between them by whole percentages
//                   and each share taxed on the chart by itself.
//   No income tax   Alaska, Florida, Nevada, New Hampshire, South Dakota,
//                   Tennessee, Texas, Washington, Wyoming.
// Sources and quotes: big-bets-research/job1-tax/state-facts.
//
// Left out on purpose, for every state: dependents (an exemption, deduction
// or credit for each, depending on the state), itemized deductions, age and
// blindness amounts, anything that needs to know about the home (New
// Jersey's property tax deduction, Indiana's renter's deduction), credits
// (among them Pennsylvania's tax forgiveness, Ohio's joint filing credit, New
// York's household credit, California's renter's credit and Virginia's credit
// for low-income individuals), and the whole-dollar rounding of a return, tax
// tables included: California, New York and New Jersey read the tax from a
// table at lower incomes, which can differ from the schedule by a few dollars.
// City, county, school district and other local income taxes are named, never
// worked out. None of these states allows the federal business income
// deduction; Missouri gives one of its own.

type ByStatus = Record<FilingStatus, number>

// One person's figures, checked, as every state sees them.
type Figures = {
  status: FilingStatus
  adjustedGrossIncome: number
  federalTips: number
  netProfit: number
  wages: number
  spouseWages: number
  reportedTips: number
  halfOfSelfEmploymentTax: number
  federalIncomeTax: number
}

type Worked = { taxableIncome: number; incomeTax: number }

type StateRules = OneRate | OwnWay

// A state that does not work from one income figure at one rate.
type OwnWay = { ownWay: (figures: Figures) => Worked; notInThisEstimate?: readonly OtherStateTax[] }

type OneRate = {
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
  | 'ny-new-york-city-income-tax'
  | 'ny-yonkers-income-tax-surcharge'
  | 'ny-commuter-district-tax'
  | 'ny-new-york-city-business-tax'
  | 'in-county-income-tax'
  | 'mo-city-earnings-tax'

const people = (status: FilingStatus) => (status === 'joint' ? 2 : 1)

// Pennsylvania taxes each class of income by itself: a loss in one cannot
// lower another. A barber has two, profit and wages. Nothing comes off.
function pennsylvania(f: Figures): Worked {
  const taxableIncome = atLeastZero(f.netProfit) + f.wages
  return { taxableIncome, incomeTax: taxableIncome * 0.0307 }
}

// Ohio IT 1040 with its Schedule of Business Income, line by line.
function ohio(f: Figures): Worked {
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
  const onOther = inCents(other) > inCents(26_050) ? 332 + 0.0275 * (other - 26_050) : 0 // line 8a

  return { taxableIncome: taxBase, incomeTax: onOther + 0.03 * business }
}

// California Form 540. Tax Rate Schedules X, Y and Z for 2026.
const CALIFORNIA = {
  standardDeduction: { single: 5_900, joint: 11_800, head: 11_800 },
  brackets: {
    single: [
      [0, 0, 0.01],
      [11_456, 114.56, 0.02],
      [27_157, 428.58, 0.04],
      [42_861, 1_056.74, 0.06],
      [59_498, 2_054.96, 0.08],
      [75_197, 3_310.88, 0.093],
      [384_109, 32_039.7, 0.103],
      [460_927, 39_951.95, 0.113],
      [768_213, 74_675.27, 0.123],
    ],
    joint: [
      [0, 0, 0.01],
      [22_912, 229.12, 0.02],
      [54_314, 857.16, 0.04],
      [85_722, 2_113.48, 0.06],
      [118_996, 4_109.92, 0.08],
      [150_394, 6_621.76, 0.093],
      [768_218, 64_079.39, 0.103],
      [921_854, 79_903.9, 0.113],
      [1_536_426, 149_350.54, 0.123],
    ],
    head: [
      [0, 0, 0.01],
      [22_927, 229.27, 0.02],
      [54_316, 857.05, 0.04],
      [70_018, 1_485.13, 0.06],
      [86_654, 2_483.29, 0.08],
      [102_356, 3_739.45, 0.093],
      [522_385, 42_802.15, 0.103],
      [626_864, 53_563.49, 0.113],
      [1_044_771, 100_786.98, 0.123],
    ],
  },
  // The exemption credit, one for the filer and one for a spouse. It loses
  // $6 for each $2,500, or part of $2,500, of federal adjusted gross income
  // above a line. The line is the 2025 one until the state prints 2026's.
  credit: 158,
  creditShrinksOver: { single: 252_203, joint: 504_411, head: 378_310 },
  creditStep: 2_500,
  creditLossPerStep: 6,
  // Behavioral Health Services Tax.
  extraRate: 0.01,
  extraOver: 1_000_000,
} satisfies Record<string, unknown> & { brackets: Record<FilingStatus, readonly Bracket[]> }

function california(f: Figures): Worked {
  const rules = CALIFORNIA
  const taxableIncome = atLeastZero(f.adjustedGrossIncome - rules.standardDeduction[f.status]) // line 19
  const tax = fromSchedule(taxableIncome, rules.brackets[f.status]) // line 31

  const over = atLeastZero(inCents(f.adjustedGrossIncome) - inCents(rules.creditShrinksOver[f.status])) / 100
  const steps = Math.ceil(over / rules.creditStep)
  const credits = atLeastZero(rules.credit - rules.creditLossPerStep * steps) * people(f.status) // line 32

  const extra = rules.extraRate * atLeastZero(taxableIncome - rules.extraOver) // line 62

  return { taxableIncome, incomeTax: atLeastZero(tax - credits) + extra }
}

// New York Form IT-201 for 2026. Above $107,650 of New York adjusted gross
// income, a worksheet takes back the benefit of the lower rates: first by
// moving toward one rate on all taxable income, then, bracket by bracket, by
// a fixed amount ("recapture base") plus a share of the next ("incremental
// benefit"). Each row below is one worksheet: the income it starts above,
// then those two amounts.
type TakeBack = readonly [over: number, base: number, benefit: number]

const NEW_YORK = {
  standardDeduction: { single: 8_000, joint: 16_050, head: 11_200 },
  tipsUpTo: 25_000,
  brackets: {
    single: [
      [0, 0, 0.039],
      [8_500, 332, 0.044],
      [11_700, 473, 0.0515],
      [13_900, 586, 0.054],
      [80_650, 4_191, 0.059],
      [215_400, 12_141, 0.0685],
      [1_077_550, 71_198, 0.0965],
      [5_000_000, 449_714, 0.103],
      [25_000_000, 2_509_714, 0.109],
    ],
    joint: [
      [0, 0, 0.039],
      [17_150, 669, 0.044],
      [23_600, 953, 0.0515],
      [27_900, 1_174, 0.054],
      [161_550, 8_391, 0.059],
      [323_200, 17_928, 0.0685],
      [2_155_350, 143_430, 0.0965],
      [5_000_000, 417_939, 0.103],
      [25_000_000, 2_477_939, 0.109],
    ],
    head: [
      [0, 0, 0.039],
      [12_800, 499, 0.044],
      [17_650, 712, 0.0515],
      [20_900, 879, 0.054],
      [107_650, 5_564, 0.059],
      [269_300, 15_101, 0.0685],
      [1_616_450, 107_381, 0.0965],
      [5_000_000, 433_894, 0.103],
      [25_000_000, 2_493_894, 0.109],
    ],
  },
  takeBackStarts: 107_650,
  takeBackOver: 50_000,
  // Worksheets 1, 7 and 12: the one rate the first worksheet moves toward.
  firstRate: { single: 0.059, joint: 0.054, head: 0.059 },
  // Worksheets 2 to 5, 8 to 10 and 13 to 15.
  takeBacks: {
    single: [
      [215_400, 567, 2_047],
      [1_077_550, 2_614, 30_172],
      [5_000_000, 32_786, 32_500],
    ],
    joint: [
      [161_550, 333, 807],
      [323_200, 1_140, 3_071],
      [2_155_350, 4_211, 60_350],
      [5_000_000, 64_561, 32_500],
    ],
    head: [
      [269_300, 787, 2_559],
      [1_616_450, 3_346, 45_260],
      [5_000_000, 48_606, 32_500],
    ],
  },
  // Worksheets 6, 11 and 16.
  topRate: 0.109,
  topRateOver: 25_000_000,
} satisfies Record<string, unknown> & {
  brackets: Record<FilingStatus, readonly Bracket[]>
  takeBacks: Record<FilingStatus, readonly TakeBack[]>
}

function newYork(f: Figures): Worked {
  const rules = NEW_YORK
  // Line 33, New York adjusted gross income; line 38, taxable income.
  const income = f.adjustedGrossIncome - Math.min(f.federalTips, rules.tipsUpTo)
  const taxableIncome = atLeastZero(income - rules.standardDeduction[f.status])
  const bySchedule = fromSchedule(taxableIncome, rules.brackets[f.status])

  // "Divide ... by $50,000 and round the result to the fourth decimal place."
  const share = (over: number) => Math.round((Math.min(income - over, rules.takeBackOver) / rules.takeBackOver) * 10_000) / 10_000

  let incomeTax = bySchedule
  if (income > rules.topRateOver) {
    incomeTax = taxableIncome * rules.topRate
  } else if (income > rules.takeBackStarts) {
    // The last worksheet that both incomes are above, if any.
    let takeBack: TakeBack | undefined
    for (const row of rules.takeBacks[f.status]) {
      if (income > row[0] && taxableIncome > row[0]) takeBack = row
    }
    if (takeBack) {
      const [over, base, benefit] = takeBack
      incomeTax = bySchedule + base + benefit * share(over)
    } else {
      const atOneRate = taxableIncome * rules.firstRate[f.status]
      incomeTax = bySchedule + (atOneRate - bySchedule) * share(rules.takeBackStarts)
    }
  }

  return { taxableIncome, incomeTax }
}

// Virginia Form 760 for 2026. One schedule for every filing status; a head of
// household files as single.
const VIRGINIA = {
  standardDeduction: { single: 8_750, joint: 17_500, head: 8_750 },
  exemption: 930,
  noTaxUnder: { single: 11_950, joint: 23_900, head: 11_950 },
  brackets: [
    [0, 0, 0.02],
    [3_000, 60, 0.03],
    [5_000, 120, 0.05],
    [17_000, 720, 0.0575],
  ],
  spouseAdjustmentUpTo: 259,
} satisfies Record<string, unknown> & { brackets: readonly Bracket[] }

function virginia(f: Figures): Worked {
  const rules = VIRGINIA
  const income = f.adjustedGrossIncome // line 9
  const taxableIncome = atLeastZero(income - rules.standardDeduction[f.status] - rules.exemption * people(f.status)) // line 15
  if (inCents(income) < inCents(rules.noTaxUnder[f.status])) return { taxableIncome, incomeTax: 0 }

  const tax = fromSchedule(taxableIncome, rules.brackets) // line 16

  // Line 17, the Spouse Tax Adjustment worksheet: both spouses use the lower
  // rates. Its line numbers are in the comments.
  let adjustment = 0
  if (f.status === 'joint') {
    const spouse = f.spouseWages - rules.exemption // 3
    const you = income - f.spouseWages - rules.exemption // 3
    if (you > 0 && spouse > 0) {
      const smaller = Math.min(you, spouse) // 5
      if (smaller > 17_000 && taxableIncome > 34_000) {
        adjustment = rules.spouseAdjustmentUpTo
      } else {
        const rest = atLeastZero(taxableIncome - smaller) // 6
        const half = taxableIncome / 2 // 7
        const separately = fromSchedule(Math.min(smaller, half), rules.brackets) + fromSchedule(Math.max(rest, half), rules.brackets) // 8 to 10
        adjustment = Math.min(atLeastZero(tax - separately), rules.spouseAdjustmentUpTo) // 12
      }
    }
  }

  return { taxableIncome, incomeTax: tax - adjustment }
}

// New Jersey NJ-1040 for 2026. Its tables are printed as "multiply by" and
// "subtract", and are kept that way here: Table A for a single filer, Table B
// for a couple or a head of household.
type MultiplyAndSubtract = readonly [over: number, rate: number, subtract: number]

const NEW_JERSEY_TABLE_A: readonly MultiplyAndSubtract[] = [
  [0, 0.014, 0],
  [20_000, 0.0175, 70],
  [35_000, 0.035, 682.5],
  [40_000, 0.05525, 1_492.5],
  [75_000, 0.0637, 2_126.25],
  [500_000, 0.0897, 15_126.25],
  [1_000_000, 0.1075, 32_926.25],
]

const NEW_JERSEY_TABLE_B: readonly MultiplyAndSubtract[] = [
  [0, 0.014, 0],
  [20_000, 0.0175, 70],
  [50_000, 0.0245, 420],
  [70_000, 0.035, 1_154.5],
  [80_000, 0.05525, 2_775],
  [150_000, 0.0637, 4_042.5],
  [500_000, 0.0897, 17_042.5],
  [1_000_000, 0.1075, 34_842.5],
]

const NEW_JERSEY = {
  exemption: 1_000,
  // No return is required, and so no tax is owed, at or below this income.
  noTaxUpTo: { single: 10_000, joint: 20_000, head: 20_000 },
  table: { single: NEW_JERSEY_TABLE_A, joint: NEW_JERSEY_TABLE_B, head: NEW_JERSEY_TABLE_B },
}

// Like Pennsylvania, each category of income stands alone and nothing from
// the federal return comes off.
function newJersey(f: Figures): Worked {
  const rules = NEW_JERSEY
  const income = atLeastZero(f.netProfit) + f.wages // line 29
  const taxableIncome = atLeastZero(income - rules.exemption * people(f.status)) // line 42
  if (inCents(income) <= inCents(rules.noTaxUpTo[f.status])) return { taxableIncome, incomeTax: 0 }

  let incomeTax = 0
  for (const [over, rate, subtract] of rules.table[f.status]) {
    if (taxableIncome > over) incomeTax = taxableIncome * rate - subtract
  }
  return { taxableIncome, incomeTax }
}

// Missouri Form MO-1040 for 2026.
const MISSOURI = {
  businessIncomeShare: 0.2, // Form MO-A line 17
  // Line 12: the share of federal income tax that comes off, by Missouri
  // adjusted gross income. Nothing above the last row.
  federalTaxShare: [
    [25_000, 0.35],
    [50_000, 0.25],
    [100_000, 0.15],
    [125_000, 0.05],
  ],
  federalTaxUpTo: { single: 5_000, joint: 10_000, head: 5_000 }, // line 13
  standardDeduction: { single: 16_100, joint: 32_200, head: 24_150 }, // line 14
  headOfHouseholdExemption: 1_400, // line 15
  // Tax Rate Chart.
  brackets: [
    [0, 0, 0],
    [1_348, 0, 0.02],
    [2_696, 27, 0.025],
    [4_044, 61, 0.03],
    [5_392, 101, 0.035],
    [6_740, 148, 0.04],
    [8_088, 202, 0.045],
    [9_436, 263, 0.047],
  ],
} satisfies Record<string, unknown> & { brackets: readonly Bracket[] }

function missouri(f: Figures): Worked {
  const rules = MISSOURI
  // Line 5, each spouse's Missouri adjusted gross income; line 6, the total.
  // The barber's own column carries the profit and its 20% deduction.
  const spouse = f.status === 'joint' ? f.spouseWages : 0
  const you = f.adjustedGrossIncome - spouse - rules.businessIncomeShare * atLeastZero(f.netProfit)
  const income = you + spouse

  const share = rules.federalTaxShare.find(([upTo]) => inCents(income) <= inCents(upTo))?.[1] ?? 0
  const federalTax = Math.min(f.federalIncomeTax * share, rules.federalTaxUpTo[f.status])
  const more = f.status === 'head' ? rules.headOfHouseholdExemption : 0
  const taxableIncome = atLeastZero(income - federalTax - rules.standardDeduction[f.status] - more) // line 26

  // Line 7: "round to the nearest percentage"; a spouse with nothing or less
  // gets none of it.
  const yours = you <= 0 ? 0 : spouse <= 0 ? 1 : Math.round((you / income) * 100) / 100
  const incomeTax = fromSchedule(taxableIncome * yours, rules.brackets) + fromSchedule(taxableIncome * (1 - yours), rules.brackets)

  return { taxableIncome, incomeTax }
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
    CA: { ownWay: california },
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
    // Every county charges an income tax of its own on the same income.
    IN: {
      rate: 0.0295,
      exemption: { each: 1_000 },
      subtractsFederalTips: true,
      notInThisEstimate: ['in-county-income-tax'],
    },
    // 24 cities charge an income tax of their own, Detroit the highest.
    MI: {
      rate: 0.0425,
      exemption: { each: 5_900 },
      subtractsFederalTips: true,
      addsBackHalfOfSelfEmploymentTax: true,
      notInThisEstimate: ['mi-city-income-tax'],
    },
    // Kansas City and St. Louis charge an earnings tax.
    MO: { ownWay: missouri, notInThisEstimate: ['mo-city-earnings-tax'] },
    NC: {
      rate: 0.0399,
      standardDeduction: { single: 12_750, joint: 25_500, head: 19_125 },
    },
    // Business Profits Tax, once receipts pass the filing threshold.
    NH: { rate: 0, notInThisEstimate: ['nh-business-profits-tax'] },
    NJ: { ownWay: newJersey },
    NV: NO_INCOME_TAX,
    // New York City and Yonkers tax their residents' income; the transit
    // district taxes self-employment earnings over $150,000; New York City
    // also taxes an unincorporated business once its profit is large enough.
    NY: {
      ownWay: newYork,
      notInThisEstimate: [
        'ny-new-york-city-income-tax',
        'ny-yonkers-income-tax-surcharge',
        'ny-commuter-district-tax',
        'ny-new-york-city-business-tax',
      ],
    },
    // Most cities tax the profit, and about a third of school districts do.
    OH: { ownWay: ohio, notInThisEstimate: ['oh-city-income-tax', 'oh-school-district-income-tax'] },
    // A local earned income tax nearly everywhere; Philadelphia has its own.
    PA: { ownWay: pennsylvania, notInThisEstimate: ['pa-local-income-tax'] },
    SD: NO_INCOME_TAX,
    // Business tax, from $100,000 of receipts in a county or city.
    TN: { rate: 0, notInThisEstimate: ['tn-business-tax'] },
    TX: NO_INCOME_TAX,
    VA: { ownWay: virginia },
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
  // Federal income tax, without self-employment tax.
  federalIncomeTax: number
  // What the federal estimate started from: the profit, the wages on the
  // return (both spouses' when joint), the part of those wages that is the
  // spouse's, and the tips shown on a Form 1099.
  netProfit: number
  wages: number
  spouseWages: number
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
    federalIncomeTax: federal.incomeTax,
    netProfit: input.netProfit,
    wages: atLeastZero(input.ownWages ?? 0) + spouseWages,
    spouseWages,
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
    spouseWages: atLeastZero(amount('spouseWages', input.spouseWages)),
    federalIncomeTax: atLeastZero(amount('federalIncomeTax', input.federalIncomeTax)),
    reportedTips: atLeastZero(amount('reportedTips', input.reportedTips)),
    halfOfSelfEmploymentTax: atLeastZero(amount('halfOfSelfEmploymentTax', input.halfOfSelfEmploymentTax)),
  }

  const worked = 'ownWay' in rules ? rules.ownWay(figures) : oneRate(rules, figures)

  return { ...worked, notInThisEstimate: rules.notInThisEstimate ?? [] }
}

// One income figure, built on federal adjusted gross income, at one rate.
function oneRate(rules: OneRate, f: Figures): Worked {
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
