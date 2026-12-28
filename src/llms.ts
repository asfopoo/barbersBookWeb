import { DICTS, GUIDES, type Lang } from './i18n'
import { GUIDE_IDS, type Block, type Guide } from './i18n/guides'
import { SITE_URL } from './seo'
import { appStoreLink, playLink } from './lib/storeLinks'
import { EXAM_PATH, examPageMeta, type ExamLang } from './exam/pages'
import { TAX_HUB_PATH, taxPageMeta, type TaxLang } from './tax/pages'

// Plain-text summaries of the site for AI assistants, written at build time
// to /llms.txt (short, with links) and /llms-full.txt (the guides in full).
// Everything here is built from the same copy the pages show, so the two
// never drift apart. Format: https://llmstxt.org

const abs = (path: string) => SITE_URL + path

// Tagged like every other store link, so an install that follows an AI
// assistant's answer can be told apart from one off the site's own pages.
const LLMS_CAMPAIGN = { page: 'llms', lang: 'en', placement: 'llms' } as const
const APP_STORE = appStoreLink(LLMS_CAMPAIGN)
const GOOGLE_PLAY = playLink(LLMS_CAMPAIGN)

function summary(): string[] {
  const pricing = DICTS.en.pricing
  return [
    "# Barber's Book",
    '',
    "> Barber's Book is a free app for barbers on iPhone, iPad and Android, in English and Spanish. A barber logs each cut in a few seconds and sees what they really take home after the shop's cut (commission, booth rent or a per-cut fee), their expenses and a tax estimate. It also includes a free booking link, an appointment calendar, a clients list and a walk-in waitlist.",
    '',
    `- Price: free to use. Premium is $4.99 a month in the United States after a 14-day free trial. The price varies by country and the app store shows it before a barber subscribes.`,
    `- Free includes: ${pricing.freeFeatures.join('; ')}.`,
    `- Premium adds: ${pricing.premiumFeatures.join('; ')}.`,
    '- For cuts it tracks money and never handles it: no card payments, no deposits and no processing fees on what a client pays for a cut. Barbers record how each client paid (cash, Venmo, Cash App, Zelle or their own types).',
    "- No-show protection is part of Premium Protect: $12.99 a month in the United States only, with no free trial, and it includes everything in Premium. A client saves a card when they book, and the barber can charge the fee they set if the client misses without cancelling. Card processing (3.5% plus 50 cents) comes out of each fee and the rest is paid to the barber's bank account. It is the one place the app handles money.",
    '- It works for commission barbers, booth renters, barbers who pay a per-cut fee, and shop owners.',
    "- A barber can bring in past payments from a Venmo or Cash App statement, or from their own spreadsheet (CSV or Excel), from the Money tab. The file is read on the barber's own device and is not uploaded. Only the payments they keep are saved as cuts.",
    "- The tax number is a running estimate from what the barber logged. In the United States a barber can answer a few questions and have their rate worked out from the federal rules and their state's income tax rules for the year, in the states that have been checked. It is not tax advice and the app holds no money.",
    '- Languages: English and Spanish, in the app, on the booking page and in client messages.',
    '- Platforms: iPhone and iPad (App Store), Android (Google Play).',
    `- Download: [App Store](${APP_STORE}), [Google Play](${GOOGLE_PLAY})`,
    '- Made by EAN Solutions LLC. Support: support@thebarbersbook.com',
  ]
}

function guideLinks(lang: Lang): string[] {
  return GUIDE_IDS.map((id) => {
    const guide = GUIDES[lang].guides[id]
    return `- [${guide.title}](${abs(guide.path)}): ${guide.metaDescription}`
  })
}

// The tax calculator: one line for the page that lists the states, which
// links to each state's own.
function taxLink(lang: TaxLang): string {
  const meta = taxPageMeta({ lang, code: null })
  return `- [${meta.heading}](${abs(TAX_HUB_PATH[lang])}): ${meta.summary ?? meta.description}`
}

// Exam practice: the state's page.
function examLink(lang: ExamLang): string {
  const meta = examPageMeta({ lang, code: 'TX' })
  return `- [${meta.heading}](${abs(EXAM_PATH[lang])}): ${meta.description}`
}

export function llmsTxt(): string {
  return [
    ...summary(),
    '',
    '## Guides',
    '',
    ...guideLinks('en'),
    taxLink('en'),
    examLink('en'),
    '',
    '## En español',
    '',
    `- [Barber's Book en español](${abs('/es')}): ${GUIDES.es.guides.faq.lede}`,
    ...guideLinks('es'),
    taxLink('es'),
    examLink('es'),
    '',
    '## Site',
    '',
    `- [Home](${abs('/')}): what the app does, screenshots and pricing`,
    `- [Privacy Policy](${abs('/privacy')})`,
    `- [Terms of Service](${abs('/terms')})`,
    '',
    '## Optional',
    '',
    `- [Full text of the guides](${abs('/llms-full.txt')})`,
    '',
  ].join('\n')
}

function blockText(block: Block, lang: Lang): string {
  switch (block.type) {
    case 'p':
      return block.text
    case 'note':
      return `_${block.text}_`
    case 'ul':
      return block.items.map((item) => `- ${item}`).join('\n')
    case 'ol':
      return block.items.map((item, i) => `${i + 1}. ${item}`).join('\n')
    case 'table': {
      const row = (cells: string[]) => `| ${cells.join(' | ')} |`
      return [row(block.head), row(block.head.map(() => '---')), ...block.rows.map(row)].join('\n')
    }
    case 'ask':
      return `${block.text} ${block.label}: support@thebarbersbook.com`
    case 'link':
      return `[${block.label}](${abs(block.to === 'taxCalculator' ? TAX_HUB_PATH[lang] : GUIDES[lang].guides[block.to].path)})`
  }
}

function guideText(guide: Guide, lang: Lang): string {
  const dict = GUIDES[lang]
  const parts = [`## ${guide.title}`, `${abs(guide.path)} (${dict.updated})`, guide.lede]
  for (const section of guide.sections) {
    parts.push(`### ${section.heading}`, ...section.blocks.map((block) => blockText(block, lang)))
  }
  if (guide.faq) {
    if (guide.sections.length > 0) parts.push(`### ${dict.faqHeading}`)
    for (const item of guide.faq) parts.push(`**${item.q}**\n${item.a}`)
  }
  return parts.join('\n\n')
}

export function llmsFullTxt(): string {
  const all = (lang: Lang) => GUIDE_IDS.map((id) => guideText(GUIDES[lang].guides[id], lang))
  return [...summary(), '', ...all('en'), '# En español', ...all('es'), ''].join('\n\n').replace(/\n{3,}/g, '\n\n')
}
