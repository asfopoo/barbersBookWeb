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

describe('local income taxes', () => {
  test('are named where a city, school district or municipality charges one, and never worked out', () => {
    expect(person('MI', 'single', PROFIT_60K).notInThisEstimate).toEqual(['mi-city-income-tax'])
    expect(person('OH', 'single', PROFIT_60K).notInThisEstimate).toEqual(['oh-city-income-tax', 'oh-school-district-income-tax'])
    expect(person('PA', 'single', PROFIT_60K).notInThisEstimate).toEqual(['pa-local-income-tax'])
    expect(person('GA', 'single', PROFIT_60K).notInThisEstimate).toEqual([])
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
    expect(() => state('CA' as StateCode, 'single', AGI_60K)).toThrow(RangeError)
    expect(COVERED_STATES).not.toContain('CA')
  })

  test('is not in the list of covered states until it has been', () => {
    expect([...COVERED_STATES].sort()).toEqual(
      ['AK', 'AZ', 'FL', 'GA', 'IL', 'MI', 'NC', 'NH', 'NV', 'OH', 'PA', 'SD', 'TN', 'TX', 'WA', 'WY'],
    )
  })
})
