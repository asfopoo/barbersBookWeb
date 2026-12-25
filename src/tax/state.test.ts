import { describe, expect, test } from 'vitest'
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
    reportedTips: tips,
    halfOfSelfEmploymentTax: 0,
  })

// For the states that look behind federal adjusted gross income.
type Person = { agi: number; profit?: number; wages?: number; halfSe?: number; tips?: number; tipsDeduction?: number }
const person = (code: StateCode, filingStatus: 'single' | 'joint' | 'head', p: Person) =>
  estimateState({
    year: 2026,
    state: code,
    filingStatus,
    federalAdjustedGrossIncome: p.agi,
    federalTipsDeduction: p.tipsDeduction ?? 0,
    netProfit: p.profit ?? 0,
    wages: p.wages ?? 0,
    reportedTips: p.tips ?? 0,
    halfOfSelfEmploymentTax: p.halfSe ?? 0,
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
    expect(person('GA', 'single', PROFIT_60K).notInThisEstimate).toEqual([])
    expect(person('CA', 'single', PROFIT_60K).notInThisEstimate).toEqual([])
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
      for (const bad of [{ profit: Number.NaN }, { wages: Number.NaN }, { tips: Number.NaN }, { halfSe: Number.NaN }]) {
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
    // Colorado: its 2026 return and tax table are not published yet.
    expect(() => state('CO' as StateCode, 'single', AGI_60K)).toThrow(RangeError)
    expect(COVERED_STATES).not.toContain('CO')
  })

  test('is not in the list of covered states until it has been', () => {
    expect([...COVERED_STATES].sort()).toEqual(
      ['AK', 'AZ', 'CA', 'FL', 'GA', 'IL', 'MI', 'NC', 'NH', 'NV', 'NY', 'OH', 'PA', 'SD', 'TN', 'TX', 'WA', 'WY'],
    )
  })
})
