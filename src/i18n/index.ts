import { createContext, useContext } from 'react'
import en from './en'
import es from './es'
import guidesEn from './guides.en'
import guidesEs from './guides.es'
import { GUIDE_IDS, type GuideId } from './guides'

export type Lang = 'en' | 'es'

export const LANGS: Lang[] = ['en', 'es']

export const DICTS = { en, es }

export const GUIDES = { en: guidesEn, es: guidesEs }

// Every guide page in every language, for the router and the prerenderer.
export const GUIDE_PAGES: { lang: Lang; id: GuideId; path: string }[] = LANGS.flatMap((lang) =>
  GUIDE_IDS.map((id) => ({ lang, id, path: GUIDES[lang].guides[id].path })),
)

// The page sets this from its route (/ or /es...); everything below reads it.
export const LangContext = createContext<Lang>('en')

export function useLang(): Lang {
  return useContext(LangContext)
}

export function useT() {
  return DICTS[useLang()]
}

export function useGuides() {
  return GUIDES[useLang()]
}
