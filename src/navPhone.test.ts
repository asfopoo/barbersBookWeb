import { describe, expect, test } from 'vitest'
import { render } from './entry-server'

// On phones up to 390px wide the top bar did not fit: the name and the
// "Get the app" button each wrapped onto two lines, in both languages. The
// button now never wraps, the side that holds it never shrinks, and Spanish
// shows a shorter label until there is room for the long one.

const header = (path: string) => {
  const html = render(path)
  return html.slice(html.indexOf('<header'), html.indexOf('</header>'))
}

// The button that leads to the store, from the header's markup.
const storeButton = (path: string) => {
  const bar = header(path)
  const start = bar.lastIndexOf('<a ')
  return bar.slice(start, bar.indexOf('</a>', start) + '</a>'.length)
}

describe('top bar on a phone', () => {
  test.each(['/', '/es', '/tax-calculator', '/es/examen-de-barbero/texas'])('%s: the store button never wraps', (path) => {
    expect(storeButton(path)).toMatch(/class="[^"]*\bwhitespace-nowrap\b/)
  })

  test('Spanish shows a short label on a narrow phone and the long one when there is room', () => {
    const button = storeButton('/es')
    expect(button).toMatch(/<span class="[^"]*min-\[460px\]:hidden[^"]*">Descargar<\/span>/)
    expect(button).toMatch(/<span class="[^"]*\bhidden\b[^"]*min-\[460px\]:inline[^"]*">Descarga la app<\/span>/)
  })

  test('English keeps the same words at every width', () => {
    const button = storeButton('/')
    expect(button).toContain('>Get the app<')
    expect(button).not.toContain('min-[460px]')
  })

  test('the side with the button does not shrink, so the name gives way first', () => {
    expect(header('/')).toMatch(/<div class="[^"]*\bshrink-0\b[^"]*">\s*<a [^>]*hrefLang/i)
  })
})
