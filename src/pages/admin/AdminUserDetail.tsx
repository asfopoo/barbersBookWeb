import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi, barberBookingUrl, posthogPersonUrl, shopBookingUrl } from '../../lib/adminApi';
import AdminLayout from '../../components/admin/AdminLayout';
import BookingLink from '../../components/admin/BookingLink';
import AccountErasure from '../../components/admin/AccountErasure';
import NoShowGrant from '../../components/admin/NoShowGrant';
import OwnerNotes from '../../components/admin/OwnerNotes';
import { useState } from 'react';

export default function AdminUserDetail() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    exportCount: 0,
  });
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // Brief flash after copying the App User ID so it's clear the click landed.
  const [idCopied, setIdCopied] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);

  const copyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setEmailCopied(true);
      setTimeout(() => setEmailCopied(false), 1500);
    } catch {
      window.prompt('Copy email:', email);
    }
  };

  const [referralCopied, setReferralCopied] = useState(false);
  const copyReferralLink = async (code: string) => {
    const link = `https://thebarbersbook.com/r/${code}`;
    try {
      await navigator.clipboard.writeText(link);
      setReferralCopied(true);
      setTimeout(() => setReferralCopied(false), 1500);
    } catch {
      window.prompt('Copy invite link:', link);
    }
  };

  const handleCopyId = async () => {
    if (!id) return;
    try {
      await navigator.clipboard.writeText(id);
      setIdCopied(true);
      setTimeout(() => setIdCopied(false), 1500);
    } catch {
      window.prompt('Copy App User ID:', id);
    }
  };

  const resetPasswordMutation = useMutation({
    mutationFn: () => adminApi.resetUserPassword(id!),
    onSuccess: (result) => {
      setTempPassword(result.tempPassword);
      setCopied(false);
    },
  });

  const grantTrialMutation = useMutation({
    mutationFn: (days: number | 'lifetime') => adminApi.grantTrial(id!, days),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['admin-user', id] });
      window.alert(
        `${result.message}. Now Premium / ${result.subscriptionStatus} through ${new Date(result.subscriptionExpiresAt).toLocaleDateString()}.`,
      );
    },
    onError: (err: Error) => {
      window.alert(err.message || 'Failed to grant trial');
    },
  });

  const restoreUserMutation = useMutation({
    mutationFn: () => adminApi.restoreUser(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-user', id] });
    },
    onError: (err: Error) => {
      window.alert(err.message || 'Failed to restore user');
    },
  });

  const handleGrantTrial = () => {
    const input = window.prompt(
      'How many days of free trial?\n(Default 90. Sets tier to Premium / status trialing.\nType "lifetime" to comp Premium for good.)',
      '90',
    );
    if (input === null) return;
    if (input.trim().toLowerCase() === 'lifetime') {
      if (window.confirm('Give this barber Premium for life?')) grantTrialMutation.mutate('lifetime');
      return;
    }
    const days = Number(input.trim());
    if (!Number.isFinite(days) || days <= 0 || days > 365) {
      window.alert('Days must be a number between 1 and 365.');
      return;
    }
    grantTrialMutation.mutate(days);
  };

  const handleRestoreUser = () => {
    if (
      !window.confirm(
        'Restore this deleted user? They will be able to log in again with their existing password.',
      )
    ) {
      return;
    }
    restoreUserMutation.mutate();
  };

  const generateSlugMutation = useMutation({
    mutationFn: () => adminApi.generateUserBookingSlug(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-user', id] });
    },
  });

  const toggleBookingEnabledMutation = useMutation({
    mutationFn: (enabled: boolean) => adminApi.updateUser(id!, { bookingEnabled: enabled }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-user', id] });
    },
  });

  const handleResetPassword = () => {
    if (
      !window.confirm(
        "Reset this user's password to a new temporary one? Their current password will stop working immediately.",
      )
    ) {
      return;
    }
    resetPasswordMutation.mutate();
  };

  const handleCopyTempPassword = async () => {
    if (!tempPassword) return;
    await navigator.clipboard.writeText(tempPassword);
    setCopied(true);
  };

  const { data, isLoading } = useQuery({
    queryKey: ['admin-user', id],
    queryFn: () => adminApi.getUser(id!),
    enabled: !!id,
  });

  const { data: taxBreakdown } = useQuery({
    queryKey: ['admin-tax-breakdown', id],
    queryFn: () => adminApi.getTaxBreakdown(id!),
    enabled: !!id,
  });

  const updateMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => adminApi.updateUser(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-user', id] });
      setEditMode(false);
    },
  });

  const handleEdit = () => {
    if (data?.user) {
      setFormData({
        exportCount: data.user.exportCount,
      });
      setEditMode(true);
    }
  };

  const handleSave = () => {
    updateMutation.mutate(formData);
  };

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-600">Loading user...</div>
        </div>
      </AdminLayout>
    );
  }

  if (!data?.user) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <p className="text-gray-600">User not found</p>
        </div>
      </AdminLayout>
    );
  }

  const { user, shop, stats } = data;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {user.deletedAt && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-red-900">
                {user.erasedAt
                  ? 'Account erased'
                  : user.erasureStartedAt
                    ? 'Account deleted, erasure started'
                    : 'Account deleted'}
              </p>
              <p className="text-sm text-red-800 mt-1">
                {user.erasedAt
                  ? `Deleted on ${new Date(user.deletedAt).toLocaleString()}. Its data was erased on ${new Date(user.erasedAt).toLocaleString()}, so it cannot be restored.`
                  : user.erasureStartedAt
                    ? `Soft-deleted on ${new Date(user.deletedAt).toLocaleString()}. The erasure of its data started on ${new Date(user.erasureStartedAt).toLocaleString()}, so it cannot be restored.`
                    : `Soft-deleted on ${new Date(user.deletedAt).toLocaleString()}. They cannot log in. Restore to re-enable the account; their settings and data are still here until the account is erased.`}
              </p>
            </div>
            {!user.erasedAt && !user.erasureStartedAt && (
              <button
                onClick={handleRestoreUser}
                disabled={restoreUserMutation.isPending}
                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {restoreUserMutation.isPending ? 'Restoring…' : 'Restore Account'}
              </button>
            )}
          </div>
        )}

        {id && user.deletedAt && <AccountErasure userId={id} user={user} />}

        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {user.firstName} {user.lastName}
              {user.deletedAt && (
                <span className="ml-3 inline-block px-2 py-0.5 text-xs font-medium bg-red-100 text-red-800 rounded">
                  Deleted
                </span>
              )}
            </h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-sm">
              <button
                onClick={() => copyEmail(user.email)}
                className="text-gray-600 hover:text-gray-900"
                title="Copy email"
              >
                {user.email} <span className="text-xs text-gray-400">{emailCopied ? 'Copied' : 'Copy'}</span>
              </button>
              <a href={`mailto:${user.email}`} className="text-blue-600 hover:underline">Email</a>
              <a href={posthogPersonUrl(user.email)} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                PostHog ↗
              </a>
              {barberBookingUrl(user.bookingSlug) && (
                <a href={barberBookingUrl(user.bookingSlug)!} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                  Booking page ↗
                </a>
              )}
              {user.referralCode && (
                <button
                  onClick={() => copyReferralLink(user.referralCode!)}
                  className="text-gray-600 hover:text-gray-900"
                  title="Copy invite link"
                  data-testid="referral-code"
                >
                  Referral code <span className="font-mono text-gray-900">{user.referralCode}</span>{' '}
                  <span className="text-xs text-gray-400">{referralCopied ? 'Copied' : 'Copy link'}</span>
                </button>
              )}
            </div>
          </div>
          {!editMode ? (
            <button
              onClick={handleEdit}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              Edit User
            </button>
          ) : (
            <div className="space-x-2">
              <button
                onClick={handleSave}
                disabled={updateMutation.isPending}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                Save
              </button>
              <button
                onClick={() => setEditMode(false)}
                className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {/* User Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Account Details</h3>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-600">
                  App User ID{' '}
                  <span className="text-gray-400 font-normal">(use in RevenueCat)</span>
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <code className="flex-1 px-2 py-1 bg-gray-50 border border-gray-200 rounded text-xs text-gray-900 font-mono select-all break-all">
                    {user.id}
                  </code>
                  <button
                    onClick={handleCopyId}
                    className="px-2 py-1 text-xs bg-gray-800 hover:bg-gray-900 text-white rounded transition-colors whitespace-nowrap"
                  >
                    {idCopied ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Email</label>
                <p className="text-sm text-gray-900">{user.email}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Admin Status</label>
                <p className="text-sm text-gray-900">
                  {user.isAdmin ? (
                    <span className="text-purple-600 font-semibold">✓ Admin</span>
                  ) : (
                    <span className="text-gray-500">Regular User</span>
                  )}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Created</label>
                <p className="text-sm text-gray-900">
                  {new Date(user.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="pt-2 border-t border-gray-100">
                <label className="text-sm font-medium text-gray-600">Password</label>
                <div className="mt-1 flex items-center gap-2">
                  <button
                    onClick={handleResetPassword}
                    disabled={resetPasswordMutation.isPending}
                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-sm rounded-lg transition-colors disabled:opacity-50"
                  >
                    {resetPasswordMutation.isPending ? 'Resetting…' : 'Reset Password'}
                  </button>
                  {resetPasswordMutation.isError && (
                    <span className="text-sm text-red-600">
                      {(resetPasswordMutation.error as Error).message}
                    </span>
                  )}
                </div>
                {tempPassword && (
                  <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <p className="text-xs font-semibold text-amber-800 uppercase tracking-wide">
                      Temporary password (shown only once)
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <code className="flex-1 px-3 py-2 bg-white border border-amber-300 rounded font-mono text-base text-gray-900 select-all">
                        {tempPassword}
                      </code>
                      <button
                        onClick={handleCopyTempPassword}
                        className="px-3 py-2 bg-gray-800 hover:bg-gray-900 text-white text-sm rounded-lg transition-colors"
                      >
                        {copied ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        onClick={() => setTempPassword(null)}
                        className="px-3 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 text-sm rounded-lg transition-colors"
                      >
                        Dismiss
                      </button>
                    </div>
                    <p className="mt-2 text-xs text-amber-700">
                      Deliver this to the user out-of-band (text / phone). It will not be
                      recoverable once dismissed.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Subscription</h3>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-600">Tier</label>
                <p className="text-sm text-gray-900 capitalize">{user.subscriptionTier}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Status</label>
                <p className="text-sm text-gray-900 capitalize">
                  {user.subscriptionStatus}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Expires At</label>
                <p className="text-sm text-gray-900">
                  {user.subscriptionExpiresAt
                    ? new Date(user.subscriptionExpiresAt).toLocaleString()
                    : 'N/A'}
                </p>
              </div>
              <div className="pt-2 border-t border-gray-100">
                <label className="text-sm font-medium text-gray-600">
                  Grant Trial{' '}
                  <span className="text-gray-400 font-normal">
                    (Premium / trialing for N days; auto-downgrades on expiry)
                  </span>
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <button
                    onClick={handleGrantTrial}
                    disabled={grantTrialMutation.isPending}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm rounded-lg transition-colors disabled:opacity-50"
                  >
                    {grantTrialMutation.isPending ? 'Granting…' : 'Grant Trial'}
                  </button>
                  {grantTrialMutation.isError && (
                    <span className="text-sm text-red-600">
                      {(grantTrialMutation.error as Error).message}
                    </span>
                  )}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Export Count</label>
                {editMode ? (
                  <input
                    type="number"
                    value={formData.exportCount}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        exportCount: parseInt(e.target.value) || 0,
                      })
                    }
                    className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                ) : (
                  <p className="text-sm text-gray-900">{user.exportCount}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* A note that shows on Today in the barber's app */}
        {id && !user.deletedAt && (
          <OwnerNotes
            userId={id}
            firstName={user.firstName || 'this barber'}
            language={user.language ?? null}
            hasPushToken={!!user.expoPushToken}
          />
        )}

        {/* No-show protection: status, and a free grant by hand */}
        {id && !user.deletedAt && <NoShowGrant userId={id} firstName={user.firstName || 'this barber'} />}

        {/* Stats */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Usage Statistics</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Haircuts</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {stats?.haircutCount || 0}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Total Expenses</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {stats?.expenseCount || 0}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Has Shop</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{shop ? '✓' : '✗'}</p>
            </div>
          </div>
        </div>

        {/* Shop Info */}
        {shop && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Shop Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-600">Shop Name</label>
                <p className="text-sm text-gray-900">{shop.name}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Shop Code</label>
                <p className="text-sm text-gray-900 font-mono">{shop.code}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Phone</label>
                <p className="text-sm text-gray-900">{shop.phone || 'N/A'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Status</label>
                <p className="text-sm text-gray-900">
                  {shop.isActive ? (
                    <span className="text-green-600">Active</span>
                  ) : (
                    <span className="text-gray-500">Inactive</span>
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Booking Sites */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Booking Sites</h3>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <label className="text-sm font-medium text-gray-600">Booking Enabled</label>
              <span
                className={`text-sm font-semibold ${
                  user.bookingEnabled ? 'text-green-600' : 'text-gray-500'
                }`}
              >
                {user.bookingEnabled ? 'On' : 'Off'}
              </span>
              <button
                type="button"
                onClick={() => toggleBookingEnabledMutation.mutate(!user.bookingEnabled)}
                disabled={toggleBookingEnabledMutation.isPending}
                className={`px-3 py-1 text-sm rounded-lg transition-colors disabled:opacity-50 ${
                  user.bookingEnabled
                    ? 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {toggleBookingEnabledMutation.isPending
                  ? 'Saving…'
                  : user.bookingEnabled
                    ? 'Disable'
                    : 'Enable'}
              </button>
              {toggleBookingEnabledMutation.isError && (
                <span className="text-sm text-red-600">
                  {(toggleBookingEnabledMutation.error as Error).message}
                </span>
              )}
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">Barber Booking Page</label>
              {(() => {
                const url = barberBookingUrl(user.bookingSlug);
                if (!url) {
                  return (
                    <div className="mt-1 flex items-center gap-3">
                      <p className="text-sm text-gray-400">
                        No booking slug yet.
                      </p>
                      <button
                        type="button"
                        onClick={() => generateSlugMutation.mutate()}
                        disabled={generateSlugMutation.isPending}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors disabled:opacity-50"
                      >
                        {generateSlugMutation.isPending ? 'Generating…' : 'Generate slug'}
                      </button>
                      {generateSlugMutation.isError && (
                        <span className="text-sm text-red-600">
                          {(generateSlugMutation.error as Error).message}
                        </span>
                      )}
                    </div>
                  );
                }
                return (
                  <div className="mt-1">
                    <BookingLink
                      url={url}
                      disabled={!user.bookingEnabled}
                      disabledReason={!user.bookingEnabled ? 'Booking disabled' : undefined}
                    />
                  </div>
                );
              })()}
            </div>
            {shop && (
              <div>
                <label className="text-sm font-medium text-gray-600">Shop Booking Page</label>
                {(() => {
                  const url = shopBookingUrl(shop.bookingSlug);
                  if (!url) {
                    return (
                      <p className="text-sm text-gray-400 mt-1">
                        Shop has no booking slug. Shop booking not set up.
                      </p>
                    );
                  }
                  return (
                    <div className="mt-1">
                      <BookingLink
                        url={url}
                        disabled={!shop.shopBookingEnabled}
                        disabledReason={
                          !shop.shopBookingEnabled ? 'Shop booking disabled' : undefined
                        }
                      />
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>

        {/* Stripe & Payments */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Stripe &amp; Payments</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-600">Connect Account ID</label>
              <p className="text-sm text-gray-900 font-mono break-all">
                {user.stripeConnectAccountId || <span className="text-gray-400">Not set up</span>}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">Payouts Enabled</label>
              <p className="text-sm">
                {user.stripePayoutsEnabled ? (
                  <span className="text-green-600 font-semibold">Yes</span>
                ) : (
                  <span className="text-red-500 font-semibold">No</span>
                )}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">Open Dispute</label>
              <p className="text-sm">
                {user.hasOpenDispute ? (
                  <span className="text-red-600 font-semibold">
                    Yes · deadline {user.disputeDeadline
                      ? new Date(user.disputeDeadline).toLocaleDateString()
                      : 'unknown'}
                  </span>
                ) : (
                  <span className="text-gray-500">None</span>
                )}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">RevenueCat Customer ID</label>
              <p className="text-sm text-gray-900 font-mono break-all">
                {user.revenueCatCustomerId || <span className="text-gray-400">None</span>}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">Legacy Subscriber</label>
              <p className="text-sm text-gray-900">
                {user.isLegacySubscriber ? (
                  <span className="text-amber-600 font-semibold">Yes</span>
                ) : (
                  <span className="text-gray-500">No</span>
                )}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">Push Token</label>
              <p className="text-xs text-gray-900 font-mono break-all">
                {user.expoPushToken
                  ? `${String(user.expoPushToken).slice(0, 30)}…`
                  : <span className="text-gray-400">Not registered</span>}
              </p>
            </div>
          </div>
        </div>

        {/* Money settings: what the app uses to work out take-home */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Money Settings</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(
              [
                ['Pay structure', user.paymentStructureType ?? 'not set'],
                ['Commission rate', user.commissionRate != null ? `${user.commissionRate}%` : 'none'],
                ['Per-service fee', user.perServiceFee != null ? `$${user.perServiceFee}` : 'none'],
                [
                  'Chair rent',
                  Number(user.chairRentAmount ?? 0) > 0
                    ? `$${user.chairRentAmount} ${user.chairRentFrequency ?? '(no frequency)'}`
                    : 'none',
                ],
                ['Renting since', user.chairRentSince ?? 'not set'],
                ['Rent logged as expenses', `${stats?.rentExpenseCount ?? 0} entries`],
                ['Subtract expenses from net', user.subtractExpensesFromNet ? 'on' : 'off'],
                ['Tax estimate', user.showTaxEstimate ? `on, ${user.taxRate}%` : `off (rate ${user.taxRate}%)`],
                [
                  'Tax counts',
                  [user.taxIncludeCash && 'cash', user.taxIncludeDigital && 'digital'].filter(Boolean).join(' + ') ||
                    'nothing',
                ],
                ['Tax year starts', user.taxYearStart ?? 'not set'],
                [
                  'Tax reminders',
                  user.taxRemindersEnabled == null ? 'never set' : user.taxRemindersEnabled ? 'on' : 'off',
                ],
                ['Walk-in mode', user.walkInMode ? 'on' : 'off'],
                ['Language', user.language ?? 'not set'],
                ['Time zone', user.timezone ?? 'not set'],
              ] as [string, string][]
            ).map(([label, value]) => (
              <div key={label}>
                <label className="text-sm font-medium text-gray-600">{label}</label>
                <p className="text-sm text-gray-900">{value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Payouts & Tax */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Payouts &amp; Tax</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-600">Payout Schedule</label>
              <p className="text-sm text-gray-900 capitalize">
                {user.payoutSchedule || <span className="text-gray-400">Not configured</span>}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">Payout Frequency</label>
              <p className="text-sm text-gray-900 capitalize">
                {user.payoutFrequency || <span className="text-gray-400">Not configured</span>}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">Tax Reserve</label>
              <p className="text-sm">
                {user.taxHoldEnabled ? (
                  <span className="text-green-600 font-semibold">Enabled</span>
                ) : (
                  <span className="text-gray-500">Disabled</span>
                )}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">Tax Reserve Amount</label>
              <p className="text-sm text-gray-900">
                {taxBreakdown
                  ? `$${taxBreakdown.calculatedHold.toFixed(2)}`
                  : user.taxHoldAmount != null
                    ? `$${parseFloat(user.taxHoldAmount).toFixed(2)}`
                    : <span className="text-gray-400">N/A</span>}
              </p>
            </div>
            {user.scheduledPayoutError && (
              <div className="md:col-span-2">
                <label className="text-sm font-medium text-red-600">Last Payout Error</label>
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded p-2 mt-1 font-mono">
                  {user.scheduledPayoutError}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
