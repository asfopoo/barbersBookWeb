// Shape of the guide pages (calculator, booth rent vs commission, cash and
// tips, comparison, FAQ). The copy lives in guides.en.ts and guides.es.ts;
// both must provide every guide.
//
// These pages exist so a person, a search engine or an AI assistant asking a
// plain question ("how do barbers track cash and tips?") finds a page that
// answers it in the first paragraph. Keep the lede a direct answer.

export type GuideId = 'calculator' | 'rentVsCommission' | 'cashAndTips' | 'compare' | 'faq'

export const GUIDE_IDS: GuideId[] = ['calculator', 'rentVsCommission', 'cashAndTips', 'compare', 'faq']

export type Block =
  | { type: 'p'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  // `total` marks the last row as the bottom line
  | { type: 'table'; head: string[]; rows: string[][]; total?: boolean }
  // small print under a section
  | { type: 'note'; text: string }
  // a link to another guide
  | { type: 'link'; label: string; to: GuideId }
  // a line asking the reader to write to support about something we are
  // gauging interest in; the link opens an email and its clicks are counted
  | { type: 'ask'; text: string; label: string; subject: string; event: string }

export type Section = { heading: string; blocks: Block[] }

export type Guide = {
  path: string
  // short name for the footer and the "more guides" list
  navLabel: string
  metaTitle: string
  metaDescription: string
  eyebrow: string
  title: string
  // The direct answer, in one or two sentences.
  lede: string
  // show the take-home calculator under the lede
  calculator?: boolean
  sections: Section[]
  faq?: { q: string; a: string }[]
}

export type GuidesDict = {
  // ISO date the copy was last checked against the app
  updatedIso: string
  updated: string
  faqHeading: string
  moreHeading: string
  ctaTitle: string
  ctaBody: string
  footerHeading: string
  guides: Record<GuideId, Guide>
}
