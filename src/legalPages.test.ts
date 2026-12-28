import { describe, expect, test } from 'vitest'
import { render } from './entry-server'
import { ROUTES } from './seo'
import { LEGAL_IDS, LEGAL_PATH, LEGAL_UPDATED, legalDate } from './legal/pages'

// The Privacy Policy, the Terms and the Cookie Policy each exist in English
// and in Spanish. The Spanish page is a translation, written by hand, so
// nothing but these tests stops it from losing a clause, a number or a link
// when the English changes. They compare the two pages piece by piece. They
// cannot tell whether a sentence was translated well: a change to the English
// wording still has to be carried over by a person.

// The document itself, without the page around it.
const doc = (path: string) => {
  const html = render(path)
  const from = html.indexOf('<article')
  const to = html.indexOf('</article>')
  expect(from, `${path} has an article`).toBeGreaterThan(-1)
  return html.slice(from, to)
}

const words = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')

const tags = (html: string) => [...html.matchAll(/<(h2|h3|p|ul|li|strong|a|br)\b/g)].map((m) => m[1])
const numbers = (html: string) => (words(html).match(/\d+(?:[.,]\d+)*/g) ?? []).sort()
const links = (html: string) => [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1])

// An English page's link to another legal page, as the Spanish page should have it.
const inSpanish = (href: string) => {
  const id = LEGAL_IDS.find((one) => LEGAL_PATH[one].en === href)
  return id ? LEGAL_PATH[id].es : href
}

describe.each(LEGAL_IDS)('%s in English and Spanish', (id) => {
  const { en, es } = LEGAL_PATH[id]

  test('is the same document, piece for piece', () => {
    expect(tags(doc(es))).toEqual(tags(doc(en)))
  })

  test('gives the same numbers: prices, percentages, days and section numbers', () => {
    expect(numbers(doc(es))).toEqual(numbers(doc(en)))
  })

  test('links to the same places, and to the Spanish legal pages where the English links to the English ones', () => {
    expect(links(doc(es))).toEqual(links(doc(en)).map(inSpanish))
  })

  test('carries the same date', () => {
    expect(render(en)).toContain(`Last updated: ${legalDate('en', LEGAL_UPDATED[id])}`)
    expect(render(es)).toContain(`Última actualización: ${legalDate('es', LEGAL_UPDATED[id])}`)
  })

  test('each page offers the other language, and only the Spanish says which one counts', () => {
    expect(render(en)).toMatch(new RegExp(`<a [^>]*hrefLang="es"[^>]*href="${es}"|<a [^>]*href="${es}"[^>]*hrefLang="es"`, 'i'))
    expect(render(es)).toMatch(new RegExp(`<a [^>]*hrefLang="en"[^>]*href="${en}"|<a [^>]*href="${en}"[^>]*hrefLang="en"`, 'i'))
    expect(words(render(es))).toContain('prevalece la versión en inglés')
    expect(words(render(en))).not.toContain('prevalece')
  })

  test('search engines are told the two pages are one page in two languages', () => {
    const pair = { en, es, 'x-default': en }
    const english = ROUTES.find((r) => r.path === en)!
    const spanish = ROUTES.find((r) => r.path === es)!

    expect(english).toMatchObject({ lang: 'en', indexable: true, alternates: pair })
    expect(spanish).toMatchObject({ lang: 'es', indexable: true, alternates: pair })
  })

  test('has no em dash in either language', () => {
    expect(render(en)).not.toContain('\u2014')
    expect(render(es)).not.toContain('\u2014')
  })
})

describe('the dates', () => {
  test('are written out in each language', () => {
    expect(legalDate('en', '2026-12-27')).toBe('December 27, 2026')
    expect(legalDate('es', '2026-12-27')).toBe('27 de diciembre de 2026')
    expect(legalDate('es', '2026-01-08')).toBe('8 de enero de 2026')
  })
})

describe('the footer', () => {
  test.each([
    ['/', 'en'],
    ['/faq', 'en'],
    ['/es', 'es'],
    ['/es/preguntas', 'es'],
  ] as const)('on %s links to the legal pages in its own language', (path, lang) => {
    const footer = render(path).split('<footer')[1]
    const other = lang === 'en' ? 'es' : 'en'

    for (const id of LEGAL_IDS) {
      expect(footer).toContain(`href="${LEGAL_PATH[id][lang]}"`)
      expect(footer).not.toContain(`href="${LEGAL_PATH[id][other]}"`)
    }
  })
})

// The app shows no ads, but the store builds still include Google's ad
// software. The Cookie Policy said so from 2026-12-27 and the Privacy Policy
// did not. The two must say it together, and stop saying it together once a
// store build has removed that software.
describe("Google's ad software in the app", () => {
  const says = (path: string, phrase: string) => words(doc(path)).includes(phrase)

  test('is in the Privacy Policy and the Cookie Policy alike', () => {
    expect(says(LEGAL_PATH.privacy.en, "Google's Mobile Ads software")).toBe(says(LEGAL_PATH.cookies.en, "Google's Mobile Ads software"))
    expect(says(LEGAL_PATH.privacy.es, 'software Mobile Ads de Google')).toBe(says(LEGAL_PATH.cookies.es, 'software Mobile Ads de Google'))
  })

  test('is named in the Privacy Policy today, with where Google explains what it collects', () => {
    expect(says(LEGAL_PATH.privacy.en, "Google's Mobile Ads software")).toBe(true)
    expect(words(doc(LEGAL_PATH.privacy.en))).toContain('The app does not show ads')
    expect(links(doc(LEGAL_PATH.privacy.en))).toContain('https://policies.google.com/privacy')
  })

  test('the Privacy Policy points to the Cookie Policy for what is kept on a device', () => {
    expect(links(doc(LEGAL_PATH.privacy.en))).toContain(LEGAL_PATH.cookies.en)
    expect(links(doc(LEGAL_PATH.privacy.es))).toContain(LEGAL_PATH.cookies.es)
  })
})
