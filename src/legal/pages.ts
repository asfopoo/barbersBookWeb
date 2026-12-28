import type { Lang } from '../i18n'

// The three legal documents. Each is one page per language. The English page
// is the document and the Spanish page is its translation, written by hand:
// src/legalPages.test.ts compares the two piece by piece, and the Spanish page
// says that the English one counts where they differ.
export const LEGAL_IDS = ['privacy', 'terms', 'cookies'] as const
export type LegalId = (typeof LEGAL_IDS)[number]

export const LEGAL_PATH: Record<LegalId, Record<Lang, string>> = {
  privacy: { en: '/privacy', es: '/es/privacidad' },
  terms: { en: '/terms', es: '/es/terminos' },
  cookies: { en: '/cookies', es: '/es/cookies' },
}

export const LEGAL_PAGES = LEGAL_IDS.flatMap((id) =>
  (['en', 'es'] as const).map((lang) => ({ id, lang, path: LEGAL_PATH[id][lang] })),
)

// The day each document's wording last changed. One date for both languages:
// a change to the English is not done until the Spanish says the same.
export const LEGAL_UPDATED: Record<LegalId, string> = {
  privacy: '2026-12-27',
  terms: '2026-12-27',
  cookies: '2026-12-27',
}

const MONTHS: Record<Lang, string[]> = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
}

/** A date such as 2026-12-27, written out: "December 27, 2026" or "27 de diciembre de 2026". */
export function legalDate(lang: Lang, iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  const name = MONTHS[lang][month - 1]
  return lang === 'en' ? `${name} ${day}, ${year}` : `${day} de ${name} de ${year}`
}

// The words around a document. `other` is the link to the same document in the
// other language, so it is written in that language.
export const LEGAL_CHROME: Record<Lang, { updated: string; other: string; back: string; notice: string | null }> = {
  en: { updated: 'Last updated:', other: 'Leer en español', back: '← Back to Home', notice: null },
  es: {
    updated: 'Última actualización:',
    other: 'Read in English',
    back: '← Volver al inicio',
    notice:
      'Esta traducción se ofrece para tu comodidad. Si hay alguna diferencia entre esta versión y la versión en inglés, prevalece la versión en inglés.',
  },
}
