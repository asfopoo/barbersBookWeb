import { describe, expect, test } from 'vitest'
import { GUIDES, GUIDE_PAGES } from './i18n'
import { ROUTES } from './seo'
import { render } from './entry-server'

describe('Premium Protect has its own page', () => {
  const pages = { en: '/premium-protect', es: '/es/premium-protect' } as const

  test('in both languages, each pointing at the other', () => {
    for (const lang of ['en', 'es'] as const) {
      expect(GUIDE_PAGES).toContainEqual({ lang, id: 'protect', path: pages[lang] })
      const route = ROUTES.find((r) => r.path === pages[lang])!
      expect(route.indexable).toBe(true)
      expect(route.alternates).toMatchObject(pages)
    }
  })

  // The copy rule for Premium Protect (barbersbookContent DECISIONS.md, D-305).
  test('it names the level, says United States only, gives the price and says there is no free trial', () => {
    const en = render(pages.en)
    expect(en).toContain('Premium Protect')
    expect(en).toContain('United States only')
    expect(en).toContain('$12.99')
    expect(en).toMatch(/no free trial/i)

    const es = render(pages.es)
    expect(es).toContain('Premium Protect')
    expect(es).toMatch(/solo en Estados Unidos/i)
    expect(es).toContain('$12.99')
    expect(es).toMatch(/sin prueba gratis|no tiene prueba gratis/i)
  })

  test('it never promises the money', () => {
    for (const path of Object.values(pages)) {
      expect(render(path)).not.toMatch(/guarantee|never lose|garantiz|nunca pierd/i)
    }
  })

  test("it does not put Premium's free trial or a free offer next to Premium Protect", () => {
    for (const lang of ['en', 'es'] as const) {
      const html = render(pages[lang])
      expect(html).not.toContain(GUIDES[lang].ctaTitle)
      expect(html).not.toMatch(/14-day|14 días/)
    }
  })

  // Terms 6.1: "We do not take a cut of your fees. Card processing costs are
  // taken from each fee". The processing figure is set to cover what the card
  // costs and little more (barbersBookServer src/config/noShow.ts), so the page
  // may not claim that nothing at all stays with Barber's Book.
  test('it says what the Terms say about a cut, and no more', () => {
    const en = render(pages.en)
    expect(en).toContain('does not take a cut of your fees')
    expect(en).not.toMatch(/keeps nothing|keeps from a fee/i)

    const es = render(pages.es)
    expect(es).toContain('no cobra comisión sobre tus cargos')
    expect(es).not.toMatch(/no se queda con nada|se queda de un cargo/i)
  })

  test('the pricing block on the home page leads to it', () => {
    expect(render('/')).toContain('href="/premium-protect"')
    expect(render('/es')).toContain('href="/es/premium-protect"')
  })
})
