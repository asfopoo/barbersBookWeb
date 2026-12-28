/* eslint-disable react-refresh/only-export-components -- build-time entry, never hot reloaded */
import { StrictMode, Suspense } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import HomePage from './pages/Home'
import GuidePage from './pages/Guide'
import PrivacyPolicy from './pages/PrivacyPolicy'
import TermsOfService from './pages/TermsOfService'
import CookiePolicy from './pages/CookiePolicy'
import PrivacyPolicyEs from './pages/PrivacyPolicyEs'
import TermsOfServiceEs from './pages/TermsOfServiceEs'
import CookiePolicyEs from './pages/CookiePolicyEs'
import { LEGAL_PATH } from './legal/pages'
import NotFound from './pages/NotFound'
import TaxPage from './pages/tax/TaxPage'
import ExamPage from './pages/exam/ExamPage'
import { DICTS, GUIDE_PAGES } from './i18n'
import { TAX_PAGES } from './tax/pages'
import { EXAM_PAGES } from './exam/pages'
import { NOT_FOUND_ES_ID, NOT_FOUND_WAIT_CLASS, holdForSpanish, showSpanishNotFound } from './lib/notFoundSwap'

// Build-time renderer for the public pages (see scripts/prerender.mjs). It
// mirrors the markup App renders for these routes so the client can hydrate it.
const PAGES: Record<string, () => React.JSX.Element> = {
  '/': () => <HomePage />,
  '/es': () => <HomePage lang="es" />,
  [LEGAL_PATH.privacy.en]: PrivacyPolicy,
  [LEGAL_PATH.terms.en]: TermsOfService,
  [LEGAL_PATH.cookies.en]: CookiePolicy,
  [LEGAL_PATH.privacy.es]: PrivacyPolicyEs,
  [LEGAL_PATH.terms.es]: TermsOfServiceEs,
  [LEGAL_PATH.cookies.es]: CookiePolicyEs,
  // written to 404.html, which the host serves for any address that does not exist
  '/404': NotFound,
  // the same page in Spanish, carried inside 404.html (see notFoundSpanish)
  '/es/404': NotFound,
  ...Object.fromEntries(GUIDE_PAGES.map(({ path, id, lang }) => [path, () => <GuidePage id={id} lang={lang} />])),
  // The browser fetches the tax calculator separately and waits for it
  // inside a Suspense (see App.tsx). The same boundary is drawn here, or the
  // browser would not take this markup as its own.
  ...Object.fromEntries(
    TAX_PAGES.map(({ path, lang, code }) => [
      path,
      () => (
        <Suspense fallback={null}>
          <TaxPage lang={lang} code={code} />
        </Suspense>
      ),
    ]),
  ),
  // Exam practice is fetched the same way, so it gets the same boundary.
  ...Object.fromEntries(
    EXAM_PAGES.map(({ path, lang, code }) => [
      path,
      () => (
        <Suspense fallback={null}>
          <ExamPage lang={lang} code={code} />
        </Suspense>
      ),
    ]),
  ),
}

export function render(path: string): string {
  const Page = PAGES[path]
  return renderToString(
    <StrictMode>
      <StaticRouter location={path}>
        <div className="min-h-screen bg-gray-950">
          <Page />
        </div>
      </StaticRouter>
    </StrictMode>,
  )
}

const attr = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

// What 404.html carries in its head: a line that holds the page back for a
// Spanish reader, so the English page is never drawn first on a slow line,
// and the style that does the holding. Without scripts nothing is held.
export function notFoundHead(): string {
  return [
    `<style>.${NOT_FOUND_WAIT_CLASS} #root{visibility:hidden}</style>`,
    `<script>(${holdForSpanish.toString()})(document, location.pathname, navigator.language)</script>`,
  ].join('\n    ')
}

// What 404.html carries besides the English page: the Spanish page, held in a
// <template>, and the few lines that show it before anything is drawn when
// the address or the browser asks for Spanish.
export function notFoundSpanish(): string {
  const t = DICTS.es.notFound
  return [
    `<template id="${NOT_FOUND_ES_ID}" data-title="${attr(t.metaTitle)}" data-description="${attr(t.body)}">${render('/es/404')}</template>`,
    `<script>(${showSpanishNotFound.toString()})(document, location.pathname, navigator.language)</script>`,
  ].join('\n    ')
}

export { ROUTES, SHELLS, NOT_FOUND, jsonLd, SITE_URL, OG_IMAGE } from './seo'
export { llmsTxt, llmsFullTxt } from './llms'
export { fingerprint, nextManifest, changedUrls, readManifest, submission } from './indexnow'
