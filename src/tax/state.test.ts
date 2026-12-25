import { describe, expect, test } from 'vitest'
import { estimateFederal } from './federal'
import { COVERED_STATES, estimateState, type StateCode } from './state'

// Each expected figure was worked by hand from the state's own 2026 documents,
// not by this code:
//   Illinois        2026 Form IL-1040-ES (R-09/26), Booklet IL-700-T (R-12/25)
//   North Carolina  N.C. Gen. Stat. 105-153.5 and 105-153.7
//   Arizona         2026 Form 140 and its instructions
// Sources and quotes: big-bets-research/job1-tax/state-facts.
const cents = (n: number) => Math.round(n * 100) / 100

// A single barber with $60,000 of profit: federal adjusted gross income is
// 60,000 less half of self-employment tax (4,238.86).
const AGI_60K = 55_761.14

const state = (code: StateCode, filingStatus: 'single' | 'joint' | 'head', agi: number, tips = 0) =>
  estimateState({ year: 2026, state: code, filingStatus, federalAdjustedGrossIncome: agi, federalTipsDeduction: tips })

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

  test('takes its two federal figures straight from the federal estimate', () => {
    const federal = estimateFederal({ year: 2026, filingStatus: 'single', netProfit: 60_000, reportedTips: 12_000 })
    const r = estimateState({
      year: 2026,
      state: 'AZ',
      filingStatus: 'single',
      federalAdjustedGrossIncome: federal.adjustedGrossIncome,
      federalTipsDeduction: federal.tipsDeduction,
    })

    expect(cents(r.incomeTax)).toBe(691.53)
  })
})

describe('a state whose rules are not checked yet', () => {
  test('is refused, not guessed at', () => {
    expect(() => state('CA' as StateCode, 'single', AGI_60K)).toThrow(RangeError)
    expect(COVERED_STATES).not.toContain('CA')
  })

  test('is not in the list of covered states until it has been', () => {
    expect([...COVERED_STATES].sort()).toEqual(['AK', 'AZ', 'FL', 'IL', 'NC', 'NH', 'NV', 'SD', 'TN', 'TX', 'WA', 'WY'])
  })
})
