/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { render } from './entry-server'
import en from './i18n/en'
import es from './i18n/es'

// The store badges used to load from Apple's and Google's own servers on
// every page view. Apple's badge server answered 502 on 4 of 9 tries on
// 2026-12-27, and while it does, the App Store button is simply missing.
// The six files now live in public/badges and are served with the site.

const IMAGES = [en.badges.appStoreImg, en.badges.appStoreImgWhite, en.badges.playImg, es.badges.appStoreImg, es.badges.appStoreImgWhite, es.badges.playImg]

const file = (src: string) => new URL(`../public${src}`, import.meta.url)

describe('store badges', () => {
  test('every badge image is one of our own files', () => {
    expect(new Set(IMAGES).size).toBe(6)
    for (const src of IMAGES) {
      expect(src).toMatch(/^\/badges\/[a-z-]+\.(svg|png)$/)
      expect(existsSync(file(src)), `${src} is in public`).toBe(true)
    }
  })

  test('an App Store badge is a plain drawing and a Google Play badge is a PNG', () => {
    for (const src of IMAGES) {
      const bytes = readFileSync(file(src))
      if (src.endsWith('.svg')) {
        const text = bytes.toString('utf8')
        expect(text.startsWith('<svg')).toBe(true)
        expect(text).not.toMatch(/<script|foreignObject|\son[a-z]+=|href=/i)
      } else {
        expect(bytes.subarray(0, 8).toString('latin1')).toBe('\x89PNG\r\n\x1a\n')
      }
    }
  })

  test('each language shows its own badges', () => {
    expect(en.badges.appStoreImgWhite).toContain('-en.')
    expect(en.badges.playImg).toContain('-en.')
    expect(es.badges.appStoreImgWhite).toContain('-es.')
    expect(es.badges.playImg).toContain('-es.')
  })

  test.each(['/', '/es', '/calculator', '/tax-calculator', '/barber-exam/texas', '/es/examen-de-barbero/texas'])(
    '%s loads no image from another site',
    (path) => {
      const html = render(path)
      const outside = [...html.matchAll(/<img[^>]*\ssrc="(https?:[^"]+)"/g)].map((m) => m[1])
      expect(outside).toEqual([])
      expect(html).toMatch(/<img[^>]*src="\/badges\/app-store-white-e[ns]\.svg"/)
      expect(html).toMatch(/<img[^>]*src="\/badges\/google-play-e[ns]\.png"/)
    },
  )
})
