import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, useLocation, useNavigationType } from 'react-router-dom'
import { useRouteMeta } from './seo'
import { GUIDE_PAGES } from './i18n'
import HomePage from './pages/Home'
import GuidePage from './pages/Guide'
import PrivacyPolicy from './pages/PrivacyPolicy'
import TermsOfService from './pages/TermsOfService'
import CookiePolicy from './pages/CookiePolicy'
import StripeReturn from './pages/StripeReturn'
import StripeRefresh from './pages/StripeRefresh'
import HolidayOffer from './pages/HolidayOffer'
import IdCheckReturn from './pages/IdCheckReturn'
import Referral from './pages/Referral'
import AffiliateStats from './pages/AffiliateStats'
import NotFound from './pages/NotFound'
import { CLIENT_ROUTE_PATHS as PATHS } from './routes'
import { pageSeen } from './lib/analytics'

// The admin console is fetched only when an /admin address is opened, so the
// public pages do not carry it.
const AdminRoutes = lazy(() => import('./pages/admin/AdminRoutes'))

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
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/es" element={<HomePage lang="es" />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<TermsOfService />} />
        <Route path="/cookies" element={<CookiePolicy />} />
        {GUIDE_PAGES.map(({ path, id, lang }) => (
          <Route key={path} path={path} element={<GuidePage id={id} lang={lang} />} />
        ))}
        {/* Browser-only pages. Each also needs its line in vercel.json (see routes.ts). */}
        <Route path={PATHS.invite} element={<Referral />} />
        <Route path={PATHS.inviteEs} element={<Referral lang="es" />} />
        <Route path={PATHS.affiliate} element={<AffiliateStats />} />

        {/* Stripe Connect redirect pages */}
        <Route path={PATHS.stripeReturn} element={<StripeReturn />} />
        <Route path={PATHS.stripeRefresh} element={<StripeRefresh />} />

        {/* Where Stripe sends a barber after the photo ID check */}
        <Route path={PATHS.idCheckReturn} element={<IdCheckReturn />} />
        <Route path={PATHS.holidayOffer} element={<HolidayOffer />} />

        {/* Admin console: not linked from any public page */}
        <Route
          path={PATHS.admin}
          element={
            <Suspense fallback={null}>
              <AdminRoutes />
            </Suspense>
          }
        />

        {/* Any other address does not exist. */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  )
}

export default App
