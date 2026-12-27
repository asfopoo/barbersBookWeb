// IndexNow (https://www.indexnow.org): a way to tell Bing, and the search
// engines that share with it, which pages changed the moment a release is
// live, instead of waiting for them to come and look. The AI assistants that
// search with Bing find new pages the same way.
//
// How it fits together:
//  1. The build (scripts/prerender.mjs) takes a fingerprint of every page in
//     the sitemap and compares it with the record the live site holds
//     (/indexnow-manifest.json). What differs goes in /indexnow.json.
//  2. When the host says a production release is live, GitHub runs
//     scripts/indexnow-submit.mjs, which reads the live /indexnow.json and
//     sends it (.github/workflows/indexnow.yml).
//
// The same record gives each page in the sitemap the day it last changed,
// not the day of the latest build.
import { SITE_URL } from './seo'

/**
 * Not a secret: IndexNow asks for a key that anyone can read at
 * /<key>.txt on the site (public/), to show the sender runs the site.
 */
export const INDEXNOW_KEY = 'c996479ed615379e8177a1ac101ed551'

/** Each page's fingerprint and the day (YYYY-MM-DD) it last changed, by address. */
export type Manifest = Record<string, { hash: string; lastmod: string }>

// A built file's name ends in eight characters that change whenever any code
// does: /assets/index-D0pL8a6m.js. They say nothing about the page.
const BUILT_FILE = /(\/assets\/[^"'\s)]*)-[A-Za-z0-9_-]{8}(\.[a-z0-9]+)(?=["'\s)])/g

/** What a page says, with the build's own file names taken out. Two builds of the same page give the same text. */
export function fingerprint(html: string): string {
  return html.replace(BUILT_FILE, '$1$2')
}

const onThisSite = (url: string): boolean => url === SITE_URL || url.startsWith(`${SITE_URL}/`)
const DAY = /^\d{4}-\d{2}-\d{2}$/

/** The record as the live site serves it, or null when it is missing or not what it should be. */
export function readManifest(raw: unknown): Manifest | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  for (const [url, entry] of Object.entries(raw as Record<string, unknown>)) {
    const e = entry as { hash?: unknown; lastmod?: unknown } | null
    if (!onThisSite(url) || typeof e !== 'object' || e === null) return null
    if (typeof e.hash !== 'string' || typeof e.lastmod !== 'string' || !DAY.test(e.lastmod)) return null
  }
  return raw as Manifest
}

/** The record for this build: a page that says the same keeps its day, any other gets today. */
export function nextManifest(pages: { url: string; hash: string }[], previous: Manifest | null, today: string): Manifest {
  const next: Manifest = {}
  for (const { url, hash } of pages) {
    const was = previous?.[url]
    next[url] = { hash, lastmod: was && was.hash === hash ? was.lastmod : today }
  }
  return next
}

/** Pages that are new, that changed, or that are gone. With no earlier record, every page. */
export function changedUrls(previous: Manifest | null, next: Manifest): string[] {
  const changed = Object.keys(next).filter((url) => previous?.[url]?.hash !== next[url].hash)
  const gone = Object.keys(previous ?? {}).filter((url) => !(url in next))
  return [...changed, ...gone].sort()
}

/** What /indexnow.json holds: the release it belongs to, and the request IndexNow takes. */
export function submission(commit: string, urls: string[]) {
  return {
    commit,
    host: new URL(SITE_URL).host,
    key: INDEXNOW_KEY,
    keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
    urlList: urls.filter(onThisSite),
  }
}
