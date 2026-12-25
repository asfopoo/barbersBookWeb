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

  test('the summary for AI assistants tags its links too', () => {
    expect(llmsTxt()).toContain(playTag('en', 'llms'))
  })
})
