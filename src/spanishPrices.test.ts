import { describe, expect, test } from 'vitest'
import { DICTS, GUIDES } from './i18n'
import { ROUTES, jsonLd } from './seo'
import { render } from './entry-server'

// Premium Protect is sold in the United States only, at one price in dollars.
// So its price is the same fact in both languages. Premium is different: most
// Spanish readers pay a local price, and the Spanish pages give no dollar
// figure for it.

type Offer = { name: string; price?: string }
const offers = (path: string) => {
  const route = ROUTES.find((r) => r.path === path)!
  return (jsonLd(route)[0] as { offers: Offer[] }).offers
}

describe('Spanish pages give the Premium Protect price', () => {
  test('in the pricing block', () => {
    expect(DICTS.es.pricing.protectPrice).toBe('$12.99')
    expect(DICTS.es.pricing.protectPriceUnit).toBe('/ mes')
    expect(render('/es')).toContain('$12.99')
  })

  test('in the facts search engines read', () => {
    const protect = offers('/es').find((o) => o.name === 'Premium Protect')!

    expect(protect.price).toBe('12.99')
  })

  test('on the comparison page and in the FAQ', () => {
    expect(render('/es/comparar')).toContain('$12.99')
    expect(render('/es/preguntas')).toContain('$12.99')
  })
})

describe('Spanish pages still give no dollar price for Premium', () => {
  test('on the home page', () => {
    expect(render('/es')).not.toContain('$4.99')
    expect(offers('/es').find((o) => o.name === 'Premium')!.price).toBeUndefined()
  })

  test('in the answer to what Premium costs', () => {
    const answer = GUIDES.es.guides.faq.faq!.find((item) => item.q === '¿Cuánto cuesta Premium?')!

    expect(answer.a).not.toContain('$')
  })
})
