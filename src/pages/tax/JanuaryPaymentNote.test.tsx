import { describe, expect, test } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import JanuaryPaymentNote from './JanuaryPaymentNote'
import { januaryPaymentIsOpen } from './januaryPayment'
import { STATE_PAGES, type TaxLang } from '../../tax/pages'
import type { StateCode } from '../../tax/state'
import { stateEstimatedPayments } from '../../tax/statePayments'

// The note above the 2027 payment plan: the last estimated payment for 2026
// is still to come, on January 15, 2027.

const at = (when: string) => Date.parse(when)

describe('the January payment counts as open', () => {
  test('through February 1, 2027 in US Eastern time', () => {
    expect(januaryPaymentIsOpen(at('2026-12-30T12:00:00-05:00'))).toBe(true)
    expect(januaryPaymentIsOpen(at('2027-01-15T09:00:00-05:00'))).toBe(true)
    expect(januaryPaymentIsOpen(at('2027-02-01T23:59:59-05:00'))).toBe(true)
  })

  test('no longer from February 2, 2027', () => {
    expect(januaryPaymentIsOpen(at('2027-02-02T00:00:00-05:00'))).toBe(false)
    expect(januaryPaymentIsOpen(at('2027-06-01T12:00:00-04:00'))).toBe(false)
  })

  test('by Eastern time, wherever the reader is', () => {
    // 9:30 PM on February 1 in California is half past midnight in the East.
    expect(januaryPaymentIsOpen(at('2027-02-01T21:30:00-08:00'))).toBe(false)
    // 3:00 AM on February 2 in London is still 10:00 PM on February 1 there.
    expect(januaryPaymentIsOpen(at('2027-02-02T03:00:00+00:00'))).toBe(true)
  })
})

const note = (code: StateCode, lang: TaxLang = 'en') =>
  renderToStaticMarkup(<JanuaryPaymentNote code={code} lang={lang} />)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()

const FEDERAL = {
  en: 'Still open for 2026: the last federal estimated payment is due January 15, 2027. You can skip it if you file your 2026 return by February 1, 2027 and pay everything you owe with it.',
  es: 'Todavía abierto para 2026: el último pago federal estimado vence el 15 de enero de 2027. Puedes omitirlo si presentas tu declaración de 2026 a más tardar el 1 de febrero de 2027 y pagas con ella todo lo que debes.',
}

describe('the note about the January payment', () => {
  test('gives the federal date and the way to skip the payment', () => {
    expect(note('TX')).toBe(FEDERAL.en)
    expect(note('TX', 'es')).toBe(FEDERAL.es)
  })

  test('adds a line for a state that takes estimated payments', () => {
    expect(note('CA')).toBe(`${FEDERAL.en} California may also want a last 2026 payment in January. Check its 2026 estimated tax form for the date.`)
    expect(note('IA')).toBe(`${FEDERAL.en} Iowa may also want a last 2026 payment in January. Check its 2026 estimated tax form for the date.`)
  })

  test('says the same in Spanish, with the state under its Spanish name', () => {
    expect(note('CA', 'es')).toBe(
      `${FEDERAL.es} California también puede pedir un último pago de 2026 en enero. Revisa la fecha en su formulario de impuestos estimados de 2026.`,
    )
    expect(note('HI', 'es')).toContain('Hawái también puede pedir un último pago de 2026 en enero.')
  })

  test('has the state line on the pages of the states that take estimated payments, and on no other', () => {
    for (const page of STATE_PAGES) {
      // A state tax and an income large enough for any state that asks at all.
      const asks = stateEstimatedPayments({
        year: 2026,
        state: page.code,
        filingStatus: 'single',
        stateTax: 50_000,
        adjustedGrossIncome: 500_000,
      }).required
      expect(note(page.code).includes('may also want a last 2026 payment'), page.code).toBe(asks)
      expect(note(page.code, 'es').includes('también puede pedir un último pago de 2026'), page.code).toBe(asks)
    }
  })

  test('prints no amount, and no day but the two federal ones', () => {
    for (const lang of ['en', 'es'] as const) {
      for (const page of STATE_PAGES) {
        const words = note(page.code, lang)
        expect(words, page.code).not.toContain('$')
        const numbers = words.match(/\d+/g) ?? []
        expect(
          numbers.filter((n) => n !== '2026' && n !== '2027'),
          page.code,
        ).toEqual(['15', '1'])
      }
    }
  })
})
