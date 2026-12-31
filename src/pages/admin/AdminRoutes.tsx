import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import AdminLogin from './AdminLogin'
import AdminUsers from './AdminUsers'
import AdminUserDetail from './AdminUserDetail'
import AdminShops from './AdminShops'
import AdminInvitations from './AdminInvitations'
import AdminAnalytics from './AdminAnalytics'
import AdminNotifications from './AdminNotifications'
import AdminTransactions from './AdminTransactions'
import AdminPayouts from './AdminPayouts'
import AdminFeedback from './AdminFeedback'
import AdminReferrals from './AdminReferrals'
import AdminAffiliates from './AdminAffiliates'
import AdminAffiliateDetail from './AdminAffiliateDetail'
import AdminVersions from './AdminVersions'
import AdminNoShow from './AdminNoShow'
import AdminPasskeys from './AdminPasskeys'
import AdminPasskeySetup from './AdminPasskeySetup'
import ProtectedRoute from '../../components/admin/ProtectedRoute'

// The whole admin console, mounted at /admin/* (see App). It is its own
// bundle: App loads this file only when an /admin address is opened, so the
// public pages do not carry the console or the data library it uses.

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60000, // 1 minute
      refetchOnWindowFocus: false,
    },
  },
})

const guarded = (page: ReactNode) => <ProtectedRoute>{page}</ProtectedRoute>

export default function AdminRoutes() {
  return (
    <QueryClientProvider client={queryClient}>
      <Routes>
        <Route path="login" element={<AdminLogin />} />
        {/* Opened from a setup link made on the server. The link is what lets it work, so it takes no sign-in. */}
        <Route path="passkey-setup" element={<AdminPasskeySetup />} />
        {/* Users is the landing page; old Dashboard links land there too. */}
        <Route index element={<Navigate to="/admin/users" replace />} />
        <Route path="dashboard" element={<Navigate to="/admin/users" replace />} />
        <Route path="feedback" element={guarded(<AdminFeedback />)} />
        <Route path="referrals" element={guarded(<AdminReferrals />)} />
        <Route path="affiliates" element={guarded(<AdminAffiliates />)} />
        <Route path="affiliates/:id" element={guarded(<AdminAffiliateDetail />)} />
        <Route path="versions" element={guarded(<AdminVersions />)} />
        <Route path="no-show" element={guarded(<AdminNoShow />)} />
        <Route path="passkeys" element={guarded(<AdminPasskeys />)} />
        <Route path="users" element={guarded(<AdminUsers />)} />
        <Route path="users/:id" element={guarded(<AdminUserDetail />)} />
        <Route path="shops" element={guarded(<AdminShops />)} />
        <Route path="invitations" element={guarded(<AdminInvitations />)} />
        <Route path="analytics" element={guarded(<AdminAnalytics />)} />
        <Route path="notifications" element={guarded(<AdminNotifications />)} />
        <Route path="transactions" element={guarded(<AdminTransactions />)} />
        <Route path="payouts" element={guarded(<AdminPayouts />)} />
      </Routes>
    </QueryClientProvider>
  )
}
