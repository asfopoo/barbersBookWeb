import { describe, expect, test } from 'vitest'
import { COVERED_STATES, estimateState, stateInputFrom } from './state'
import { estimateFederal } from './federal'
import { STATE_PAGES, TAX_HUB_PATH, TAX_PAGES, statePage, taxPagePath } from './pages'
import source from './pages.ts?raw'
import { ROUTES, jsonLd } from '../seo'

// The tax calculator has one page for each state the engine covers, in
// English and in Spanish, and one page that lists them.

describe('the list of state pages', () => {
  test('has every state the engine covers, and no other', () => {
    expect(STATE_PAGES.map((page) => page.code).sort()).toEqual([...COVERED_STATES].sort())
  })

  test('knows which states have no income tax on earnings', () => {
    const input = { year: 2026, filingStatus: 'single', netProfit: 5_000_000 } as const
    for (const page of STATE_PAGES) {
      const tax = estimateState(stateInputFrom(page.code, input, estimateFederal(input))).incomeTax

      expect(tax > 0, page.code).toBe(page.incomeTax)
    }
  })

  test('gives each state an address of its own in each language', () => {
    for (const lang of ['en', 'es'] as const) {
      const slugs = STATE_PAGES.map((page) => page.slug[lang])

      expect(new Set(slugs).size).toBe(STATE_PAGES.length)
      for (const slug of slugs) expect(slug).toMatch(/^[a-z]+(-[a-z]+)*$/)
    }
  })

  test('names a state the way each language does', () => {
    expect(statePage('NY').name).toEqual({ en: 'New York', es: 'Nueva York' })
    expect(statePage('NC').name.es).toBe('Carolina del Norte')
    expect(statePage('TX').name).toEqual({ en: 'Texas', es: 'Texas' })
  })
})

describe('addresses', () => {
  test('the page that lists the states', () => {
    expect(TAX_HUB_PATH).toEqual({ en: '/tax-calculator', es: '/es/calculadora-de-impuestos' })
  })

  test('a state page sits under it', () => {
    expect(taxPagePath('en', 'TX')).toBe('/tax-calculator/texas')
    expect(taxPagePath('en', 'NY')).toBe('/tax-calculator/new-york')
    expect(taxPagePath('es', 'NY')).toBe('/es/calculadora-de-impuestos/nueva-york')
    expect(taxPagePath('es', 'HI')).toBe('/es/calculadora-de-impuestos/hawai')
  })

  test('every page, in both languages, is listed once', () => {
    expect(TAX_PAGES).toHaveLength(2 * (STATE_PAGES.length + 1))
    expect(new Set(TAX_PAGES.map((page) => page.path)).size).toBe(TAX_PAGES.length)
  })
})

describe('what search engines are told', () => {
  const route = (path: string) => ROUTES.find((r) => r.path === path)!

  test('every page is prerendered and may be indexed', () => {
    for (const page of TAX_PAGES) {
      expect(route(page.path), page.path).toMatchObject({ indexable: true, lang: page.lang })
    }
  })

  test('a state page points at its twin in the other language', () => {
    const alternates = { en: '/tax-calculator/new-york', es: '/es/calculadora-de-impuestos/nueva-york', 'x-default': '/tax-calculator/new-york' }

    expect(route('/tax-calculator/new-york').alternates).toEqual(alternates)
    expect(route('/es/calculadora-de-impuestos/nueva-york').alternates).toEqual(alternates)
  })

  test('the list page points at its twin too', () => {
    expect(route('/tax-calculator').alternates).toEqual({ en: '/tax-calculator', es: '/es/calculadora-de-impuestos', 'x-default': '/tax-calculator' })
  })

  test('a title names the state and the year', () => {
    expect(route('/tax-calculator/texas').title).toBe("Texas Barber Tax Calculator 2026 | Barber's Book")
    expect(route('/es/calculadora-de-impuestos/nueva-york').title).toBe('Calculadora de impuestos para barberos en Nueva York (2026)')
  })

  test('a description says it is an estimate and not tax advice', () => {
    expect(route('/tax-calculator/ohio').description).toContain('Ohio income tax')
    expect(route('/tax-calculator/texas').description).toContain('Texas has no income tax on earnings')
    expect(route('/es/calculadora-de-impuestos/ohio').description).toContain('el impuesto estatal')
    expect(route('/es/calculadora-de-impuestos/texas').description).toContain('Texas no cobra impuesto estatal sobre lo que ganas')
    for (const page of TAX_PAGES) {
      expect(route(page.path).description, page.path).toMatch(page.lang === 'en' ? /An estimate, not tax advice\.$/ : /Un estimado, no asesoría fiscal\.$/)
    }
  })

  test('no title or description is the same as another', () => {
    const metas = TAX_PAGES.map((page) => route(page.path))

    expect(new Set(metas.map((m) => m.title)).size).toBe(metas.length)
    expect(new Set(metas.map((m) => m.description)).size).toBe(metas.length)
  })

  test('a state page is described as a free calculator, under the list page', () => {
    const data = jsonLd(route('/tax-calculator/texas'))
    const app = data.find((d) => d['@type'] === 'WebApplication')!
    const crumbs = data.find((d) => d['@type'] === 'BreadcrumbList') as { itemListElement: { name: string; item: string }[] }

    expect(app).toMatchObject({
      name: 'Texas barber tax calculator',
      url: 'https://www.thebarbersbook.com/tax-calculator/texas',
      inLanguage: 'en',
      applicationCategory: 'FinanceApplication',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    })
    expect(crumbs.itemListElement.map((item) => item.item)).toEqual([
      'https://www.thebarbersbook.com/',
      'https://www.thebarbersbook.com/tax-calculator',
      'https://www.thebarbersbook.com/tax-calculator/texas',
    ])
  })

  test('the Spanish list page sits under the Spanish home page', () => {
    const crumbs = jsonLd(route('/es/calculadora-de-impuestos')).find((d) => d['@type'] === 'BreadcrumbList') as { itemListElement: { item: string }[] }

    expect(crumbs.itemListElement.map((item) => item.item)).toEqual([
      'https://www.thebarbersbook.com/es',
      'https://www.thebarbersbook.com/es/calculadora-de-impuestos',
    ])
  })
})

describe('what every visitor downloads', () => {
  // seo.ts reads this list on every page of the site. The engine and the
  // calculator are fetched only on a tax page, so nothing here may pull them
  // in. `import type` leaves nothing behind.
  test('the list of pages does not pull in the tax engine', () => {
    const imports = [...source.matchAll(/^import\s+(?!type\b)[^;]*?from\s+['"]([^'"]+)['"]/gm)].map((m) => m[1])

    expect(imports).toEqual([])
  })
})
