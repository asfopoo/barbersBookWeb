import { describe, expect, test } from 'vitest'
import { llmsTxt, render } from './entry-server'
import appSource from './App.tsx?raw'
import footerSource from './components/home/Footer.tsx?raw'
import { COMING, STATE_PAGES, TAX_PAGES, taxPagePath } from './tax/pages'

// The tax calculator's pages as the build writes them (scripts/prerender.mjs):
// what a visitor, and a search engine, gets before any script runs.

// The words on a page, without the markup.
const words = (html: string) =>
  html
    .replace(/<!--.*?-->/g, '')
    .replace(/<(script|style)[^>]*>.*?<\/\1>/gs, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')

const page = (path: string) => words(render(path))

describe("a state's page", () => {
  const massachusetts = page('/tax-calculator/massachusetts')

  test('is headed by the state and the year, and says what it is', () => {
    const html = render('/tax-calculator/massachusetts')

    expect(html).toMatch(/<h1[^>]*>Massachusetts barber tax calculator<\/h1>/)
    expect(massachusetts).toContain('2026 tax year')
    expect(massachusetts).toContain(
      'What a self-employed barber owes for 2026: self-employment tax, federal income tax and Massachusetts income tax. Then what to pay ahead in 2027 so no late-payment penalty builds up. An estimate, not tax advice.',
    )
  })

  test('opens on the tax for $60,000 kept by a single filer', () => {
    expect(render('/tax-calculator/massachusetts')).toMatch(/value="60,000"/)
    expect(massachusetts).toContain('Estimated tax for 2026 $14,717')
    expect(massachusetts).toContain('Self-employment tax Social Security and Medicare on what you kept $8,478')
    expect(massachusetts).toContain('Federal income tax $3,559')
    expect(massachusetts).toContain('Massachusetts income tax $2,680')
  })

  test('says what share to put away, and that the app keeps the same number current', () => {
    expect(massachusetts).toContain('Put away about 25% of what you keep')
    expect(massachusetts).toContain('That is $14,717 of tax on the $60,000 you kept, or about $25 out of every $100.')
    expect(massachusetts).toContain('Set your tax rate to 25% in the app and the number stays current all year. The tax estimate is on the free plan.')
    expect(massachusetts).toContain("Get Barber's Book")
  })

  test('lays out the 2027 payments by date', () => {
    expect(massachusetts).toContain('Your 2027 payment plan')
    expect(massachusetts).toContain('Due IRS Massachusetts Together')
    expect(massachusetts).toContain('Apr 15, 2027 $3,010 $670 $3,680')
    expect(massachusetts).toContain('Jan 18, 2028 $3,010 $670 $3,680')
    expect(massachusetts).toContain(
      'The IRS payments are your 2026 federal tax in four parts. Under the IRS rule that amount is enough to avoid the penalty for paying late, even if you earn more in 2027. Massachusetts works the same way, from your 2026 Massachusetts tax. Each payment is rounded up to a whole dollar. Dates and amounts are read again against the 2027 forms when they are posted.',
    )
  })

  test('says what the estimate leaves out', () => {
    expect(massachusetts).toContain('Not in this estimate')
    expect(massachusetts).toContain('Dependents who are not your children, and the credit for child care costs.')
    expect(massachusetts).toContain('Children under 17')
    expect(massachusetts).toContain('For each dependent, $1,000 more comes off income.')
    expect(massachusetts).toContain('What a single parent with two children under 17 owes in Massachusetts')
    expect(massachusetts).toContain('Itemized deductions and other tax credits.')
    expect(page('/tax-calculator/michigan')).toContain('City income taxes in Michigan, Detroit among them.')
  })

  test('explains how the state taxes a barber, with its sources and how it was checked', () => {
    expect(massachusetts).toContain('How Massachusetts taxes a self-employed barber in 2026')
    expect(massachusetts).toContain('Massachusetts taxes what you keep at a flat 5%.')
    expect(massachusetts).toContain('Where the numbers come from')
    expect(massachusetts).toContain('IRS Form 1040-ES for 2026 and Schedule SE')
    expect(massachusetts).toContain('Massachusetts Department of Revenue, draft 2026 Form 1 instructions (draft of December 3, 2026)')
    expect(massachusetts).toContain('Checked against an independent calculator on 240 test cases: all 240 match to the cent.')
  })

  test('shows the tax at three incomes', () => {
    expect(massachusetts).toContain('What a single barber with no other income owes in Massachusetts')
    expect(massachusetts).toContain('$30,000 $5,181 $1,180 $6,361 22%')
    expect(massachusetts).toContain('$60,000 $12,037 $2,680 $14,717 25%')
    expect(massachusetts).toContain('$100,000 $22,365 $4,680 $27,045 28%')
  })

  test('shows the tax of a parent at three incomes, after the credits of the state', () => {
    // Illinois at $30,000: $946 of tax less $1,295 of credits paid out.
    const illinois = page('/tax-calculator/illinois')

    expect(illinois).toContain('What a single parent with two children under 17 owes in Illinois')
    expect(illinois).toContain('$30,000 $5,637 back $349 back $5,986 back 0%')
    // No credit is left at $100,000: 4.95% of 92,935.22 less three
    // exemptions of 2,925 is 4,165.93.
    expect(illinois).toMatch(/\$100,000 \$[\d,]+ \$4,166 \$[\d,]+ \d+%/)
  })

  test('ends on what the page is and is not', () => {
    expect(massachusetts).toContain('This page estimates and organizes. It is not tax advice, and it does not replace a tax professional or the forms themselves.')
  })

  test('leads to the list of states and to the same page in Spanish', () => {
    const html = render('/tax-calculator/massachusetts')

    expect(html).toContain('href="/tax-calculator"')
    expect(html).toContain('href="/es/calculadora-de-impuestos/massachusetts"')
  })
})

describe('a state with no income tax on earnings', () => {
  const texas = page('/tax-calculator/texas')

  test('says so at the top and on the state line', () => {
    expect(texas).toContain('self-employment tax, federal income tax and nothing to Texas, which has no income tax on earnings.')
    expect(texas).toContain('Texas income tax Texas has no income tax on earnings $0')
    expect(texas).toContain('Estimated tax for 2026 $12,037')
  })

  test('has no column for the state in the payment plan', () => {
    expect(texas).toContain('Due IRS Together')
    expect(texas).toContain('Apr 15, 2027 $3,010 $3,010')
  })
})

describe('the page in Spanish', () => {
  const massachusetts = page('/es/calculadora-de-impuestos/massachusetts')

  test('is the same page, in Spanish', () => {
    expect(render('/es/calculadora-de-impuestos/nueva-york')).toMatch(/<h1[^>]*>Calculadora de impuestos para barberos en Nueva York<\/h1>/)
    expect(massachusetts).toContain('Año fiscal 2026')
    expect(massachusetts).toContain('Impuesto estimado de 2026 $14,717')
    expect(massachusetts).toContain('Aparta cerca del 25% de lo que te queda')
    expect(massachusetts).toContain('15 abr 2027 $3,010 $670 $3,680')
    expect(massachusetts).toContain('Un estimado, no asesoría fiscal.')
    expect(massachusetts).toContain('Esta página estima y organiza. No es asesoría fiscal')
  })

  test('leads to the same page in English', () => {
    expect(render('/es/calculadora-de-impuestos/massachusetts')).toContain('href="/tax-calculator/massachusetts"')
  })

  test('gives no dollar price for Premium', () => {
    for (const { path } of TAX_PAGES.filter((p) => p.lang === 'es')) expect(render(path), path).not.toContain('$4.99')
  })
})

describe('every tax page', () => {
  const all = TAX_PAGES.map((p) => ({ ...p, html: render(p.path) }))

  test('is drawn in full for each state in both languages', () => {
    for (const { path, code, lang, html } of all) {
      if (!code) continue
      expect(html, path).toMatch(lang === 'en' ? /Estimated tax for 2026/ : /Impuesto estimado de 2026/)
      expect(html, path).toMatch(lang === 'en' ? /Where the numbers come from/ : /De dónde salen los números/)
    }
  })

  test('has no em dash', () => {
    for (const { path, html } of all) expect(html, path).not.toContain('\u2014')
  })

  test('stays an estimate: nothing is promised and nothing is called deductible', () => {
    for (const { path, html } of all) {
      expect(words(html), path).not.toMatch(/deductible|write it off|IRS-approved|audit-proof|guarantee|you save|save \$|deducible|garantiz|ahorras/i)
    }
  })

  test('tags its store links with the state, in both languages', () => {
    expect(render('/tax-calculator/massachusetts')).toContain('utm_source%3Dwebsite%26utm_medium%3Den%26utm_campaign%3Dtax-ma%26')
    expect(render('/es/calculadora-de-impuestos/massachusetts')).toContain('utm_source%3Dwebsite%26utm_medium%3Des%26utm_campaign%3Dtax-ma%26')
    expect(render('/tax-calculator/massachusetts')).toContain('ct=web-tax-ma&amp;')
    expect(render('/tax-calculator')).toContain('utm_campaign%3Dtax%26')
    for (const { path, html } of all) {
      expect(html, path).not.toMatch(/details\?id=com\.thebarbersbook\.app"/)
      expect(html, path).not.toMatch(/id6740193881"/)
    }
  })
})

describe('the page that lists the states', () => {
  test('links to every state page', () => {
    const html = render('/tax-calculator')

    expect(html).toMatch(/<h1[^>]*>Barber tax calculator by state<\/h1>/)
    for (const { code } of STATE_PAGES) expect(html, code).toContain(`href="${taxPagePath('en', code)}"`)
  })

  test('does the same in Spanish', () => {
    const html = render('/es/calculadora-de-impuestos')

    expect(html).toMatch(/<h1[^>]*>Calculadora de impuestos para barberos por estado<\/h1>/)
    for (const { code } of STATE_PAGES) expect(html, code).toContain(`href="${taxPagePath('es', code)}"`)
  })

  test('marks the states with no income tax on earnings', () => {
    expect(page('/tax-calculator')).toContain('Texas No income tax on earnings')
  })

  test('names the states still to come, without a link', () => {
    const hub = page('/tax-calculator')

    expect(hub).toContain('Alabama, Arkansas, Idaho, Maryland, Oregon, Utah and Washington, D.C. are added when their 2026 forms are final.')
    for (const name of COMING.en) expect(render('/tax-calculator'), name).not.toMatch(new RegExp(`<a[^>]*>${name}`))
  })
})

describe('finding the calculator', () => {
  test('the footer of every page links to the list of states, in its language', () => {
    expect(footerSource).toContain('TAX_HUB_PATH')
    expect(render('/')).toContain('href="/tax-calculator"')
    expect(render('/es')).toContain('href="/es/calculadora-de-impuestos"')
    expect(render('/faq')).toContain('href="/tax-calculator"')
  })

  test('the summary for AI assistants lists it', () => {
    expect(llmsTxt()).toContain('(https://www.thebarbersbook.com/tax-calculator)')
    expect(llmsTxt()).toContain('(https://www.thebarbersbook.com/es/calculadora-de-impuestos)')
  })
})

describe('what every visitor downloads', () => {
  // `import x from '...'`, but not `import type`, which leaves nothing behind.
  const staticImports = (source: string) =>
    [...source.matchAll(/^import\s+(?!type\b)[^;]*?from\s+['"]([^'"]+)['"]/gm)].map((m) => m[1])

  test('the app fetches the calculator only on a tax page', () => {
    const heavy = staticImports(appSource).filter((from) => /pages\/tax|tax\/(state|federal|estimate|statePayments|facts|calculatorView)/.test(from))

    expect(heavy).toEqual([])
    expect(appSource).toMatch(/lazy\(\(\) => import\('\.\/pages\/tax\/TaxPage'\)\)/)
  })

  test('the footer does not pull in the tax engine', () => {
    const heavy = staticImports(footerSource).filter((from) => /tax\/(state|federal|estimate|statePayments|facts|calculatorView)/.test(from))

    expect(heavy).toEqual([])
  })
})
