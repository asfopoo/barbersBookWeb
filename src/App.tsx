import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, useLocation, useNavigationType } from 'react-router-dom'
import { useRouteMeta } from './seo'
import { GUIDE_PAGES } from './i18n'
import { TAX_PAGES } from './tax/pages'
import { EXAM_PAGES } from './exam/pages'
import HomePage from './pages/Home'
import GuidePage from './pages/Guide'
import PrivacyPolicy from './pages/PrivacyPolicy'
import TermsOfService from './pages/TermsOfService'
import CookiePolicy from './pages/CookiePolicy'
import PrivacyPolicyEs from './pages/PrivacyPolicyEs'
import TermsOfServiceEs from './pages/TermsOfServiceEs'
import CookiePolicyEs from './pages/CookiePolicyEs'
import { LEGAL_PATH } from './legal/pages'
import StripeReturn from './pages/StripeReturn'
import StripeRefresh from './pages/StripeRefresh'
import HolidayOffer from './pages/HolidayOffer'
import IdCheckReturn from './pages/IdCheckReturn'
import Referral from './pages/Referral'
import AffiliateStats from './pages/AffiliateStats'
import NotFound from './pages/NotFound'
import { AdminLoadBoundary } from './pages/AdminLoadBoundary'
import { CLIENT_ROUTE_PATHS as PATHS } from './routes'
import { pageSeen } from './lib/analytics'

// The admin console is fetched only when an /admin address is opened, so the
// public pages do not carry it.
const AdminRoutes = lazy(() => import('./pages/admin/AdminRoutes'))

// The tax calculator comes with its engine, every state's rules and its own
// copy. It is fetched only when a tax page is opened; until it arrives the
// prerendered page stays on screen.
const TaxPage = lazy(() => import('./pages/tax/TaxPage'))

// Exam practice, the same way. Its questions are files of their own, fetched
// by the page once it is on screen.
const ExamPage = lazy(() => import('./pages/exam/ExamPage'))

// A link to another page opens it at the top. Back and forward keep the
// browser's own scroll position, and so does the first load.
function useScrollTopOnNavigate() {
  const { pathname } = useLocation()
  const type = useNavigationType()

  useEffect(() => {
    if (type !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, type])
}

// The analytics library counts pages itself once it has arrived. Until then
// this notes each page, so one the visitor leaves early is still counted.
function usePageSeen() {
  const { pathname } = useLocation()

  useEffect(() => {
    pageSeen()
  }, [pathname])
}

function App() {
  useRouteMeta()
  useScrollTopOnNavigate()
  usePageSeen()

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Each route tells upper case from lower, as the host does: /FAQ is a
          wrong address there, so it has to be one here. */}
      <Routes>
        <Route caseSensitive path="/" element={<HomePage />} />
        <Route caseSensitive path="/es" element={<HomePage lang="es" />} />
        <Route caseSensitive path={LEGAL_PATH.privacy.en} element={<PrivacyPolicy />} />
        <Route caseSensitive path={LEGAL_PATH.terms.en} element={<TermsOfService />} />
        <Route caseSensitive path={LEGAL_PATH.cookies.en} element={<CookiePolicy />} />
        <Route caseSensitive path={LEGAL_PATH.privacy.es} element={<PrivacyPolicyEs />} />
        <Route caseSensitive path={LEGAL_PATH.terms.es} element={<TermsOfServiceEs />} />
        <Route caseSensitive path={LEGAL_PATH.cookies.es} element={<CookiePolicyEs />} />
        {GUIDE_PAGES.map(({ path, id, lang }) => (
          <Route key={path} caseSensitive path={path} element={<GuidePage id={id} lang={lang} />} />
        ))}
        {TAX_PAGES.map(({ path, lang, code }) => (
          <Route
            key={path}
            caseSensitive
            path={path}
            element={
              <Suspense fallback={null}>
                <TaxPage lang={lang} code={code} />
              </Suspense>
            }
          />
        ))}
        {EXAM_PAGES.map(({ path, lang, code }) => (
          <Route
            key={path}
            caseSensitive
            path={path}
            element={
              <Suspense fallback={null}>
                <ExamPage lang={lang} code={code} />
              </Suspense>
            }
          />
        ))}
        {/* Browser-only pages. Each also needs its line in vercel.json (see routes.ts). */}
        <Route caseSensitive path={PATHS.invite} element={<Referral />} />
        <Route caseSensitive path={PATHS.inviteEs} element={<Referral lang="es" />} />
        <Route caseSensitive path={PATHS.affiliate} element={<AffiliateStats />} />

        {/* Stripe Connect redirect pages */}
        <Route caseSensitive path={PATHS.stripeReturn} element={<StripeReturn />} />
        <Route caseSensitive path={PATHS.stripeRefresh} element={<StripeRefresh />} />

        {/* Where Stripe sends a barber after the photo ID check */}
        <Route caseSensitive path={PATHS.idCheckReturn} element={<IdCheckReturn />} />
        <Route caseSensitive path={PATHS.holidayOffer} element={<HolidayOffer />} />

        {/* Admin console: not linked from any public page */}
        <Route
          caseSensitive
          path={PATHS.admin}
          element={
            <AdminLoadBoundary>
              <Suspense fallback={null}>
                <AdminRoutes />
              </Suspense>
            </AdminLoadBoundary>
          }
        />

        {/* Any other address does not exist. */}
        <Route caseSensitive path="*" element={<NotFound />} />
      </Routes>
    </div>
  )
}

export default App
