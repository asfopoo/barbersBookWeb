// The exam practice pages: Texas, in English and Spanish. This file is read
// on every page of the site (seo.ts, the footer), so it holds names and
// addresses only. The questions and the practice itself are fetched on an
// exam page alone (see App.tsx).

export type ExamLang = 'en' | 'es'

// The states with a practice page. Texas is the first.
export type ExamCode = 'TX'

export const EXAM_PATH: Record<ExamLang, string> = {
  en: '/barber-exam/texas',
  es: '/es/examen-de-barbero/texas',
}

// Every exam page in every language, for the router and the prerenderer.
export type ExamPage = { lang: ExamLang; code: ExamCode; path: string }

export const EXAM_PAGES: ExamPage[] = (['en', 'es'] as const).map((lang) => ({ lang, code: 'TX', path: EXAM_PATH[lang] }))

// Store links name the page by its state in both languages (exam-tx). See
// lib/storeLinks.ts.
export const examCampaign = (code: ExamCode) => `exam-${code.toLowerCase()}`

// What a browser tab, a search result and a link preview show for a page.
// The heading is the page's own h1. The words stay with what the page is:
// practice written from the law, never the real exam's questions.
const COPY = {
  en: {
    heading: 'Texas barber exam practice: the law and sanitation questions',
    title: "Texas Barber Exam Practice Test: Law and Sanitation | Barber's Book",
    description:
      "Free practice questions for the Texas Class A Barber written exam, written from Texas law and the state barber rules. After each one you see the answer, the reason and the law's words. In English and Spanish.",
    // In the footer and in the summary for AI assistants.
    label: 'Texas barber exam practice',
  },
  es: {
    heading: 'Práctica para el examen de barbero de Texas: las preguntas de leyes y sanidad',
    title: "Examen de barbero de Texas: práctica de leyes y sanidad | Barber's Book",
    description:
      'Preguntas de práctica gratis para el examen escrito de barbero Clase A de Texas, escritas a partir de la ley de Texas y las reglas estatales de barbería. Después de cada una ves la respuesta, el porqué y lo que dice la ley. En español y en inglés.',
    label: 'Práctica para el examen de barbero de Texas',
  },
}

export type ExamPageMeta = {
  heading: string
  title: string
  description: string
  label: string
  // The same page in each language.
  alternates: Record<ExamLang, string>
}

export function examPageMeta({ lang }: Pick<ExamPage, 'lang' | 'code'>): ExamPageMeta {
  return { ...COPY[lang], alternates: EXAM_PATH }
}
