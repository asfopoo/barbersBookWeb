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
import HolidayOffer, { HOLIDAY_OFFER_PATH } from './pages/HolidayOffer'
import IdCheckReturn, { ID_CHECK_RETURN_PATH } from './pages/IdCheckReturn'
import Referral from './pages/Referral'
import AffiliateStats from './pages/AffiliateStats'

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

function App() {
  useRouteMeta()
  useScrollTopOnNavigate()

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
        <Route path="/r/:code" element={<Referral />} />
        <Route path="/a/:token" element={<AffiliateStats />} />
        
        {/* Stripe Connect redirect pages */}
        <Route path="/stripe-return" element={<StripeReturn />} />
        <Route path="/stripe-refresh" element={<StripeRefresh />} />

        {/* Where Stripe sends a barber after the photo ID check */}
        <Route path={ID_CHECK_RETURN_PATH} element={<IdCheckReturn />} />
        <Route path={HOLIDAY_OFFER_PATH} element={<HolidayOffer />} />
        
        {/* Admin console: not linked from any public page */}
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={null}>
              <AdminRoutes />
            </Suspense>
          }
        />
      </Routes>
    </div>
  )
}

export default App
