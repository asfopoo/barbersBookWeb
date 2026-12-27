// The tax calculator's pages: one for each state the engine covers, in
// English and Spanish, and one in each language that lists them. This file is
// read on every page of the site (seo.ts, the footer), so it holds names and
// addresses only. The engine and the calculator itself are fetched on a tax
// page alone (see App.tsx).

import type { StateCode } from './state'

export type TaxLang = 'en' | 'es'

export type StatePage = {
  code: StateCode
  name: Record<TaxLang, string>
  // The last part of the page's address.
  slug: Record<TaxLang, string>
  // False where the state has no income tax on what a barber earns.
  incomeTax: boolean
}

// Lower case, no accents, hyphens between words.
const slugOf = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z]+/g, '-')

// The Spanish name is given only where it differs.
const state = (code: StateCode, en: string, es = en, incomeTax = true): StatePage => ({
  code,
  name: { en, es },
  slug: { en: slugOf(en), es: slugOf(es) },
  incomeTax,
})

const NONE = false

// In the order of the English names. A state the engine does not cover yet
// has no page: seven wait for their 2026 forms (see COMING).
export const STATE_PAGES: StatePage[] = [
  state('AK', 'Alaska', 'Alaska', NONE),
  state('AZ', 'Arizona'),
  state('CA', 'California'),
  state('CO', 'Colorado'),
  state('CT', 'Connecticut'),
  state('DE', 'Delaware'),
  state('FL', 'Florida', 'Florida', NONE),
  state('GA', 'Georgia'),
  state('HI', 'Hawaii', 'Hawái'),
  state('IL', 'Illinois'),
  state('IN', 'Indiana'),
  state('IA', 'Iowa'),
  state('KS', 'Kansas'),
  state('KY', 'Kentucky'),
  state('LA', 'Louisiana', 'Luisiana'),
  state('ME', 'Maine'),
  state('MA', 'Massachusetts'),
  state('MI', 'Michigan'),
  state('MN', 'Minnesota'),
  state('MS', 'Mississippi'),
  state('MO', 'Missouri'),
  state('MT', 'Montana'),
  state('NE', 'Nebraska'),
  state('NV', 'Nevada', 'Nevada', NONE),
  state('NH', 'New Hampshire', 'Nuevo Hampshire', NONE),
  state('NJ', 'New Jersey', 'Nueva Jersey'),
  state('NM', 'New Mexico', 'Nuevo México'),
  state('NY', 'New York', 'Nueva York'),
  state('NC', 'North Carolina', 'Carolina del Norte'),
  state('ND', 'North Dakota', 'Dakota del Norte'),
  state('OH', 'Ohio'),
  state('OK', 'Oklahoma'),
  state('PA', 'Pennsylvania', 'Pensilvania'),
  state('RI', 'Rhode Island'),
  state('SC', 'South Carolina', 'Carolina del Sur'),
  state('SD', 'South Dakota', 'Dakota del Sur', NONE),
  state('TN', 'Tennessee', 'Tennessee', NONE),
  state('TX', 'Texas', 'Texas', NONE),
  state('VT', 'Vermont'),
  state('VA', 'Virginia'),
  state('WA', 'Washington', 'Washington', NONE),
  state('WV', 'West Virginia', 'Virginia Occidental'),
  state('WI', 'Wisconsin'),
  state('WY', 'Wyoming', 'Wyoming', NONE),
]

// States with no page yet, by name, for the page that lists the others.
export const COMING: Record<TaxLang, string[]> = {
  en: ['Alabama', 'Arkansas', 'Idaho', 'Maryland', 'Oregon', 'Utah', 'Washington, D.C.'],
  es: ['Alabama', 'Arkansas', 'Idaho', 'Maryland', 'Oregón', 'Utah', 'Washington D. C.'],
}

const BY_CODE = new Map(STATE_PAGES.map((page) => [page.code, page]))

export function statePage(code: StateCode): StatePage {
  return BY_CODE.get(code)!
}

export const TAX_HUB_PATH: Record<TaxLang, string> = {
  en: '/tax-calculator',
  es: '/es/calculadora-de-impuestos',
}

export function taxPagePath(lang: TaxLang, code: StateCode): string {
  return `${TAX_HUB_PATH[lang]}/${statePage(code).slug[lang]}`
}

// Every tax page in every language, for the router and the prerenderer. A
// page with no state is the one that lists them.
export type TaxPage = { lang: TaxLang; code: StateCode | null; path: string }

export const TAX_PAGES: TaxPage[] = (['en', 'es'] as const).flatMap((lang) => [
  { lang, code: null, path: TAX_HUB_PATH[lang] },
  ...STATE_PAGES.map(({ code }) => ({ lang, code, path: taxPagePath(lang, code) })),
])

// Store links name a state page by its code in both languages (tax-tx), and
// the list page as tax. See lib/storeLinks.ts.
export const taxCampaign = (code: StateCode | null) => (code ? `tax-${code.toLowerCase()}` : 'tax')

// What a browser tab, a search result and a link preview show for a page.
// The heading is the page's own h1. A search result cuts a title off past 70
// characters and a description past 160 (searchSnippets.test.ts holds every
// page to both), so the longest state name has to fit: the Spanish titles
// leave the site's name out, and a description names the state once where
// twice would not fit.
const HUB_COPY = {
  en: {
    heading: 'Barber tax calculator by state',
    title: "Barber Tax Calculator by State (2026) | Barber's Book",
    description:
      'Pick your state and estimate what a self-employed barber owes for 2026: self-employment tax, federal and state income tax. An estimate, not tax advice.',
    summary:
      'Pick your state and estimate what a self-employed barber owes for 2026: self-employment tax, federal income tax and state income tax, plus what to pay ahead in 2027. An estimate, not tax advice.',
  },
  es: {
    heading: 'Calculadora de impuestos para barberos por estado',
    title: 'Calculadora de impuestos para barberos por estado (2026)',
    description:
      'Elige tu estado y calcula lo que debe en 2026 un barbero que trabaja por su cuenta: impuestos federales y el impuesto estatal. Un estimado, no asesoría fiscal.',
    summary:
      'Elige tu estado y calcula lo que debe en 2026 un barbero que trabaja por su cuenta: el impuesto sobre el trabajo por cuenta propia, el impuesto federal sobre los ingresos y el impuesto estatal, y cuánto pagar por adelantado en 2027. Un estimado, no asesoría fiscal.',
  },
}

const STATE_COPY = {
  en: {
    heading: (name: string) => `${name} barber tax calculator`,
    title: (name: string) => `${name} Barber Tax Calculator 2026 | Barber's Book`,
    description: (name: string, incomeTax: boolean) =>
      incomeTax
        ? `What a self-employed barber in ${name} owes for 2026: self-employment tax, federal and ${name} income tax. An estimate, not tax advice.`
        : `${name} has no income tax on earnings. What self-employed barbers owe for 2026: self-employment tax and federal income tax. An estimate, not tax advice.`,
  },
  es: {
    heading: (name: string) => `Calculadora de impuestos para barberos en ${name}`,
    title: (name: string) => `Calculadora de impuestos para barberos en ${name} (2026)`,
    description: (name: string, incomeTax: boolean) =>
      incomeTax
        ? `Lo que debe en 2026 un barbero que trabaja por su cuenta en ${name}: impuestos federales y el impuesto estatal. Un estimado, no asesoría fiscal.`
        : `${name} no cobra impuesto estatal sobre lo que ganas. Lo que debe al IRS en 2026 un barbero que trabaja por su cuenta. Un estimado, no asesoría fiscal.`,
  },
}

export type TaxPageMeta = {
  heading: string
  title: string
  description: string
  // The description at full length, for the summary AI assistants read
  // (llms.ts), which has no limit. Only the page that lists the states has one.
  summary?: string
  // The same page in each language.
  alternates: Record<TaxLang, string>
}

export function taxPageMeta({ lang, code }: Pick<TaxPage, 'lang' | 'code'>): TaxPageMeta {
  if (!code) return { ...HUB_COPY[lang], alternates: TAX_HUB_PATH }
  const page = statePage(code)
  const copy = STATE_COPY[lang]
  const name = page.name[lang]
  return {
    heading: copy.heading(name),
    title: copy.title(name),
    description: copy.description(name, page.incomeTax),
    alternates: { en: taxPagePath('en', code), es: taxPagePath('es', code) },
  }
}
