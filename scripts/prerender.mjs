// Renders the public pages to static HTML after `vite build`, so crawlers and
// link previews get real content and per-page tags. Also writes the empty
// page shells the browser-only routes start from (spa.html and the invite
// shells), 404.html for every address that does not exist, sitemap.xml, and
// the plain-text summaries for AI assistants (llms.txt and llms-full.txt).
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const serverEntry = path.join(root, 'dist-ssr', 'entry-server.js')

const { render, notFoundHead, notFoundSpanish, ROUTES, SHELLS, NOT_FOUND, jsonLd, llmsTxt, llmsFullTxt, SITE_URL, OG_IMAGE, fingerprint, nextManifest, changedUrls, readManifest, submission } = await import(pathToFileURL(serverEntry).href)

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')

const OG_LOCALE = { en: 'en_US', es: 'es_MX' }
const abs = (p) => SITE_URL + p

const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const NOINDEX = '<meta name="robots" content="noindex" />'

// What a messaging app or a social site reads to draw a link preview.
function previewTags({ title, description }) {
  return [
    `<meta property="og:site_name" content="Barber's Book" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:image" content="${OG_IMAGE}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:image" content="${OG_IMAGE}" />`,
  ]
}

function headTags(route) {
  const url = abs(route.path)
  const tags = [
    `<link rel="canonical" href="${url}" />`,
    ...Object.entries(route.alternates ?? {}).map(
      ([lang, p]) => `<link rel="alternate" hreflang="${lang}" href="${abs(p)}" />`,
    ),
    `<meta property="og:locale" content="${OG_LOCALE[route.lang]}" />`,
    ...Object.keys(route.alternates ?? {})
      .filter((l) => l !== 'x-default' && l !== route.lang)
      .map((l) => `<meta property="og:locale:alternate" content="${OG_LOCALE[l]}" />`),
    `<meta property="og:type" content="${route.guide && route.guide !== 'faq' ? 'article' : 'website'}" />`,
    `<meta property="og:url" content="${url}" />`,
    ...previewTags(route),
  ]
  for (const ld of jsonLd(route)) {
    tags.push(`<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`)
  }
  return tags.join('\n    ')
}

// The template with one page's language, title, description, extra head tags
// and body. The replacements are functions so a "$" in the copy (a price) is
// never read as a replacement pattern.
function html({ lang, title, description }, head, body) {
  return template
    .replace('<html lang="en">', () => `<html lang="${lang}">`)
    .replace(/<title>.*?<\/title>/s, () => `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content=".*?" \/>/s, () => `<meta name="description" content="${esc(description)}" />`)
    .replace('<!--seo-head-->', () => head)
    .replace('<!--app-html-->', () => body)
}

const page = (route) => html(route, headTags(route), render(route.path))

// Empty shells for the browser-only routes (invite links, Stripe redirects,
// admin). vercel.json sends each route to its shell. An invite shell carries
// preview tags, so a shared invite link shows a title and a picture.
for (const shell of SHELLS) {
  const head = [NOINDEX, `<meta property="og:locale" content="${OG_LOCALE[shell.lang]}" />`, ...(shell.preview ? previewTags(shell) : [])]
  fs.writeFileSync(path.join(dist, shell.file), html(shell, head.join('\n    '), ''))
  console.log(`wrote shell ${shell.file}`)
}

// The host serves this, with a 404 status, for any address that matches no
// file and no rule in vercel.json.
// It is one file for every wrong address, so it carries the Spanish page as
// well and shows it, before anything is drawn, to whoever should get it.
const notFound = html(NOT_FOUND, `${NOINDEX}\n    ${notFoundHead()}`, render('/404'))
const bodyEnd = notFound.lastIndexOf('</body>')
fs.writeFileSync(path.join(dist, '404.html'), `${notFound.slice(0, bodyEnd)}  ${notFoundSpanish()}\n  ${notFound.slice(bodyEnd)}`)
console.log('wrote 404.html')

// A fingerprint of each page in the sitemap, to tell which ones this build
// changed (src/indexnow.ts).
const fingerprints = []
for (const route of ROUTES) {
  const file = route.path === '/' ? 'index.html' : `${route.path.slice(1)}.html`
  const written = page(route)
  fs.mkdirSync(path.dirname(path.join(dist, file)), { recursive: true })
  fs.writeFileSync(path.join(dist, file), written)
  if (route.indexable) {
    fingerprints.push({ url: abs(route.path), hash: crypto.createHash('sha256').update(fingerprint(written)).digest('hex') })
  }
  console.log(`prerendered ${route.path} -> ${file}`)
}

// The record the live site holds of what each page said, and since when. Only
// a production build asks for it: a preview has nothing to compare against,
// and treats every page as new. INDEXNOW_PREVIOUS_FILE stands in for the live
// record when checking this by hand.
async function previousRecord() {
  try {
    if (process.env.INDEXNOW_PREVIOUS_FILE) {
      return readManifest(JSON.parse(fs.readFileSync(process.env.INDEXNOW_PREVIOUS_FILE, 'utf8')))
    }
    if (process.env.VERCEL_ENV !== 'production') return null
    const res = await fetch(`${SITE_URL}/indexnow-manifest.json`, { signal: AbortSignal.timeout(10_000) })
    return res.ok ? readManifest(await res.json()) : null
  } catch {
    return null
  }
}

const today = new Date().toISOString().slice(0, 10)
const previous = await previousRecord()
const record = nextManifest(fingerprints, previous, today)
const changed = changedUrls(previous, record)
fs.writeFileSync(path.join(dist, 'indexnow-manifest.json'), JSON.stringify(record))
fs.writeFileSync(path.join(dist, 'indexnow.json'), JSON.stringify(submission(process.env.VERCEL_GIT_COMMIT_SHA ?? '', changed)))
console.log(`indexnow: ${changed.length} of ${fingerprints.length} pages changed${previous ? '' : ' (no earlier record)'}`)
const urls = ROUTES.filter((r) => r.indexable)
  .map((r) => {
    const alts = Object.entries(r.alternates ?? {})
      .map(([lang, p]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${abs(p)}" />`)
      .join('')
    return `  <url><loc>${abs(r.path)}</loc><lastmod>${record[abs(r.path)].lastmod}</lastmod>${alts}</url>`
  })
  .join('\n')
fs.writeFileSync(
  path.join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`,
)

// Plain-text versions of the same facts and guides, for AI assistants.
fs.writeFileSync(path.join(dist, 'llms.txt'), llmsTxt())
fs.writeFileSync(path.join(dist, 'llms-full.txt'), llmsFullTxt())
console.log('wrote llms.txt and llms-full.txt')

fs.rmSync(path.join(root, 'dist-ssr'), { recursive: true, force: true })
