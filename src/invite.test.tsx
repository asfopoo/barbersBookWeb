import { afterEach, describe, expect, test, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import App from './App'
import { DICTS } from './i18n'
import { SHELLS } from './entry-server'

const appAt = (path: string) =>
  renderToString(
    <StaticRouter location={path}>
      <App />
    </StaticRouter>,
  )

const browserSpeaks = (language: string) => vi.stubGlobal('navigator', { language, userAgent: 'test' })

afterEach(() => vi.unstubAllGlobals())

describe('the invite page', () => {
  test('is in Spanish at its Spanish address', () => {
    const html = appAt('/es/r/MARCUS7K4')

    expect(html).toContain(DICTS.es.referral.codeLabel)
    expect(html).toContain('MARCUS7K4')
    expect(html).not.toContain(DICTS.en.referral.codeLabel)
  })

  test('is in Spanish for a Spanish phone, since today every invite link is the plain address', () => {
    browserSpeaks('es-MX')

    expect(appAt('/r/MARCUS7K4')).toContain(DICTS.es.referral.codeLabel)
  })

  test('is in English otherwise', () => {
    browserSpeaks('en-US')

    expect(appAt('/r/MARCUS7K4')).toContain(DICTS.en.referral.codeLabel)
  })

  test('keeps the Play link the app reads the code from', () => {
    browserSpeaks('en-US')

    expect(appAt('/r/MARCUS7K4')).toContain('utm_source%3Dreferral%26utm_medium%3Dinvite%26utm_content%3DMARCUS7K4')
  })

  test('tags its App Store link as an invite', () => {
    expect(appAt('/es/r/MARCUS7K4')).toContain('ct=web-invite&amp;')
  })

  test('shows the store badges in the page language', () => {
    expect(appAt('/es/r/MARCUS7K4')).toContain(DICTS.es.badges.playAlt)
  })
})

describe('the share preview of an invite link', () => {
  const shell = (file: string) => SHELLS.find((s) => s.file === file)!

  test('has its own title and description, not the home page ones', () => {
    expect(shell('spa-invite.html').title).toBe(DICTS.en.referral.shareTitle)
    expect(shell('spa-invite.html').description).toBe(DICTS.en.referral.shareDescription)
    expect(shell('spa-invite.html').preview).toBe(true)
  })

  test('is in Spanish for the Spanish address', () => {
    expect(shell('spa-invite-es.html').lang).toBe('es')
    expect(shell('spa-invite-es.html').title).toBe(DICTS.es.referral.shareTitle)
  })

  test('promises nothing that is not true of every code: free Premium time, once cuts are logged', () => {
    for (const lang of ['en', 'es'] as const) {
      const text = DICTS[lang].referral.shareDescription
      expect(text).not.toMatch(/\$|free month|mes gratis|3 months|3 meses/i)
    }
  })

  test('the plain shell for every other browser-only page stays out of previews and search', () => {
    expect(shell('spa.html').preview).toBe(false)
  })
})
