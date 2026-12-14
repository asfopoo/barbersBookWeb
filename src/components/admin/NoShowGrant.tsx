import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminApiError, adminApi } from '../../lib/adminApi';
import { approvalBlockWords, pauseReasonWords } from '../../lib/noShowWords';

const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

/**
 * No-show protection for one barber, on their own page. The review page only
 * offers a grant to barbers who asked for one; this is where the owner gives
 * it to anyone else, free and with no subscription.
 */
export default function NoShowGrant({ userId, firstName }: { userId: string; firstName: string }) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  const { data, isLoading, error: loadError } = useQuery({
    queryKey: ['admin', 'no-show-barber', userId],
    queryFn: () => adminApi.getNoShowBarber(userId),
    retry: false,
  });

  const grant = useMutation({
    mutationFn: () => adminApi.noShowBarberAction(userId, 'approve', "Granted from the barber's page"),
    onSuccess: () => {
      setAsking(false);
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'no-show-barber', userId] });
    },
    onError: (err: unknown) => {
      setAsking(false);
      setError(err instanceof Error ? err.message : 'Could not grant it');
    },
  });

  const missing = loadError instanceof AdminApiError && loadError.status === 404;
  const grantedAt = data?.events.find((e) => e.type === 'approved')?.createdAt;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h3 className="text-lg font-semibold text-gray-900">No-show protection</h3>
        <Link to="/admin/no-show" className="text-sm text-blue-600 hover:underline">
          Review page
        </Link>
      </div>

      {isLoading && <p className="text-sm text-gray-500">Loading…</p>}
      {loadError && (
        <p className="text-sm text-red-600">
          {missing ? 'No no-show record for this account.' : `Could not load: ${(loadError as Error).message}`}
        </p>
      )}

      {data && data.enabled && (
        <div className="space-y-1 text-sm">
          <p className="text-green-700 font-medium">
            {data.source === 'plan'
              ? 'Has it through Premium Protect (their subscription).'
              : `Has it for free: you granted it${grantedAt ? ` on ${day(grantedAt)}` : ''}. No subscription needed.`}
          </p>
          {data.pausedAt && (
            <p className="text-amber-700">
              Paused {day(data.pausedAt)}. {pauseReasonWords(data.pauseReason)}
            </p>
          )}
          <p className="text-gray-600">
            Whether it is working yet (payout account, fee) and the controls to pause or turn it off are on the review
            page.
          </p>
        </div>
      )}

      {data && !data.enabled && (
        <div className="space-y-3 text-sm">
          <p className="text-gray-700">
            {data.pausedAt
              ? `Does not have it, and is paused (${pauseReasonWords(data.pauseReason)}) Use the review page.`
              : `${firstName} does not have it. They can subscribe to Premium Protect in the app, or you can give it to them free.`}
          </p>
          {data.blocks.length > 0 && (
            <p className="text-amber-700">
              Cannot be granted yet:{' '}
              {data.blocks.map((block) => approvalBlockWords(block, { minTenureDays: data.minTenureDays })).join(' ')}
            </p>
          )}
          {!data.pausedAt && !asking && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setAsking(true)}
                disabled={grant.isPending || data.blocks.length > 0}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm rounded-lg transition-colors disabled:opacity-50"
              >
                Grant it free
              </button>
              <span className="text-gray-500">No subscription, no end date. Skips the ID check and the first-payout OK.</span>
            </div>
          )}
          {!data.pausedAt && asking && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 space-y-2">
              <p className="text-amber-900 font-medium">Give {firstName} no-show protection for free?</p>
              <p className="text-amber-900">
                It needs no subscription and does not run out. A barber you grant it to skips the photo ID check and the
                first-payout OK. They still set up a payout account and pick a fee before any client is asked for a card.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => grant.mutate()}
                  disabled={grant.isPending}
                  className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
                >
                  {grant.isPending ? 'Granting…' : 'Yes, grant it free'}
                </button>
                <button
                  type="button"
                  onClick={() => setAsking(false)}
                  className="px-3 py-1 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 text-gray-800"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
          {error && <p className="text-red-600">{error}</p>}
        </div>
      )}
    </div>
  );
}
