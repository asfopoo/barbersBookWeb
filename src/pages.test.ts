import { describe, expect, test } from 'vitest'
import { render, llmsTxt } from './entry-server'

// These read the pages the way the build writes them (see scripts/prerender.mjs).

// The Play link's referrer as it sits in an href: percent-encoded once.
const playTag = (lang: string, page: string) => `utm_source%3Dwebsite%26utm_medium%3D${lang}%26utm_campaign%3D${page}%26`

describe('store links say which page sent the visitor', () => {
  test('home page, English', () => {
    expect(render('/')).toContain(playTag('en', 'home'))
  })

  test('home page, Spanish', () => {
    expect(render('/es')).toContain(playTag('es', 'home'))
  })

  test('a guide is named by its English address in both languages', () => {
    expect(render('/calculator')).toContain(playTag('en', 'calculator'))
    expect(render('/es/calculadora')).toContain(playTag('es', 'calculator'))
  })

  test('no public page still carries a bare Google Play link', () => {
    for (const path of ['/', '/es', '/calculator', '/es/preguntas', '/compare']) {
      expect(render(path)).not.toMatch(/details\?id=com\.thebarbersbook\.app"/)
    }
  })

  test('App Store links name the page too', () => {
    expect(render('/')).toContain('ct=web-home&amp;')
    expect(render('/es/calculadora')).toContain('ct=web-calculator&amp;')
  })

  test('no public page still carries a bare App Store link', () => {
    for (const path of ['/', '/es', '/calculator', '/es/preguntas', '/compare', '/premium-protect']) {
      expect(render(path)).not.toMatch(/id6740193881"/)
    }
  })

  test('the summary for AI assistants tags its links too', () => {
    expect(llmsTxt()).toContain(playTag('en', 'llms'))
  })
})

describe('the Safari banner on iPhone', () => {
  test('names the app and tags its installs as coming from the site banner', async () => {
    const { default: template } = await import('../index.html?raw')
    const { APPLE_PROVIDER_TOKEN } = await import('./lib/storeLinks')

    expect(template).toContain(
      `<meta name="apple-itunes-app" content="app-id=6740193881, affiliate-data=pt=${APPLE_PROVIDER_TOKEN}&amp;ct=web-banner&amp;mt=8" />`,
    )
  })
})

// AI assistants answer "is there a barber app that..." from this summary, so
// it has to say what the app can do now.
describe('the summary for AI assistants', () => {
  const text = llmsTxt()

  test('says a barber can bring in their history, and that the file is not uploaded', () => {
    expect(text).toMatch(/Venmo or Cash App statement/)
    expect(text).toMatch(/spreadsheet \(CSV or Excel\)/)
    expect(text).toMatch(/is not uploaded/)
  })

  test("says the rate can be worked out with the state's rules, and still calls it an estimate", () => {
    expect(text).toMatch(/their state's income tax rules/)
    expect(text).toMatch(/running estimate/)
    expect(text).toMatch(/not tax advice/)
  })

  // A search result has room for 160 characters; this file has no such limit,
  // so its line for the tax calculator keeps the whole of what the page does.
  test('says the tax calculator also covers what to pay ahead, in both languages', () => {
    expect(text).toMatch(/tax-calculator\): .*self-employment tax, federal income tax and state income tax, plus what to pay ahead in 2027\. An estimate, not tax advice\./)
    expect(text).toMatch(/calculadora-de-impuestos\): .*el impuesto sobre el trabajo por cuenta propia.* cuánto pagar por adelantado en 2027\. Un estimado, no asesoría fiscal\./)
  })
})
