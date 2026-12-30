import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import TaxCalculator from './TaxCalculator'
import type { TaxLang } from '../../tax/pages'
import type { StateCode } from '../../tax/state'

// The calculator as a browser draws it. What depends on the reader's device
// (the day, the phone's store) is read through useSyncExternalStore, which
// gives the build its own fixed answer. Here it gives the browser's answer,
// so these tests see what a reader sees after the page has loaded. The page
// as it is built is covered in TaxCalculator.test.tsx.

vi.mock('react', async (original) => {
  const react = await original<typeof import('react')>()
  return { ...react, useSyncExternalStore: <T,>(_subscribe: unknown, inBrowser: () => T) => inBrowser() }
})

const drawnOn = (day: string, code: StateCode, lang: TaxLang = 'en') => {
  vi.setSystemTime(new Date(day))
  return renderToStaticMarkup(
    <StaticRouter location="/">
      <TaxCalculator code={code} lang={lang} />
    </StaticRouter>,
  )
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ')
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('the note about the January payment, in a browser', () => {
  test('sits right above the 2027 payment plan', () => {
    const page = drawnOn('2026-12-30T12:00:00-05:00', 'CA')

    expect(page).toContain('Still open for 2026: the last federal estimated payment is due January 15, 2027.')
    expect(page).toContain('Check its 2026 estimated tax form for the date. Your 2027 payment plan')
  })

  test('is there in Spanish, above the Spanish plan', () => {
    const page = drawnOn('2027-01-10T12:00:00-05:00', 'TX', 'es')

    expect(page).toContain('pagas con ella todo lo que debes. Tu plan de pagos de 2027')
  })

  test('is gone from February 2, 2027, and the plan is as before', () => {
    const page = drawnOn('2027-02-02T00:00:01-05:00', 'CA')

    expect(page).not.toContain('Still open for 2026')
    expect(page).not.toContain('may also want a last 2026 payment')
    expect(page).toContain('Your 2027 payment plan')
  })
})
