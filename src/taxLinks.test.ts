import { describe, expect, test } from 'vitest'
import { llmsFullTxt, render } from './entry-server'
import { GUIDES, type Lang } from './i18n'
import { TAX_HUB_PATH } from './tax/pages'

// The state tax calculator was only linked from the footer, so a visitor had
// to arrive from a search to find it. These are the places in the body of the
// site that lead to it, in both languages: the home page's take-home
// calculator and the two guides that talk about putting money away for taxes.

const HOME: Record<Lang, string> = { en: '/', es: '/es' }

// The page without its footer, which links to the calculator on every page.
const body = (html: string) => html.slice(0, html.indexOf('<footer'))

const linksTo = (lang: Lang) => `href="${TAX_HUB_PATH[lang]}"`

describe.each(['en', 'es'] as const)('ways into the state tax calculator (%s)', (lang) => {
  test('the home page take-home calculator links to it', () => {
    const html = render(HOME[lang])
    const start = html.indexOf('id="calculator"')
    expect(start).toBeGreaterThan(-1)
    const section = html.slice(start, html.indexOf('<section', start))
    expect(section).toContain(linksTo(lang))
  })

  test('the take-home calculator guide links to it where it talks about the tax slider', () => {
    expect(body(render(GUIDES[lang].guides.calculator.path))).toContain(linksTo(lang))
  })

  test('the cash and tips guide links to it where it talks about putting money away', () => {
    expect(body(render(GUIDES[lang].guides.cashAndTips.path))).toContain(linksTo(lang))
  })

  test('a guide that does not talk about setting money aside has no such link', () => {
    expect(body(render(GUIDES[lang].guides.protect.path))).not.toContain(linksTo(lang))
  })

  test('the link never goes to the other language', () => {
    const other = lang === 'en' ? 'es' : 'en'
    for (const path of [HOME[lang], GUIDES[lang].guides.calculator.path, GUIDES[lang].guides.cashAndTips.path]) {
      expect(body(render(path))).not.toContain(`href="${TAX_HUB_PATH[other]}"`)
    }
  })
})

// llms-full.txt carries the guides for AI assistants, links included.
test('the full text for AI assistants carries the guide links to the state tax calculator', () => {
  const text = llmsFullTxt()
  expect(text).toContain('[Open the tax calculator for your state](https://www.thebarbersbook.com/tax-calculator)')
  expect(text).toContain('[Abre la calculadora de impuestos de tu estado](https://www.thebarbersbook.com/es/calculadora-de-impuestos)')
})
