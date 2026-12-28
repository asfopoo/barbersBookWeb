import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { DICTS, GUIDE_PAGES, GUIDES } from './i18n'
import type { GuideId } from './i18n/guides'
import { APP_STORE_URL, PLAY_URL } from './lib/storeLinks'
import { isClientRoute, setsOwnTitle } from './routes'
import { EXAM_PAGES, examPageMeta, type ExamCode } from './exam/pages'
import { TAX_HUB_PATH, TAX_PAGES, taxPageMeta } from './tax/pages'
import { LEGAL_PAGES, LEGAL_PATH, type LegalId } from './legal/pages'
import type { StateCode } from './tax/state'

export const SITE_URL = 'https://www.thebarbersbook.com'
export const OG_IMAGE = `${SITE_URL}/og.png`

export type RouteMeta = {
  path: string
  title: string
  description: string
  // pages crawlers should find; anything else is left out of the sitemap
  indexable: boolean
  lang: 'en' | 'es'
  // translations of this page, keyed by hreflang
  alternates?: Record<string, string>
  // set on guide pages (see src/i18n/guides.ts)
  guide?: GuideId
  // set on the tax calculator's pages (see src/tax/pages.ts); no state on the
  // page that lists them
  tax?: { code: StateCode | null }
  // set on the exam practice pages (see src/exam/pages.ts)
  exam?: { code: ExamCode }
}

const HOME_ALTERNATES = { en: '/', es: '/es', 'x-default': '/' }

// The legal documents, one page per language (see src/legal/pages.ts).
const LEGAL_META: Record<LegalId, Record<'en' | 'es', { title: string; description: string }>> = {
  privacy: {
    en: { title: "Privacy Policy | Barber's Book", description: "How Barber's Book collects, uses and protects your data." },
    es: { title: "Política de privacidad | Barber's Book", description: "Cómo Barber's Book recopila, usa y protege tus datos." },
  },
  terms: {
    en: {
      title: "Terms of Service | Barber's Book",
      description: "The terms that apply when you use the Barber's Book app and booking pages.",
    },
    es: {
      title: "Términos del servicio | Barber's Book",
      description: "Los términos que aplican cuando usas la app Barber's Book y las páginas de reservas.",
    },
  },
  cookies: {
    en: {
      title: "Cookie Policy | Barber's Book",
      description: "What the Barber's Book website, booking pages and app keep on your device, and why.",
    },
    es: {
      title: "Política de cookies | Barber's Book",
      description: "Lo que el sitio web, las páginas de reservas y la app de Barber's Book guardan en tu dispositivo, y por qué.",
    },
  },
}

const LEGAL_ROUTES: RouteMeta[] = LEGAL_PAGES.map(({ id, lang, path }) => ({
  path,
  ...LEGAL_META[id][lang],
  indexable: true,
  lang,
  alternates: { en: LEGAL_PATH[id].en, es: LEGAL_PATH[id].es, 'x-default': LEGAL_PATH[id].en },
}))

// Guide pages take their title and description from the guide copy.
const GUIDE_ROUTES: RouteMeta[] = GUIDE_PAGES.map(({ lang, id, path }) => ({
  path,
  title: GUIDES[lang].guides[id].metaTitle,
  description: GUIDES[lang].guides[id].metaDescription,
  indexable: true,
  lang,
  alternates: {
    en: GUIDES.en.guides[id].path,
    es: GUIDES.es.guides[id].path,
    'x-default': GUIDES.en.guides[id].path,
  },
  guide: id,
}))

// The tax calculator: a page that lists the states and a page for each.
const TAX_ROUTES: RouteMeta[] = TAX_PAGES.map(({ lang, code, path }) => {
  const meta = taxPageMeta({ lang, code })
  return {
    path,
    title: meta.title,
    description: meta.description,
    indexable: true,
    lang,
    alternates: { ...meta.alternates, 'x-default': meta.alternates.en },
    tax: { code },
  }
})

// Exam practice: a state's page in each language.
const EXAM_ROUTES: RouteMeta[] = EXAM_PAGES.map(({ lang, code, path }) => {
  const meta = examPageMeta({ lang, code })
  return {
    path,
    title: meta.title,
    description: meta.description,
    indexable: true,
    lang,
    alternates: { ...meta.alternates, 'x-default': meta.alternates.en },
    exam: { code },
  }
})

// Public pages that get prerendered to static HTML at build time.
export const ROUTES: RouteMeta[] = [
  {
    path: '/',
    title: "Barber's Book | Free App for Barbers: Income, Booking, Taxes",
    description:
      'The free app for barbers. Log a cut in seconds, see your real take-home after shop cut and expenses, share a booking link and know what to set aside for taxes.',
    indexable: true,
    lang: 'en',
    alternates: HOME_ALTERNATES,
  },
  {
    path: '/es',
    title: "Barber's Book | App gratis para barberos: ingresos, citas e impuestos",
    description:
      'La app gratis para barberos. Registra un corte en segundos, ve lo que te queda, comparte tu enlace de reservas y ten claro cuánto apartar para impuestos.',
    indexable: true,
    lang: 'es',
    alternates: HOME_ALTERNATES,
  },
  ...GUIDE_ROUTES,
  ...TAX_ROUTES,
  ...EXAM_ROUTES,
  ...LEGAL_ROUTES,
]

// A real page's address typed in another case (/FAQ), or null. Addresses tell
// upper case from lower, so such a visitor lands on the not-found page; it
// uses this to send them on.
export function pageInAnotherCase(pathname: string): string | null {
  const lower = pathname.toLowerCase()
  return lower !== pathname && ROUTES.some((route) => route.path === lower) ? lower : null
}

// The not-found page (pages/NotFound.tsx), written to 404.html. Not in ROUTES:
// it has no address of its own and stays out of the sitemap.
export const NOT_FOUND = {
  lang: 'en' as const,
  title: DICTS.en.notFound.metaTitle,
  description: DICTS.en.notFound.body,
}

// Empty pages the browser-only routes start from (vercel.json sends each
// route to one). `preview` shells carry the tags a messaging app reads to
// draw a link preview; none of them is for search engines.
export type Shell = { file: string; lang: 'en' | 'es'; title: string; description: string; preview: boolean }

export const SHELLS: Shell[] = [
  { file: 'spa.html', lang: 'en', title: ROUTES[0].title, description: ROUTES[0].description, preview: false },
  ...(['en', 'es'] as const).map((lang) => ({
    file: lang === 'es' ? 'spa-invite-es.html' : 'spa-invite.html',
    lang,
    title: DICTS[lang].referral.shareTitle,
    description: DICTS[lang].referral.shareDescription,
    preview: true,
  })),
]

const ORGANIZATION = {
  '@type': 'Organization',
  name: "Barber's Book",
  legalName: 'EAN Solutions LLC',
  url: SITE_URL,
  logo: `${SITE_URL}/favicon.png`,
  email: 'support@thebarbersbook.com',
  sameAs: ['https://www.instagram.com/barbers_book/', 'https://www.tiktok.com/@barbers_book'],
}

// Structured data for the home pages (SoftwareApplication + Organization).
// Both offers are listed so a reader of this data sees the app is free to use
// and what Premium costs. The Premium price is the United States price; the
// stores set it per country, so only the English page states it. Premium
// Protect is sold in the United States only, so both pages state its price.
const homeJsonLd = (route: RouteMeta) => {
  const pricing = DICTS[route.lang].pricing
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: "Barber's Book",
      operatingSystem: 'iOS, Android',
      applicationCategory: 'BusinessApplication',
      description: route.description,
      inLanguage: ['en', 'es'],
      url: SITE_URL + route.path,
      offers: [
        {
          '@type': 'Offer',
          name: pricing.freeName,
          price: '0',
          priceCurrency: 'USD',
          description: pricing.freeFeatures.join('. '),
        },
        {
          '@type': 'Offer',
          name: pricing.premiumName,
          // The Spanish page carries no figure: most of its readers pay a
          // local price, not the United States one.
          ...(route.lang === 'en'
            ? {
                price: '4.99',
                priceCurrency: 'USD',
                priceSpecification: {
                  '@type': 'UnitPriceSpecification',
                  price: '4.99',
                  priceCurrency: 'USD',
                  unitText: 'month',
                },
                eligibleRegion: { '@type': 'Country', name: 'US' },
              }
            : {}),
          description: `${pricing.premiumNote} ${pricing.premiumLead} ${pricing.premiumFeatures.join('. ')}`,
        },
        {
          '@type': 'Offer',
          name: pricing.protectName,
          // Sold in the United States only, in dollars, so both languages state it.
          price: '12.99',
          priceCurrency: 'USD',
          priceSpecification: {
            '@type': 'UnitPriceSpecification',
            price: '12.99',
            priceCurrency: 'USD',
            unitText: 'month',
          },
          eligibleRegion: { '@type': 'Country', name: 'US' },
          description: `${pricing.protectNote} ${pricing.protectLead} ${pricing.protectFeatures.join('. ')}`,
        },
      ],
      featureList: [
        ...pricing.freeFeatures,
        ...pricing.premiumFeatures.map((f) => `${pricing.premiumName}: ${f}`),
        ...pricing.protectFeatures.map((f) => `${pricing.protectName}: ${f}`),
      ],
      // The plain store addresses: this describes the app, it is not a link someone taps.
      downloadUrl: [APP_STORE_URL, PLAY_URL],
      publisher: ORGANIZATION,
    },
    { '@context': 'https://schema.org', ...ORGANIZATION },
  ]
}

// Structured data for a guide page: the page itself, its questions and
// answers (the same text the page shows), and where it sits in the site.
const guideJsonLd = (route: RouteMeta, id: GuideId) => {
  const dict = GUIDES[route.lang]
  const guide = dict.guides[id]
  const url = SITE_URL + route.path
  const home = SITE_URL + (route.lang === 'es' ? '/es' : '/')
  const data: Record<string, unknown>[] = []

  if (id !== 'faq') {
    data.push({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: guide.title,
      description: guide.metaDescription,
      inLanguage: route.lang,
      url,
      mainEntityOfPage: url,
      image: OG_IMAGE,
      datePublished: dict.updatedIso,
      dateModified: dict.updatedIso,
      author: ORGANIZATION,
      publisher: ORGANIZATION,
    })
  }
  if (guide.calculator) {
    data.push({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: guide.title,
      description: guide.metaDescription,
      inLanguage: route.lang,
      url,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Any',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    })
  }
  if (guide.faq) {
    data.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: route.lang,
      url,
      dateModified: dict.updatedIso,
      mainEntity: guide.faq.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    })
  }
  data.push({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: "Barber's Book", item: home },
      { '@type': 'ListItem', position: 2, name: guide.navLabel, item: url },
    ],
  })
  return data
}

// Structured data for a tax calculator page: a free calculator, when it is
// a state's page, and where the page sits in the site.
const taxJsonLd = (route: RouteMeta, code: StateCode | null) => {
  const meta = taxPageMeta({ lang: route.lang, code })
  const url = SITE_URL + route.path
  const crumbs = [
    { name: "Barber's Book", item: SITE_URL + (route.lang === 'es' ? '/es' : '/') },
    { name: taxPageMeta({ lang: route.lang, code: null }).heading, item: SITE_URL + TAX_HUB_PATH[route.lang] },
  ]
  if (code) crumbs.push({ name: meta.heading, item: url })

  const data: Record<string, unknown>[] = []
  if (code) {
    data.push({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: meta.heading,
      description: meta.description,
      inLanguage: route.lang,
      url,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Any',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    })
  }
  data.push({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, i) => ({ '@type': 'ListItem', position: i + 1, ...crumb })),
  })
  return data
}

// Structured data for an exam practice page: a set of practice questions
// that costs nothing, and where the page sits in the site.
const examJsonLd = (route: RouteMeta, code: ExamCode) => {
  const meta = examPageMeta({ lang: route.lang, code })
  const url = SITE_URL + route.path
  const crumbs = [
    { name: "Barber's Book", item: SITE_URL + (route.lang === 'es' ? '/es' : '/') },
    { name: meta.label, item: url },
  ]
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Quiz',
      name: meta.heading,
      description: meta.description,
      inLanguage: route.lang,
      url,
      isAccessibleForFree: true,
      educationalUse: 'practice',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((crumb, i) => ({ '@type': 'ListItem', position: i + 1, ...crumb })),
    },
  ]
}

// Structured data for a prerendered page; none for the legal pages.
export function jsonLd(route: RouteMeta): Record<string, unknown>[] {
  if (route.guide) return guideJsonLd(route, route.guide)
  if (route.tax) return taxJsonLd(route, route.tax.code)
  if (route.exam) return examJsonLd(route, route.exam.code)
  if (route.path === '/' || route.path === '/es') return homeJsonLd(route)
  return []
}

// The title and description for an address, or null when the page sets its
// own: the invite, affiliate, ID check and holiday offer pages, and the
// not-found page that any unknown address gets.
export function metaFor(pathname: string): RouteMeta | null {
  const page = ROUTES.find((r) => r.path === pathname)
  if (page) return page
  if (setsOwnTitle(pathname)) return null
  return isClientRoute(pathname) ? ROUTES[0] : null
}

// Keeps the title and description in sync on client-side navigation. The
// prerendered HTML already has the right tags for the first load.
export function useRouteMeta() {
  const { pathname } = useLocation()

  useEffect(() => {
    const meta = metaFor(pathname)
    if (!meta) return
    document.title = meta.title
    document.documentElement.lang = meta.lang
    document.querySelector('meta[name="description"]')?.setAttribute('content', meta.description)
  }, [pathname])
}
