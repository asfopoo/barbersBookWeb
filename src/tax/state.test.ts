import { describe, expect, test } from 'vitest'
import { estimateTaxes } from './estimate'
import { estimateFederal } from './federal'
import { COVERED_STATES, estimateState, stateInputFrom, type StateCode } from './state'

// Each expected figure was worked by hand from the state's own 2026 documents,
// not by this code:
//   Illinois        2026 Form IL-1040-ES (R-09/26), Booklet IL-700-T (R-12/25)
//   North Carolina  N.C. Gen. Stat. 105-153.5 and 105-153.7
//   Arizona         2026 Form 140 and its instructions
//   Georgia         2026 IT-511 booklet with Form 500, House Bill 463, and the
//                   printed example on 2026 Form 500 UET
//   Michigan        2026 rate notice, 2026 withholding guide (exemption),
//                   Schedule 1 line 2, MCL 206.30
//   Pennsylvania    REV-413 (I) for 2026, PA Schedule C instructions
//   Ohio            draft 2026 IT 1040 booklet and Schedule of Business Income,
//                   with the two examples the booklet prints
//   California      2026 Tax Rate Schedules X, Y and Z with the example they
//                   print, and the 2026 indexing notice (Tax News, October)
//   New York        2026 instructions for Form IT-201 (rate schedules, tax
//                   computation worksheets 1 to 16) and for Form IT-225
//   Indiana         2026 Form IT-40 and its booklet (exemptions, code 649)
//   Virginia        2026 Form 760 and its instructions, with the two examples
//                   they print (rate schedule; Spouse Tax Adjustment)
//   New Jersey      2026 NJ-1040 instructions and the rate tables on 2026
//                   Form NJ-1040-ES
//   Missouri        2026 Form MO-1040 booklet (business income deduction,
//                   federal tax deduction, tax chart and its two examples)
//   Louisiana       2026 Form IT-540ES instructions (standard deduction, 3%)
//   Kentucky        KRS 141.020 (3.5%), 2026 Form 740-ES ($3,360), the 2025
//                   Form 740 packet for the two ways a couple can file
//   Minnesota       2026 Form M1 instructions (rate schedules, standard
//                   deduction worksheets A and B) and Schedule M1MA with its
//                   table
//   Wisconsin       2026 Form 1 and its instructions (standard deduction
//                   table, tax computation worksheet, Schedule 2)
//   Massachusetts   Draft 2026 Form 1 instructions, as of December 3, 2026
//                   (exemptions, the $2,000 deduction, No Tax Status, the
//                   Limited Income Credit); draft 2026 Schedule 4% Surtax
//   Iowa            2026 IA 1040 and its expanded instructions (3.8% of
//                   federal taxable income, a $40 credit for each person)
//   Oklahoma        2026 Form 511 packet (standard deduction, $1,000
//                   exemptions); HB 2764 of 2025 (the 2026 rates)
//   Connecticut     2026 Form CT-1040 TCS, Tables A to E
//   Mississippi     Pub. 89-700 (the 2026 rate, deductions and exemptions);
//                   the 2025 Form 80-100 instructions (line 61, the two
//                   columns of a couple who both have income)
//   South Carolina  Information Letter 26-20 (the deduction that shrinks with
//                   income, the two rates); S.C. Code 12-6-3330 (two wage
//                   earner credit)
// Sources and quotes: big-bets-research/job1-tax/state-facts.
const cents = (n: number) => Math.round(n * 100) / 100

// A single barber with $60,000 of profit: federal adjusted gross income is
// 60,000 less half of self-employment tax (4,238.86).
const AGI_60K = 55_761.14

// The simplest person: profit is the only income, nothing else changes it,
// and every tip reported was deducted on the federal return.
const state = (code: StateCode, filingStatus: 'single' | 'joint' | 'head', agi: number, tips = 0) =>
  estimateState({
    year: 2026,
    state: code,
    filingStatus,
    federalAdjustedGrossIncome: agi,
    federalTipsDeduction: tips,
    netProfit: agi,
    wages: 0,
    spouseWages: 0,
    reportedTips: tips,
    halfOfSelfEmploymentTax: 0,
    federalIncomeTax: 0,
    federalTaxableIncome: 0,
    federalStandardDeduction: 0,
    federalBusinessIncomeDeduction: 0,
  })

// For the states that look behind federal adjusted gross income. spouseWages
// is the part of wages that is the spouse's.
type Person = {
  agi: number
  profit?: number
  wages?: number
  spouseWages?: number
  halfSe?: number
  tips?: number
  tipsDeduction?: number
  // Tips inside the wages of a W-2.
  wageTips?: number
  federalTax?: number
  // Federal taxable income, for the states that start from it.
  taxable?: number
  // The federal standard deduction and the federal deduction for business
  // income, for the state that puts them back.
  standard?: number
  businessDeduction?: number
}
const person = (code: StateCode, filingStatus: 'single' | 'joint' | 'head', p: Person) =>
  estimateState({
    year: 2026,
    state: code,
    filingStatus,
    federalAdjustedGrossIncome: p.agi,
    federalTipsDeduction: p.tipsDeduction ?? 0,
    netProfit: p.profit ?? 0,
    wages: p.wages ?? 0,
    spouseWages: p.spouseWages ?? 0,
    reportedTips: p.tips ?? 0,
    wageTips: p.wageTips,
    halfOfSelfEmploymentTax: p.halfSe ?? 0,
    federalIncomeTax: p.federalTax ?? 0,
    federalTaxableIncome: p.taxable ?? 0,
    federalStandardDeduction: p.standard ?? 0,
    federalBusinessIncomeDeduction: p.businessDeduction ?? 0,
  })

// $60,000 of profit, single: half of self-employment tax is 4,238.86.
const PROFIT_60K: Person = { agi: AGI_60K, profit: 60_000, halfSe: 4_238.86 }

describe('Illinois, 2026', () => {
  test('is 4.95% of federal adjusted gross income less a $2,925 exemption', () => {
    const r = state('IL', 'single', AGI_60K)

    expect(cents(r.taxableIncome)).toBe(52_836.14)
    expect(cents(r.incomeTax)).toBe(2615.39)
  })

  test('gives a couple two exemptions', () => {
    // (233,641.70 - 5,850) x 4.95%
    expect(cents(state('IL', 'joint', 233_641.7).incomeTax)).toBe(11_275.69)
  })

  test('gives a head of household one, as it does a single filer', () => {
    expect(cents(state('IL', 'head', AGI_60K).incomeTax)).toBe(2615.39)
  })

  test('keeps the exemption at exactly $250,000 and drops it one dollar above', () => {
    expect(cents(state('IL', 'single', 250_000).incomeTax)).toBe(12_230.21)
    expect(cents(state('IL', 'single', 250_001).incomeTax)).toBe(12_375.05)
  })

  test('draws that line at $500,000 for a couple', () => {
    expect(cents(state('IL', 'joint', 499_990).incomeTax)).toBe(24_459.93)
    expect(cents(state('IL', 'joint', 500_001).incomeTax)).toBe(24_750.05)
  })

  test('taxes tips in full: the federal tips deduction changes nothing', () => {
    expect(cents(state('IL', 'single', AGI_60K, 12_000).incomeTax)).toBe(2615.39)
  })

  test('is nothing when the exemption covers the income', () => {
    const r = state('IL', 'single', 2_000)

    expect(r.taxableIncome).toBe(0)
    expect(r.incomeTax).toBe(0)
  })
})

describe('North Carolina, 2026', () => {
  test('is 3.99% of federal adjusted gross income less the standard deduction', () => {
    const r = state('NC', 'single', AGI_60K)

    expect(cents(r.taxableIncome)).toBe(43_011.14)
    expect(cents(r.incomeTax)).toBe(1716.14)
  })

  test('uses $25,500 for a couple and $19,125 for a head of household', () => {
    expect(cents(state('NC', 'joint', 233_641.7).incomeTax)).toBe(8304.85)
    expect(cents(state('NC', 'head', AGI_60K).incomeTax)).toBe(1461.78)
  })

  test('taxes tips in full: the federal tips deduction changes nothing', () => {
    expect(cents(state('NC', 'single', AGI_60K, 12_000).incomeTax)).toBe(1716.14)
  })

  test('is nothing when the standard deduction covers the income', () => {
    const r = state('NC', 'single', 12_000)

    expect(r.taxableIncome).toBe(0)
    expect(r.incomeTax).toBe(0)
  })
})

describe('Arizona, 2026', () => {
  test('is 2.5% of federal adjusted gross income less the standard deduction', () => {
    const r = state('AZ', 'single', AGI_60K)

    expect(cents(r.taxableIncome)).toBe(39_661.14)
    expect(cents(r.incomeTax)).toBe(991.53)
  })

  test('uses $32,200 for a couple and $24,150 for a head of household', () => {
    expect(cents(state('AZ', 'joint', 233_641.7).incomeTax)).toBe(5036.04)
    expect(cents(state('AZ', 'head', AGI_60K).incomeTax)).toBe(790.28)
  })

  test('takes off the tips deducted on the federal return', () => {
    // Form 140, Other Subtractions line T: (55,761.14 - 12,000 - 16,100) x 2.5%
    const r = state('AZ', 'single', AGI_60K, 12_000)

    expect(cents(r.taxableIncome)).toBe(27_661.14)
    expect(cents(r.incomeTax)).toBe(691.53)
  })

  test('stops at zero when tips and the standard deduction cover the income', () => {
    const r = state('AZ', 'single', 20_000, 5_000)

    expect(r.taxableIncome).toBe(0)
    expect(r.incomeTax).toBe(0)
  })
})

describe('Georgia, 2026', () => {
  test('is 4.99% of federal adjusted gross income less a $15,000 standard deduction', () => {
    const r = person('GA', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(40_761.14)
    expect(cents(r.incomeTax)).toBe(2033.98)
  })

  test('uses $30,000 for a couple, and the single amount for a head of household', () => {
    // (233,641.70 - 30,000) x 4.99%
    expect(cents(person('GA', 'joint', { agi: 233_641.7 }).incomeTax)).toBe(10_161.72)
    expect(cents(person('GA', 'head', PROFIT_60K).incomeTax)).toBe(2033.98)
  })

  test('gives the tax the state prints on its own 2026 form', () => {
    // Form 500 UET: taxable income 30,000.00, tax 1,497.00; and 15,000.00,
    // which the form shows in whole dollars as 749.00.
    expect(cents(person('GA', 'joint', { agi: 60_000 }).incomeTax)).toBe(1497)
    expect(cents(person('GA', 'single', { agi: 30_000 }).incomeTax)).toBe(748.5)
  })

  test('takes off tips received, up to $1,750', () => {
    // (55,761.14 - 15,000 - 1,750) x 4.99%
    expect(cents(person('GA', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(1946.66)
    // (55,761.14 - 15,000 - 900) x 4.99%
    expect(cents(person('GA', 'single', { ...PROFIT_60K, tips: 900, tipsDeduction: 900 }).incomeTax)).toBe(1989.07)
  })

  test('takes off tips inside wages under the same $1,750', () => {
    expect(cents(person('GA', 'single', { ...PROFIT_60K, wageTips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(1946.66)
    // $1,750 is the most for the two together
    expect(cents(person('GA', 'single', { ...PROFIT_60K, tips: 1_000, wageTips: 1_000, tipsDeduction: 2_000 }).incomeTax)).toBe(1946.66)
  })

  test('takes off tips inside wages when the income is too high for the federal deduction', () => {
    const answers = { year: 2026, state: 'GA', filingStatus: 'single', netProfit: 0, ownWages: 500_000 } as const
    const withTips = estimateTaxes({ ...answers, wageTips: 20_000 })

    expect(withTips.federal.tipsDeduction).toBe(0)
    expect(withTips.state.taxableIncome).toBe(estimateTaxes(answers).state.taxableIncome - 1_750)
  })

  test('goes by the tips received, not by the federal deduction for them', () => {
    // House Bill 463: "any amount up to $1,750.00 received in cash tips".
    expect(cents(person('GA', 'single', { ...PROFIT_60K, tips: 5_000, tipsDeduction: 0 }).incomeTax)).toBe(1946.66)
  })

  test('is nothing when the standard deduction covers the income', () => {
    const r = person('GA', 'single', { agi: 12_000 })

    expect(r.taxableIncome).toBe(0)
    expect(r.incomeTax).toBe(0)
  })
})

describe('Michigan, 2026', () => {
  test('adds back half of self-employment tax, then is 4.25% after a $5,900 exemption', () => {
    // (55,761.14 + 4,238.86 - 5,900) x 4.25%
    const r = person('MI', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(54_100)
    expect(cents(r.incomeTax)).toBe(2299.25)
  })

  test('gives a couple two exemptions', () => {
    // $120,000 of profit: (111,522.27 + 8,477.73 - 11,800) x 4.25%
    expect(cents(person('MI', 'joint', { agi: 111_522.27, profit: 120_000, halfSe: 8_477.73 }).incomeTax)).toBe(4598.5)
  })

  test('has no head of household status: one exemption, as for a single filer', () => {
    expect(cents(person('MI', 'head', PROFIT_60K).incomeTax)).toBe(2299.25)
  })

  test('takes off the tips deducted on the federal return', () => {
    // MCL 206.30(1)(ee): (60,000 - 12,000 - 5,900) x 4.25%
    const r = person('MI', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 })

    expect(cents(r.taxableIncome)).toBe(42_100)
    expect(cents(r.incomeTax)).toBe(1789.25)
  })

  test('is nothing when the exemption covers the income', () => {
    const r = person('MI', 'single', { agi: 3_000, profit: 3_228, halfSe: 228 })

    expect(r.taxableIncome).toBe(0)
    expect(r.incomeTax).toBe(0)
  })
})

describe('Pennsylvania, 2026', () => {
  test('is 3.07% of the whole profit: half of self-employment tax does not come off', () => {
    const r = person('PA', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(60_000)
    expect(cents(r.incomeTax)).toBe(1842)
  })

  test('has no deduction and no exemption: the first dollar is taxed', () => {
    expect(cents(person('PA', 'single', { agi: 2_788.06, profit: 3_000, halfSe: 211.94 }).incomeTax)).toBe(92.1)
  })

  test('adds wages to the profit', () => {
    // (60,000 + 20,000) x 3.07%
    expect(cents(person('PA', 'single', { ...PROFIT_60K, agi: 75_761.14, wages: 20_000 }).incomeTax)).toBe(2456)
    // A couple: (120,000 + 45,000) x 3.07%
    expect(cents(person('PA', 'joint', { agi: 156_522.27, profit: 120_000, wages: 45_000, halfSe: 8_477.73 }).incomeTax)).toBe(5065.5)
  })

  test('does not let a business loss lower the tax on wages', () => {
    // Each class of income stands alone: 30,000 x 3.07%
    const r = person('PA', 'single', { agi: 25_000, profit: -5_000, wages: 30_000 })

    expect(cents(r.taxableIncome)).toBe(30_000)
    expect(cents(r.incomeTax)).toBe(921)
  })

  test('taxes tips in full, and a head of household as a single filer', () => {
    expect(cents(person('PA', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(1842)
    expect(cents(person('PA', 'head', PROFIT_60K).incomeTax)).toBe(1842)
  })
})

describe('Ohio, 2026', () => {
  test('charges nothing on a profit of $60,000: business income up to $250,000 is deducted', () => {
    const r = person('OH', 'single', PROFIT_60K)

    expect(r.taxableIncome).toBe(0)
    expect(r.incomeTax).toBe(0)
  })

  test('taxes wages on its schedule: nothing up to $26,050, then $332 plus 2.75% of the rest', () => {
    // 60,000 - 2,150 exemption = 57,850; 332 + 2.75% x 31,800
    const r = person('OH', 'single', { agi: 60_000, wages: 60_000 })

    expect(cents(r.taxableIncome)).toBe(57_850)
    expect(cents(r.incomeTax)).toBe(1206.5)
  })

  test('gives the tax the state prints in its 2026 booklet', () => {
    // Page 22: taxable nonbusiness income $68,050, tax $1,487.
    expect(cents(person('OH', 'single', { agi: 70_200, wages: 70_200 }).incomeTax)).toBe(1487)
  })

  test('brings the whole $332 with the first dollar over $26,050', () => {
    // 28,450 - 2,400 = 26,050 exactly
    expect(person('OH', 'single', { agi: 28_450, wages: 28_450 }).incomeTax).toBe(0)
    expect(person('OH', 'single', { agi: 28_451, wages: 28_451 }).incomeTax).toBeCloseTo(332.0275, 6)
  })

  test('sets the exemption by income before the business deduction: $2,400, $2,150, $1,900, then none', () => {
    const wages = (n: number) => person('OH', 'single', { agi: n, wages: n }).incomeTax

    expect(wages(40_000)).toBeCloseTo(649.625, 6) // 2,400
    expect(wages(40_001)).toBeCloseTo(656.5275, 6) // 2,150
    expect(wages(80_000)).toBeCloseTo(1756.5, 6) // 2,150
    expect(wages(80_001)).toBeCloseTo(1763.4025, 6) // 1,900
    expect(wages(499_999)).toBeCloseTo(13_313.3475, 6) // 1,900
    expect(wages(500_000)).toBeCloseTo(13_365.625, 6) // none
  })

  test('gives a couple two exemptions', () => {
    // 60,000 - 4,300 = 55,700; 332 + 2.75% x 29,650
    expect(person('OH', 'joint', { agi: 60_000, wages: 60_000 }).incomeTax).toBeCloseTo(1147.375, 6)
  })

  test('with wages and profit, taxes what is left of the wages', () => {
    // Wages 40,000, profit 20,000: 58,587.04 - 20,000 - 2,150 = 36,437.04;
    // 332 + 2.75% x 10,387.04
    const r = person('OH', 'single', { agi: 58_587.04, wages: 40_000, profit: 20_000, halfSe: 1_412.96 })

    expect(cents(r.taxableIncome)).toBe(36_437.04)
    expect(cents(r.incomeTax)).toBe(617.64)
  })

  test('can leave wages just under the line, and so untaxed', () => {
    // Wages 30,000, profit 30,000: 57,880.57 - 30,000 - 2,150 = 25,730.57
    expect(person('OH', 'single', { agi: 57_880.57, wages: 30_000, profit: 30_000, halfSe: 2_119.43 }).incomeTax).toBe(0)
  })

  test('taxes business income above $250,000 at 3%', () => {
    // Profit 300,000, nothing else: business income is held to federal
    // adjusted gross income, 284,543.78. Less 250,000, less 1,900: 32,643.78 x 3%
    const r = person('OH', 'single', { agi: 284_543.78, profit: 300_000, halfSe: 15_456.22 })

    expect(cents(r.taxableIncome)).toBe(32_643.78)
    expect(cents(r.incomeTax)).toBe(979.31)
  })

  test('gives a couple one $250,000 between them, and taxes each kind of income its own way', () => {
    // Profit 300,000 and a spouse's wages of 50,000: 334,543.78 - 250,000 -
    // 3,800 = 80,743.78, of which 50,000 is business income (3%) and
    // 30,743.78 is not (332 + 2.75% x 4,693.78)
    const r = person('OH', 'joint', { agi: 334_543.78, profit: 300_000, wages: 50_000, halfSe: 15_456.22 })

    expect(cents(r.taxableIncome)).toBe(80_743.78)
    expect(cents(r.incomeTax)).toBe(1961.08)
  })

  test('does not let a business loss create a deduction', () => {
    // Wages 50,000, loss 10,000: 40,000 - 2,400 = 37,600
    expect(person('OH', 'single', { agi: 40_000, wages: 50_000, profit: -10_000 }).incomeTax).toBeCloseTo(649.625, 6)
  })

  test('taxes tips in full, and a head of household as a single filer', () => {
    const withWages: Person = { agi: 58_587.04, wages: 40_000, profit: 20_000, halfSe: 1_412.96 }

    expect(cents(person('OH', 'single', { ...withWages, tips: 5_000, tipsDeduction: 5_000 }).incomeTax)).toBe(617.64)
    expect(cents(person('OH', 'head', withWages).incomeTax)).toBe(617.64)
  })
})

describe('California, 2026', () => {
  test('runs federal adjusted gross income less $5,900 through Schedule X, then takes off a $158 credit', () => {
    // 49,861.14: 1,056.74 + 6% x 7,000.14 = 1,476.75; less 158
    const r = person('CA', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(49_861.14)
    expect(cents(r.incomeTax)).toBe(1318.75)
  })

  test('gives the tax the state prints with its 2026 schedules, less the credit', () => {
    // "Their taxable income on Form 540, line 19 is $125,000": 4,590.24.
    // A couple's credit is 316.
    expect(cents(person('CA', 'joint', { agi: 136_800 }).incomeTax)).toBe(4274.24)
  })

  test('uses Schedule Y and $11,800 for a couple', () => {
    // 221,841.70: 6,621.76 + 9.3% x 71,447.70 = 13,266.40; less 316
    expect(cents(person('CA', 'joint', { agi: 233_641.7 }).incomeTax)).toBe(12_950.4)
  })

  test('uses Schedule Z and $11,800 for a head of household, with one credit', () => {
    // 43,961.14: 229.27 + 2% x 21,034.14 = 649.95; less 158
    expect(cents(person('CA', 'head', PROFIT_60K).incomeTax)).toBe(491.95)
  })

  test('taxes tips in full', () => {
    expect(cents(person('CA', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(1318.75)
  })

  test('never lets the credit take the tax below zero', () => {
    // 6,100 x 1% = 61, less than the 158 credit
    const r = person('CA', 'single', { agi: 12_000 })

    expect(cents(r.taxableIncome)).toBe(6_100)
    expect(r.incomeTax).toBe(0)
  })

  // The state has not printed the 2026 income line for this yet. Last year's
  // (252,203; 504,411 joint; 378,310 head of household) is used until it
  // does: it is lower, so the estimate can only come out a little high.
  test('shrinks the credit by $6 for each $2,500, or part of it, of income over the line', () => {
    // At the line: 246,303 on Schedule X = 19,223.74, less 158
    expect(cents(person('CA', 'single', { agi: 252_203 }).incomeTax)).toBe(19_065.74)
    // One dollar over is one step: less 152
    expect(cents(person('CA', 'single', { agi: 252_204 }).incomeTax)).toBe(19_071.83)
    // 10,000 over is four steps: 20,153.74 less 134
    expect(cents(person('CA', 'single', { agi: 262_203 }).incomeTax)).toBe(20_019.74)
    // 65,001 over is 27 steps, and the credit is gone
    expect(cents(person('CA', 'single', { agi: 317_204 }).incomeTax)).toBe(25_268.83)
  })

  test('shrinks each of a couple\'s two credits', () => {
    // 10,000 over 504,411: 39,377.94 less 2 x 134
    expect(cents(person('CA', 'joint', { agi: 514_411 }).incomeTax)).toBe(39_109.94)
  })

  test('adds 1% of taxable income over $1,000,000', () => {
    // 1,200,000: 74,675.27 + 12.3% x 431,787 = 127,785.07, plus 2,000
    expect(cents(person('CA', 'single', { agi: 1_205_900 }).incomeTax)).toBe(129_785.07)
  })
})

describe('New York, 2026', () => {
  test('runs federal adjusted gross income less $8,000 through the rate schedule', () => {
    // 47,761.14: 586 + 5.4% x 33,861.14
    const r = person('NY', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(47_761.14)
    expect(cents(r.incomeTax)).toBe(2414.5)
  })

  test('uses $11,200 and its own schedule for a head of household', () => {
    // 44,561.14: 879 + 5.4% x 23,661.14
    expect(cents(person('NY', 'head', PROFIT_60K).incomeTax)).toBe(2156.7)
  })

  test('comes within a dollar of the tax the state prints in its table', () => {
    // Joint, taxable income 38,275: the 2026 tax table prints 1,734.
    expect(cents(person('NY', 'joint', { agi: 54_325 }).incomeTax)).toBe(1734.25)
  })

  test('takes off the tips deducted on the federal return, up to $25,000', () => {
    // Form IT-225, S-145: 35,761.14: 586 + 5.4% x 21,861.14
    expect(cents(person('NY', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(1766.5)
    // 100,000 - 25,000 - 8,000 = 67,000: 586 + 5.4% x 53,100
    expect(cents(person('NY', 'single', { agi: 100_000, tips: 30_000, tipsDeduction: 30_000 }).incomeTax)).toBe(3453.4)
  })

  test('is nothing when the standard deduction covers the income', () => {
    expect(person('NY', 'single', { agi: 7_000 }).incomeTax).toBe(0)
  })

  describe('with income over $107,650, takes back the benefit of the lower rates', () => {
    test('part of the way at first (worksheet 7)', () => {
      // Taxable 112,000. At 5.9% flat: 6,608.00. By the schedule: 6,040.65.
      // (120,000 - 107,650) / 50,000 = 0.2470 of the 567.35 between them.
      expect(cents(person('NY', 'single', { agi: 120_000 }).incomeTax)).toBe(6180.79)
    })

    test('rounding that share to four places, as the worksheet says', () => {
      // 12,351.14 / 50,000 = 0.2470228, used as 0.2470
      expect(cents(person('NY', 'single', { agi: 120_001.14 }).incomeTax)).toBe(6180.85)
    })

    test('all the way from $157,650: one rate on all of it', () => {
      // 172,000 x 5.9%
      expect(cents(person('NY', 'single', { agi: 180_000 }).incomeTax)).toBe(10_148)
      // Still worksheet 7 while taxable income is 215,400 or less: 212,000 x 5.9%
      expect(cents(person('NY', 'single', { agi: 220_000 }).incomeTax)).toBe(12_508)
    })

    test('then by a fixed amount and a share of the next one (worksheet 8)', () => {
      // Taxable 232,000: 13,278.10 + 567 + 2,047 x 0.4920
      expect(cents(person('NY', 'single', { agi: 240_000 }).incomeTax)).toBe(14_852.22)
      // Taxable 292,000: 17,388.10 + 567 + 2,047
      expect(cents(person('NY', 'single', { agi: 300_000 }).incomeTax)).toBe(20_002.1)
    })

    test('for a couple, at 5.4% (worksheet 1) and then with their own amounts (worksheets 2 and 3)', () => {
      // Taxable 113,950: 5,820.70 + 0.4470 x (6,153.30 - 5,820.70)
      expect(cents(person('NY', 'joint', { agi: 130_000 }).incomeTax)).toBe(5969.37)
      // Taxable 183,950: 9,712.60 + 333 + 807 x 0.7690
      expect(cents(person('NY', 'joint', { agi: 200_000 }).incomeTax)).toBe(10_666.18)
      // Taxable 217,591.70: 11,697.46 + 333 + 807
      expect(cents(person('NY', 'joint', { agi: 233_641.7 }).incomeTax)).toBe(12_837.46)
      // Taxable 383,950: 22,089.375 + 1,140 + 3,071
      expect(person('NY', 'joint', { agi: 400_000 }).incomeTax).toBeCloseTo(26_300.375, 6)
    })

    test('for a head of household (worksheet 12)', () => {
      // Taxable 108,800: 5,631.85 + 0.2470 x (6,419.20 - 5,631.85)
      expect(cents(person('NY', 'head', { agi: 120_000 }).incomeTax)).toBe(5826.33)
    })

    test('and over $25,000,000 the top rate applies to all of it', () => {
      // 25,992,000 x 10.9%
      expect(cents(person('NY', 'single', { agi: 26_000_000 }).incomeTax)).toBe(2_833_128)
    })
  })
})

describe('Indiana, 2026', () => {
  test('is 2.95% of federal adjusted gross income less a $1,000 exemption', () => {
    // (55,761.14 - 1,000) x 2.95%
    const r = person('IN', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(54_761.14)
    expect(cents(r.incomeTax)).toBe(1615.45)
  })

  test('gives a couple two exemptions, and a head of household one', () => {
    // (111,522.27 - 2,000) x 2.95%
    expect(cents(person('IN', 'joint', { agi: 111_522.27 }).incomeTax)).toBe(3230.91)
    expect(cents(person('IN', 'head', PROFIT_60K).incomeTax)).toBe(1615.45)
  })

  test('takes off the tips deducted on the federal return', () => {
    // Code 649: (55,761.14 - 12,000 - 1,000) x 2.95%
    expect(cents(person('IN', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(1261.45)
  })

  test('is nothing when the exemption covers the income', () => {
    expect(person('IN', 'single', { agi: 900 }).incomeTax).toBe(0)
  })
})

describe('Virginia, 2026', () => {
  test('runs federal adjusted gross income less $8,750 and a $930 exemption through its schedule', () => {
    // 46,081.14: 720 + 5.75% x 29,081.14
    const r = person('VA', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(46_081.14)
    expect(cents(r.incomeTax)).toBe(2392.17)
  })

  test('gives the tax the state prints with its 2026 schedule', () => {
    // "If your taxable income is $90,000, your tax is $720 + 5.75% of the
    // amount over $17,000": 4,917.50
    expect(cents(person('VA', 'single', { agi: 99_680 }).incomeTax)).toBe(4917.5)
  })

  test('uses $17,500 and two exemptions for a couple; a head of household files as single', () => {
    // One earner, 92,162.27: 720 + 5.75% x 75,162.27
    expect(cents(person('VA', 'joint', { agi: 111_522.27 }).incomeTax)).toBe(5041.83)
    expect(cents(person('VA', 'head', PROFIT_60K).incomeTax)).toBe(2392.17)
  })

  test('charges nothing under $11,950 of income, or $23,900 for a couple', () => {
    expect(person('VA', 'single', { agi: 11_949 }).incomeTax).toBe(0)
    // 11,950 - 9,680 = 2,270 at 2%
    expect(cents(person('VA', 'single', { agi: 11_950 }).incomeTax)).toBe(45.4)
    expect(person('VA', 'joint', { agi: 23_899 }).incomeTax).toBe(0)
    // 23,900 - 19,360 = 4,540: 60 + 3% x 1,540
    expect(cents(person('VA', 'joint', { agi: 23_900 }).incomeTax)).toBe(106.2)
  })

  test('taxes tips in full', () => {
    expect(cents(person('VA', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(2392.17)
  })

  describe('when both spouses have income, lets each use the lower rates (Spouse Tax Adjustment)', () => {
    test('as in the example the state prints: tax 2,445, adjustment 220', () => {
      // Combined taxable income 47,000; the spouse's income after the $930
      // exemption is 12,000.
      const r = person('VA', 'joint', { agi: 66_360, wages: 12_930, spouseWages: 12_930 })

      expect(cents(r.taxableIncome)).toBe(47_000)
      expect(cents(r.incomeTax)).toBe(2225)
    })

    test('by $259 at most', () => {
      // 100,640: 720 + 5.75% x 83,640 = 5,529.30, less 259
      expect(cents(person('VA', 'joint', { agi: 120_000, wages: 40_000, spouseWages: 40_000 }).incomeTax)).toBe(5270.3)
    })

    test('and not at all when one spouse has $930 or less', () => {
      expect(cents(person('VA', 'joint', { agi: 66_360, wages: 900, spouseWages: 900 }).incomeTax)).toBe(2445)
    })
  })
})

describe('New Jersey, 2026', () => {
  test('taxes the whole profit, less a $1,000 exemption, on its own table', () => {
    // Half of self-employment tax does not come off: 59,000 x .05525 - 1,492.50
    const r = person('NJ', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(59_000)
    expect(cents(r.incomeTax)).toBe(1767.25)
  })

  test('uses Table B for a couple (two exemptions) and a head of household (one)', () => {
    // 118,000 x .05525 - 2,775.00
    expect(cents(person('NJ', 'joint', { agi: 111_522.27, profit: 120_000, halfSe: 8_477.73 }).incomeTax)).toBe(3744.5)
    // 59,000 x .0245 - 420.00
    expect(cents(person('NJ', 'head', PROFIT_60K).incomeTax)).toBe(1025.5)
  })

  test('comes within a dollar of the tax the state prints in its table', () => {
    // Joint, taxable income 39,875: the 2026 tax table prints 628.
    expect(cents(person('NJ', 'joint', { agi: 41_875, wages: 41_875 }).incomeTax)).toBe(627.81)
  })

  test('adds wages to the profit, and does not let a business loss lower them', () => {
    // 79,000 x .0637 - 2,126.25
    expect(cents(person('NJ', 'single', { ...PROFIT_60K, agi: 75_761.14, wages: 20_000 }).incomeTax)).toBe(2906.05)
    // 29,000 x .0175 - 70.00
    expect(cents(person('NJ', 'single', { agi: 25_000, profit: -5_000, wages: 30_000 }).incomeTax)).toBe(437.5)
  })

  test('charges nothing on income of $10,000 or less, or $20,000 for a couple or a head of household', () => {
    expect(person('NJ', 'single', { agi: 10_000, wages: 10_000 }).incomeTax).toBe(0)
    // 9,001 x .014
    expect(cents(person('NJ', 'single', { agi: 10_001, wages: 10_001 }).incomeTax)).toBe(126.01)
    expect(person('NJ', 'joint', { agi: 20_000, wages: 20_000 }).incomeTax).toBe(0)
    // 18,001 x .014
    expect(cents(person('NJ', 'joint', { agi: 20_001, wages: 20_001 }).incomeTax)).toBe(252.01)
    expect(person('NJ', 'head', { agi: 20_000, wages: 20_000 }).incomeTax).toBe(0)
  })

  test('taxes tips in full, and reaches 10.75% over $1,000,000', () => {
    expect(cents(person('NJ', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(1767.25)
    // 1,200,000 x .1075 - 32,926.25
    expect(cents(person('NJ', 'single', { agi: 1_201_000, wages: 1_201_000 }).incomeTax)).toBe(96_073.75)
  })
})

describe('Missouri, 2026', () => {
  test('takes off 20% of the profit and part of the federal income tax, then the federal standard deduction', () => {
    // 55,761.14 - 12,000 = 43,761.14. Federal tax 3,559.47 at 25% = 889.87.
    // 43,761.14 - 889.87 - 16,100 = 26,771.27: 263 + 4.7% x 17,335.27
    const r = person('MO', 'single', { ...PROFIT_60K, federalTax: 3_559.47 })

    expect(cents(r.taxableIncome)).toBe(26_771.27)
    expect(cents(r.incomeTax)).toBe(1077.76)
  })

  test('gives the tax the state prints with its 2026 chart', () => {
    // Taxable income 3,090: 36.85. Taxable income 12,000: 383.51.
    expect(cents(person('MO', 'single', { agi: 19_190, wages: 19_190 }).incomeTax)).toBe(36.85)
    expect(cents(person('MO', 'single', { agi: 28_100, wages: 28_100 }).incomeTax)).toBe(383.51)
  })

  test('takes less of the federal tax off as income rises: 35%, 25%, 15%, 5%, then none', () => {
    // 25,000 - 350 - 16,100 = 8,550: 202 + 4.5% x 462
    expect(cents(person('MO', 'single', { agi: 25_000, wages: 25_000, federalTax: 1_000 }).incomeTax)).toBe(222.79)
    // 25,001 - 250 - 16,100 = 8,651: 202 + 4.5% x 563
    expect(person('MO', 'single', { agi: 25_001, wages: 25_001, federalTax: 1_000 }).incomeTax).toBeCloseTo(227.335, 6)
    // 200,000 - 16,100 = 183,900: 263 + 4.7% x 174,464
    expect(cents(person('MO', 'single', { agi: 200_000, wages: 200_000, federalTax: 40_000 }).incomeTax)).toBe(8462.81)
  })

  test('never takes off more than $5,000 of federal tax, or $10,000 for a couple', () => {
    // 5% of 150,000 is 7,500: 110,000 - 5,000 - 16,100 = 88,900
    expect(cents(person('MO', 'single', { agi: 110_000, wages: 110_000, federalTax: 150_000 }).incomeTax)).toBe(3997.81)
    // 5% of 300,000 is 15,000: 110,000 - 10,000 - 32,200 = 67,800
    expect(cents(person('MO', 'joint', { agi: 110_000, wages: 110_000, federalTax: 300_000 }).incomeTax)).toBe(3006.11)
  })

  test('gives a head of household the federal standard deduction and $1,400 more', () => {
    // 43,761.14 - 670.17 - 24,150 - 1,400 = 17,540.97: 263 + 4.7% x 8,104.97
    expect(cents(person('MO', 'head', { ...PROFIT_60K, federalTax: 2_680.67 }).incomeTax)).toBe(643.93)
  })

  test('taxes a couple with one earner on all of it together', () => {
    // 111,522.27 - 24,000 = 87,522.27; less 15% of 7,118.94 and 32,200 =
    // 54,254.43: 263 + 4.7% x 44,818.43
    const r = person('MO', 'joint', { agi: 111_522.27, profit: 120_000, halfSe: 8_477.73, federalTax: 7_118.94 })

    expect(cents(r.incomeTax)).toBe(2369.47)
  })

  test('splits a couple with two earners by whole percentages, and taxes each share by itself', () => {
    // Profit 60,000 and a spouse's wages of 40,000. Shares of 83,761.14:
    // 43,761.14 is 52%, 40,000 is 48%. After 15% of 5,793.07 and 32,200:
    // 50,692.18. On 26,359.93: 1,058.42. On 24,332.25: 963.12.
    const r = person('MO', 'joint', { agi: 95_761.14, profit: 60_000, halfSe: 4_238.86, wages: 40_000, spouseWages: 40_000, federalTax: 5_793.07 })

    expect(cents(r.taxableIncome)).toBe(50_692.18)
    expect(cents(r.incomeTax)).toBe(2021.55)
  })

  test('taxes tips in full, and gives no deduction for a business loss', () => {
    expect(cents(person('MO', 'single', { ...PROFIT_60K, federalTax: 3_559.47, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(1077.76)
    // Wages 33,100, loss 5,000: 28,100 - 16,100 = 12,000
    expect(cents(person('MO', 'single', { agi: 28_100, wages: 33_100, profit: -5_000 }).incomeTax)).toBe(383.51)
  })
})

describe('Louisiana, 2026', () => {
  test('is 3% of federal adjusted gross income less a $12,875 standard deduction', () => {
    // (55,761.14 - 12,875) x 3%
    const r = person('LA', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(42_886.14)
    expect(cents(r.incomeTax)).toBe(1286.58)
  })

  test('gives a couple and a head of household $25,750', () => {
    // (111,522.27 - 25,750) x 3%
    expect(cents(person('LA', 'joint', { agi: 111_522.27 }).incomeTax)).toBe(2573.17)
    // (55,761.14 - 25,750) x 3%
    expect(cents(person('LA', 'head', PROFIT_60K).incomeTax)).toBe(900.33)
  })

  test('taxes tips in full, and nothing under the standard deduction', () => {
    expect(cents(person('LA', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(1286.58)
    expect(person('LA', 'single', { agi: 12_000 }).incomeTax).toBe(0)
  })
})

describe('Kentucky, 2026', () => {
  test('is 3.5% of federal adjusted gross income less a $3,360 standard deduction', () => {
    // (55,761.14 - 3,360) x 3.5%
    const r = person('KY', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(52_401.14)
    expect(cents(r.incomeTax)).toBe(1834.04)
  })

  test('gives a couple with one earner one deduction; a head of household files as single', () => {
    // (111,522.27 - 3,360) x 3.5%
    expect(cents(person('KY', 'joint', { agi: 111_522.27 }).incomeTax)).toBe(3785.68)
    expect(cents(person('KY', 'head', PROFIT_60K).incomeTax)).toBe(1834.04)
  })

  test('lets each spouse take a deduction when both have income', () => {
    // 52,401.14 and 40,000 - 3,360 = 36,640: 89,041.14 x 3.5%
    const r = person('KY', 'joint', { agi: 95_761.14, profit: 60_000, halfSe: 4_238.86, wages: 40_000, spouseWages: 40_000 })

    expect(cents(r.taxableIncome)).toBe(89_041.14)
    expect(cents(r.incomeTax)).toBe(3116.44)
  })

  test('does not carry a deduction one spouse cannot use over to the other', () => {
    // The spouse's 2,000 is under 3,360: 52,401.14 x 3.5%
    expect(cents(person('KY', 'joint', { agi: 57_761.14, profit: 60_000, halfSe: 4_238.86, wages: 2_000, spouseWages: 2_000 }).incomeTax)).toBe(1834.04)
  })

  test('taxes tips in full', () => {
    expect(cents(person('KY', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(1834.04)
  })
})

describe('Minnesota, 2026', () => {
  test('runs federal adjusted gross income less $15,300 through its schedule', () => {
    // 40,461.14: 1,782.09 + 6.8% x 7,151.14
    const r = person('MN', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(40_461.14)
    expect(cents(r.incomeTax)).toBe(2268.37)
  })

  test('uses $30,600 and its own schedule for a couple, $23,000 for a head of household', () => {
    // 80,922.27: 2,605.45 + 6.8% x 32,222.27
    expect(cents(person('MN', 'joint', { agi: 111_522.27 }).incomeTax)).toBe(4796.56)
    // 32,761.14 x 5.35%
    expect(cents(person('MN', 'head', PROFIT_60K).incomeTax)).toBe(1752.72)
  })

  test('cuts the standard deduction above $244,400 of income, by 80% at most (worksheets A and B)', () => {
    // 3% x 55,600 = 1,668 comes off: 13,632. Taxable 286,368.
    expect(cents(person('MN', 'single', { agi: 300_000, wages: 300_000 }).incomeTax)).toBe(22_512.24)
    // 3% x 93,400 + 10% x 62,200 = 9,022 comes off: 6,278. Taxable 393,722.
    expect(cents(person('MN', 'single', { agi: 400_000, wages: 400_000 }).incomeTax)).toBe(33_086.61)
    // 19,023 would come off, more than 80%: 3,060 is left. Taxable 496,950.
    expect(cents(person('MN', 'single', { agi: 500_010, wages: 500_010 }).incomeTax)).toBe(43_254.57)
    // Over 1,107,750: 20% of 15,300. Taxable 1,196,950.
    expect(cents(person('MN', 'single', { agi: 1_200_010, wages: 1_200_010 }).incomeTax)).toBe(112_204.57)
  })

  test('taxes tips in full', () => {
    expect(cents(person('MN', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(2268.37)
  })

  describe('when both spouses earn, gives the marriage credit (Schedule M1MA)', () => {
    test('from the table the state prints: 142 for a lesser income of 40,500 and taxable income of 65,661', () => {
      // The barber's earned income is 60,000 less 4,238.86.
      // Tax 2,605.45 + 6.8% x 16,961.14 = 3,758.81, less 142
      const r = person('MN', 'joint', { agi: 96_261.14, profit: 60_000, halfSe: 4_238.86, wages: 40_500, spouseWages: 40_500 })

      expect(cents(r.incomeTax)).toBe(3616.81)
    })

    test('and 77 where the table says so', () => {
      // Taxable 49,400: 2,605.45 + 6.8% x 700 = 2,653.05, less 77
      expect(cents(person('MN', 'joint', { agi: 80_000, wages: 80_000, spouseWages: 39_000 }).incomeTax)).toBe(2576.05)
    })

    test('not when the lesser income is under $31,000', () => {
      // Taxable 56,160.14: 2,605.45 + 6.8% x 7,460.14
      expect(cents(person('MN', 'joint', { agi: 86_760.14, profit: 60_000, halfSe: 4_238.86, wages: 30_999, spouseWages: 30_999 }).incomeTax)).toBe(3112.74)
    })

    test('not when their taxable income is under $49,000', () => {
      // 48,400 x 5.35%
      expect(cents(person('MN', 'joint', { agi: 79_000, wages: 79_000, spouseWages: 39_000 }).incomeTax)).toBe(2589.4)
    })

    test('by the worksheet, not the table, from $125,000 of lesser income', () => {
      // Standard deduction 30,600 - 19,022 = 11,578; taxable 488,422.
      // Single schedule on 184,700 and on 303,722: 12,866.945 + 24,221.612
      expect(cents(person('MN', 'joint', { agi: 500_000, wages: 500_000, spouseWages: 200_000 }).incomeTax)).toBe(37_088.56)
    })
  })
})

describe('Wisconsin, 2026', () => {
  test('takes the standard deduction from its table, then a $700 exemption', () => {
    // Table row 55,500 to 56,000, single: 9,684. Taxable 45,377.14:
    // 528.85 + 4.4% x 30,267.14
    const r = person('WI', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(45_377.14)
    expect(cents(r.incomeTax)).toBe(1860.6)
  })

  test('uses the joint column, two exemptions and the joint schedule for a couple', () => {
    // Table row 111,500 to 112,000, joint: 9,482. Taxable 100,640.27:
    // 2,866.09 + 5.3% x 31,380.27 (the worksheet: x 5.3% less 804.69)
    expect(cents(person('WI', 'joint', { agi: 111_522.27 }).incomeTax)).toBe(4529.24)
  })

  test('uses the head of household column with the single schedule', () => {
    // Table: 10,008. Taxable 45,053.14: 528.85 + 4.4% x 29,943.14
    expect(cents(person('WI', 'head', PROFIT_60K).incomeTax)).toBe(1846.35)
  })

  test('gives the whole deduction up to the row where it starts to shrink', () => {
    // 19,900 - 13,960 - 700 = 5,240 at 3.5%
    expect(cents(person('WI', 'single', { agi: 19_900 }).incomeTax)).toBe(183.4)
    // Row 20,000 to 20,500: 13,944. 5,356 at 3.5%
    expect(cents(person('WI', 'single', { agi: 20_000 }).incomeTax)).toBe(187.46)
  })

  test('gives none of it at high income', () => {
    // 199,300: 2,149.81 + 5.3% x 147,350
    expect(cents(person('WI', 'single', { agi: 200_000 }).incomeTax)).toBe(9959.36)
    // 399,300: 17,030.62 + 7.65% x 66,580
    expect(cents(person('WI', 'single', { agi: 400_000 }).incomeTax)).toBe(22_123.99)
  })

  test('ends the joint column the way the table does: 19 in its last row, then nothing', () => {
    // 159,600 - 19 - 1,400 = 158,181: 2,866.09 + 5.3% x 88,921
    expect(cents(person('WI', 'joint', { agi: 159_600 }).incomeTax)).toBe(7578.9)
    // 158,290: 2,866.09 + 5.3% x 89,030
    expect(cents(person('WI', 'joint', { agi: 159_690 }).incomeTax)).toBe(7584.68)
  })

  test('taxes tips in full', () => {
    expect(cents(person('WI', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(1860.6)
  })

  describe('when both spouses earn, gives the married couple credit (Schedule 2)', () => {
    test('3% of the smaller earned income', () => {
      // Table row 65,500 to 66,000, joint: 18,579. Taxable 45,782.14:
      // 705.25 + 4.4% x 25,632.14 = 1,833.06, less 3% x 10,000
      const r = person('WI', 'joint', { agi: 65_761.14, profit: 60_000, halfSe: 4_238.86, wages: 10_000, spouseWages: 10_000 })

      expect(cents(r.incomeTax)).toBe(1533.06)
    })

    test('counting no more than $16,000 of it: $480 at most', () => {
      // Table row 95,500 to 96,000, joint: 12,646. Taxable 81,715.14:
      // 2,866.09 + 5.3% x 12,455.14 = 3,526.21, less 480
      const r = person('WI', 'joint', { agi: 95_761.14, profit: 60_000, halfSe: 4_238.86, wages: 40_000, spouseWages: 40_000 })

      expect(cents(r.incomeTax)).toBe(3046.21)
    })

    test('never more than the tax', () => {
      // Table: 25,700. Taxable 2,650 at 3.5% is 92.75; the credit would be 420
      expect(person('WI', 'joint', { agi: 29_750, wages: 29_750, spouseWages: 14_000 }).incomeTax).toBe(0)
    })
  })
})

describe('South Carolina, 2026', () => {
  test('shrinks its $15,000 deduction above $40,000 of income, in steps of $10', () => {
    // 15,000 x 15,761.14 / 55,000 = 4,298.49 comes off as 4,290: 10,710.
    // Taxable 45,051.14 x 5.21% less 966
    const r = person('SC', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(45_051.14)
    expect(cents(r.incomeTax)).toBe(1381.16)
  })

  test('uses $30,000 above $80,000 for a couple, $22,500 above $60,000 for a head of household', () => {
    // 30,000 x 31,522.27 / 110,000 = 8,596.98 comes off as 8,590. Taxable 90,112.27
    expect(cents(person('SC', 'joint', { agi: 111_522.27 }).incomeTax)).toBe(3728.85)
    // The whole 22,500. Taxable 33,261.14
    expect(cents(person('SC', 'head', PROFIT_60K).incomeTax)).toBe(766.91)
  })

  test('is 1.99% under $30,000 of taxable income', () => {
    // 27,880.57 - 15,000 = 12,880.57
    expect(cents(person('SC', 'single', { agi: 27_880.57 }).incomeTax)).toBe(256.32)
    // Both lines of the schedule give 597 at 30,000
    expect(cents(person('SC', 'single', { agi: 39_999.99 }).incomeTax)).toBe(497.5)
  })

  test('keeps the whole deduction until $10 would come off, and gives none from $95,000', () => {
    expect(cents(person('SC', 'single', { agi: 40_000 }).incomeTax)).toBe(497.5)
    // 15,000 x 5 / 55,000 = 1.36 comes off as nothing
    expect(cents(person('SC', 'single', { agi: 40_005 }).incomeTax)).toBe(497.6)
    // 14,999.73 comes off as 14,990. Taxable 94,989
    expect(cents(person('SC', 'single', { agi: 94_999 }).incomeTax)).toBe(3982.93)
    expect(cents(person('SC', 'single', { agi: 95_000 }).incomeTax)).toBe(3983.5)
    expect(cents(person('SC', 'single', { agi: 139_402.84 }).incomeTax)).toBe(6296.89)
  })

  test('taxes tips in full', () => {
    expect(cents(person('SC', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(1381.16)
  })

  describe('when both spouses earn, gives the two wage earner credit', () => {
    test('0.7% of the smaller earned income', () => {
      // Deduction 30,000 - 4,290. Taxable 70,051.14: 2,683.66, less 0.7% x 40,000
      const r = person('SC', 'joint', { agi: 95_761.14, profit: 60_000, halfSe: 4_238.86, wages: 40_000, spouseWages: 40_000 })

      expect(cents(r.incomeTax)).toBe(2403.66)
    })

    test('counting the barber at profit less half of the self-employment tax', () => {
      // Deduction 30,000 - 14,560. Taxable 117,961.30: 5,179.78, less 0.7% x 45,761.30
      const r = person('SC', 'joint', { agi: 133_401.3, profit: 49_240, halfSe: 3_478.7, wages: 87_640, spouseWages: 87_640 })

      expect(cents(r.incomeTax)).toBe(4859.45)
    })

    test('counting no more than $50,000: $350 at most', () => {
      // No deduction left. 201,522.27 x 5.21% less 966 = 9,533.31
      const r = person('SC', 'joint', { agi: 201_522.27, profit: 120_000, halfSe: 8_477.73, wages: 90_000, spouseWages: 90_000 })

      expect(cents(r.incomeTax)).toBe(9183.31)
    })
  })
})

describe('Massachusetts, 2026', () => {
  test('is 5% of the whole profit less $2,000 of self-employment tax and a $4,400 exemption', () => {
    // Half of the self-employment tax is not deductible here: 60,000 - 2,000 - 4,400
    const r = person('MA', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(53_600)
    expect(cents(r.incomeTax)).toBe(2680)
  })

  test('gives a couple $8,800 and a head of household $6,800', () => {
    // 120,000 - 2,000 - 8,800 = 109,200
    expect(cents(person('MA', 'joint', { agi: 111_522.27, profit: 120_000, halfSe: 8_477.73 }).incomeTax)).toBe(5460)
    // 60,000 - 2,000 - 6,800 = 51,200
    expect(cents(person('MA', 'head', PROFIT_60K).incomeTax)).toBe(2560)
  })

  test('lets each spouse take off up to $2,000 of what they paid, never the other one\'s', () => {
    // The spouse paid 7.65% of 40,000 = 3,060: 2,000 each. 100,000 - 4,000 - 8,800
    expect(cents(person('MA', 'joint', { agi: 95_761.14, profit: 60_000, halfSe: 4_238.86, wages: 40_000, spouseWages: 40_000 }).incomeTax)).toBe(4360)
    // The spouse paid 765 on 10,000. 70,000 - 2,765 - 8,800 = 58,435
    expect(cents(person('MA', 'joint', { agi: 65_761.14, profit: 60_000, halfSe: 4_238.86, wages: 10_000, spouseWages: 10_000 }).incomeTax)).toBe(2921.75)
  })

  test('counts what was paid on wages when the business lost money', () => {
    // 50,000 - 5,000 = 45,000, less 2,000 (3,825 was paid) and 4,400
    expect(cents(person('MA', 'single', { agi: 45_000, profit: -5_000, halfSe: 0, wages: 50_000 }).incomeTax)).toBe(1930)
  })

  test('taxes tips in full', () => {
    expect(cents(person('MA', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(2680)
  })

  test('charges nothing up to $8,000 of income, $16,400 for a couple, $14,400 for a head of household', () => {
    expect(person('MA', 'single', { agi: 7_434.83, profit: 8_000, halfSe: 565.17 }).incomeTax).toBe(0)
    expect(person('MA', 'joint', { agi: 15_241.39, profit: 16_400, halfSe: 1_158.61 }).incomeTax).toBe(0)
    expect(person('MA', 'head', { agi: 13_382.69, profit: 14_400, halfSe: 1_017.31 }).incomeTax).toBe(0)
  })

  test('just above that, never charges more than 10% of the income over the line', () => {
    // Profit 9,000: self-employment tax 1,271.66. 3,328.34 at 5% is 166.42; 10% of 1,000 is less
    expect(cents(person('MA', 'single', { agi: 8_364.17, profit: 9_000, halfSe: 635.83 }).incomeTax)).toBe(100)
    // Profit 20,000, a couple: 9,200 at 5% is 460; 10% of 3,600 is less
    expect(cents(person('MA', 'joint', { agi: 18_587.04, profit: 20_000, halfSe: 1_412.96 }).incomeTax)).toBe(360)
  })

  test('charges the ordinary tax when that is the smaller figure', () => {
    // Profit 12,000: 12,000 - 1,695.54 - 4,400 = 5,904.46 at 5%; 10% of 4,000 is more
    expect(cents(person('MA', 'single', { agi: 11_152.23, profit: 12_000, halfSe: 847.77 }).incomeTax)).toBe(295.22)
  })

  test('adds 4% on taxable income over $1,107,750', () => {
    // 1,500,000 - 2,000 - 4,400 = 1,493,600: 74,680 + 4% x 385,850
    expect(cents(person('MA', 'single', { agi: 1_500_000, wages: 1_500_000 }).incomeTax)).toBe(90_114)
    // 1,107,750 exactly: 5% and no more
    expect(cents(person('MA', 'single', { agi: 1_114_150, wages: 1_114_150 }).incomeTax)).toBe(55_387.5)
  })
})

describe('Iowa, 2026', () => {
  test('is 3.8% of federal taxable income, less a $40 credit', () => {
    // 55,761.14 - 16,100 - 7,932.23 of business income deduction = 31,728.91
    const r = person('IA', 'single', { ...PROFIT_60K, taxable: 31_728.91 })

    expect(cents(r.taxableIncome)).toBe(31_728.91)
    // 1,205.70 - 40
    expect(cents(r.incomeTax)).toBe(1165.7)
  })

  test('gives a couple and a head of household two credits', () => {
    // 111,522.27 - 32,200 - 15,864.45 = 63,457.82; 2,411.40 - 80
    expect(cents(person('IA', 'joint', { agi: 111_522.27, profit: 120_000, halfSe: 8_477.73, taxable: 63_457.82 }).incomeTax)).toBe(2331.4)
    // 55,761.14 - 24,150 - 6,322.23 = 25,288.91; 960.98 - 80
    expect(cents(person('IA', 'head', { ...PROFIT_60K, taxable: 25_288.91 }).incomeTax)).toBe(880.98)
  })

  test('follows the federal return on tips: what it took off stays off', () => {
    // Nothing is added back, so a smaller federal taxable income is a smaller Iowa one
    expect(cents(person('IA', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000, taxable: 20_000 }).incomeTax)).toBe(720)
  })

  test('never goes below zero', () => {
    // 3.8% of 500 is 19, less than the credit
    expect(person('IA', 'single', { agi: 16_600, profit: 18_000, halfSe: 1_271.66, taxable: 500 }).incomeTax).toBe(0)
  })
})

describe('Colorado, 2026', () => {
  test('is 4.4% of federal taxable income', () => {
    // 55,761.14 - 16,100 - 7,932.23 of business income deduction = 31,728.91
    const r = person('CO', 'single', { ...PROFIT_60K, taxable: 31_728.91, standard: 16_100, businessDeduction: 7_932.23 })

    expect(cents(r.taxableIncome)).toBe(31_728.91)
    expect(cents(r.incomeTax)).toBe(1396.07)
  })

  test('is the same rate for a couple and a head of household', () => {
    // 63,457.82 x 4.4%
    expect(cents(person('CO', 'joint', { agi: 111_522.27, profit: 120_000, halfSe: 8_477.73, taxable: 63_457.82, standard: 32_200 }).incomeTax)).toBe(2792.14)
    // 25,288.91 x 4.4%
    expect(cents(person('CO', 'head', { ...PROFIT_60K, taxable: 25_288.91, standard: 24_150 }).incomeTax)).toBe(1112.71)
  })

  test('follows the federal return on tips: what it took off stays off', () => {
    expect(cents(person('CO', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000, taxable: 20_000, standard: 16_100 }).incomeTax)).toBe(880)
  })

  test('puts back all but $1,000 of the federal standard deduction from $300,000 of income', () => {
    // 350,000 - 16,100 = 333,900 federal; 333,900 + 15,100 = 349,000
    const r = person('CO', 'single', { agi: 350_000, wages: 350_000, taxable: 333_900, standard: 16_100 })
    expect(cents(r.taxableIncome)).toBe(349_000)
    expect(cents(r.incomeTax)).toBe(15_356)

    // Exactly 300,000 is in; a cent under is not
    expect(cents(person('CO', 'single', { agi: 300_000, wages: 300_000, taxable: 283_900, standard: 16_100 }).incomeTax)).toBe(13_156)
    expect(cents(person('CO', 'single', { agi: 299_999.99, wages: 299_999.99, taxable: 283_899.99, standard: 16_100 }).incomeTax)).toBe(12_491.6)
  })

  test('leaves a couple $2,000 of it, and a head of household $1,000', () => {
    // 350,000 - 32,200 = 317,800; + 30,200 = 348,000
    expect(cents(person('CO', 'joint', { agi: 350_000, wages: 350_000, taxable: 317_800, standard: 32_200 }).incomeTax)).toBe(15_312)
    // 350,000 - 24,150 = 325,850; + 23,150 = 349,000
    expect(cents(person('CO', 'head', { agi: 350_000, wages: 350_000, taxable: 325_850, standard: 24_150 }).incomeTax)).toBe(15_356)
  })

  test('puts back the whole federal deduction for business income over $500,000, or $1,000,000 for a couple', () => {
    // 600,000 - 16,100 - 400 = 583,500; + 400 + 15,100 = 599,000
    expect(cents(person('CO', 'single', { agi: 600_000, profit: 600_000, taxable: 583_500, standard: 16_100, businessDeduction: 400 }).incomeTax)).toBe(26_356)
    // Exactly 500,000 is not over: 483,500 + 15,100 = 498,600
    expect(cents(person('CO', 'single', { agi: 500_000, profit: 500_000, taxable: 483_500, standard: 16_100, businessDeduction: 400 }).incomeTax)).toBe(21_938.4)
    // A couple at 600,000 keeps theirs: 547,800 + 30,200 = 578,000
    expect(cents(person('CO', 'joint', { agi: 600_000, profit: 600_000, taxable: 547_800, standard: 32_200, businessDeduction: 20_000 }).incomeTax)).toBe(25_432)
    // Over 1,000,000 they do not: 1,167,400 + 400 + 30,200 = 1,198,000
    expect(cents(person('CO', 'joint', { agi: 1_200_000, profit: 1_200_000, taxable: 1_167_400, standard: 32_200, businessDeduction: 400 }).incomeTax)).toBe(52_712)
  })

  test('is nothing when the federal return shows no taxable income', () => {
    expect(person('CO', 'single', { agi: 12_000, profit: 13_000, halfSe: 918.42, taxable: 0, standard: 16_100 }).incomeTax).toBe(0)
  })

  test('names the head tax a few cities charge', () => {
    expect(person('CO', 'single', PROFIT_60K).notInThisEstimate).toEqual(['co-city-occupational-privilege-tax'])
  })

  test('takes its federal figures from the federal estimate', () => {
    const input = { year: 2026, filingStatus: 'single', netProfit: 60_000 } as const
    const handed = stateInputFrom('CO', input, estimateFederal(input))

    expect(cents(handed.federalStandardDeduction)).toBe(16_100)
    expect(cents(handed.federalBusinessIncomeDeduction)).toBe(7_932.23)
    expect(cents(estimateState(handed).incomeTax)).toBe(1396.07)
  })
})

describe('Kansas, 2026', () => {
  test('takes off a $3,605 deduction and a $9,160 exemption, then 5.2% and 5.58%', () => {
    // 55,761.14 - 3,605 - 9,160 = 42,996.14; 1,196 + 5.58% x 19,996.14
    const r = person('KS', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(42_996.14)
    expect(cents(r.incomeTax)).toBe(2311.78)
  })

  test('doubles the steps for a couple, with $8,240 and $18,320 off', () => {
    // 111,522.27 - 8,240 - 18,320 = 84,962.27; 2,392 + 5.58% x 38,962.27
    expect(cents(person('KS', 'joint', { agi: 111_522.27, profit: 120_000, halfSe: 8_477.73 }).incomeTax)).toBe(4566.09)
  })

  test("gives a head of household the single filer's steps, $6,180 off and one more exemption of $2,320", () => {
    // 55,761.14 - 6,180 - 11,480 = 38,101.14; 1,196 + 5.58% x 15,101.14
    expect(cents(person('KS', 'head', PROFIT_60K).incomeTax)).toBe(2038.64)
  })

  test('is 5.2% up to $23,000 of taxable income', () => {
    // 30,000 - 12,765 = 17,235
    expect(cents(state('KS', 'single', 30_000).incomeTax)).toBe(896.22)
    expect(cents(state('KS', 'single', 35_765).incomeTax)).toBe(1196)
    // 162,765 - 12,765 = 150,000: 1,196 + 5.58% x 127,000
    expect(cents(state('KS', 'single', 162_765).incomeTax)).toBe(8282.6)
  })

  test('is nothing up to the deduction and the exemption', () => {
    expect(state('KS', 'single', 12_765).incomeTax).toBe(0)
    expect(state('KS', 'joint', 26_560).incomeTax).toBe(0)
    expect(state('KS', 'single', 9_000).taxableIncome).toBe(0)
  })

  test('taxes tips in full', () => {
    expect(cents(person('KS', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(2311.78)
  })
})

describe('Nebraska, 2026', () => {
  test('takes off an $8,850 deduction, follows its four steps, then a $176 credit', () => {
    // 55,761.14 - 8,850 = 46,911.14; 1,514.58 + 4.55% x 7,011.14 = 1,833.59; less 176
    const r = person('NE', 'single', { ...PROFIT_60K, federalTax: 3_559.47 })

    expect(cents(r.taxableIncome)).toBe(46_911.14)
    expect(cents(r.incomeTax)).toBe(1657.59)
  })

  test('gives a couple $17,700 off and two credits', () => {
    // 111,522.27 - 17,700 = 93,822.27; 3,029.16 + 4.55% x 14,022.27 = 3,667.17; less 352
    expect(cents(person('NE', 'joint', { agi: 111_522.27, profit: 120_000, halfSe: 8_477.73, federalTax: 7_118.94 }).incomeTax)).toBe(3315.17)
  })

  test('gives a head of household $12,950 off, steps of their own and one credit', () => {
    // 55,761.14 - 12,950 = 42,811.14; 1,309.81 + 4.55% x 3,191.14 = 1,455.01; less 176
    expect(cents(person('NE', 'head', { ...PROFIT_60K, federalTax: 2_680.67 }).incomeTax)).toBe(1279.01)
  })

  test('is 2.46%, then 3.51%, then 4.55%', () => {
    // 12,000 - 8,850 = 3,150 at 2.46% is 77.49, less than the credit
    expect(person('NE', 'single', { agi: 12_000, wages: 12_000, federalTax: 0 }).incomeTax).toBe(0)
    // 20,000 - 8,850 = 11,150: 101.60 + 3.51% x 7,020 = 348.00; less 176
    expect(cents(person('NE', 'single', { agi: 20_000, wages: 20_000, federalTax: 390 }).incomeTax)).toBe(172)
    // 40,010 - 8,850 = 31,160: 825.71 + 4.55% x 6,400 = 1,116.91; less 176
    expect(cents(person('NE', 'single', { agi: 40_010, wages: 40_010, federalTax: 2_621.2 }).incomeTax)).toBe(940.91)
  })

  test('is never more than the federal income tax', () => {
    // 16,728.34 - 8,850 = 7,878.34: 101.60 + 3.51% x 3,748.34 = 233.17; less 176 = 57.17
    const barber = { agi: 16_728.34, profit: 18_000, halfSe: 1_271.66 }
    expect(cents(person('NE', 'single', { ...barber, federalTax: 60 }).incomeTax)).toBe(57.17)
    expect(cents(person('NE', 'single', { ...barber, federalTax: 50.27 }).incomeTax)).toBe(50.27)
    // Tips taken off the federal return can leave no federal income tax at all
    const tipped = person('NE', 'single', { agi: 27_880.57, profit: 30_000, halfSe: 2_119.43, tips: 12_000, tipsDeduction: 12_000, federalTax: 0 })
    expect(cents(tipped.taxableIncome)).toBe(19_030.57)
    expect(tipped.incomeTax).toBe(0)
  })

  test('otherwise taxes tips in full', () => {
    expect(cents(person('NE', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000, federalTax: 2_500 }).incomeTax)).toBe(1657.59)
  })
})

describe('New Mexico, 2026', () => {
  test('takes off the federal standard deduction, then follows its six steps', () => {
    // 55,761.14 - 16,100 = 39,661.14; 1,165.50 + 4.7% x 6,161.14
    const r = person('NM', 'single', { ...PROFIT_60K, standard: 16_100 })

    expect(cents(r.taxableIncome)).toBe(39_661.14)
    expect(cents(r.incomeTax)).toBe(1455.07)
  })

  test("has wider steps for a couple, and a head of household uses the couple's", () => {
    // 111,522.27 - 32,200 = 79,322.27; 1,739 + 4.7% x 29,322.27
    expect(cents(person('NM', 'joint', { agi: 111_522.27, profit: 120_000, halfSe: 8_477.73, standard: 32_200 }).incomeTax)).toBe(3117.15)
    // 55,761.14 - 24,150 = 31,611.14; 664 + 4.3% x 6,611.14
    expect(cents(person('NM', 'head', { ...PROFIT_60K, standard: 24_150 }).incomeTax)).toBe(948.28)
  })

  test('takes off $2,500 more at lower incomes, less as income rises', () => {
    // At 20,000 the whole 2,500: 20,000 - 16,100 - 2,500 = 1,400 at 1.5%
    expect(cents(person('NM', 'single', { agi: 20_000, wages: 20_000, standard: 16_100 }).incomeTax)).toBe(21)
    // At 30,000: 2,500 - 15% x 10,000 = 1,000; 12,900 taxable; 82.50 + 3.2% x 7,400
    expect(cents(person('NM', 'single', { agi: 30_000, wages: 30_000, standard: 16_100 }).incomeTax)).toBe(319.3)
    // At 36,000: 2,500 - 15% x 16,000 = 100; 19,800 taxable; 434.50 + 4.3% x 3,300
    expect(cents(person('NM', 'single', { agi: 36_000, wages: 36_000, standard: 16_100 }).incomeTax)).toBe(576.4)
    // Past 36,667 there is none: 40,000 - 16,100 = 23,900; 434.50 + 4.3% x 7,400
    expect(cents(person('NM', 'single', { agi: 40_000, wages: 40_000, standard: 16_100 }).incomeTax)).toBe(752.7)
  })

  test('gives a couple two of them, shrinking by 10% over $30,000 and gone past $55,000', () => {
    // Each 2,500 - 10% x 10,000 = 1,500; 40,000 - 32,200 - 3,000 = 4,800 at 1.5%
    expect(cents(person('NM', 'joint', { agi: 40_000, wages: 40_000, standard: 32_200 }).incomeTax)).toBe(72)
    // A head of household has one: 40,000 - 24,150 - 1,500 = 14,350; 120 + 3.2% x 6,350
    expect(cents(person('NM', 'head', { agi: 40_000, wages: 40_000, standard: 24_150 }).incomeTax)).toBe(323.2)
    // 60,000 - 32,200 = 27,800; 664 + 4.3% x 2,800
    expect(cents(person('NM', 'joint', { agi: 60_000, wages: 60_000, standard: 32_200 }).incomeTax)).toBe(784.4)
  })

  test('reaches 4.9% and 5.9% at higher incomes', () => {
    // 100,000 taxable: 2,716.50 + 4.9% x 33,500
    expect(cents(person('NM', 'single', { agi: 116_100, wages: 116_100, standard: 16_100 }).incomeTax)).toBe(4358)
    // 300,000 taxable: 9,748 + 5.9% x 90,000
    expect(cents(person('NM', 'single', { agi: 316_100, wages: 316_100, standard: 16_100 }).incomeTax)).toBe(15_058)
    // 400,000 taxable: 14,624 + 5.9% x 85,000
    expect(cents(person('NM', 'joint', { agi: 432_200, wages: 432_200, standard: 32_200 }).incomeTax)).toBe(19_639)
  })

  test('taxes tips in full, and is nothing up to the standard deduction', () => {
    expect(cents(person('NM', 'single', { ...PROFIT_60K, standard: 16_100, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(1455.07)
    expect(person('NM', 'single', { agi: 16_100, wages: 16_100, standard: 16_100 }).incomeTax).toBe(0)
  })
})

describe('Hawaii, 2026', () => {
  test('takes off an $8,000 deduction and a $1,144 exemption, then follows its twelve steps', () => {
    // 55,761.14 - 8,000 - 1,144 = 46,617.14; 1,675 + 7.2% x 10,617.14
    const r = person('HI', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(46_617.14)
    expect(cents(r.incomeTax)).toBe(2439.43)
  })

  test('gives a couple $16,000 and two exemptions, a head of household $12,000 and steps of their own', () => {
    // 111,522.27 - 16,000 - 2,288 = 93,234.27; 3,350 + 7.2% x 21,234.27
    expect(cents(person('HI', 'joint', { agi: 111_522.27, profit: 120_000, halfSe: 8_477.73 }).incomeTax)).toBe(4878.87)
    // 55,761.14 - 12,000 - 1,144 = 42,617.14; 1,289 + 6.8% x 6,617.14
    expect(cents(person('HI', 'head', PROFIT_60K).incomeTax)).toBe(1738.97)
  })

  test('takes off the tips the federal return took off', () => {
    // 46,617.14 - 12,000 = 34,617.14; 859 + 6.8% x 10,617.14
    expect(cents(person('HI', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(1580.97)
  })

  test('starts at 1.4% and reaches 11%', () => {
    // 15,000 - 9,144 = 5,856 at 1.4%
    expect(cents(state('HI', 'single', 15_000).incomeTax)).toBe(81.98)
    expect(state('HI', 'single', 9_144).incomeTax).toBe(0)
    // 400,000 taxable: 25,966 + 11% x 75,000
    expect(cents(state('HI', 'single', 409_144).incomeTax)).toBe(34_216)
    // 200,000 taxable: 5,078 + 7.6% x 104,000
    expect(cents(state('HI', 'joint', 218_288).incomeTax)).toBe(12_982)
  })

  test('names the general excise tax, which is on what the chair takes in', () => {
    expect(person('HI', 'single', PROFIT_60K).notInThisEstimate).toEqual(['hi-general-excise-tax'])
  })
})

describe('Delaware, 2026', () => {
  test('takes off a $3,250 deduction, follows its seven steps, then takes off a $110 credit', () => {
    // 55,761.14 - 3,250 = 52,511.14; 1,001 + 5.55% x 27,511.14 = 2,527.87; less 110
    const r = person('DE', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(52_511.14)
    expect(cents(r.incomeTax)).toBe(2417.87)
    expect(cents(person('DE', 'head', PROFIT_60K).incomeTax)).toBe(2417.87)
  })

  test('gives a couple $6,500 and two credits, on the same steps', () => {
    // 111,522.27 - 6,500 = 105,022.27; 2,943.50 + 6.6% x 45,022.27 = 5,914.97; less 220
    expect(cents(person('DE', 'joint', { agi: 111_522.27, profit: 120_000, halfSe: 8_477.73 }).incomeTax)).toBe(5694.97)
  })

  test('taxes nothing on the first $2,000, and the credit never pays out', () => {
    // 10,000 - 3,250 = 6,750; 66 + 3.9% x 1,750 = 134.25; less 110
    expect(cents(state('DE', 'single', 10_000).incomeTax)).toBe(24.25)
    // 8,000 - 3,250 = 4,750; 2.2% x 2,750 = 60.50, under the credit
    expect(state('DE', 'single', 8_000).incomeTax).toBe(0)
    expect(state('DE', 'single', 5_250).incomeTax).toBe(0)
  })

  test('works a couple who both earn as two returns on one form when that comes to less', () => {
    // 60,050 - 3,250 = 56,800; 1,001 + 5.55% x 31,800 = 2,765.90
    // 40,050 - 3,250 = 36,800; 1,001 + 5.55% x 11,800 = 1,655.90; less 110 each
    expect(cents(person('DE', 'joint', { agi: 100_100, wages: 100_100, spouseWages: 40_050 }).incomeTax)).toBe(4201.8)
  })

  test('keeps the joint way when one spouse earns too little to use their own credit', () => {
    // Together: 64,100 - 6,500 = 57,600; 1,001 + 5.55% x 32,600 = 2,810.30; less 220.
    // Apart the spouse with 4,000 owes nothing and their 110 is lost: 2,658.68.
    expect(cents(person('DE', 'joint', { agi: 64_100, wages: 64_100, spouseWages: 4_000 }).incomeTax)).toBe(2590.3)
  })

  test('taxes tips in full and names the Wilmington tax', () => {
    const r = person('DE', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 })

    expect(cents(r.incomeTax)).toBe(2417.87)
    expect(r.notInThisEstimate).toEqual(['de-wilmington-earned-income-tax'])
  })
})

describe('Maine, 2026', () => {
  test('takes off its own $15,700 deduction and a $5,300 exemption, then follows three steps', () => {
    // 55,761.14 - 15,700 - 5,300 = 34,761.14; 1,589 + 6.75% x 7,361.14
    const r = person('ME', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(34_761.14)
    expect(cents(r.incomeTax)).toBe(2085.88)
  })

  test('gives a couple $31,400 and two exemptions, a head of household $23,550 and one', () => {
    // 111,522.27 - 31,400 - 10,600 = 69,522.27; 3,181 + 6.75% x 14,672.27
    expect(cents(person('ME', 'joint', { agi: 111_522.27, profit: 120_000, halfSe: 8_477.73 }).incomeTax)).toBe(4171.38)
    // 55,761.14 - 23,550 - 5,300 = 26,911.14 at 5.8%
    expect(cents(person('ME', 'head', PROFIT_60K).incomeTax)).toBe(1560.85)
  })

  test('reaches 7.15%', () => {
    // 100,050 - 21,000 = 79,050; 4,117 + 7.15% x 14,200
    expect(cents(state('ME', 'single', 100_050).incomeTax)).toBe(5132.3)
  })

  test('shrinks the deduction over $102,250, by a share worked to four places', () => {
    // 30,000 over, of 75,000: 0.4000. 15,700 x 0.6 = 9,420; 132,250 - 9,420 - 5,300 = 117,530
    expect(cents(state('ME', 'single', 132_250).incomeTax)).toBe(7883.62)
    // 7,750 over: 0.1033, not 0.10333. 15,700 - 1,621.81 = 14,078.19; 90,621.81 taxable
    expect(cents(state('ME', 'single', 110_000).incomeTax)).toBe(5959.68)
    // Gone from 177,250: 200,050 - 5,300 = 194,750; 4,117 + 7.15% x 129,900
    expect(cents(state('ME', 'single', 200_050).incomeTax)).toBe(13_404.85)
    // A couple, 75,000 over 204,550, of 150,000: half of 31,400; 253,250 taxable
    expect(cents(state('ME', 'joint', 279_550).incomeTax)).toBe(17_067.25)
  })

  test('shrinks the exemption over $341,000', () => {
    // 62,500 over, of 125,000: half of 5,300; 403,500 - 2,650 = 400,850; 4,117 + 7.15% x 336,000
    expect(cents(state('ME', 'single', 403_500).incomeTax)).toBe(28_141)
  })

  test('adds 2% on taxable income over $1,000,000', () => {
    // 4,117 + 7.15% x 1,035,200 = 78,133.80; 2% x 100,050 = 2,001
    expect(cents(state('ME', 'single', 1_100_050).incomeTax)).toBe(80_134.8)
  })

  test('taxes tips in full', () => {
    expect(cents(person('ME', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(2085.88)
  })
})

describe('Rhode Island, 2026', () => {
  test('takes off an $11,200 deduction and a $5,250 exemption, then is 3.75%', () => {
    // 55,761.14 - 11,200 - 5,250 = 39,311.14
    const r = person('RI', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(39_311.14)
    expect(cents(r.incomeTax)).toBe(1474.17)
  })

  test('gives a couple $22,400 and two exemptions, a head of household $16,800, on the same steps', () => {
    // 111,522.27 - 22,400 - 10,500 = 78,622.27
    expect(cents(person('RI', 'joint', { agi: 111_522.27, profit: 120_000, halfSe: 8_477.73 }).incomeTax)).toBe(2948.34)
    // 55,761.14 - 16,800 - 5,250 = 33,711.14
    expect(cents(person('RI', 'head', PROFIT_60K).incomeTax)).toBe(1264.17)
  })

  test('reaches 4.75% and 5.99%', () => {
    // 100,050 taxable: 3,076.88 + 4.75% x 18,000
    expect(cents(state('RI', 'single', 116_500).incomeTax)).toBe(3931.88)
    // 233,550 taxable: 8,035.88 + 5.99% x 47,100
    expect(cents(state('RI', 'single', 250_000).incomeTax)).toBe(10_857.17)
  })

  test('takes a fifth of the deduction and exemption away for each $7,450, or part of it, over $261,000', () => {
    // 1,000 over: one step, 0.8 of 16,450 is 13,160; 248,840 taxable
    expect(cents(state('RI', 'single', 262_000).incomeTax)).toBe(11_773.04)
    // Exactly 7,450 over is still one step: 255,290 taxable
    expect(cents(state('RI', 'single', 268_450).incomeTax)).toBe(12_159.4)
    // 9,000 over: two steps, 0.6 of 16,450 is 9,870; 260,130 taxable
    expect(cents(state('RI', 'single', 270_000).incomeTax)).toBe(12_449.31)
    // A couple, two steps: 0.6 of 32,900 is 19,740; 250,260 taxable
    expect(cents(state('RI', 'joint', 270_000).incomeTax)).toBe(11_858.1)
    // 29,800 over is the fourth step, 0.2: 287,510 taxable
    expect(cents(state('RI', 'single', 290_800).incomeTax)).toBe(14_089.37)
    // Past that nothing is left: 8,035.88 + 5.99% x 113,600
    expect(cents(state('RI', 'single', 300_050).incomeTax)).toBe(14_840.52)
  })

  test('taxes tips in full, and is nothing up to the deduction and exemption', () => {
    expect(cents(person('RI', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(1474.17)
    expect(state('RI', 'single', 16_450).incomeTax).toBe(0)
  })
})

describe('Vermont, 2026', () => {
  test('takes off a $7,850 deduction and a $5,400 exemption, and adds the Child Care Contribution', () => {
    // 55,761.14 - 7,850 - 5,400 = 42,511.14 at 3.35%: 1,424.12
    // 0.11% of the 55,410 on Schedule SE line 6 (92.35% of 60,000): 60.95
    const r = person('VT', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(42_511.14)
    expect(cents(r.incomeTax)).toBe(1485.07)
  })

  test('gives a couple $15,700 and two exemptions, a head of household $11,800, with steps of their own', () => {
    // 111,522.27 - 15,700 - 10,800 = 85,022.27; 2,837 + 6.6% x 322.27 = 2,858.27; and 121.90
    expect(cents(person('VT', 'joint', { agi: 111_522.27, profit: 120_000, halfSe: 8_477.73 }).incomeTax)).toBe(2980.17)
    // 55,761.14 - 11,800 - 5,400 = 38,561.14 at 3.35%: 1,291.80; and 60.95
    expect(cents(person('VT', 'head', PROFIT_60K).incomeTax)).toBe(1352.75)
  })

  test('asks no contribution on wages, which pay theirs through the employer', () => {
    // 40,050 - 13,250 = 26,800 at 3.35%
    expect(cents(person('VT', 'single', { agi: 40_050, wages: 40_050 }).incomeTax)).toBe(897.8)
  })

  test('reaches 6.6%, 7.6% and 8.75%', () => {
    // 86,750 taxable: 1,700 + 6.6% x 36,000
    expect(cents(state('VT', 'single', 100_000).incomeTax)).toBe(4076)
    // 186,750 taxable: 6,459 + 7.6% x 63,900
    expect(cents(state('VT', 'single', 200_000).incomeTax)).toBe(11_315.4)
    // 386,800 taxable: 16,601 + 8.75% x 130,500
    expect(cents(state('VT', 'single', 400_050).incomeTax)).toBe(28_019.75)
    // A couple, 373,550 taxable: 18,916 + 8.75% x 61,500
    expect(cents(state('VT', 'joint', 400_050).incomeTax)).toBe(24_297.25)
  })

  test('taxes tips in full', () => {
    expect(cents(person('VT', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(1485.07)
  })
})

describe('West Virginia, 2026', () => {
  test('takes off a $2,000 exemption and no deduction, then follows five steps', () => {
    // 55,761.14 - 2,000 = 53,761.14; 1,106.50 + 4.22% x 13,761.14
    const r = person('WV', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(53_761.14)
    expect(cents(r.incomeTax)).toBe(1687.22)
    expect(cents(person('WV', 'head', PROFIT_60K).incomeTax)).toBe(1687.22)
  })

  test('gives a couple two exemptions on the same steps', () => {
    // 111,522.27 - 4,000 = 107,522.27; 1,950.50 + 4.58% x 47,522.27
    expect(cents(person('WV', 'joint', { agi: 111_522.27, profit: 120_000, halfSe: 8_477.73 }).incomeTax)).toBe(4127.02)
    // 100,000 taxable: 1,950.50 + 4.58% x 40,000
    expect(cents(state('WV', 'joint', 104_000).incomeTax)).toBe(3782.5)
  })

  test('starts at 2.11%', () => {
    // 8,100 at 2.11%
    expect(cents(state('WV', 'single', 10_100).incomeTax)).toBe(170.91)
    // 20,000 taxable: 211 + 2.81% x 10,000
    expect(cents(state('WV', 'single', 22_000).incomeTax)).toBe(492)
    // 30,000 taxable: 632.50 + 3.16% x 5,000
    expect(cents(state('WV', 'single', 32_000).incomeTax)).toBe(790.5)
  })

  test('taxes nothing when income is $10,000 or less, all of it earned', () => {
    expect(state('WV', 'single', 10_000).incomeTax).toBe(0)
    expect(state('WV', 'joint', 9_000).incomeTax).toBe(0)
  })

  test('taxes tips in full and names the city service fees', () => {
    const r = person('WV', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 })

    expect(cents(r.incomeTax)).toBe(1687.22)
    expect(r.notInThisEstimate).toEqual(['wv-city-service-fee'])
  })
})

describe('Mississippi, 2026', () => {
  test('takes off a $2,300 deduction and a $6,000 exemption, then is 4% of what is over $10,000', () => {
    // 55,761.14 - 2,300 - 6,000 = 47,461.14; 4% x 37,461.14
    const r = person('MS', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(47_461.14)
    expect(cents(r.incomeTax)).toBe(1498.45)
  })

  test('gives a couple $4,600 and $12,000, a head of family $3,400 and $8,000', () => {
    // 111,522.27 - 4,600 - 12,000 = 94,922.27; 4% x 84,922.27
    expect(cents(person('MS', 'joint', { agi: 111_522.27, profit: 120_000, halfSe: 8_477.73 }).incomeTax)).toBe(3396.89)
    // 55,761.14 - 3,400 - 8,000 = 44,361.14; 4% x 34,361.14
    expect(cents(person('MS', 'head', PROFIT_60K).incomeTax)).toBe(1374.45)
  })

  test('taxes nothing on the first $10,000 of taxable income', () => {
    expect(state('MS', 'single', 18_300).incomeTax).toBe(0)
    // 10,100 of taxable income
    expect(cents(state('MS', 'single', 18_400).incomeTax)).toBe(4)
    expect(state('MS', 'joint', 26_600).incomeTax).toBe(0)
    expect(cents(state('MS', 'joint', 27_600).incomeTax)).toBe(40)
  })

  describe('when both spouses have income (a combined return)', () => {
    test('leaves the first $10,000 of each untaxed', () => {
      // 55,761.14 and 40,000, less 16,600 between them and 10,000 each: 4% x 59,161.14
      const r = person('MS', 'joint', { agi: 95_761.14, profit: 60_000, halfSe: 4_238.86, wages: 40_000, spouseWages: 40_000 })

      expect(cents(r.taxableIncome)).toBe(79_161.14)
      expect(cents(r.incomeTax)).toBe(2366.45)
    })

    test('puts the deduction and the exemption where they do the most', () => {
      // The spouse's 6,000 sits inside their own untaxed 10,000, so all 16,600
      // goes to the other: 55,761.14 - 16,600 - 10,000 = 29,161.14
      expect(cents(person('MS', 'joint', { agi: 61_761.14, profit: 60_000, halfSe: 4_238.86, wages: 6_000, spouseWages: 6_000 }).incomeTax)).toBe(1166.45)
      // The same the other way round: 8,000 of wages here, 60,000 of the spouse's
      expect(cents(person('MS', 'joint', { agi: 68_000, wages: 68_000, spouseWages: 60_000 }).incomeTax)).toBe(1336)
    })

    test('is one column when only one spouse has income, or when one has a loss', () => {
      // 50,000 - 16,600 - 10,000 = 23,400
      expect(cents(person('MS', 'joint', { agi: 50_000, wages: 50_000, spouseWages: 50_000 }).incomeTax)).toBe(936)
      // A loss of 5,000 against 50,000 of the spouse's wages: 45,000 - 16,600 - 10,000 = 18,400
      expect(cents(person('MS', 'joint', { agi: 45_000, profit: -5_000, wages: 50_000, spouseWages: 50_000 }).incomeTax)).toBe(736)
    })
  })

  test('taxes tips in full and names no local tax', () => {
    const r = person('MS', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 })

    expect(cents(r.incomeTax)).toBe(1498.45)
    expect(r.notInThisEstimate).toEqual([])
  })
})

describe('Montana, 2026', () => {
  test('is 4.7% of federal adjusted gross income less the federal standard deduction', () => {
    // 55,761.14 - 16,100 = 39,661.14
    const r = person('MT', 'single', { ...PROFIT_60K, standard: 16_100, businessDeduction: 7_932.23, taxable: 31_728.91 })

    expect(cents(r.taxableIncome)).toBe(39_661.14)
    expect(cents(r.incomeTax)).toBe(1864.07)
  })

  test('uses the federal deduction of a couple and of a head of household', () => {
    // 111,522.27 - 32,200 = 79,322.27
    expect(cents(person('MT', 'joint', { agi: 111_522.27, profit: 120_000, halfSe: 8_477.73, standard: 32_200 }).incomeTax)).toBe(3728.15)
    // 55,761.14 - 24,150 = 31,611.14
    expect(cents(person('MT', 'head', { ...PROFIT_60K, standard: 24_150 }).incomeTax)).toBe(1485.72)
  })

  test('is 5.65% on what is over $47,500, $95,000 for a couple, $71,250 for a head of household', () => {
    // 100,000 taxable: 2,232.50 + 5.65% x 52,500
    expect(cents(person('MT', 'single', { agi: 116_100, wages: 116_100, standard: 16_100 }).incomeTax)).toBe(5198.75)
    // 200,000 taxable: 4,465 + 5.65% x 105,000
    expect(cents(person('MT', 'joint', { agi: 232_200, wages: 232_200, standard: 32_200 }).incomeTax)).toBe(10_397.5)
    // 91,250 taxable: 3,348.75 + 5.65% x 20,000
    expect(cents(person('MT', 'head', { agi: 115_400, wages: 115_400, standard: 24_150 }).incomeTax)).toBe(4478.75)
  })

  test('takes off the tips the federal return took off', () => {
    // 39,661.14 - 12,000 = 27,661.14
    expect(cents(person('MT', 'single', { ...PROFIT_60K, standard: 16_100, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(1300.07)
  })

  test('is nothing up to the federal standard deduction', () => {
    expect(person('MT', 'single', { agi: 16_100, wages: 16_100, standard: 16_100 }).incomeTax).toBe(0)
  })
})

describe('North Dakota, 2026', () => {
  test('taxes nothing on the first $49,575 of federal taxable income', () => {
    const r = person('ND', 'single', { ...PROFIT_60K, standard: 16_100, businessDeduction: 7_932.23, taxable: 31_728.91 })

    expect(cents(r.taxableIncome)).toBe(31_728.91)
    expect(r.incomeTax).toBe(0)
    expect(person('ND', 'single', { agi: 65_675, wages: 65_675, taxable: 49_575 }).incomeTax).toBe(0)
  })

  test('is 1.95% of what is over that line, which is higher for a couple and a head of household', () => {
    // 1.95% x 50,425
    expect(cents(person('ND', 'single', { agi: 116_100, wages: 116_100, taxable: 100_000 }).incomeTax)).toBe(983.29)
    // 1.95% x 17,200
    expect(cents(person('ND', 'joint', { agi: 132_200, wages: 132_200, taxable: 100_000 }).incomeTax)).toBe(335.4)
    // 1.95% x 33,600
    expect(cents(person('ND', 'head', { agi: 124_150, wages: 124_150, taxable: 100_000 }).incomeTax)).toBe(655.2)
  })

  test('is 2.5% at the top', () => {
    // 3,916.09 + 2.5% x 49,600
    expect(cents(person('ND', 'single', { agi: 316_100, wages: 316_100, taxable: 300_000 }).incomeTax)).toBe(5156.09)
    // 4,329.98 + 2.5% x 95,150
    expect(cents(person('ND', 'joint', { agi: 432_200, wages: 432_200, taxable: 400_000 }).incomeTax)).toBe(6708.73)
    // 4,118.40 + 2.5% x 22,400
    expect(cents(person('ND', 'head', { agi: 324_150, wages: 324_150, taxable: 300_000 }).incomeTax)).toBe(4678.4)
  })
})

describe('Oklahoma, 2026', () => {
  test('takes off a $6,350 deduction and a $1,000 exemption, then nothing, 2.5%, 3.5% and 4.5%', () => {
    // 55,761.14 - 7,350 = 48,411.14; 109.25 + 4.5% x 41,211.14
    const r = person('OK', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(48_411.14)
    expect(cents(r.incomeTax)).toBe(1963.75)
  })

  test('doubles every step for a couple, with $12,700 and two exemptions', () => {
    // 111,522.27 - 14,700 = 96,822.27; 218.50 + 4.5% x 82,422.27
    expect(cents(person('OK', 'joint', { agi: 111_522.27, profit: 120_000, halfSe: 8_477.73 }).incomeTax)).toBe(3927.5)
  })

  test("gives a head of household the couple's steps with $9,350 and one exemption", () => {
    // 55,761.14 - 10,350 = 45,411.14; 218.50 + 4.5% x 31,011.14
    expect(cents(person('OK', 'head', PROFIT_60K).incomeTax)).toBe(1614)
  })

  test('charges nothing on the first $3,750 of taxable income, $7,500 for a couple', () => {
    expect(person('OK', 'single', { agi: 11_100 }).incomeTax).toBe(0)
    expect(person('OK', 'joint', { agi: 22_200 }).incomeTax).toBe(0)
  })

  test('works the lower steps', () => {
    // Taxable 4,000: 2.5% of 250
    expect(cents(person('OK', 'single', { agi: 11_350 }).incomeTax)).toBe(6.25)
    // Taxable 6,000: 28.75 + 3.5% of 1,100
    expect(cents(person('OK', 'single', { agi: 13_350 }).incomeTax)).toBe(67.25)
    // A couple, taxable 9,000: 2.5% of 1,500
    expect(cents(person('OK', 'joint', { agi: 23_700 }).incomeTax)).toBe(37.5)
  })

  test('taxes tips in full', () => {
    expect(cents(person('OK', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(1963.75)
  })
})

describe('Connecticut, 2026', () => {
  test('works the schedule and takes a tenth off as the personal credit', () => {
    // No exemption above 44,000. 2,000 + 5.5% x 5,761.14 = 2,316.86, less 10%
    const r = person('CT', 'single', PROFIT_60K)

    expect(cents(r.taxableIncome)).toBe(55_761.14)
    expect(cents(r.incomeTax)).toBe(2085.18)
  })

  test('adds back part of the 2% rate as income rises', () => {
    // A couple at 111,522.27: 4,000 + 5.5% x 11,522.27 = 4,633.72, plus the third step of 50
    expect(cents(person('CT', 'joint', { agi: 111_522.27, profit: 120_000, halfSe: 8_477.73 }).incomeTax)).toBe(4783.72)
    // Single: nothing at 56,500, the first 25 just above it. 2,357.50 less 10%; 2,382.50 less 10%
    expect(cents(person('CT', 'single', { agi: 56_500 }).incomeTax)).toBe(2121.75)
    expect(cents(person('CT', 'single', { agi: 56_500.01 }).incomeTax)).toBe(2144.25)
  })

  test('shrinks the exemption by $1,000 for each $1,000 of income, or part of it, over the line', () => {
    // Head of household at 55,761.14: 18 steps over 38,000 leave 1,000 of 19,000.
    // 320 + 4.5% x 38,761.14 = 2,064.25, less 10%
    const head = person('CT', 'head', PROFIT_60K)
    expect(cents(head.taxableIncome)).toBe(54_761.14)
    expect(cents(head.incomeTax)).toBe(1857.83)
    // Single at 30,001: 14,000 left. 200 + 4.5% x 6,001 = 470.05, less 15%
    expect(cents(person('CT', 'single', { agi: 30_001 }).incomeTax)).toBe(399.54)
    // Single at 31,000: still 14,000. 200 + 4.5% x 7,000 = 515, less 15%
    expect(cents(person('CT', 'single', { agi: 31_000 }).incomeTax)).toBe(437.75)
  })

  test('charges nothing up to $15,000 of income, and little just above it', () => {
    expect(person('CT', 'single', { agi: 15_000 }).incomeTax).toBe(0)
    expect(person('CT', 'joint', { agi: 24_000 }).incomeTax).toBe(0)
    expect(person('CT', 'head', { agi: 19_000 }).incomeTax).toBe(0)
    // Single at 20,000: 2% of 5,000 is 100, less 60%
    expect(cents(person('CT', 'single', { agi: 20_000 }).incomeTax)).toBe(40)
  })

  test('takes back the lower rates from higher incomes', () => {
    // Single at 150,000: 4,750 + 6% x 50,000 = 7,750; add-back 250; nine steps of 25 over 105,000
    expect(cents(person('CT', 'single', { agi: 150_000 }).incomeTax)).toBe(8225)
    // Single at 600,000: 31,250 + 6.99% x 100,000 = 38,240; 250; 250 + 2,700 + 450
    expect(cents(person('CT', 'single', { agi: 600_000 }).incomeTax)).toBe(41_890)
    // A couple at 250,000: 9,500 + 6% x 50,000 = 12,500; 500; four steps of 50 over 210,000
    expect(cents(person('CT', 'joint', { agi: 250_000 }).incomeTax)).toBe(13_200)
  })

  test('taxes tips in full', () => {
    expect(cents(person('CT', 'single', { ...PROFIT_60K, tips: 12_000, tipsDeduction: 12_000 }).incomeTax)).toBe(2085.18)
  })
})

describe('local income taxes', () => {
  test('are named where a city, school district or municipality charges one, and never worked out', () => {
    expect(person('MI', 'single', PROFIT_60K).notInThisEstimate).toEqual(['mi-city-income-tax'])
    expect(person('OH', 'single', PROFIT_60K).notInThisEstimate).toEqual(['oh-city-income-tax', 'oh-school-district-income-tax'])
    expect(person('PA', 'single', PROFIT_60K).notInThisEstimate).toEqual(['pa-local-income-tax'])
    expect(person('NY', 'single', PROFIT_60K).notInThisEstimate).toEqual([
      'ny-new-york-city-income-tax',
      'ny-yonkers-income-tax-surcharge',
      'ny-commuter-district-tax',
      'ny-new-york-city-business-tax',
    ])
    expect(person('IN', 'single', PROFIT_60K).notInThisEstimate).toEqual(['in-county-income-tax'])
    expect(person('MO', 'single', PROFIT_60K).notInThisEstimate).toEqual(['mo-city-earnings-tax'])
    expect(person('KY', 'single', PROFIT_60K).notInThisEstimate).toEqual(['ky-local-occupational-tax'])
    expect(person('IA', 'single', PROFIT_60K).notInThisEstimate).toEqual(['ia-school-district-surtax', 'ia-emergency-medical-services-surtax'])
    for (const code of ['CA', 'CT', 'GA', 'LA', 'MA', 'MN', 'NJ', 'OK', 'SC', 'VA', 'WI'] as const) {
      expect(person(code, 'single', PROFIT_60K).notInThisEstimate, code).toEqual([])
    }
  })
})

describe('the nine states with no tax on earned income', () => {
  const NONE: StateCode[] = ['AK', 'FL', 'NV', 'NH', 'SD', 'TN', 'TX', 'WA', 'WY']

  test('charge no state income tax at any income', () => {
    for (const code of NONE) {
      expect(state(code, 'single', AGI_60K).incomeTax, code).toBe(0)
      expect(state(code, 'joint', 400_000).incomeTax, code).toBe(0)
    }
  })

  test('are not all "federal only": three tax a business in another way, and the estimate says so', () => {
    expect(state('WA', 'single', AGI_60K).notInThisEstimate).toEqual(['wa-business-and-occupation-tax'])
    expect(state('TN', 'single', AGI_60K).notInThisEstimate).toEqual(['tn-business-tax'])
    expect(state('NH', 'single', AGI_60K).notInThisEstimate).toEqual(['nh-business-profits-tax'])
    for (const code of ['AK', 'FL', 'NV', 'SD', 'TX', 'WY'] as const) {
      expect(state(code, 'single', AGI_60K).notInThisEstimate, code).toEqual([])
    }
  })
})

describe('every covered state', () => {
  test('owes nothing on a loss', () => {
    for (const code of COVERED_STATES) {
      const r = state(code, 'single', -5_000)

      expect(r.taxableIncome, code).toBe(0)
      expect(r.incomeTax, code).toBe(0)
    }
  })

  test('refuses an amount that is not a number', () => {
    for (const code of COVERED_STATES) {
      expect(() => state(code, 'single', Number.NaN), code).toThrow(RangeError)
      expect(() => state(code, 'single', AGI_60K, Number.POSITIVE_INFINITY), code).toThrow(RangeError)
    }
  })

  test('refuses a profit, wages, tips or self-employment tax figure that is not a number', () => {
    for (const code of COVERED_STATES) {
      const BAD = [{ profit: Number.NaN }, { wages: Number.NaN }, { tips: Number.NaN }, { halfSe: Number.NaN }, { spouseWages: Number.NaN }, { federalTax: Number.NaN }]
      for (const bad of BAD) {
        expect(() => person(code, 'single', { ...PROFIT_60K, ...bad }), code).toThrow(RangeError)
      }
    }
  })
})

describe('the figures a state works from', () => {
  const tax = (code: StateCode, input: Parameters<typeof estimateFederal>[0]) =>
    estimateState(stateInputFrom(code, input, estimateFederal(input))).incomeTax

  test('come straight from the federal input and estimate for the same person', () => {
    const barber = { year: 2026, filingStatus: 'single', netProfit: 60_000, reportedTips: 12_000 } as const

    expect(cents(tax('AZ', barber))).toBe(691.53)
    expect(cents(tax('MI', barber))).toBe(1789.25)
    expect(cents(tax('GA', barber))).toBe(1946.66)
    expect(cents(tax('PA', barber))).toBe(1842)
  })

  test('carry the federal income tax, which Missouri takes part of off', () => {
    // Federal income tax on 60,000 of profit, single: 3,559.47
    expect(cents(tax('MO', { year: 2026, filingStatus: 'single', netProfit: 60_000 }))).toBe(1077.76)
  })

  test('keep a spouse\'s wages apart, for the states that tax each spouse\'s share', () => {
    // Virginia's printed example: 53,430 of one spouse's wages, 12,930 of the other's
    const couple = { year: 2026, filingStatus: 'joint', netProfit: 0, ownWages: 53_430, spouseWages: 12_930 } as const

    expect(cents(tax('VA', couple))).toBe(2225)
  })

  test('count both spouses\' wages on a joint return', () => {
    // Pennsylvania: (60,000 + 15,000 + 20,000) x 3.07%
    const couple = { year: 2026, filingStatus: 'joint', netProfit: 60_000, ownWages: 15_000, spouseWages: 20_000 } as const

    expect(cents(tax('PA', couple))).toBe(2916.5)
  })

  test('leave a spouse\'s wages out of a return that is not joint, as the federal estimate does', () => {
    const alone = { year: 2026, filingStatus: 'single', netProfit: 60_000, spouseWages: 20_000 } as const

    expect(cents(tax('PA', alone))).toBe(1842)
  })
})

describe('a state whose rules are not checked yet', () => {
  test('is refused, not guessed at', () => {
    // Oregon: two of its 2026 documents disagree, and its return is not posted.
    expect(() => state('OR' as StateCode, 'single', AGI_60K)).toThrow(RangeError)
    expect(COVERED_STATES).not.toContain('OR')
  })

  test('is not in the list of covered states until it has been', () => {
    expect([...COVERED_STATES].sort()).toEqual(
      ['AK', 'AZ', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA', 'HI', 'IA', 'IL', 'IN', 'KS', 'KY', 'LA', 'MA', 'ME', 'MI', 'MN', 'MO', 'MS', 'MT', 'NC', 'ND', 'NE', 'NH', 'NJ', 'NM', 'NV', 'NY', 'OH', 'OK', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'VA', 'VT', 'WA', 'WI', 'WV', 'WY'],
    )
  })
})
