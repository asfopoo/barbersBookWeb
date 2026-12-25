import { describe, expect, test } from 'vitest'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import App from './App'
import { DICTS } from './i18n'
import { notFoundLang } from './lib/lang'
import { NOT_FOUND_ES_ID, NOT_FOUND_WAIT_CLASS, holdForSpanish, showSpanishNotFound } from './lib/notFoundSwap'
import { notFoundHead, notFoundSpanish, render } from './entry-server'
import { pageInAnotherCase } from './seo'
import notFoundSource from './pages/NotFound.tsx?raw'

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

// 404.html is one file for every wrong address, and the page's script can take
// seconds to arrive on a phone. So the file carries the Spanish page too, and
// a few lines in it switch before anything is drawn.
describe('the not-found file the host serves', () => {
  type FakeDoc = {
    documentElement: { lang: string; classList: { add: (name: string) => void; remove: (name: string) => void; contains: (name: string) => boolean } }
    title: string
    root: { innerHTML: string }
    spanish: { innerHTML: string; getAttribute: (name: string) => string | null } | null
    description: { content: string }
    getElementById: (id: string) => unknown
    querySelector: (selector: string) => unknown
  }

  const fakeDoc = (): FakeDoc => {
    const classes = new Set<string>()
    const doc: FakeDoc = {
      documentElement: {
        lang: 'en',
        classList: { add: (name) => void classes.add(name), remove: (name) => void classes.delete(name), contains: (name) => classes.has(name) },
      },
      title: 'Page not found',
      root: { innerHTML: '<h1>English</h1>' },
      spanish: {
        innerHTML: '<h1>Español</h1>',
        getAttribute: (name) => ({ 'data-title': 'Página no encontrada', 'data-description': 'Descripción' })[name] ?? null,
      },
      description: { content: 'Description' },
      getElementById: (id) => (id === 'root' ? doc.root : id === NOT_FOUND_ES_ID ? doc.spanish : null),
      querySelector: (selector) => (selector === 'meta[name="description"]' ? doc.description : null),
    }
    return doc
  }

  test('carries the Spanish page next to the English one', () => {
    const extra = notFoundSpanish()

    expect(render('/es/404')).toContain(DICTS.es.notFound.title)
    expect(render('/es/404')).not.toContain(DICTS.en.notFound.title)
    expect(extra).toContain(`<template id="${NOT_FOUND_ES_ID}"`)
    expect(extra).toContain(DICTS.es.notFound.title)
    expect(extra).toContain(`data-title="${DICTS.es.notFound.metaTitle}"`)
    expect(extra).toMatch(/<script>[^<]*showSpanishNotFound[^<]*<\/script>/)
  })

  test('switches to Spanish under /es, before the script of the page arrives', () => {
    const doc = fakeDoc()

    showSpanishNotFound(doc as unknown as Document, '/es/no-existe', 'en-US')

    expect(doc.root.innerHTML).toBe('<h1>Español</h1>')
    expect(doc.documentElement.lang).toBe('es')
    expect(doc.title).toBe('Página no encontrada')
    expect(doc.description.content).toBe('Descripción')
  })

  test('stays English for an English browser on any other address', () => {
    const doc = fakeDoc()

    showSpanishNotFound(doc as unknown as Document, '/no-such-page', 'en-US')

    expect(doc.root.innerHTML).toBe('<h1>English</h1>')
    expect(doc.documentElement.lang).toBe('en')
    expect(doc.title).toBe('Page not found')
  })

  test('picks the language by the same rule as the page itself', () => {
    const cases: [string, string | undefined][] = [
      ['/es/no-existe', 'en-US'], ['/es', 'en-US'], ['/no-such-page', 'es-MX'], ['/no-such-page', 'ES'],
      ['/no-such-page', 'en-US'], ['/no-such-page', undefined], ['/essay', 'en-US'], ['/esto', 'pt-BR'],
    ]

    for (const [path, language] of cases) {
      const doc = fakeDoc()
      showSpanishNotFound(doc as unknown as Document, path, language)
      expect(doc.documentElement.lang, `${path} ${language}`).toBe(notFoundLang(path, language))
    }
  })

  test('leaves the page alone if the Spanish copy is missing', () => {
    const doc = fakeDoc()
    doc.spanish = null

    showSpanishNotFound(doc as unknown as Document, '/es/no-existe', 'es-MX')

    expect(doc.root.innerHTML).toBe('<h1>English</h1>')
    expect(doc.documentElement.lang).toBe('en')
  })

  test('the lines written into the file stand alone', () => {
    // The source is pasted into the page, so it may use nothing from outside itself.
    const standalone = new Function('doc', 'pathname', 'language', `return (${showSpanishNotFound.toString()})(doc, pathname, language)`)
    const doc = fakeDoc()

    standalone(doc, '/es/no-existe', 'en-US')

    expect(doc.documentElement.lang).toBe('es')
  })

  // The Spanish copy sits at the end of the file. On a slow line the English
  // page above it can be drawn before the end arrives, so a Spanish reader's
  // page is held back, from the head, until the switch has run.
  test('holds the page back for a Spanish reader until the switch has run', () => {
    const doc = fakeDoc()

    holdForSpanish(doc as unknown as Document, '/es/no-existe', 'en-US')
    expect(doc.documentElement.classList.contains(NOT_FOUND_WAIT_CLASS)).toBe(true)

    showSpanishNotFound(doc as unknown as Document, '/es/no-existe', 'en-US')
    expect(doc.documentElement.classList.contains(NOT_FOUND_WAIT_CLASS)).toBe(false)
    expect(doc.root.innerHTML).toBe('<h1>Español</h1>')
  })

  test('holds nothing back for an English reader', () => {
    const doc = fakeDoc()

    holdForSpanish(doc as unknown as Document, '/no-such-page', 'en-US')

    expect(doc.documentElement.classList.contains(NOT_FOUND_WAIT_CLASS)).toBe(false)
  })

  test('never leaves the page held back, even if the Spanish copy is missing', () => {
    const doc = fakeDoc()
    doc.spanish = null

    holdForSpanish(doc as unknown as Document, '/es/no-existe', 'es-MX')
    showSpanishNotFound(doc as unknown as Document, '/es/no-existe', 'es-MX')

    expect(doc.documentElement.classList.contains(NOT_FOUND_WAIT_CLASS)).toBe(false)
    expect(doc.root.innerHTML).toBe('<h1>English</h1>')
  })

  test('holds back by the same rule as the page itself', () => {
    const cases: [string, string | undefined][] = [
      ['/es/no-existe', 'en-US'], ['/es', 'en-US'], ['/no-such-page', 'es-MX'], ['/no-such-page', 'en-US'], ['/no-such-page', undefined], ['/essay', 'en-US'],
    ]

    for (const [path, language] of cases) {
      const doc = fakeDoc()
      holdForSpanish(doc as unknown as Document, path, language)
      expect(doc.documentElement.classList.contains(NOT_FOUND_WAIT_CLASS), `${path} ${language}`).toBe(notFoundLang(path, language) === 'es')
    }
  })

  test('the head of the file hides the page while it is held, and the lines there stand alone', () => {
    const head = notFoundHead()

    expect(head).toContain(`<style>.${NOT_FOUND_WAIT_CLASS} #root{visibility:hidden}</style>`)
    expect(head).toMatch(/<script>[^<]*holdForSpanish[^<]*<\/script>/)

    const standalone = new Function('doc', 'pathname', 'language', `return (${holdForSpanish.toString()})(doc, pathname, language)`)
    const doc = fakeDoc()
    standalone(doc, '/es/no-existe', 'en-US')
    expect(doc.documentElement.classList.contains(NOT_FOUND_WAIT_CLASS)).toBe(true)
  })

  test('a page already switched to Spanish is taken over in Spanish', () => {
    const before = globalThis.document
    // What the browser holds after the switch above, at an address outside /es.
    globalThis.document = { documentElement: { lang: 'es' } } as unknown as Document
    try {
      expect(appAt('/no-such-page')).toContain(DICTS.es.notFound.title)
    } finally {
      globalThis.document = before
    }
  })
})

// The host tells upper case from lower, so /FAQ is a wrong address there. The
// app has to agree, or it draws the page into a document that says not found.
describe('an address typed in the wrong case', () => {
  const isNotFound = (html: string) => html.includes(DICTS.en.notFound.title) || html.includes(DICTS.es.notFound.title)

  test('is a wrong address for the app, as it is for the host', () => {
    for (const path of ['/FAQ', '/Compare', '/es/PREGUNTAS', '/ES', '/R/MARCUS7K4', '/Admin/users', '/Stripe-Return']) {
      expect(isNotFound(appAt(path)), path).toBe(true)
    }
  })

  test('still reaches the page when only the case is wrong', () => {
    expect(pageInAnotherCase('/FAQ')).toBe('/faq')
    expect(pageInAnotherCase('/es/PREGUNTAS')).toBe('/es/preguntas')
    expect(pageInAnotherCase('/Premium-Protect')).toBe('/premium-protect')
  })

  test('sends nobody anywhere from a right address or an unknown one', () => {
    expect(pageInAnotherCase('/faq')).toBeNull()
    expect(pageInAnotherCase('/no-such-page')).toBeNull()
    expect(pageInAnotherCase('/NO-SUCH-PAGE')).toBeNull()
    // an invite code keeps its own case, so the address is not guessed
    expect(pageInAnotherCase('/R/MARCUS7K4')).toBeNull()
  })

  test('the not-found page sends a wrong-case visitor on', () => {
    expect(notFoundSource).toMatch(/pageInAnotherCase\(pathname\)/)
    expect(notFoundSource).toMatch(/window\.location\.replace\(/)
  })
})
