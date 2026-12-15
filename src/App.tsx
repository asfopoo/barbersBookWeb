import { useEffect } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigationType } from 'react-router-dom'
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
import AdminLogin from './pages/admin/AdminLogin'
import AdminUsers from './pages/admin/AdminUsers'
import AdminUserDetail from './pages/admin/AdminUserDetail'
import AdminShops from './pages/admin/AdminShops'
import AdminInvitations from './pages/admin/AdminInvitations'
import AdminAnalytics from './pages/admin/AdminAnalytics'
import AdminNotifications from './pages/admin/AdminNotifications'
import AdminTransactions from './pages/admin/AdminTransactions'
import AdminPayouts from './pages/admin/AdminPayouts'
import AdminFeedback from './pages/admin/AdminFeedback'
import AdminReferrals from './pages/admin/AdminReferrals'
import AdminAffiliates from './pages/admin/AdminAffiliates'
import AdminAffiliateDetail from './pages/admin/AdminAffiliateDetail'
import AdminVersions from './pages/admin/AdminVersions'
import AdminNoShow from './pages/admin/AdminNoShow'
import ProtectedRoute from './components/admin/ProtectedRoute'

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
        
        {/* Admin Routes - No reference from home page */}
        <Route path="/admin/login" element={<AdminLogin />} />
        {/* Users is the landing page; old Dashboard links land there too. */}
        <Route path="/admin" element={<Navigate to="/admin/users" replace />} />
        <Route path="/admin/dashboard" element={<Navigate to="/admin/users" replace />} />
        <Route
          path="/admin/feedback"
          element={
            <ProtectedRoute>
              <AdminFeedback />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/referrals"
          element={
            <ProtectedRoute>
              <AdminReferrals />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/affiliates"
          element={
            <ProtectedRoute>
              <AdminAffiliates />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/affiliates/:id"
          element={
            <ProtectedRoute>
              <AdminAffiliateDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/versions"
          element={
            <ProtectedRoute>
              <AdminVersions />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/no-show"
          element={
            <ProtectedRoute>
              <AdminNoShow />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute>
              <AdminUsers />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users/:id"
          element={
            <ProtectedRoute>
              <AdminUserDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/shops"
          element={
            <ProtectedRoute>
              <AdminShops />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/invitations"
          element={
            <ProtectedRoute>
              <AdminInvitations />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/analytics"
          element={
            <ProtectedRoute>
              <AdminAnalytics />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/notifications"
          element={
            <ProtectedRoute>
              <AdminNotifications />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/transactions"
          element={
            <ProtectedRoute>
              <AdminTransactions />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/payouts"
          element={
            <ProtectedRoute>
              <AdminPayouts />
            </ProtectedRoute>
          }
        />
      </Routes>
    </div>
  )
}

export default App
