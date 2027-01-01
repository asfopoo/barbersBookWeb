import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { adminApi, type User } from '../../lib/adminApi';
import { adminAccessErrorMessage, setAdminAccess } from '../../lib/adminPasskeys';
import AdminLayout from '../../components/admin/AdminLayout';

export default function AdminUsers() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [includeDeleted, setIncludeDeleted] = useState(false);
  // Track which user id was just copied so we can flash a "Copied" label.
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const handleCopyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => setCopiedId((v) => (v === id ? null : v)), 1500);
    } catch {
      // Fallback for browsers/contexts without clipboard API.
      window.prompt('Copy App User ID:', id);
    }
  };

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', page, search, tierFilter, statusFilter, includeDeleted],
    queryFn: () =>
      adminApi.getUsers({
        page,
        limit: 50,
        search: search || undefined,
        tier: tierFilter || undefined,
        status: statusFilter || undefined,
        includeDeleted: includeDeleted || undefined,
      }),
  });

  const restoreUserMutation = useMutation({
    mutationFn: (id: string) => adminApi.restoreUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err: Error) => {
      window.alert(err.message || 'Failed to restore user');
    },
  });

  const handleRestore = (user: User) => {
    if (
      confirm(
        `Restore ${user.email}? They will be able to log in again with their existing password.`
      )
    ) {
      restoreUserMutation.mutate(user.id);
    }
  };

  // Changing who is an admin wants the passkey touched in the last five
  // minutes. setAdminAccess asks for a touch when the server says so, and a
  // change that still fails is said out loud instead of looking like nothing.
  const adminAccessMutation = useMutation({
    mutationFn: ({ id, isAdmin }: { id: string; isAdmin: boolean }) =>
      setAdminAccess(id, isAdmin),
    // Read the list again after a failure too: a dropped connection can hide
    // a change that went through.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err: Error) => {
      const message = adminAccessErrorMessage(err);
      if (message) window.alert(message);
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });

  const handleToggleAdmin = (user: User) => {
    if (
      confirm(
        `Are you sure you want to ${user.isAdmin ? 'remove' : 'grant'} admin access for ${user.email}?`
      )
    ) {
      adminAccessMutation.mutate({ id: user.id, isAdmin: !user.isAdmin });
    }
  };

  const handleDeleteUser = (user: User) => {
    if (
      confirm(
        `Are you sure you want to delete ${user.email}? This action cannot be undone.`
      )
    ) {
      deleteUserMutation.mutate(user.id);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Users</h2>
            <p className="text-gray-600 mt-1">Manage user accounts and subscriptions</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <input
              type="text"
              placeholder="Search by email, name, or user ID (UUID)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <select
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Tiers</option>
              <option value="free">Free</option>
              <option value="premium">Premium</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="trialing">Trialing</option>
              <option value="cancelled">Cancelled</option>
              <option value="expired">Expired</option>
              <option value="none">None</option>
            </select>
            <button
              onClick={() => {
                setSearch('');
                setTierFilter('');
                setStatusFilter('');
                setIncludeDeleted(false);
              }}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
            >
              Clear Filters
            </button>
          </div>
          <label className="mt-4 inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={includeDeleted}
              onChange={(e) => {
                setIncludeDeleted(e.target.checked);
                setPage(1);
              }}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            Include deleted users
          </label>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-gray-600">Loading users...</div>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        User
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Subscription
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Joined
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {data?.users?.map((user: User) => (
                      <tr
                        key={user.id}
                        className={`hover:bg-gray-50 ${
                          user.deletedAt ? 'bg-red-50/50' : ''
                        }`}
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {user.firstName} {user.lastName}
                              {user.isAdmin && (
                                <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">
                                  Admin
                                </span>
                              )}
                              {user.deletedAt && (
                                <span
                                  className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800"
                                  title={`Deleted ${new Date(user.deletedAt).toLocaleString()}`}
                                >
                                  Deleted
                                </span>
                              )}
                            </div>
                            <div className="text-sm text-gray-500">{user.email}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                              user.subscriptionTier === 'premium'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {user.subscriptionTier}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                              user.subscriptionStatus === 'active'
                                ? 'bg-green-100 text-green-800'
                                : user.subscriptionStatus === 'trialing'
                                ? 'bg-blue-100 text-blue-800'
                                : user.subscriptionStatus === 'cancelled'
                                ? 'bg-orange-100 text-orange-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {user.subscriptionStatus}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                          <Link
                            to={`/admin/users/${user.id}`}
                            className="text-blue-600 hover:text-blue-900"
                          >
                            View
                          </Link>
                          <button
                            onClick={() => handleCopyId(user.id)}
                            className="text-gray-600 hover:text-gray-900"
                            title="Copy App User ID for RevenueCat"
                          >
                            {copiedId === user.id ? 'Copied!' : 'Copy ID'}
                          </button>
                          <button
                            onClick={() => handleToggleAdmin(user)}
                            className="text-purple-600 hover:text-purple-900"
                            disabled={adminAccessMutation.isPending}
                          >
                            {user.isAdmin ? 'Remove Admin' : 'Make Admin'}
                          </button>
                          {user.deletedAt ? (
                            <button
                              onClick={() => handleRestore(user)}
                              className="text-emerald-600 hover:text-emerald-900"
                              disabled={restoreUserMutation.isPending}
                            >
                              Restore
                            </button>
                          ) : (
                            <button
                              onClick={() => handleDeleteUser(user)}
                              className="text-red-600 hover:text-red-900"
                              disabled={deleteUserMutation.isPending}
                            >
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {data && data.totalPages > 1 && (
                <div className="bg-gray-50 px-6 py-4 flex items-center justify-between border-t border-gray-200">
                  <div className="text-sm text-gray-700">
                    Page {data.page} of {data.totalPages} ({data.total} total users)
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => setPage(page - 1)}
                      disabled={page === 1}
                      className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 transition-colors"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setPage(page + 1)}
                      disabled={page === data.totalPages}
                      className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 transition-colors"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
