import { describe, expect, test } from 'vitest'
import { QUESTIONS as EN } from './questions/tx.en'
import { QUESTIONS as ES } from './questions/tx.es'

// The two question files are one set in two languages. A round is drawn by
// id and can be read in either language, so they have to line up.

describe('the Texas questions', () => {
  test('are 85 in each language: 40 on licensing and regulation, 45 on infection control', () => {
    for (const set of [EN, ES]) {
      expect(set).toHaveLength(85)
      expect(set.filter((q) => q.t === 'lr')).toHaveLength(40)
      expect(set.filter((q) => q.t === 'ic')).toHaveLength(45)
      expect(new Set(set.map((q) => q.id)).size).toBe(85)
    }
  })

  test('are the same questions, with the same answer, in both languages', () => {
    expect(ES.map((q) => q.id)).toEqual(EN.map((q) => q.id))
    expect(ES.map((q) => q.t)).toEqual(EN.map((q) => q.t))
    expect(ES.map((q) => q.answer)).toEqual(EN.map((q) => q.answer))
    expect(ES.map((q) => q.cite)).toEqual(EN.map((q) => q.cite))
  })

  test('each have four different choices, one of them the answer, and a reason', () => {
    for (const q of [...EN, ...ES]) {
      expect(q.choices).toHaveLength(4)
      expect(new Set(q.choices).size).toBe(4)
      expect([0, 1, 2, 3]).toContain(q.answer)
      expect(q.stem.length).toBeGreaterThan(20)
      expect(q.why.length).toBeGreaterThan(20)
    }
  })

  test('each name the section of the law and give its words', () => {
    for (const q of [...EN, ...ES]) {
      expect(q.cite).toMatch(/^(Occ\. Code 1603\.|16 TAC 83\.)\d/)
      expect(q.quote.length).toBeGreaterThan(15)
    }
  })

  test('in Spanish carry the official English words next to our translation', () => {
    const english = Object.fromEntries(EN.map((q) => [q.id, q.quote]))

    for (const q of ES) expect(q.quoteEn).toBe(english[q.id])
    for (const q of EN) expect(q.quoteEn).toBeUndefined()
  })

  test('have no choice that only makes sense in one position', () => {
    // Choices are shown in a mixed order (see round.ts).
    const positional = /\b(all of the above|none of the above|both a and b|a and b|todas las anteriores|ninguna de las anteriores)\b/i

    for (const q of [...EN, ...ES]) for (const choice of q.choices) expect(choice).not.toMatch(positional)
  })
})
