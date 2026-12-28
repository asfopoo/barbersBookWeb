/// <reference types="node" />
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'
import { render } from './entry-server'

// The Cookie Policy is a list of facts about this site, the booking pages and
// the app. The page that was live through 2026 said free users see ads and
// named Google Analytics, long after both stopped being true. These tests hold
// the page to what this repository's code does, so the next change to what the
// site keeps in a browser fails here until the policy says so too.
//
// The booking pages and the app live in other repositories. Their lines in the
// policy were checked by hand on 2026-12-27 and are not held by a test.

const SRC = fileURLToPath(new URL('.', import.meta.url))

const policy = render('/cookies')
  .replace(/<footer[\s\S]*$/, '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&#x27;/g, "'")
  .replace(/&quot;/g, '"')
  .replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ')

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = `${dir}${name}`
    if (statSync(path).isDirectory()) return sourceFiles(`${path}/`)
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path.slice(SRC.length)] : []
  })
}

describe('Cookie Policy', () => {
  test('says nothing the site and app stopped doing', () => {
    expect(policy).not.toMatch(/Google Analytics|AdMob|free tier|ad-free|we display advertisements|Advertising Networks/i)
    // Since 1.20.1 the store badges are our own files.
    expect(policy).not.toMatch(/badges/i)
    expect(policy).toContain('The app does not show ads')
  })

  test('names the company and the three places it covers', () => {
    expect(policy).toContain('EAN Solutions LLC')
    expect(policy).not.toContain('eansolutions llc')
    expect(policy).toContain('thebarbersbook.com')
    expect(policy).toContain('app.thebarbersbook.com')
    expect(policy).toContain('mobile app')
  })

  // What each file that touches the browser's storage obliges the policy to say.
  const KEEPERS: Record<string, RegExp | null> = {
    'lib/analytics.ts': /Analytics \(PostHog\):.*random ID/,
    'exam/kept.ts': /exam practice page keeps your progress/,
    'pages/exam/ExamPractice.tsx': /exam practice page keeps your progress/,
    // The owner's own console (/admin), not a page a visitor can use.
    'lib/adminApi.ts': null,
  }

  test('every file that keeps something in the browser is in the policy', () => {
    const keepers = sourceFiles(SRC)
      .filter((path) => /\b(localStorage|sessionStorage|indexedDB)\b|document\.cookie/.test(readFileSync(`${SRC}${path}`, 'utf8')))
      .sort()
    // A new name here means a new thing kept in the visitor's browser: add it
    // to src/pages/CookiePolicy.tsx first, then to KEEPERS.
    expect(keepers).toEqual(Object.keys(KEEPERS).sort())
    for (const words of Object.values(KEEPERS)) if (words) expect(policy).toMatch(words)
  })

  test('says the screen is not recorded only while the analytics has recording off', () => {
    expect(policy).toContain('We do not record your screen')
    const analytics = readFileSync(`${SRC}lib/analytics.ts`, 'utf8')
    expect(analytics).toContain('disable_session_recording: true')
    expect(analytics).toContain('posthog-js/dist/module.slim')
  })

  test('every other company the page itself loads from is named', () => {
    const page = readFileSync(`${SRC}../index.html`, 'utf8')
    const hosts = [...page.matchAll(/<(?:link|script|img)[^>]*\s(?:href|src)="https?:\/\/([^/"]+)/g)]
      .map((m) => m[1])
      .filter((host) => !host.endsWith('thebarbersbook.com'))
    // A new host here is a new company that sees every visitor's request:
    // name it in section 4 of the policy first.
    expect([...new Set(hosts)].sort()).toEqual(['fonts.googleapis.com', 'fonts.gstatic.com'])
    expect(policy).toMatch(/loads its fonts from Google Fonts/)
  })
})
