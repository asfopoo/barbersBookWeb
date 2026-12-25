import { describe, expect, test } from 'vitest'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import App from './App'
import { DICTS } from './i18n'
import { notFoundLang } from './lib/lang'
import { render } from './entry-server'

const appAt = (path: string) =>
  renderToString(
    <StaticRouter location={path}>
      <App />
    </StaticRouter>,
  )

describe('a wrong address', () => {
  test('shows the not-found page, not an empty one', () => {
    const html = appAt('/no-such-page')

    expect(html).toContain(DICTS.en.notFound.title)
  })

  test('offers the app, with links tagged as coming from this page', () => {
    const html = appAt('/no-such-page')

    expect(html).toContain('apps.apple.com')
    expect(html).toContain('utm_campaign%3Dnot-found')
  })

  test('leads back to the home page and the guides', () => {
    const html = appAt('/no-such-page')

    expect(html).toContain(DICTS.en.notFound.home)
    expect(html).toContain('href="/calculator"')
  })

  test('is never what a real browser-only address shows', () => {
    const real = ['/r/MARCUS7K4', '/es/r/MARCUS7K4', '/a/0123456789abcdef', '/stripe-return', '/stripe-refresh', '/id-check-return', '/holiday-offer', '/admin/users']

    for (const path of real) expect(appAt(path), path).not.toContain(DICTS.en.notFound.title)
  })

  test('is what the build writes to 404.html', () => {
    expect(render('/404')).toContain(DICTS.en.notFound.title)
  })
})

describe('the language of the not-found page', () => {
  test('is Spanish under /es', () => {
    expect(notFoundLang('/es/no-existe', 'en-US')).toBe('es')
    expect(notFoundLang('/es', 'en-US')).toBe('es')
  })

  test("is Spanish for a Spanish browser, whatever the address", () => {
    expect(notFoundLang('/no-such-page', 'es-MX')).toBe('es')
  })

  test('is English otherwise', () => {
    expect(notFoundLang('/no-such-page', 'en-US')).toBe('en')
    expect(notFoundLang('/no-such-page', undefined)).toBe('en')
  })

  test('is not fooled by an address that only starts with the letters es', () => {
    expect(notFoundLang('/essay', 'en-US')).toBe('en')
  })
})
