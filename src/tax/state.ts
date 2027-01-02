import {
  amount,
  atLeastZero,
  count,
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
//   Vermont         2026 Form IN-114 instructions, "2026 Preliminary Vermont
//                   Tax Rates": "3.35%" to "50,750" ("84,700" joint, "68,000"
//                   head of household), then "1,700.00" and "6.60%", to
//                   "8.75%". The Department's October 2026 slides: standard
//                   deduction "$7,850", "$15,700", "$11,800"; exemption
//                   "increased to $5,400 for 2026". 2025 Form IN-111
//                   instructions: the Child Care Contribution, Schedule SE
//                   line 6 times "0.11% (0.0011)". The 2026 Form IN-111 is
//                   not posted yet.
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
//   Louisiana       2026 Form IT-540ES worksheet: standard deduction $12,875,
//                   $25,750 joint or head of household; "Multiply Line 4 by
//                   .03". The 2026 return itself is not posted yet.
//   Kentucky        KRS 141.020: "three and one-half percent (3.5%) of net
//                   income"; 2026 Form 740-ES: "the standard deduction of
//                   $3,360.00"; KRS 141.019 leaves out the federal tips
//                   deduction by name. The 2026 return is not posted yet: the
//                   two ways a couple can file are from the 2025 packet.
//   Minnesota       2026 Form M1 instructions: standard deduction $15,300,
//                   $30,600 joint, $23,000 head of household, cut above
//                   $244,400 of income (worksheets A and B); four rate
//                   schedules. Schedule M1MA: the marriage credit and the
//                   table it prints.
//   West Virginia   W. Va. Code 11-21-4j (2026 Senate Bill 392) and the Tax
//                   Division's 2026 rate cut page: "2.11% of taxable income"
//                   to "$1,950.50 plus 4.58% of excess over $60,000". 2025
//                   Form IT-140 booklet: $2,000 an exemption, no standard
//                   deduction, and the Low-Income Earned Income Exclusion at
//                   "$10,000 or less". The 2026 booklet is not posted yet.
//   Wisconsin       2026 Form 1 instructions: the Standard Deduction Table, a
//                   $700 exemption each, the rate schedules as printed on
//                   Form 1-ES. Form 1, Schedule 2: the married couple credit,
//                   3% of the smaller earned income up to $16,000.
//   Massachusetts   Draft 2026 Form 1 instructions (draft of December 3,
//                   2026), read on screen: exemptions $4,400, $8,800 joint,
//                   $6,800 head of household; line 11, up to $2,000 a person
//                   of Social Security, Medicare and "any amount of
//                   self-employment tax"; "Massachusetts does not adopt the
//                   federal deduction for tip income"; No Tax Status and the
//                   Limited Income Credit (lines 27 and 29). Draft 2026
//                   Schedule 4% Surtax: "Enter $1,107,750". Half of
//                   self-employment tax is not deductible (M.G.L. c. 62,
//                   s. 2(d)).
//   Iowa            2026 IA 1040: "Multiply line 4 by 3.8%", line 4 being
//                   federal taxable income; a $40 credit for each person
//                   ("enter 2 if filing status 2 or 4"). The Department: "Iowa
//                   will conform with the federal tax provisions related to
//                   no tax on tips".
//   Oklahoma        2026 Form 511 packet: standard deduction $6,350, $12,700
//                   joint, $9,350 head of household; $1,000 an exemption.
//                   HB 2764 of 2025: "0% tax on first $3,750.00", 2.5%, 3.5%,
//                   "4.5% tax on the remainder", every step doubled for a
//                   couple or a head of household. Nothing for tips.
//   Connecticut     2026 Form CT-1040 TCS (Rev. 12/26), Tables A to E, all
//                   keyed on Connecticut adjusted gross income. Nothing for
//                   tips.
//   Colorado        The Department's Individual Income Tax Guide, "Revised
//                   January 2026": the return starts from federal taxable
//                   income; "No addback is required on the taxpayer's
//                   Colorado return for any deduction claimed on their
//                   federal return for qualified tips"; the business income
//                   deduction is added back whole when adjusted gross income
//                   "exceeds $500,000", "$1,000,000" joint; the standard
//                   deduction above "$1,000", "$2,000" joint, "2026 and
//                   later", at higher incomes. C.R.S. 39-22-104 (3)(p.7):
//                   "equal to or exceeding three hundred thousand dollars".
//                   2026 Form DR 0104EP: "4.4% of line 1". The 2026 return
//                   and booklet are not posted yet.
//   Kansas          2026 Form K-40 and its booklet: standard deduction
//                   "$3,605", "$8,240" joint, "$6,180" head of household; an
//                   exemption allowance of "$9,160", "$18,320" joint, and
//                   "$2,320" more for a head of household. 2026 Form K-40ES:
//                   "5.2% of line 5", then "$1,196 plus 5.58% of excess over
//                   $23,000", "$2,392" and "$46,000" joint. Nothing for tips.
//   Delaware        2026 Form PIT-EST instructions: "$3,250", "$6,500 if
//                   married filing jointly", "$110.00 X total number of
//                   Federal Exemptions". The 2026 tax table's schedule:
//                   "$2,943.50" at $60,000 (the estimate form prints
//                   "$2,943.00", which is not what the steps add up to). 2025
//                   Form PIT-RES instructions: with filing status 4 "you are
//                   in fact filing two separate returns", with "$110 in
//                   each column". The Division of Revenue:
//                   the federal tips deduction "will not flow through". The
//                   2026 Form PIT-RES is not posted yet.
//   Maine           2026 rate schedules, and the two 2026 phaseout
//                   worksheets: standard deduction lost over "$102,250"
//                   across "$75,000", exemption of "$5,300" lost over
//                   "$341,000" across "$125,000", each by a share written to
//                   four places. 2026 Form 1040ES-ME: "a surcharge of 2%"
//                   over "$1,000,000". The 2026 Form 1040ME is not posted
//                   yet.
//   Montana         Publication 1 for 2026: "4.7%" to "$47,500", "$95,000"
//                   for a couple, "$71,250" for a head of household, then
//                   "5.65%"; its worksheet takes off federal deductions but
//                   not "the federal qualified business income deduction".
//                   2025 Form 2 instructions: line 2 is Form 1040 "lines 12e
//                   and 13b", the standard deduction and Schedule 1-A. The
//                   2026 Form 2 is not posted yet.
//   North Dakota    2026 Form ND-1ES: "federal taxable income", then "0.00%"
//                   to "$49,575" ("$82,800" joint, "$66,400" head of
//                   household), "1.95% of amount over", and "3,916.09 + 2.50%
//                   of amount over 250,400". The 2026 Form ND-1 is not posted
//                   yet.
//   Nebraska        2026 Form 1040N booklet and Tax Calculation Schedule:
//                   standard deduction "$8,850", "$17,700" joint, "$12,950"
//                   head of household; "a $176 credit for each Nebraska
//                   personal exemption"; line 35, the Federal Tax Liability
//                   Worksheet: "enter the smaller of the amounts from line 2
//                   or line 3", the Nebraska tax or the federal tax before
//                   credits. Nothing for tips.
//   New Mexico      Laws 2024, House Bill 252: the rates "for any taxable
//                   year beginning on or after January 1, 2025", "$1,165.50
//                   plus 4.7% of excess over $33,500" among them. 2025 Form
//                   PIT-1 instructions: line 12, "the allowable federal
//                   standard deduction"; the Low- and Middle-Income Tax
//                   Exemption Worksheet ("Subtract line 5 from $2,500").
//                   The Department on the federal tips deduction: "New
//                   Mexico does not conform". The 2026 return is not posted
//                   yet.
//   Hawaii          2026 Form N-11 instructions: standard deduction "$8,000",
//                   "$16,000" joint, "$12,000" head of household (Act 46 of
//                   2024); "$1,144 for each exemption"; line 26, the Hawaii
//                   Qualified Tips Deduction, "up to $25,000", with the
//                   federal reduction worked on Hawaii adjusted gross income
//                   (Act 35 of 2026); "Hawaii did not adopt" the deduction
//                   for business income. The Tax Rate Schedules, whose base
//                   amounts are printed in whole dollars.
//   Rhode Island    2026 Form RI-1040ES: "$11,200", "$22,400", "$16,800";
//                   "Multiply $5,250 by the total number of exemptions";
//                   3.75% to "82,050", "3,076.88" and 4.75% to "186,450",
//                   "8,035.88" and "5.99%"; over "$261,000" divide the
//                   excess "by $7,450" and "increase it to the next higher
//                   whole number", for "0.8000" down to "0.2000". Regulation
//                   280-RICR-20-55-17: decoupled from the federal tips
//                   deduction. The 2026 return is posted as a draft.
//   Mississippi     Pub. 89-700, Withholding Income Tax Tables (Rev. 07/25),
//                   "Taxable Income (Tax Year 2026)": "First $10,000 0%",
//                   "Remaining balance (excess of $10,000) 4.0%"; standard
//                   deduction "$2,300", "$4,600" married, "$3,400" head of
//                   family; exemption "$6,000", "$12,000" and, for a head of
//                   family, "($8,000 + $1,500)". The 2025 Form 80-100
//                   instructions: line 61, "fifty percent (50%) of the
//                   federal self-employment taxes"; a couple who both have
//                   income use two columns, and "the exemptions and
//                   deductions may be divided in any manner you choose". The
//                   Department: tips "are considered taxable income". The
//                   2026 return is not posted yet.
//   South Carolina  Information Letter 26-20 on Act 110 of 2026: the return
//                   starts from federal adjusted gross income; the South
//                   Carolina Income Adjusted Deduction ($15,000, $30,000
//                   joint, $22,500 head of household) shrinks with income,
//                   "rounded down to the next lowest $10"; "1.99% times
//                   taxable income" under $30,000, then "(5.21% times taxable
//                   income) minus $966". S.C. Code 12-6-3330: the two wage
//                   earner credit. The public 2026 return is not posted yet.
//   No income tax   Alaska, Florida, Nevada, New Hampshire, South Dakota,
//                   Tennessee, Texas, Washington, Wyoming.
// Sources and quotes: big-bets-research/job1-tax/state-facts.
//
// Dependents: what the state's main return gives for each one is counted, an
// exemption, a deduction or a credit depending on the state (read from the
// same documents; Minnesota's worksheet for line 5, South Carolina's Schedule
// ADJ line b, New Mexico's line 13 and Arizona's line 49 are quoted in the
// research notes). Where an amount turns on a younger age that the page asks
// about (youngChildUnder), it is counted: South Carolina's second deduction
// under 6 is the one on a main return. Not counted: Indiana's larger
// exemption in a child's first year and New Jersey's for a child at college.
// What a state gives parents on top of its main return, such as a state
// earned income credit or child credit, is worked out apart from the return
// (CREDITS, further down, with what is counted and what is not).
//
// Left out on purpose, for every state: itemized deductions, age and
// blindness amounts, anything that needs to know about the home (New
// Jersey's property tax deduction, Indiana's renter's deduction,
// Massachusetts's rent deduction, Connecticut's property tax credit), credits
// other than the ones listed at CREDITS (among those left out: Ohio's joint
// filing credit and California's renter's credit), and the
// whole-dollar rounding of a return, tax tables included: California, New
// York, New Jersey, Minnesota, Wisconsin, Oklahoma, Connecticut, Colorado and
// Kansas read the tax from a table at lower incomes, which can differ from
// the schedule by a few dollars. Two tables
// are followed, because the state leaves no other way to the figure:
// Wisconsin's standard deduction and Minnesota's marriage credit. Also left
// out: South Carolina's flat 3% on active trade or business income, which a
// filer may choose each year in place of the ordinary rates; and Iowa's
// alternate tax and its reduction for a single filer, which add the federal
// standard deduction back and so cannot come out lower for anyone under 65
// who takes it; and what Colorado adds back that this estimate never hears
// about: the federal deduction for overtime pay and, through 2030, a business's
// deduction for meals.
// City, county, school district and other local income taxes are named, never
// worked out. Iowa, Colorado and North Dakota start from federal taxable
// income, so the federal business income deduction carries through there. No
// other state here allows it; Missouri gives one of its own.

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
  wageTips: number
  halfOfSelfEmploymentTax: number
  federalIncomeTax: number
  federalTaxableIncome: number
  federalStandardDeduction: number
  federalBusinessIncomeDeduction: number
  // Children under 17, older children (17 or 18, or students under 24), and
  // the two together.
  children: number
  olderChildren: number
  dependents: number
  // How many of the children under 17 are under the age a credit of this
  // state turns on (youngChildUnder). 0 where no credit does.
  youngChildren: number
  // What the federal return took off its income tax for them (Form 1040
  // line 19), what it paid out besides (line 28), and the federal earned
  // income credit (line 27a).
  federalChildTaxCredit: number
  federalAdditionalChildTaxCredit: number
  federalEarnedIncomeCredit: number
}

type Worked = { taxableIncome: number; incomeTax: number }

type StateRules = OneRate | OwnWay

// A state that does not work from one income figure at one rate.
type OwnWay = { ownWay: (figures: Figures) => Worked; notInThisEstimate?: readonly OtherStateTax[] }

type OneRate = {
  // The flat rate on taxable income. Zero where earned income is not taxed.
  rate: number
  standardDeduction?: ByStatus
  // An amount for the filer, one more for a spouse on a joint return, and one
  // for each dependent. In some states it is lost whole (no phase-out) above
  // a federal adjusted gross income.
  exemption?: { each: number; notAbove?: ByStatus }
  // More off income for dependents: an amount for each one, and one for each
  // child, of either age group.
  dependent?: { each?: number; child?: number }
  // An amount off income for each child under 17, by federal adjusted gross
  // income: the rows are "up to" an income, and nothing above the last.
  childDeduction?: Record<FilingStatus, readonly (readonly [upTo: number, each: number])[]>
  // A credit for each dependent, by age, that loses `lostPerStep` of itself
  // for each `step`, or part of one, of federal adjusted gross income over a
  // line. It never pays out more than the tax.
  dependentCredit?: { under17: number; older: number; over: ByStatus; step: number; lostPerStep: number }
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
  | 'ky-local-occupational-tax'
  | 'ia-school-district-surtax'
  | 'ia-emergency-medical-services-surtax'
  | 'co-city-occupational-privilege-tax'
  | 'hi-general-excise-tax'
  | 'de-wilmington-earned-income-tax'
  | 'wv-city-service-fee'

const people = (status: FilingStatus) => (status === 'joint' ? 2 : 1)

// The filer, a spouse on a joint return, and each dependent.
const persons = (f: Figures) => people(f.status) + f.dependents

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
  const taxBase = atLeastZero(ohioIncome - each * persons(f)) // line 5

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
  dependentCredit: 491,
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
  const lost = rules.creditLossPerStep * steps
  const credits = atLeastZero(rules.credit - lost) * people(f.status) + atLeastZero(rules.dependentCredit - lost) * f.dependents // line 32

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
  dependentExemption: 1_000, // line 36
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
  const taxableIncome = atLeastZero(income - rules.standardDeduction[f.status] - rules.dependentExemption * f.dependents)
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
  const taxableIncome = atLeastZero(income - rules.standardDeduction[f.status] - rules.exemption * persons(f)) // line 15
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
  dependentExemption: 1_500, // lines 10 and 11
  // No return is required, and so no tax is owed, at or below this income.
  noTaxUpTo: { single: 10_000, joint: 20_000, head: 20_000 },
  table: { single: NEW_JERSEY_TABLE_A, joint: NEW_JERSEY_TABLE_B, head: NEW_JERSEY_TABLE_B },
}

// Like Pennsylvania, each category of income stands alone and nothing from
// the federal return comes off.
function newJersey(f: Figures): Worked {
  const rules = NEW_JERSEY
  const income = atLeastZero(f.netProfit) + f.wages // line 29
  const taxableIncome = atLeastZero(income - rules.exemption * people(f.status) - rules.dependentExemption * f.dependents) // line 42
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
  // Line 9: "Line 22 minus ... Lines 27a", the federal tax after the child
  // tax credit, less the earned income credit.
  const federalTaxLeft = atLeastZero(f.federalIncomeTax - f.federalChildTaxCredit - f.federalEarnedIncomeCredit)
  const federalTax = Math.min(federalTaxLeft * share, rules.federalTaxUpTo[f.status])
  const more = f.status === 'head' ? rules.headOfHouseholdExemption : 0
  const taxableIncome = atLeastZero(income - federalTax - rules.standardDeduction[f.status] - more) // line 26

  // Line 7: "round to the nearest percentage"; a spouse with nothing or less
  // gets none of it.
  const yours = you <= 0 ? 0 : spouse <= 0 ? 1 : Math.round((you / income) * 100) / 100
  const incomeTax = fromSchedule(taxableIncome * yours, rules.brackets) + fromSchedule(taxableIncome * (1 - yours), rules.brackets)

  return { taxableIncome, incomeTax }
}

// Kentucky Form 740. One standard deduction a taxpayer, not doubled on a joint
// return; a head of household files as single.
const KENTUCKY = { rate: 0.035, standardDeduction: 3_360 }

function kentucky(f: Figures): Worked {
  const { rate, standardDeduction } = KENTUCKY
  let taxableIncome = atLeastZero(f.adjustedGrossIncome - standardDeduction)
  if (f.status === 'joint' && f.spouseWages > 0) {
    // "Married filing separately on this combined return": each spouse's
    // income in its own column, with a deduction each. A couple takes
    // whichever way comes to less.
    const yours = f.adjustedGrossIncome - f.spouseWages
    const apart = atLeastZero(yours - standardDeduction) + atLeastZero(f.spouseWages - standardDeduction)
    taxableIncome = Math.min(taxableIncome, apart)
  }
  return { taxableIncome, incomeTax: taxableIncome * rate }
}

// Minnesota Form M1 for 2026.
const MINNESOTA = {
  standardDeduction: { single: 15_300, joint: 30_600, head: 23_000 },
  // Worksheets A and B for line 4: above this much income the deduction
  // loses 3% of the next 93,400 and 10% of the rest, 80% of itself at most,
  // and exactly that over 1,107,750.
  deductionShrinksOver: 244_400,
  firstStep: 93_400,
  firstRate: 0.03,
  thenRate: 0.1,
  mostCut: 0.8,
  allCutOver: 1_107_750,
  // The worksheet for line 5: an exemption for each dependent, 2% less for
  // each step, or part of one, of income over the line, and none once the
  // income over it is more than `goneOver`.
  dependentExemption: { each: 5_300, over: { single: 244_500, joint: 366_700, head: 305_600 }, step: 2_500, lostPerStep: 0.02, goneOver: 122_500 },
  brackets: {
    single: [
      [0, 0, 0.0535],
      [33_310, 1_782.09, 0.068],
      [109_430, 6_958.25, 0.0785],
      [203_150, 14_315.27, 0.0985],
    ],
    joint: [
      [0, 0, 0.0535],
      [48_700, 2_605.45, 0.068],
      [193_480, 12_450.49, 0.0785],
      [337_930, 23_789.82, 0.0985],
    ],
    head: [
      [0, 0, 0.0535],
      [41_010, 2_194.04, 0.068],
      [164_800, 10_611.76, 0.0785],
      [270_060, 18_874.67, 0.0985],
    ],
  },
  // Schedule M1MA
  marriageCredit: {
    lesserAtLeast: 31_000,
    taxableAtLeast: 49_000,
    // Under this much of lesser income the credit comes from a table, with
    // rows 1,000 wide and columns 10,000 wide, the last one open.
    tableUnder: 125_000,
    tableRow: 1_000,
    tableColumn: 10_000,
    lastColumnFrom: 339_000,
    halfOfJointDeduction: 15_300,
    upTo: 1_894,
  },
} satisfies Record<string, unknown> & { brackets: Record<FilingStatus, readonly Bracket[]> }

// What a couple saves when the lesser income is taxed on the single schedule
// by itself. The table the state prints is this same sum, worked at the
// middle of each row and column and rounded to a dollar (all 2,160 cells of
// the 2026 table checked).
function minnesotaMarriageCredit(f: Figures, taxableIncome: number, tax: number): number {
  const rules = MINNESOTA.marriageCredit
  if (f.status !== 'joint') return 0
  // Line 2: self-employment income less the deduction for half of the tax on it.
  const yours = f.wages - f.spouseWages + f.netProfit - f.halfOfSelfEmploymentTax
  let lesser = Math.min(yours, f.spouseWages)
  if (lesser < rules.lesserAtLeast || taxableIncome < rules.taxableAtLeast) return 0

  const fromTable = lesser < rules.tableUnder
  let taxable = taxableIncome
  let jointTax = tax
  if (fromTable) {
    lesser = Math.floor(lesser / rules.tableRow) * rules.tableRow + rules.tableRow / 2
    const column = Math.floor((Math.min(taxable, rules.lastColumnFrom) - rules.taxableAtLeast) / rules.tableColumn)
    taxable = rules.taxableAtLeast + column * rules.tableColumn + rules.tableColumn / 2
    jointTax = fromSchedule(taxable, MINNESOTA.brackets.joint)
  }
  const first = lesser - rules.halfOfJointDeduction
  const rest = taxable - first
  if (rest <= 0) return 0
  const single = MINNESOTA.brackets.single
  const credit = Math.min(atLeastZero(jointTax - fromSchedule(first, single) - fromSchedule(rest, single)), rules.upTo)
  return fromTable ? Math.round(credit) : credit
}

function minnesota(f: Figures): Worked {
  const rules = MINNESOTA
  const income = f.adjustedGrossIncome
  const full = rules.standardDeduction[f.status]
  const over = atLeastZero(income - rules.deductionShrinksOver)
  const cut =
    income > rules.allCutOver
      ? rules.mostCut * full
      : Math.min(rules.firstRate * Math.min(over, rules.firstStep) + rules.thenRate * atLeastZero(over - rules.firstStep), rules.mostCut * full)
  const { each, over: line, step, lostPerStep, goneOver } = rules.dependentExemption
  const past = atLeastZero(inCents(income) - inCents(line[f.status]))
  const kept = past > inCents(goneOver) ? 0 : 1 - lostPerStep * Math.ceil(past / inCents(step))
  const exemptions = each * f.dependents * kept // line 5

  const taxableIncome = atLeastZero(income - (full - cut) - exemptions)
  const tax = fromSchedule(taxableIncome, rules.brackets[f.status])
  return { taxableIncome, incomeTax: atLeastZero(tax - minnesotaMarriageCredit(f, taxableIncome, tax)) }
}

// Wisconsin Form 1 for 2026.
const WISCONSIN_SINGLE: readonly Bracket[] = [
  [0, 0, 0.035],
  [15_110, 528.85, 0.044],
  [51_950, 2_149.81, 0.053],
  [332_720, 17_030.62, 0.0765],
]

const WISCONSIN = {
  // The Standard Deduction Table: the whole amount, then less by this share
  // of income over the line. Rows are 500 wide and hold the figure for the
  // middle of the row, to the dollar; the joint column's last row ends early.
  deduction: {
    single: [13_960, 0.12, 20_120],
    joint: [25_840, 0.19778, 29_040],
    head: [18_030, 0.22515, 20_120],
  },
  tableRow: 500,
  tableEnds: 159_690,
  exemption: 700,
  brackets: {
    single: WISCONSIN_SINGLE,
    joint: [
      [0, 0, 0.035],
      [20_150, 705.25, 0.044],
      [69_260, 2_866.09, 0.053],
      [443_630, 22_707.7, 0.0765],
    ],
    head: WISCONSIN_SINGLE,
  },
  // Form 1, Schedule 2
  coupleCredit: { rate: 0.03, upTo: 16_000 },
} satisfies Record<string, unknown> & { brackets: Record<FilingStatus, readonly Bracket[]> }

function wisconsinStandardDeduction(status: FilingStatus, income: number): number {
  const rules = WISCONSIN
  if (income >= rules.tableEnds) return 0
  const from = Math.floor(income / rules.tableRow) * rules.tableRow
  const middle = (from + Math.min(from + rules.tableRow, rules.tableEnds)) / 2
  const at = ([whole, share, over]: readonly number[]) => whole - share * atLeastZero(middle - over)
  // A head of household never gets less than a single filer.
  const deduction = status === 'head' ? Math.max(at(rules.deduction.head), at(rules.deduction.single)) : at(rules.deduction[status])
  return Math.round(atLeastZero(deduction))
}

function wisconsin(f: Figures): Worked {
  const rules = WISCONSIN
  const income = f.adjustedGrossIncome
  const taxableIncome = atLeastZero(income - wisconsinStandardDeduction(f.status, income) - rules.exemption * persons(f))
  const tax = fromSchedule(taxableIncome, rules.brackets[f.status])

  // Schedule 2: earned income is wages and the net profit, each spouse's own.
  let credit = 0
  if (f.status === 'joint') {
    const yours = f.wages - f.spouseWages + f.netProfit
    const smaller = Math.min(yours, f.spouseWages, rules.coupleCredit.upTo)
    credit = rules.coupleCredit.rate * atLeastZero(smaller)
  }
  return { taxableIncome, incomeTax: atLeastZero(tax - credit) }
}

// Massachusetts Form 1 for 2026. Its own income, not a federal figure: the
// whole profit and wages.
const MASSACHUSETTS = {
  rate: 0.05,
  exemption: { single: 4_400, joint: 8_800, head: 6_800 },
  dependentExemption: 1_000, // line 2b
  // Line 11: what each person paid in Social Security, Medicare and
  // self-employment tax, up to this much, never moved between spouses. On
  // wages that is 7.65% (the cap is reached long before Social Security's
  // wage ceiling).
  paidInUpTo: 2_000,
  paidOnWages: 0.0765,
  // No Tax Status up to this much income. Above it, while income is at or
  // under `easesUpTo`, the Limited Income Credit holds the tax to a tenth of
  // the income over the line.
  noTaxUpTo: { single: 8_000, joint: 16_400, head: 14_400 },
  easesUpTo: { single: 14_000, joint: 28_700, head: 25_200 },
  easedShare: 0.1,
  // Each dependent of a couple or a head of household lifts both lines.
  moreForEachDependent: { noTaxUpTo: 1_000, easesUpTo: 1_750 },
  surtax: { over: 1_107_750, rate: 0.04 },
}

function massachusetts(f: Figures): Worked {
  const rules = MASSACHUSETTS
  const spouseWages = f.status === 'joint' ? f.spouseWages : 0
  const income = atLeastZero(f.netProfit + f.wages)
  const paidIn = (amount: number) => Math.min(atLeastZero(amount), rules.paidInUpTo)
  const deductions =
    paidIn(2 * f.halfOfSelfEmploymentTax + rules.paidOnWages * (f.wages - spouseWages)) + paidIn(rules.paidOnWages * spouseWages)
  const taxableIncome = atLeastZero(income - deductions - rules.exemption[f.status] - rules.dependentExemption * f.dependents)

  const counted = f.status === 'single' ? 0 : f.dependents
  const line = rules.noTaxUpTo[f.status] + rules.moreForEachDependent.noTaxUpTo * counted
  const eases = rules.easesUpTo[f.status] + rules.moreForEachDependent.easesUpTo * counted
  if (inCents(income) <= inCents(line)) return { taxableIncome, incomeTax: 0 }
  let incomeTax = taxableIncome * rules.rate + atLeastZero(taxableIncome - rules.surtax.over) * rules.surtax.rate
  if (inCents(income) <= inCents(eases)) incomeTax = Math.min(incomeTax, rules.easedShare * (income - line))
  return { taxableIncome, incomeTax }
}

// Connecticut Form CT-1040 TCS for 2026, the Tax Calculation Schedule. Each
// table is keyed on Connecticut adjusted gross income, which for a barber is
// the federal figure: nothing comes off for tips or for business income.
type Steps = readonly [over: number, width: number, each: number, most: number]

const CONNECTICUT = {
  // Table A: the exemption, whole up to an income, then $1,000 less for each
  // $1,000 of income, or part of it, above that.
  exemption: { single: [15_000, 30_000], joint: [24_000, 48_000], head: [19_000, 38_000] },
  exemptionStep: 1_000,
  // Table B.
  brackets: {
    single: [[0, 0, 0.02], [10_000, 200, 0.045], [50_000, 2_000, 0.055], [100_000, 4_750, 0.06], [200_000, 10_750, 0.065], [250_000, 14_000, 0.069], [500_000, 31_250, 0.0699]],
    joint: [[0, 0, 0.02], [20_000, 400, 0.045], [100_000, 4_000, 0.055], [200_000, 9_500, 0.06], [400_000, 21_500, 0.065], [500_000, 28_000, 0.069], [1_000_000, 62_500, 0.0699]],
    head: [[0, 0, 0.02], [16_000, 320, 0.045], [80_000, 3_200, 0.055], [160_000, 7_600, 0.06], [320_000, 17_200, 0.065], [400_000, 22_400, 0.069], [800_000, 50_000, 0.0699]],
  },
  // Table C, the 2% rate taken back, and Table D, the recapture, in steps:
  // income over, width of a step, amount a step, most steps. A part of a step
  // counts as a whole one.
  addBack: { single: [56_500, 5_000, 25, 10], joint: [100_500, 5_000, 50, 10], head: [78_500, 4_000, 40, 10] },
  recapture: {
    single: [[105_000, 5_000, 25, 10], [200_000, 5_000, 90, 30], [500_000, 5_000, 50, 9]],
    joint: [[210_000, 10_000, 50, 10], [400_000, 10_000, 180, 30], [1_000_000, 10_000, 100, 9]],
    head: [[168_000, 8_000, 40, 10], [320_000, 8_000, 140, 30], [800_000, 8_000, 80, 9]],
  },
  // Table E, the personal credit: income over, share of the tax taken off.
  credit: {
    single: [
      [15_000, 0.75], [18_800, 0.7], [19_300, 0.65], [19_800, 0.6], [20_300, 0.55], [20_800, 0.5], [21_300, 0.45],
      [21_800, 0.4], [22_300, 0.35], [25_000, 0.3], [25_500, 0.25], [26_000, 0.2], [26_500, 0.15], [31_300, 0.14],
      [31_800, 0.13], [32_300, 0.12], [32_800, 0.11], [33_300, 0.1], [60_000, 0.09], [60_500, 0.08], [61_000, 0.07],
      [61_500, 0.06], [62_000, 0.05], [62_500, 0.04], [63_000, 0.03], [63_500, 0.02], [64_000, 0.01], [64_500, 0],
    ],
    joint: [
      [24_000, 0.75], [30_000, 0.7], [30_500, 0.65], [31_000, 0.6], [31_500, 0.55], [32_000, 0.5], [32_500, 0.45],
      [33_000, 0.4], [33_500, 0.35], [40_000, 0.3], [40_500, 0.25], [41_000, 0.2], [41_500, 0.15], [50_000, 0.14],
      [50_500, 0.13], [51_000, 0.12], [51_500, 0.11], [52_000, 0.1], [96_000, 0.09], [96_500, 0.08], [97_000, 0.07],
      [97_500, 0.06], [98_000, 0.05], [98_500, 0.04], [99_000, 0.03], [99_500, 0.02], [100_000, 0.01], [100_500, 0],
    ],
    head: [
      [19_000, 0.75], [24_000, 0.7], [24_500, 0.65], [25_000, 0.6], [25_500, 0.55], [26_000, 0.5], [26_500, 0.45],
      [27_000, 0.4], [27_500, 0.35], [34_000, 0.3], [34_500, 0.25], [35_000, 0.2], [35_500, 0.15], [44_000, 0.14],
      [44_500, 0.13], [45_000, 0.12], [45_500, 0.11], [46_000, 0.1], [74_000, 0.09], [74_500, 0.08], [75_000, 0.07],
      [75_500, 0.06], [76_000, 0.05], [76_500, 0.04], [77_000, 0.03], [77_500, 0.02], [78_000, 0.01], [78_500, 0],
    ],
  },
} satisfies {
  exemption: Record<FilingStatus, readonly [whole: number, upTo: number]>
  exemptionStep: number
  brackets: Record<FilingStatus, readonly Bracket[]>
  addBack: Record<FilingStatus, Steps>
  recapture: Record<FilingStatus, readonly Steps[]>
  credit: Record<FilingStatus, readonly (readonly [over: number, share: number])[]>
}

// How many steps an income is into a run: a part of a step counts whole.
// Worked in cents, so an income exactly on a line stays on its side of it.
const stepsOver = (income: number, over: number, width: number) => Math.max(0, Math.ceil((inCents(income) - over * 100) / (width * 100)))

const inSteps = (income: number, [over, width, each, most]: Steps) => each * Math.min(most, stepsOver(income, over, width))

function connecticut(f: Figures): Worked {
  const rules = CONNECTICUT
  const income = f.adjustedGrossIncome // line 1
  const [whole, upTo] = rules.exemption[f.status]
  const exemption = atLeastZero(whole - rules.exemptionStep * stepsOver(income, upTo, rules.exemptionStep)) // line 2
  const taxableIncome = atLeastZero(income - exemption) // line 3
  const tax =
    fromSchedule(taxableIncome, rules.brackets[f.status]) + // line 4
    inSteps(income, rules.addBack[f.status]) + // line 5
    rules.recapture[f.status].reduce((sum, run) => sum + inSteps(income, run), 0) // line 6
  let share = 0 // line 8
  for (const [over, part] of rules.credit[f.status]) if (inCents(income) > inCents(over)) share = part
  return { taxableIncome, incomeTax: tax * (1 - share) } // line 10
}

// Iowa Form IA 1040 for 2026: federal taxable income at one rate, less a
// credit for each person, two of them on a joint return and for a head of
// household. What the federal return took off for tips and for business
// income stays off.
const IOWA = { rate: 0.038, credit: { single: 40, joint: 80, head: 80 }, dependentCredit: 40 }

function iowa(f: Figures): Worked {
  const taxableIncome = f.federalTaxableIncome // line 4
  return { taxableIncome, incomeTax: atLeastZero(taxableIncome * IOWA.rate - IOWA.credit[f.status] - IOWA.dependentCredit * f.dependents) }
}

// Colorado Form DR 0104 for 2026: federal taxable income at one rate, so what
// the federal return took off for tips stays off. At higher incomes two
// federal deductions are put back: all but a small part of the standard
// deduction, and the whole deduction for business income. A head of household
// is with the single filer for both, as on the 2025 return.
const COLORADO = {
  rate: 0.044,
  standardDeduction: { from: 300_000, keeps: { single: 1_000, joint: 2_000, head: 1_000 } },
  businessIncomeDeduction: { over: { single: 500_000, joint: 1_000_000, head: 500_000 } },
} satisfies { rate: number; standardDeduction: { from: number; keeps: ByStatus }; businessIncomeDeduction: { over: ByStatus } }

function colorado(f: Figures): Worked {
  const rules = COLORADO
  const income = inCents(f.adjustedGrossIncome)
  let taxableIncome = f.federalTaxableIncome // line 1
  if (income > inCents(rules.businessIncomeDeduction.over[f.status])) taxableIncome += f.federalBusinessIncomeDeduction
  if (income >= inCents(rules.standardDeduction.from)) {
    taxableIncome += atLeastZero(f.federalStandardDeduction - rules.standardDeduction.keeps[f.status])
  }
  return { taxableIncome, incomeTax: taxableIncome * rules.rate }
}

// Kansas Form K-40 for 2026. A head of household has the single filer's steps
// and one more exemption amount.
const KANSAS = {
  standardDeduction: { single: 3_605, joint: 8_240, head: 6_180 },
  exemption: { single: 9_160, joint: 18_320, head: 11_480 },
  dependentExemption: 2_320,
  brackets: {
    single: [[0, 0, 0.052], [23_000, 1_196, 0.0558]],
    joint: [[0, 0, 0.052], [46_000, 2_392, 0.0558]],
  },
} satisfies { standardDeduction: ByStatus; exemption: ByStatus; dependentExemption: number; brackets: Record<'single' | 'joint', readonly Bracket[]> }

function kansas(f: Figures): Worked {
  const rules = KANSAS
  const taxableIncome = atLeastZero(
    f.adjustedGrossIncome - rules.standardDeduction[f.status] - rules.exemption[f.status] - rules.dependentExemption * f.dependents, // line 7
  )
  return { taxableIncome, incomeTax: fromSchedule(taxableIncome, rules.brackets[f.status === 'joint' ? 'joint' : 'single']) }
}

// Nebraska Form 1040N for 2026: the Tax Calculation Schedule, a credit for
// each person, and then never more than the federal income tax before
// credits (line 35). The federal deductions for tips and for business income
// are not Nebraska's, but they lower that federal tax.
const NEBRASKA = {
  standardDeduction: { single: 8_850, joint: 17_700, head: 12_950 },
  credit: 176,
  brackets: {
    single: [[0, 0, 0.0246], [4_130, 101.6, 0.0351], [24_760, 825.71, 0.0455], [39_900, 1_514.58, 0.0455]],
    joint: [[0, 0, 0.0246], [8_250, 202.95, 0.0351], [49_530, 1_651.88, 0.0455], [79_800, 3_029.16, 0.0455]],
    head: [[0, 0, 0.0246], [7_700, 189.42, 0.0351], [39_620, 1_309.81, 0.0455], [59_160, 2_198.88, 0.0455]],
  },
} satisfies { standardDeduction: ByStatus; credit: number; brackets: Record<FilingStatus, readonly Bracket[]> }

function nebraska(f: Figures): Worked {
  const rules = NEBRASKA
  const taxableIncome = atLeastZero(f.adjustedGrossIncome - rules.standardDeduction[f.status]) // line 14
  const tax = atLeastZero(fromSchedule(taxableIncome, rules.brackets[f.status]) - rules.credit * persons(f))
  return { taxableIncome, incomeTax: Math.min(tax, f.federalIncomeTax) } // line 35
}

// Delaware Form PIT-RES. The steps are the same for everyone. A couple may
// file as two returns on the one form, each spouse with their own income,
// deduction and $110 credit; a couple takes whichever way comes to less. The
// credit never pays out, and a spouse's own credit cannot move to the other.
// The credits for dependents are split between the two columns "in
// increments of $110", so each goes where it is used.
const DELAWARE = {
  standardDeduction: { single: 3_250, joint: 6_500, head: 3_250 },
  credit: 110,
  brackets: [[0, 0, 0], [2_000, 0, 0.022], [5_000, 66, 0.039], [10_000, 261, 0.048], [20_000, 741, 0.052], [25_000, 1_001, 0.0555], [60_000, 2_943.5, 0.066]],
} satisfies { standardDeduction: ByStatus; credit: number; brackets: readonly Bracket[] }

function delaware(f: Figures): Worked {
  const { standardDeduction, credit, brackets } = DELAWARE
  let taxableIncome = atLeastZero(f.adjustedGrossIncome - standardDeduction[f.status]) // line 23
  let incomeTax = atLeastZero(fromSchedule(taxableIncome, brackets) - credit * persons(f))
  if (f.status === 'joint' && f.spouseWages > 0) {
    const yours = atLeastZero(f.adjustedGrossIncome - f.spouseWages - standardDeduction.single)
    const theirs = atLeastZero(f.spouseWages - standardDeduction.single)
    const column = (income: number, forDependents: number) => atLeastZero(fromSchedule(income, brackets) - credit * (1 + forDependents))
    let apart = Infinity
    for (let inYours = 0; inYours <= f.dependents; inYours++) {
      apart = Math.min(apart, column(yours, inYours) + column(theirs, f.dependents - inYours))
    }
    if (apart < incomeTax) {
      taxableIncome = yours + theirs
      incomeTax = apart
    }
  }
  return { taxableIncome, incomeTax }
}

// Maine Form 1040ME, on the amounts of its 2026 worksheets. The deduction
// and, at higher incomes, the exemption shrink by a share of the income over
// a line, worked to four decimal places. Base amounts as printed, in whole
// dollars.
const MAINE = {
  standardDeduction: {
    amount: { single: 15_700, joint: 31_400, head: 23_550 },
    over: { single: 102_250, joint: 204_550, head: 153_400 },
    across: { single: 75_000, joint: 150_000, head: 112_500 },
  },
  exemption: {
    each: 5_300,
    over: { single: 341_000, joint: 409_150, head: 375_050 },
    across: { single: 125_000, joint: 125_000, head: 125_000 },
  },
  brackets: {
    single: [[0, 0, 0.058], [27_400, 1_589, 0.0675], [64_850, 4_117, 0.0715]],
    joint: [[0, 0, 0.058], [54_850, 3_181, 0.0675], [129_750, 8_237, 0.0715]],
    head: [[0, 0, 0.058], [41_100, 2_384, 0.0675], [97_300, 6_178, 0.0715]],
  },
  surcharge: { rate: 0.02, over: { single: 1_000_000, joint: 1_500_000, head: 1_500_000 } },
} satisfies Record<string, unknown> & { brackets: Record<FilingStatus, readonly Bracket[]> }

function maine(f: Figures): Worked {
  const rules = MAINE
  const income = f.adjustedGrossIncome // line 16
  // Line 5 of each worksheet: "If one or more, enter 1.0000".
  const lost = (amount: number, limits: { over: ByStatus; across: ByStatus }) =>
    amount * Math.min(1, Math.round((atLeastZero(income - limits.over[f.status]) / limits.across[f.status]) * 10_000) / 10_000)
  const deduction = rules.standardDeduction.amount[f.status]
  const exemption = rules.exemption.each * people(f.status)
  const taxableIncome = atLeastZero(
    income - (deduction - lost(deduction, rules.standardDeduction)) - (exemption - lost(exemption, rules.exemption)), // line 19
  )
  const surcharge = rules.surcharge.rate * atLeastZero(taxableIncome - rules.surcharge.over[f.status])
  return { taxableIncome, incomeTax: fromSchedule(taxableIncome, rules.brackets[f.status]) + surcharge }
}

// Rhode Island Form RI-1040. One schedule for everyone. Over $261,000 of
// income the deduction and the exemptions lose a fifth for each $7,450 or
// part of it, and past four steps nothing is left.
const RHODE_ISLAND = {
  standardDeduction: { single: 11_200, joint: 22_400, head: 16_800 },
  exemption: 5_250,
  phaseOut: { over: 261_000, step: 7_450, kept: [1, 0.8, 0.6, 0.4, 0.2] },
  brackets: [[0, 0, 0.0375], [82_050, 3_076.88, 0.0475], [186_450, 8_035.88, 0.0599]],
} satisfies Record<string, unknown> & { standardDeduction: ByStatus; brackets: readonly Bracket[] }

function rhodeIsland(f: Figures): Worked {
  const rules = RHODE_ISLAND
  const income = f.adjustedGrossIncome // line 3
  const { over, step, kept } = rules.phaseOut
  const steps = Math.ceil(atLeastZero(inCents(income) - inCents(over)) / inCents(step))
  const allowed = (kept[steps] ?? 0) * (rules.standardDeduction[f.status] + rules.exemption * persons(f))
  const taxableIncome = atLeastZero(income - allowed) // line 7
  return { taxableIncome, incomeTax: fromSchedule(taxableIncome, rules.brackets) }
}

// Vermont Form IN-111, on the 2026 rates the Department calls preliminary
// until the return is posted. Base amounts as printed, in whole dollars. The
// figure includes the Child Care Contribution, which the self-employed pay on
// the return: 0.11% of the earnings on Schedule SE line 6, which is 92.35% of
// the profit. The 3% minimum on incomes over $150,000 is left out: without
// subtractions this estimate does not have, the steps always come to more.
const VERMONT = {
  standardDeduction: { single: 7_850, joint: 15_700, head: 11_800 },
  exemption: 5_400,
  brackets: {
    single: [[0, 0, 0.0335], [50_750, 1_700, 0.066], [122_850, 6_459, 0.076], [256_300, 16_601, 0.0875]],
    joint: [[0, 0, 0.0335], [84_700, 2_837, 0.066], [204_750, 10_761, 0.076], [312_050, 18_916, 0.0875]],
    head: [[0, 0, 0.0335], [68_000, 2_278, 0.066], [175_500, 9_373, 0.076], [284_150, 17_630, 0.0875]],
  },
  childCare: { rate: 0.0011, ofProfit: 0.9235 },
} satisfies Record<string, unknown> & { standardDeduction: ByStatus; brackets: Record<FilingStatus, readonly Bracket[]> }

function vermont(f: Figures): Worked {
  const rules = VERMONT
  const taxableIncome = atLeastZero(f.adjustedGrossIncome - rules.standardDeduction[f.status] - rules.exemption * persons(f)) // line 7
  // Line 21. No self-employment tax means no Schedule SE.
  const contribution = f.halfOfSelfEmploymentTax > 0 ? rules.childCare.rate * rules.childCare.ofProfit * f.netProfit : 0
  return { taxableIncome, incomeTax: fromSchedule(taxableIncome, rules.brackets[f.status]) + contribution }
}

// West Virginia Form IT-140: no standard deduction, $2,000 a person, one
// schedule for everyone. With income of $10,000 or less the Low-Income Earned
// Income Exclusion takes off earned income up to $10,000, and everything in
// this estimate is earned, so nothing is left to tax. The family tax credit,
// which takes off all or part of the tax at low incomes, is left out with
// every other credit; its 2026 tables are not posted yet.
const WEST_VIRGINIA = {
  exemption: 2_000,
  nothingUpTo: 10_000,
  brackets: [[0, 0, 0.0211], [10_000, 211, 0.0281], [25_000, 632.5, 0.0316], [40_000, 1_106.5, 0.0422], [60_000, 1_950.5, 0.0458]],
} satisfies Record<string, unknown> & { brackets: readonly Bracket[] }

function westVirginia(f: Figures): Worked {
  const rules = WEST_VIRGINIA
  if (inCents(f.adjustedGrossIncome) <= inCents(rules.nothingUpTo)) return { taxableIncome: 0, incomeTax: 0 }
  const taxableIncome = atLeastZero(f.adjustedGrossIncome - rules.exemption * persons(f)) // line 7
  return { taxableIncome, incomeTax: fromSchedule(taxableIncome, rules.brackets) }
}

// Mississippi Form 80-105. The state builds income its own way, and for a
// barber it comes to the federal figure: profit and wages less half of
// self-employment tax (line 61). Tips are taxed in full and nothing comes off
// for business income. The first $10,000 of taxable income is untaxed. A
// couple who both have income file a combined return: a column each, with an
// untaxed $10,000 each, and the deduction and the exemption divided between
// the columns any way they choose. With one income, or a loss in one column,
// there is one column. A head of family's exemption is $8,000 before the
// $1,500 for each dependent, the one the status needs among them.
const MISSISSIPPI = {
  standardDeduction: { single: 2_300, joint: 4_600, head: 3_400 },
  exemption: { single: 6_000, joint: 12_000, head: 8_000 },
  dependentExemption: 1_500,
  untaxed: 10_000,
  rate: 0.04,
} satisfies { standardDeduction: ByStatus; exemption: ByStatus; dependentExemption: number; untaxed: number; rate: number }

function mississippi(f: Figures): Worked {
  const { standardDeduction, exemption, dependentExemption, untaxed, rate } = MISSISSIPPI
  const allowed = standardDeduction[f.status] + exemption[f.status] + dependentExemption * f.dependents
  const taxableIncome = atLeastZero(f.adjustedGrossIncome - allowed) // line 16
  let taxed = atLeastZero(taxableIncome - untaxed)
  const yours = f.adjustedGrossIncome - f.spouseWages
  if (f.status === 'joint' && f.spouseWages > 0 && yours > 0) {
    // The best division: what is over both untaxed amounts, or over one of
    // them when the other spouse's income does not fill theirs.
    taxed = Math.max(0, taxableIncome - 2 * untaxed, yours - allowed - untaxed, f.spouseWages - allowed - untaxed)
  }
  return { taxableIncome, incomeTax: taxed * rate }
}

// Montana Form 2: federal adjusted gross income less the federal standard
// deduction and the federal Schedule 1-A deductions, which here is the one
// for tips. The federal deduction for business income is never taken off.
const MONTANA = {
  brackets: {
    single: [[0, 0, 0.047], [47_500, 2_232.5, 0.0565]],
    joint: [[0, 0, 0.047], [95_000, 4_465, 0.0565]],
    head: [[0, 0, 0.047], [71_250, 3_348.75, 0.0565]],
  },
} satisfies { brackets: Record<FilingStatus, readonly Bracket[]> }

function montana(f: Figures): Worked {
  const taxableIncome = atLeastZero(f.adjustedGrossIncome - f.federalStandardDeduction - f.federalTips) // line 7
  return { taxableIncome, incomeTax: fromSchedule(taxableIncome, MONTANA.brackets[f.status]) }
}

// North Dakota Form ND-1 starts from federal taxable income, so every federal
// deduction counts, and taxes nothing on the first step. Its marriage penalty
// credit, for a couple where both earn, is left out with every other credit;
// the 2026 amounts are not published yet.
const NORTH_DAKOTA = {
  brackets: {
    single: [[0, 0, 0], [49_575, 0, 0.0195], [250_400, 3_916.09, 0.025]],
    joint: [[0, 0, 0], [82_800, 0, 0.0195], [304_850, 4_329.98, 0.025]],
    head: [[0, 0, 0], [66_400, 0, 0.0195], [277_600, 4_118.4, 0.025]],
  },
} satisfies { brackets: Record<FilingStatus, readonly Bracket[]> }

function northDakota(f: Figures): Worked {
  const taxableIncome = f.federalTaxableIncome // line 18
  return { taxableIncome, incomeTax: fromSchedule(taxableIncome, NORTH_DAKOTA.brackets[f.status]) }
}

// New Mexico Form PIT-1: federal adjusted gross income less the federal
// standard deduction and, at lower incomes, an exemption for each person that
// shrinks as income rises and is gone past `upTo`. A head of household uses
// the couple's steps and the couple's exemption lines. Line 13: a couple or
// a head of household takes off $4,000 for each dependent after the first.
const NEW_MEXICO = {
  exemption: {
    each: 2_500,
    single: { upTo: 36_667, over: 20_000, rate: 0.15 },
    joint: { upTo: 55_000, over: 30_000, rate: 0.1 },
    head: { upTo: 55_000, over: 30_000, rate: 0.1 },
  },
  dependentDeduction: 4_000,
  brackets: {
    single: [[0, 0, 0.015], [5_500, 82.5, 0.032], [16_500, 434.5, 0.043], [33_500, 1_165.5, 0.047], [66_500, 2_716.5, 0.049], [210_000, 9_748, 0.059]],
    joint: [[0, 0, 0.015], [8_000, 120, 0.032], [25_000, 664, 0.043], [50_000, 1_739, 0.047], [100_000, 4_089, 0.049], [315_000, 14_624, 0.059]],
  },
} satisfies Record<string, unknown> & { brackets: Record<'single' | 'joint', readonly Bracket[]> }

function newMexico(f: Figures): Worked {
  const rules = NEW_MEXICO
  const income = f.adjustedGrossIncome // line 9
  const { upTo, over, rate } = rules.exemption[f.status]
  const each = inCents(income) <= inCents(upTo) ? atLeastZero(rules.exemption.each - rate * atLeastZero(income - over)) : 0
  const forDependents = f.status === 'single' ? 0 : rules.dependentDeduction * atLeastZero(f.dependents - 1) // line 13
  const taxableIncome = atLeastZero(income - f.federalStandardDeduction - each * persons(f) - forDependents) // line 17
  return { taxableIncome, incomeTax: fromSchedule(taxableIncome, rules.brackets[f.status === 'single' ? 'single' : 'joint']) }
}

// Hawaii Form N-11 for 2026. The base amount of each step is the whole dollar
// the state prints, not the sum of the steps below it. The tips deduction is
// Hawaii's own line, worked like the federal one but on Hawaii adjusted gross
// income; for a filer with no Hawaii additions or subtractions the two
// incomes, and so the two deductions, are the same.
const HAWAII = {
  standardDeduction: { single: 8_000, joint: 16_000, head: 12_000 },
  exemption: 1_144,
  brackets: {
    single: [[0, 0, 0.014], [9_600, 134, 0.032], [14_400, 288, 0.055], [19_200, 552, 0.064], [24_000, 859, 0.068], [36_000, 1_675, 0.072], [48_000, 2_539, 0.076], [125_000, 8_391, 0.079], [175_000, 12_341, 0.0825], [225_000, 16_466, 0.09], [275_000, 20_966, 0.1], [325_000, 25_966, 0.11]],
    joint: [[0, 0, 0.014], [19_200, 269, 0.032], [28_800, 576, 0.055], [38_400, 1_104, 0.064], [48_000, 1_718, 0.068], [72_000, 3_350, 0.072], [96_000, 5_078, 0.076], [250_000, 16_782, 0.079], [350_000, 24_682, 0.0825], [450_000, 32_932, 0.09], [550_000, 41_932, 0.1], [650_000, 51_932, 0.11]],
    head: [[0, 0, 0.014], [14_400, 202, 0.032], [21_600, 432, 0.055], [28_800, 828, 0.064], [36_000, 1_289, 0.068], [54_000, 2_513, 0.072], [72_000, 3_809, 0.076], [187_500, 12_587, 0.079], [262_500, 18_512, 0.0825], [337_500, 24_699, 0.09], [412_500, 31_449, 0.1], [487_500, 38_949, 0.11]],
  },
} satisfies { standardDeduction: ByStatus; exemption: number; brackets: Record<FilingStatus, readonly Bracket[]> }

function hawaii(f: Figures): Worked {
  const rules = HAWAII
  const taxableIncome = atLeastZero(
    f.adjustedGrossIncome - rules.standardDeduction[f.status] - rules.exemption * persons(f) - f.federalTips, // line 28
  )
  return { taxableIncome, incomeTax: fromSchedule(taxableIncome, rules.brackets[f.status]) }
}

// Oklahoma Form 511 for 2026. A head of household uses the couple's steps.
const OKLAHOMA = {
  standardDeduction: { single: 6_350, joint: 12_700, head: 9_350 },
  exemption: 1_000,
  brackets: {
    single: [[0, 0, 0], [3_750, 0, 0.025], [4_900, 28.75, 0.035], [7_200, 109.25, 0.045]],
    joint: [[0, 0, 0], [7_500, 0, 0.025], [9_800, 57.5, 0.035], [14_400, 218.5, 0.045]],
  },
} satisfies { standardDeduction: ByStatus; exemption: number; brackets: Record<'single' | 'joint', readonly Bracket[]> }

function oklahoma(f: Figures): Worked {
  const rules = OKLAHOMA
  const taxableIncome = atLeastZero(f.adjustedGrossIncome - rules.standardDeduction[f.status] - rules.exemption * persons(f)) // line 13
  return { taxableIncome, incomeTax: fromSchedule(taxableIncome, rules.brackets[f.status === 'single' ? 'single' : 'joint']) }
}

// South Carolina Form SC1040 for 2026, the first year under Act 110.
const SOUTH_CAROLINA = {
  // The South Carolina Income Adjusted Deduction: the whole amount up to this
  // much income, then less by its share of the income above it, the cut
  // rounded down to 10 dollars. Nothing is left once the income above the
  // line reaches `across`.
  deduction: {
    single: { whole: 15_000, over: 40_000, across: 55_000 },
    joint: { whole: 30_000, over: 80_000, across: 110_000 },
    head: { whole: 22_500, over: 60_000, across: 82_500 },
  },
  cutStep: 10,
  // Schedule ADJ line b, and again on line c for a dependent under 6.
  dependentExemption: 5_040,
  // Printed as 5.21% of taxable income less 966 from 30,000.
  brackets: [
    [0, 0, 0.0199],
    [30_000, 597, 0.0521],
  ],
  twoEarnerCredit: { rate: 0.007, upTo: 50_000 },
} satisfies Record<string, unknown> & { brackets: readonly Bracket[] }

function southCarolina(f: Figures): Worked {
  const rules = SOUTH_CAROLINA
  const income = f.adjustedGrossIncome
  const { whole, over, across } = rules.deduction[f.status]
  const cut = Math.min(whole, Math.floor((whole * atLeastZero(income - over)) / across / rules.cutStep + 1e-9) * rules.cutStep)
  const taxableIncome = atLeastZero(income - (whole - cut) - rules.dependentExemption * (f.dependents + f.youngChildren))
  const tax = fromSchedule(taxableIncome, rules.brackets)

  // Each spouse's earned income, the barber's after the deduction for half
  // of the self-employment tax. No credit unless both have some.
  let credit = 0
  if (f.status === 'joint') {
    const yours = f.wages - f.spouseWages + f.netProfit - f.halfOfSelfEmploymentTax
    const smaller = Math.min(yours, f.spouseWages)
    if (smaller > 0) credit = rules.twoEarnerCredit.rate * Math.min(smaller, rules.twoEarnerCredit.upTo)
  }
  return { taxableIncome, incomeTax: atLeastZero(tax - credit) }
}

const NO_INCOME_TAX: StateRules = { rate: 0 }

const STATE_RULES = {
  2026: {
    AK: NO_INCOME_TAX,
    AZ: {
      rate: 0.025,
      standardDeduction: { single: 16_100, joint: 32_200, head: 24_150 },
      subtractsFederalTips: true,
      // Form 140 line 49.
      dependentCredit: { under17: 125, older: 25, over: { single: 200_000, joint: 400_000, head: 200_000 }, step: 1_000, lostPerStep: 0.05 },
    },
    CA: { ownWay: california },
    // Denver and a few other cities charge a flat monthly head tax.
    CO: { ownWay: colorado, notInThisEstimate: ['co-city-occupational-privilege-tax'] },
    CT: { ownWay: connecticut },
    // Wilmington taxes what its residents earn, and what is earned in the city.
    DE: { ownWay: delaware, notInThisEstimate: ['de-wilmington-earned-income-tax'] },
    FL: NO_INCOME_TAX,
    GA: {
      rate: 0.0499,
      standardDeduction: { single: 15_000, joint: 30_000, head: 15_000 },
      subtractsTipsUpTo: 1_750,
      dependent: { each: 5_000 }, // Form 500 line 14
    },
    // General excise tax on gross receipts, with a county surcharge.
    HI: { ownWay: hawaii, notInThisEstimate: ['hi-general-excise-tax'] },
    // Many school districts add a surtax, and six counties one for emergency
    // medical services, each a share of the state tax.
    IA: { ownWay: iowa, notInThisEstimate: ['ia-school-district-surtax', 'ia-emergency-medical-services-surtax'] },
    IL: {
      rate: 0.0495,
      exemption: { each: 2_925, notAbove: { single: 250_000, joint: 500_000, head: 250_000 } },
    },
    // Every county charges an income tax of its own on the same income.
    IN: {
      rate: 0.0295,
      exemption: { each: 1_000 },
      // "An additional $1,500 exemption is allowed for certain dependent children."
      dependent: { child: 1_500 },
      subtractsFederalTips: true,
      notInThisEstimate: ['in-county-income-tax'],
    },
    KS: { ownWay: kansas },
    // Counties and cities charge an occupational license tax on net profits.
    KY: { ownWay: kentucky, notInThisEstimate: ['ky-local-occupational-tax'] },
    LA: {
      rate: 0.03,
      standardDeduction: { single: 12_875, joint: 25_750, head: 25_750 },
    },
    MA: { ownWay: massachusetts },
    ME: { ownWay: maine },
    // 24 cities charge an income tax of their own, Detroit the highest.
    MI: {
      rate: 0.0425,
      exemption: { each: 5_900 },
      subtractsFederalTips: true,
      addsBackHalfOfSelfEmploymentTax: true,
      notInThisEstimate: ['mi-city-income-tax'],
    },
    MN: { ownWay: minnesota },
    // Kansas City and St. Louis charge an earnings tax.
    MO: { ownWay: missouri, notInThisEstimate: ['mo-city-earnings-tax'] },
    MS: { ownWay: mississippi },
    MT: { ownWay: montana },
    NC: {
      rate: 0.0399,
      standardDeduction: { single: 12_750, joint: 25_500, head: 19_125 },
      // N.C. Gen. Stat. 105-153.5(a1), for each child the federal child tax
      // credit is allowed for.
      childDeduction: {
        single: [[20_000, 3_000], [30_000, 2_500], [40_000, 2_000], [50_000, 1_500], [60_000, 1_000], [70_000, 500]],
        joint: [[40_000, 3_000], [60_000, 2_500], [80_000, 2_000], [100_000, 1_500], [120_000, 1_000], [140_000, 500]],
        head: [[30_000, 3_000], [45_000, 2_500], [60_000, 2_000], [75_000, 1_500], [90_000, 1_000], [105_000, 500]],
      },
    },
    ND: { ownWay: northDakota },
    NE: { ownWay: nebraska },
    // Business Profits Tax, once receipts pass the filing threshold.
    NH: { rate: 0, notInThisEstimate: ['nh-business-profits-tax'] },
    NJ: { ownWay: newJersey },
    NM: { ownWay: newMexico },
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
    OK: { ownWay: oklahoma },
    // A local earned income tax nearly everywhere; Philadelphia has its own.
    PA: { ownWay: pennsylvania, notInThisEstimate: ['pa-local-income-tax'] },
    RI: { ownWay: rhodeIsland },
    SC: { ownWay: southCarolina },
    SD: NO_INCOME_TAX,
    // Business tax, from $100,000 of receipts in a county or city.
    TN: { rate: 0, notInThisEstimate: ['tn-business-tax'] },
    TX: NO_INCOME_TAX,
    VA: { ownWay: virginia },
    VT: { ownWay: vermont },
    // Business and occupation tax on gross receipts.
    WA: { rate: 0, notInThisEstimate: ['wa-business-and-occupation-tax'] },
    WI: { ownWay: wisconsin },
    // Charleston, Huntington and some other cities charge a weekly fee on people who work there.
    WV: { ownWay: westVirginia, notInThisEstimate: ['wv-city-service-fee'] },
    WY: NO_INCOME_TAX,
  },
} as const satisfies Record<number, Record<string, StateRules>>

export type StateCode = keyof (typeof STATE_RULES)[2026]

export const COVERED_STATES = Object.keys(STATE_RULES[2026]) as StateCode[]

// Credits a state gives on top of its main return, for parents and, in a few
// states, by family size or for small incomes. Each row follows the state's
// own words for 2026, quoted in big-bets-research/job1-tax/state-facts/
// parent-credits-2026.md:
//   A share of the federal earned income credit, paid out past the tax:
//     Colorado 25% (the Department: "reduced to 25% in Tax Year 2026"),
//     Connecticut 40% and $250 more with a child (2026 Form CT-1040
//     instructions, line 20a), Hawaii 40%, Illinois 20% (Publication 132),
//     Indiana 10% (2026 IT-40 booklet), Iowa 15%, Kansas 17% (2026 booklet,
//     line 17), Louisiana 5%, Maine 25% (36 M.R.S. 5219-S), Massachusetts
//     40%, Michigan 30%, Montana 20% (Publication 1 for 2026: House Bill 337),
//     Nebraska 10% (2026 booklet, line 44), New Jersey 40% (2026 NJ-1040
//     instructions, line 58), New Mexico 25%, New York 30% less the household
//     credit used (2026 Form IT-215, lines 11 to 16), Oklahoma 5% of the
//     credit as it stood for 2020 (2026 Form 511-EIC, with the amounts of
//     Rev. Proc. 2019-44), Pennsylvania 10%, Rhode Island 16% (draft 2026
//     Schedule EIC), Vermont 38% (32 V.S.A. 5828b), Virginia 20% (2026 Form
//     760 instructions), Wisconsin 4%, 11% or 34% by the number of children
//     (2026 Form 1 instructions, line 31).
//   The same, but only against the tax: Missouri 20% (2026 Form MO-WFTC),
//     Ohio 30% (draft 2026 booklet), South Carolina 125% up to $200 (2026
//     SC1040 instructions: "now limited to a maximum credit amount of $200").
//     Delaware gives the choice: 20% against the tax or 4.5% paid out (30
//     Del. C. 1117).
//   For children: Georgia $250 for each child under 6 against the tax (2026
//     IT-511, IND-CR 215); Illinois 40% of its earned income credit with a
//     child under 12 (2026 IL-1040 instructions, line 30); Maine $305 a
//     dependent, doubled under 6 (36 M.R.S. 5219-SS, at the amount of the
//     2025 instructions); Massachusetts $440 for
//     each child under 13 (M.G.L. c. 62, s. 6(x)); Minnesota's child and
//     working family credits (2026 Schedule M1CWFC, lines 1 to 15); New
//     Jersey by taxable income for each child under 6 (2026 instructions,
//     line 65); New York's Empire State child credit (2026 Form IT-213-I);
//     Oklahoma 5% of the federal child tax credit against the tax (2026
//     packet, line 15); Vermont $1,000 for each child of 6 or under (32
//     V.S.A. 5830f).
//   By family size or for small incomes: Kentucky's family size credit (KRS
//     141.066, with the 2026 thresholds of the Department's e-file handbook);
//     Pennsylvania's tax forgiveness (Schedule SP); Virginia's credit for
//     low-income individuals, in place of its earned income credit where that
//     is worth more (2026 Schedule ADJ, lines 10 to 17); New York's household
//     credit (2026 IT-201 instructions, line 40).
// A share of the federal earned income credit needs a child here, because the
// federal estimate leaves out the credit for filers without one (it depends
// on age). Minnesota's working family credit is left out without a child for
// the same reason.
// Not counted, and named on the state's page: California's earned income and
// young child credits, Colorado's child tax credit, New Mexico's child income
// tax credit and low income rebate, and West Virginia's family tax credit
// (the 2026 amounts are not printed yet); Georgia's low income credit,
// Hawaii's food/excise credit, Oklahoma's sales tax relief; and anything that
// needs child care costs. Arizona's family income tax credit only reaches
// incomes where its tax is already zero.
type OnTop = { offTax?: number; paidOut?: number }

// The age under which a child counts for a credit of the state (in South
// Carolina, for a second deduction on its return). The page asks how many of
// the children are under it.
const YOUNG_CHILD_UNDER: Partial<Record<StateCode, number>> = { GA: 6, IL: 12, MA: 13, ME: 6, NJ: 6, NY: 4, SC: 6, VT: 7 }

export const youngChildUnder = (state: StateCode): number | undefined => YOUNG_CHILD_UNDER[state]

const shareOfFederal =
  (share: number) =>
  (f: Figures): OnTop => ({ paidOut: share * f.federalEarnedIncomeCredit })

// Earned income as the federal earned income credit counts it.
const earnedIncome = (f: Figures) => atLeastZero(f.wages + f.netProfit - f.halfOfSelfEmploymentTax)

// Oklahoma Form 511-EIC: the federal earned income credit "in effect for the
// 2020 income tax year", on this year's income. The amounts are those of
// Rev. Proc. 2019-44, section 3.07, which the form's own limits repeat.
const EARNED_INCOME_CREDIT_2020 = {
  rows: [
    { rate: 0.34, most: 3_584, lost: 0.1598 },
    { rate: 0.4, most: 5_920, lost: 0.2106 },
    { rate: 0.45, most: 6_660, lost: 0.2106 },
  ],
  lostOver: { single: 19_330, joint: 25_220, head: 19_330 },
} as const

function earnedIncomeCreditOf2020(f: Figures): number {
  if (f.dependents === 0) return 0
  const { rows, lostOver } = EARNED_INCOME_CREDIT_2020
  const row = rows[Math.min(f.dependents, 3) - 1]
  const earned = earnedIncome(f)
  return atLeastZero(Math.min(row.most, row.rate * earned) - row.lost * atLeastZero(Math.max(f.adjustedGrossIncome, earned) - lostOver[f.status]))
}

// Kentucky's family size credit: the share of the tax taken off, by modified
// gross income as a share of the threshold for the family's size.
const KENTUCKY_FAMILY = {
  threshold: [15_960, 21_640, 27_320, 33_000],
  // [income up to this share of the threshold, share of the tax taken off]
  steps: [
    [1, 1],
    [1.04, 0.9],
    [1.08, 0.8],
    [1.12, 0.7],
    [1.16, 0.6],
    [1.2, 0.5],
    [1.24, 0.4],
    [1.27, 0.3],
    [1.3, 0.2],
    [1.33, 0.1],
  ],
} as const

function kentuckyFamilyShare(f: Figures): number {
  const threshold = KENTUCKY_FAMILY.threshold[Math.min(persons(f), 4) - 1]
  return KENTUCKY_FAMILY.steps.find(([upTo]) => f.adjustedGrossIncome <= upTo * threshold)?.[1] ?? 0
}

// Pennsylvania Schedule SP: all of the tax is forgiven up to an income, and
// ten points less for each $250, or part of it, above.
function pennsylvaniaForgivenShare(f: Figures): number {
  const income = atLeastZero(f.netProfit) + f.wages
  const full = (f.status === 'joint' ? 13_000 : 6_500) + 9_500 * f.dependents
  const steps = Math.ceil(atLeastZero(inCents(income) - inCents(full)) / inCents(250))
  return atLeastZero(10 - steps) / 10
}

// Minnesota Schedule M1CWFC, lines 1 to 15.
const MINNESOTA_FAMILY = {
  workingRate: 0.04,
  earnedUpTo: 9_690,
  olderChildren: [0, 1_020, 2_330, 2_770],
  child: 1_800,
  over: { single: 32_680, joint: 38_770, head: 32_680 },
  lost: 0.12,
  lostWithOlderOnly: 0.09,
} as const

function minnesotaFamilyCredits(f: Figures): number {
  if (f.dependents === 0) return 0
  const rules = MINNESOTA_FAMILY
  const earned = earnedIncome(f)
  const before = rules.workingRate * Math.min(earned, rules.earnedUpTo) + rules.olderChildren[Math.min(f.olderChildren, 3)] + rules.child * f.children // 9
  const over = atLeastZero(Math.max(f.adjustedGrossIncome, earned) - rules.over[f.status]) // 12
  return atLeastZero(before - (f.children === 0 ? rules.lostWithOlderOnly : rules.lost) * over) // 15
}

// New Jersey's child tax credit: an amount for each child under 6, by
// taxable income (NJ-1040 line 42).
const NEW_JERSEY_CHILD = [
  [30_000, 1_250],
  [40_000, 1_000],
  [50_000, 750],
  [60_000, 500],
  [80_000, 250],
] as const

// New York's household credit (IT-201 line 40): by federal adjusted gross
// income, and for a couple or a head of household by the number of people.
const NEW_YORK_HOUSEHOLD = {
  single: [
    [5_000, 75],
    [6_000, 60],
    [7_000, 50],
    [20_000, 45],
    [25_000, 40],
    [28_000, 20],
  ],
  // [income up to, for one person, for each person more up to seven, for each
  // person past seven]
  others: [
    [5_000, 90, 15, 15],
    [6_000, 75, 15, 15],
    [7_000, 65, 15, 15],
    [20_000, 60, 15, 15],
    [22_000, 60, 10, 10],
    [25_000, 50, 10, 10],
    [28_000, 40, 5, 5],
    [32_000, 20, 5, 5],
  ],
} as const

function newYorkHouseholdCredit(f: Figures): number {
  const income = inCents(f.adjustedGrossIncome)
  if (f.status === 'single') return NEW_YORK_HOUSEHOLD.single.find(([upTo]) => income <= inCents(upTo))?.[1] ?? 0
  const row = NEW_YORK_HOUSEHOLD.others.find(([upTo]) => income <= inCents(upTo))
  if (!row) return 0
  const [, one, eachMore, pastSeven] = row
  const size = persons(f)
  return one + eachMore * (Math.min(size, 7) - 1) + pastSeven * atLeastZero(size - 7)
}

// New York Form IT-215 and Form IT-213.
function newYorkOnTop(f: Figures, worked: Worked): OnTop {
  const household = newYorkHouseholdCredit(f)
  const used = Math.min(worked.incomeTax, household) // IT-215 line 15
  const earned = atLeastZero(0.3 * f.federalEarnedIncomeCredit - used) // line 16
  // $1,000 for a child under 4 and $500 from 4 to 16, less $16.50 for each
  // whole $1,000 of income over the line.
  const over = atLeastZero(Math.floor(f.adjustedGrossIncome / 1_000) * 1_000 - (f.status === 'joint' ? 110_000 : 75_000))
  const child = atLeastZero(1_000 * f.youngChildren + 500 * (f.children - f.youngChildren) - 16.5 * (over / 1_000))
  return { offTax: household, paidOut: earned + child }
}

// Virginia Schedule ADJ, lines 10 to 17: $300 a person against the tax when
// the family's income is at or under the poverty guideline, or 20% of the
// federal earned income credit paid out, whichever is worth more.
function virginiaOnTop(f: Figures, worked: Worked): OnTop {
  const size = persons(f)
  const guideline = 15_960 + 5_680 * (size - 1)
  const lowIncome = inCents(f.adjustedGrossIncome) <= inCents(guideline) ? Math.min(worked.incomeTax, 300 * size) : 0
  const earned = 0.2 * f.federalEarnedIncomeCredit
  return lowIncome > earned ? { offTax: lowIncome } : { paidOut: earned }
}

// Each child's $1,000 loses $20 for each $1,000, or part of it, of income
// over $125,000.
function vermontChildCredit(f: Figures): number {
  const steps = Math.ceil(atLeastZero(inCents(f.adjustedGrossIncome) - inCents(125_000)) / inCents(1_000))
  return f.youngChildren * atLeastZero(1_000 - 20 * steps)
}

// An amount for each dependent and as much again for a child under 6, less
// $20 for each $500, or part of it, of income over a line. The amount and the
// lines rise with prices from the $300 and the incomes of the law. Maine has
// not printed them for 2026, so these are the ones of its 2025 instructions
// ("up to $305 for each qualifying child or dependent"), which can only be
// lower.
const MAINE_DEPENDENT_CREDIT = { each: 305, over: { single: 100_000, joint: 150_000, head: 125_000 }, lost: 20, step: 500 } as const

function maineDependentCredit(f: Figures): number {
  const rules = MAINE_DEPENDENT_CREDIT
  const steps = Math.ceil(atLeastZero(inCents(f.adjustedGrossIncome) - inCents(rules.over[f.status])) / inCents(rules.step))
  return atLeastZero(rules.each * (f.dependents + f.youngChildren) - rules.lost * steps)
}

const CREDITS: Partial<Record<StateCode, (f: Figures, worked: Worked) => OnTop>> = {
  CO: shareOfFederal(0.25),
  CT: (f) => ({ paidOut: f.federalEarnedIncomeCredit > 0 ? 0.4 * f.federalEarnedIncomeCredit + 250 : 0 }),
  DE: (f, worked) => {
    const offTax = Math.min(worked.incomeTax, 0.2 * f.federalEarnedIncomeCredit)
    const paidOut = 0.045 * f.federalEarnedIncomeCredit
    return paidOut > offTax ? { paidOut } : { offTax }
  },
  GA: (f) => ({ offTax: 250 * f.youngChildren }),
  HI: shareOfFederal(0.4),
  IA: shareOfFederal(0.15),
  IL: (f) => ({ paidOut: 0.2 * f.federalEarnedIncomeCredit * (f.youngChildren > 0 ? 1.4 : 1) }),
  IN: shareOfFederal(0.1),
  KS: shareOfFederal(0.17),
  KY: (f, worked) => ({ offTax: kentuckyFamilyShare(f) * worked.incomeTax }),
  LA: shareOfFederal(0.05),
  MA: (f) => ({ paidOut: 0.4 * f.federalEarnedIncomeCredit + 440 * f.youngChildren }),
  ME: (f) => ({ paidOut: 0.25 * f.federalEarnedIncomeCredit + maineDependentCredit(f) }),
  MI: shareOfFederal(0.3),
  MN: (f) => ({ paidOut: minnesotaFamilyCredits(f) }),
  MO: (f) => ({ offTax: 0.2 * f.federalEarnedIncomeCredit }),
  MT: shareOfFederal(0.2),
  NE: shareOfFederal(0.1),
  NJ: (f, worked) => ({
    paidOut:
      0.4 * f.federalEarnedIncomeCredit +
      f.youngChildren * (NEW_JERSEY_CHILD.find(([upTo]) => inCents(worked.taxableIncome) <= inCents(upTo))?.[1] ?? 0),
  }),
  NM: shareOfFederal(0.25),
  NY: newYorkOnTop,
  OH: (f) => ({ offTax: 0.3 * f.federalEarnedIncomeCredit }),
  OK: (f) => ({
    offTax: inCents(f.adjustedGrossIncome) <= inCents(100_000) ? 0.05 * (f.federalChildTaxCredit + f.federalAdditionalChildTaxCredit) : 0,
    paidOut: 0.05 * earnedIncomeCreditOf2020(f),
  }),
  PA: (f, worked) => ({ offTax: pennsylvaniaForgivenShare(f) * worked.incomeTax, paidOut: 0.1 * f.federalEarnedIncomeCredit }),
  RI: shareOfFederal(0.16),
  SC: (f) => ({ offTax: Math.min(1.25 * f.federalEarnedIncomeCredit, 200) }),
  VA: virginiaOnTop,
  VT: (f) => ({ paidOut: 0.38 * f.federalEarnedIncomeCredit + vermontChildCredit(f) }),
  WI: (f) => ({ paidOut: f.dependents > 0 ? [0.04, 0.11, 0.34][Math.min(f.dependents, 3) - 1] * f.federalEarnedIncomeCredit : 0 }),
}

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
  // Federal taxable income, after the standard deduction and the deductions
  // for tips and for business income.
  federalTaxableIncome: number
  // The federal standard deduction and the federal deduction for business
  // income, as taken on the federal return.
  federalStandardDeduction: number
  federalBusinessIncomeDeduction: number
  // What the federal estimate started from: the profit, the wages on the
  // return (both spouses' when joint), the part of those wages that is the
  // spouse's, and the tips shown on a Form 1099.
  netProfit: number
  wages: number
  spouseWages: number
  reportedTips: number
  // The part of the wages that is tips, the filer's own.
  wageTips?: number
  // Children under 17, and older ones (17 or 18, or students under 24).
  children?: number
  olderChildren?: number
  // How many of the children under 17 are under youngChildUnder(state).
  youngChildren?: number
  // What the federal return took off its income tax for them, what it paid
  // out besides, and the federal earned income credit.
  federalChildTaxCredit?: number
  federalAdditionalChildTaxCredit?: number
  federalEarnedIncomeCredit?: number
}

// The figures above, from one person's federal input and estimate, so a page
// cannot pair a state with figures that do not belong together.
export function stateInputFrom(state: StateCode, input: FederalInput & { youngChildren?: number }, federal: FederalEstimate): StateInput {
  const spouseWages = input.filingStatus === 'joint' ? atLeastZero(input.spouseWages ?? 0) : 0
  return {
    year: input.year,
    state,
    filingStatus: input.filingStatus,
    federalAdjustedGrossIncome: federal.adjustedGrossIncome,
    federalTipsDeduction: federal.tipsDeduction,
    halfOfSelfEmploymentTax: federal.selfEmploymentTax / 2,
    federalIncomeTax: federal.incomeTax,
    federalTaxableIncome: federal.taxableIncome,
    federalStandardDeduction: federal.standardDeduction,
    federalBusinessIncomeDeduction: federal.businessIncomeDeduction,
    netProfit: input.netProfit,
    wages: atLeastZero(input.ownWages ?? 0) + spouseWages,
    spouseWages,
    reportedTips: atLeastZero(input.reportedTips ?? 0),
    wageTips: Math.min(atLeastZero(input.wageTips ?? 0), atLeastZero(input.ownWages ?? 0)),
    children: input.children,
    olderChildren: input.olderChildren,
    youngChildren: input.youngChildren,
    federalChildTaxCredit: federal.childTaxCredit,
    federalAdditionalChildTaxCredit: federal.additionalChildTaxCredit,
    federalEarnedIncomeCredit: federal.earnedIncomeCredit,
  }
}

export type StateEstimate = {
  taxableIncome: number
  // The tax on the state's main return, before the credits below.
  incomeTax: number
  // What the state gives on top of that return (CREDITS above): the part
  // that took tax off and the part paid out, together.
  credits: number
  // The part of those credits that is paid out whatever the tax is.
  creditsPaidOut: number
  // The income tax less those credits. Below zero when the state pays out
  // more than the tax.
  totalTax: number
  notInThisEstimate: readonly OtherStateTax[]
}

export function estimateState(input: StateInput): StateEstimate {
  const rules: StateRules | undefined = STATE_RULES[input.year]?.[input.state]
  if (!rules) throw new RangeError(`No checked rules for ${input.state} in ${input.year}`)

  const children = count('children', input.children)
  const olderChildren = count('olderChildren', input.olderChildren)
  const figures: Figures = {
    status: input.filingStatus,
    adjustedGrossIncome: amount('federalAdjustedGrossIncome', input.federalAdjustedGrossIncome),
    federalTips: atLeastZero(amount('federalTipsDeduction', input.federalTipsDeduction)),
    netProfit: amount('netProfit', input.netProfit),
    wages: atLeastZero(amount('wages', input.wages)),
    spouseWages: atLeastZero(amount('spouseWages', input.spouseWages)),
    federalIncomeTax: atLeastZero(amount('federalIncomeTax', input.federalIncomeTax)),
    federalTaxableIncome: atLeastZero(amount('federalTaxableIncome', input.federalTaxableIncome)),
    federalStandardDeduction: atLeastZero(amount('federalStandardDeduction', input.federalStandardDeduction)),
    federalBusinessIncomeDeduction: atLeastZero(amount('federalBusinessIncomeDeduction', input.federalBusinessIncomeDeduction)),
    reportedTips: atLeastZero(amount('reportedTips', input.reportedTips)),
    wageTips: atLeastZero(amount('wageTips', input.wageTips)),
    halfOfSelfEmploymentTax: atLeastZero(amount('halfOfSelfEmploymentTax', input.halfOfSelfEmploymentTax)),
    children,
    olderChildren,
    dependents: children + olderChildren,
    youngChildren: YOUNG_CHILD_UNDER[input.state] === undefined ? 0 : Math.min(count('youngChildren', input.youngChildren), children),
    federalChildTaxCredit: atLeastZero(amount('federalChildTaxCredit', input.federalChildTaxCredit)),
    federalAdditionalChildTaxCredit: atLeastZero(amount('federalAdditionalChildTaxCredit', input.federalAdditionalChildTaxCredit)),
    federalEarnedIncomeCredit: atLeastZero(amount('federalEarnedIncomeCredit', input.federalEarnedIncomeCredit)),
  }

  const worked = 'ownWay' in rules ? rules.ownWay(figures) : oneRate(rules, figures)

  // The credits on top: what only takes tax off stops at the tax, and what
  // is paid out does not.
  const onTop = CREDITS[input.state]?.(figures, worked) ?? {}
  const offTax = Math.min(worked.incomeTax, atLeastZero(onTop.offTax ?? 0))
  const creditsPaidOut = atLeastZero(onTop.paidOut ?? 0)
  const credits = offTax + creditsPaidOut

  return { ...worked, credits, creditsPaidOut, totalTax: worked.incomeTax - credits, notInThisEstimate: rules.notInThisEstimate ?? [] }
}

// One income figure, built on federal adjusted gross income, at one rate.
function oneRate(rules: OneRate, f: Figures): Worked {
  if (rules.rate === 0) return { taxableIncome: 0, incomeTax: 0 }

  const income = f.adjustedGrossIncome + (rules.addsBackHalfOfSelfEmploymentTax ? f.halfOfSelfEmploymentTax : 0)
  const tips = (rules.subtractsFederalTips ? f.federalTips : 0) + Math.min(f.reportedTips + f.wageTips, rules.subtractsTipsUpTo ?? 0)
  const standardDeduction = rules.standardDeduction?.[f.status] ?? 0
  const limit = rules.exemption?.notAbove?.[f.status]
  const exemptions =
    rules.exemption && (limit === undefined || inCents(f.adjustedGrossIncome) <= inCents(limit))
      ? rules.exemption.each * persons(f)
      : 0
  const perChild = rules.childDeduction?.[f.status].find(([upTo]) => inCents(f.adjustedGrossIncome) <= inCents(upTo))?.[1] ?? 0
  const forDependents = (rules.dependent?.each ?? 0) * f.dependents + (rules.dependent?.child ?? 0) * f.dependents + perChild * f.children

  const taxableIncome = atLeastZero(income - tips - standardDeduction - exemptions - forDependents)

  let credit = 0
  if (rules.dependentCredit) {
    const { under17, older, over, step, lostPerStep } = rules.dependentCredit
    const steps = Math.ceil(atLeastZero(inCents(f.adjustedGrossIncome) - inCents(over[f.status])) / inCents(step))
    // Worked in hundredths, so that 1 less 19 steps of 0.05 is 0.05 exactly.
    const kept = atLeastZero(100 - Math.round(lostPerStep * 100) * steps) / 100
    credit = (under17 * f.children + older * f.olderChildren) * kept
  }

  return { taxableIncome, incomeTax: atLeastZero(taxableIncome * rules.rate - credit) }
}
