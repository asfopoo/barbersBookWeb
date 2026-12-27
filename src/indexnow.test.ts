import { describe, expect, test } from 'vitest'
import keyFile from '../public/c996479ed615379e8177a1ac101ed551.txt?raw'
import workflow from '../.github/workflows/indexnow.yml?raw'
import { INDEXNOW_KEY, changedUrls, fingerprint, nextManifest, readManifest, submission, type Manifest } from './indexnow'

const SITE = 'https://www.thebarbersbook.com'

// IndexNow tells Bing (and through it, the AI assistants that search with
// Bing) which pages changed, the moment a release is live. It only helps if it
// names the pages that really changed, so each page gets a fingerprint.
describe("a page's fingerprint", () => {
  const page = (asset: string, words: string) =>
    `<html><head><link rel="stylesheet" crossorigin href="/assets/index-${asset}.css"><script type="module" crossorigin src="/assets/index-${asset}.js"></script></head><body><h1>${words}</h1></body></html>`

  test('is the same when only the script and style file names changed, as they do on every build', () => {
    expect(fingerprint(page('D0pL8a6m', 'Texas barber tax'))).toBe(fingerprint(page('MWGfrtDW', 'Texas barber tax')))
  })

  test('is different when what the page says changed', () => {
    expect(fingerprint(page('D0pL8a6m', 'Texas barber tax'))).not.toBe(fingerprint(page('D0pL8a6m', 'Texas barber tax 2027')))
  })
})

describe('the record of what each page said, and since when', () => {
  const before: Manifest = {
    [`${SITE}/`]: { hash: 'home-1', lastmod: '2026-12-11' },
    [`${SITE}/faq`]: { hash: 'faq-1', lastmod: '2026-12-20' },
    [`${SITE}/gone`]: { hash: 'gone-1', lastmod: '2026-11-01' },
  }
  const pages = [
    { url: `${SITE}/`, hash: 'home-1' },
    { url: `${SITE}/faq`, hash: 'faq-2' },
    { url: `${SITE}/tax-calculator`, hash: 'tax-1' },
  ]
  const after = nextManifest(pages, before, '2026-12-27')

  test('a page that says the same keeps the day it last changed', () => {
    expect(after[`${SITE}/`]).toEqual({ hash: 'home-1', lastmod: '2026-12-11' })
  })

  test('a changed page and a new page get today', () => {
    expect(after[`${SITE}/faq`]).toEqual({ hash: 'faq-2', lastmod: '2026-12-27' })
    expect(after[`${SITE}/tax-calculator`]).toEqual({ hash: 'tax-1', lastmod: '2026-12-27' })
  })

  test('a page that is gone is dropped', () => {
    expect(Object.keys(after).sort()).toEqual([`${SITE}/`, `${SITE}/faq`, `${SITE}/tax-calculator`])
  })

  test('with no earlier record every page gets today', () => {
    expect(Object.values(nextManifest(pages, null, '2026-12-27')).map((p) => p.lastmod)).toEqual(['2026-12-27', '2026-12-27', '2026-12-27'])
  })

  test('what to tell the search engines: new, changed and gone pages, and nothing else', () => {
    expect(changedUrls(before, after)).toEqual([`${SITE}/faq`, `${SITE}/gone`, `${SITE}/tax-calculator`])
    expect(changedUrls(after, after)).toEqual([])
    expect(changedUrls(null, after)).toEqual([`${SITE}/`, `${SITE}/faq`, `${SITE}/tax-calculator`])
  })
})

describe('reading the record the live site holds', () => {
  test('takes a record of the right shape', () => {
    const good = { [`${SITE}/`]: { hash: 'abc', lastmod: '2026-12-11' } }
    expect(readManifest(good)).toEqual(good)
  })

  test('anything else counts as no record, so every page is treated as new', () => {
    for (const bad of [null, 'text', [], { [`${SITE}/`]: 'abc' }, { [`${SITE}/`]: { hash: 1, lastmod: '2026-12-11' } }, { [`${SITE}/`]: { hash: 'abc', lastmod: 'yesterday' } }, { 'https://elsewhere.example/': { hash: 'abc', lastmod: '2026-12-11' } }])
      expect(readManifest(bad)).toBeNull()
  })
})

describe('what is sent', () => {
  test('names the site, the key, where the key file is, and the pages', () => {
    expect(submission('abc123', [`${SITE}/faq`, `${SITE}/`])).toEqual({
      commit: 'abc123',
      host: 'www.thebarbersbook.com',
      key: INDEXNOW_KEY,
      keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`,
      urlList: [`${SITE}/faq`, `${SITE}/`],
    })
  })

  test('never names a page on another site', () => {
    expect(submission('abc123', [`${SITE}/faq`, 'https://elsewhere.example/x', 'https://www.thebarbersbook.com.evil.example/']).urlList).toEqual([`${SITE}/faq`])
  })

  test('the key file the search engines check holds the key and nothing else', () => {
    expect(INDEXNOW_KEY).toMatch(/^[a-f0-9]{32}$/)
    expect(keyFile).toBe(INDEXNOW_KEY)
  })
})

// Sending happens on GitHub, after the host says the release is live, and
// never from a preview or a build that failed.
test('pages are sent only after a production release is live', () => {
  expect(workflow).toMatch(/^on:\s*\n\s+deployment_status:/m)
  expect(workflow).toMatch(/github\.event\.deployment_status\.state == 'success'/)
  expect(workflow).toMatch(/github\.event\.deployment\.environment == 'Production'/)
  expect(workflow).toMatch(/node scripts\/indexnow-submit\.mjs\s*$/m)
  expect(workflow).not.toMatch(/--dry-run/)
})
