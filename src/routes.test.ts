import { describe, expect, test } from 'vitest'
import vercel from '../vercel.json'
import robots from '../public/robots.txt?raw'
import appSource from './App.tsx?raw'
import { CLIENT_ROUTES, isClientRoute } from './routes'
import { ROUTES, metaFor } from './seo'

// Three places have to agree on which addresses exist: the app's routes, the
// prerendered files, and vercel.json, which sends each browser-only address
// to a page shell. Anything else must fall through to the not-found page with
// a real 404, so no rule may catch every address.

// One real address for each browser-only route.
const EXAMPLES: Record<string, string[]> = {
  '/r/:code': ['/r/MARCUS7K4'],
  '/es/r/:code': ['/es/r/MARCUS7K4'],
  '/a/:token': ['/a/0123456789abcdef'],
  '/stripe-return': ['/stripe-return'],
  '/stripe-refresh': ['/stripe-refresh'],
  '/id-check-return': ['/id-check-return'],
  '/holiday-offer': ['/holiday-offer'],
  '/admin/*': [
    '/admin',
    '/admin/login',
    '/admin/passkey-setup',
    '/admin/passkeys',
    '/admin/users',
    '/admin/users/42',
    '/admin/no-show',
  ],
}

const shellFor = (path: string) =>
  vercel.rewrites.find((rule) => new RegExp(`^${rule.source}$`).test(path))?.destination

describe('browser-only addresses', () => {
  test('every one has an example here', () => {
    expect(Object.keys(EXAMPLES).sort()).toEqual([...CLIENT_ROUTES].sort())
  })

  test('every one is sent to a page shell by vercel.json', () => {
    for (const path of Object.values(EXAMPLES).flat()) {
      expect(shellFor(path), path).toMatch(/^\/spa/)
    }
  })

  test('every one is a route in the app', () => {
    for (const pattern of CLIENT_ROUTES) {
      expect(isClientRoute(EXAMPLES[pattern][0]), pattern).toBe(true)
    }
    expect(appSource).toContain("from './routes'")
  })

  test('invite links get the shell that carries a share preview, in their language', () => {
    expect(shellFor('/r/MARCUS7K4')).toBe('/spa-invite')
    expect(shellFor('/es/r/MARCUS7K4')).toBe('/spa-invite-es')
  })
})

describe('an address that does not exist', () => {
  const wrong = ['/no-such-page', '/es/no-existe', '/faq/extra', '/r', '/book/somebody', '/calculator.php']

  test('is not sent to a page shell, so the host answers 404 with the not-found page', () => {
    for (const path of wrong) expect(shellFor(path), path).toBeUndefined()
  })

  test('is not a route in the app either', () => {
    for (const path of wrong) expect(isClientRoute(path), path).toBe(false)
  })

  test('does not borrow the home page title', () => {
    expect(metaFor('/no-such-page')).toBeNull()
  })
})

describe('an invite page', () => {
  test('keeps the title of its share preview instead of the home page title', () => {
    expect(metaFor('/r/MARCUS7K4')).toBeNull()
    expect(metaFor('/es/r/MARCUS7K4')).toBeNull()
  })
})

describe('page titles', () => {
  test('a prerendered page has its own', () => {
    expect(metaFor('/faq')?.title).toBe(ROUTES.find((r) => r.path === '/faq')!.title)
  })

  test('a browser-only page that sets none shows the home title', () => {
    expect(metaFor('/stripe-return')).toBe(ROUTES[0])
  })
})

describe('robots.txt', () => {
  test('keeps both invite addresses out of search', () => {
    expect(robots).toMatch(/^Disallow: \/r\/$/m)
    expect(robots).toMatch(/^Disallow: \/es\/r\/$/m)
  })

  test('lets link-preview fetchers read an invite page, or a shared invite shows no preview', () => {
    const group = robots.split(/\n\s*\n/).find((block) => /User-agent: facebookexternalhit/i.test(block)) ?? ''

    expect(group).toMatch(/User-agent: Twitterbot/i)
    expect(group).not.toMatch(/Disallow: \/r\//)
    expect(group).not.toMatch(/Disallow: \/es\/r\//)
  })
})

describe('what the host is trusted to do', () => {
  // With no rule that catches every address, a page address with a slash or
  // .html on the end is found only because the host redirects it first.
  test('it redirects a slash or .html on the end to the plain address', () => {
    expect(vercel.trailingSlash).toBe(false)
    expect(vercel.cleanUrls).toBe(true)
  })

  test('an invite or affiliate link with something after the code is a wrong address', () => {
    for (const path of ['/r/MARCUS7K4/extra', '/es/r/MARCUS7K4/extra', '/a/0123456789abcdef/extra', '/a/b/c/d']) {
      expect(vercel.rewrites.find((rule) => new RegExp(`^${rule.source}$`).test(path))).toBeUndefined()
    }
  })
})
