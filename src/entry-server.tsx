/* eslint-disable react-refresh/only-export-components -- build-time entry, never hot reloaded */
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import HomePage from './pages/Home'
import GuidePage from './pages/Guide'
import PrivacyPolicy from './pages/PrivacyPolicy'
import TermsOfService from './pages/TermsOfService'
import CookiePolicy from './pages/CookiePolicy'
import NotFound from './pages/NotFound'
import { GUIDE_PAGES } from './i18n'

// Build-time renderer for the public pages (see scripts/prerender.mjs). It
// mirrors the markup App renders for these routes so the client can hydrate it.
const PAGES: Record<string, () => React.JSX.Element> = {
  '/': () => <HomePage />,
  '/es': () => <HomePage lang="es" />,
  '/privacy': PrivacyPolicy,
  '/terms': TermsOfService,
  '/cookies': CookiePolicy,
  // written to 404.html, which the host serves for any address that does not exist
  '/404': NotFound,
  ...Object.fromEntries(GUIDE_PAGES.map(({ path, id, lang }) => [path, () => <GuidePage id={id} lang={lang} />])),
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

export { ROUTES, SHELLS, NOT_FOUND, jsonLd, SITE_URL, OG_IMAGE } from './seo'
export { llmsTxt, llmsFullTxt } from './llms'
