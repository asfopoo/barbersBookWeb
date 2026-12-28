import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../../lib/adminApi';
import { erasureState, erasureWhen, erasureWords, type ErasureFacts, type ErasureState } from '../../lib/erasureWords';

interface CardProps {
  state: ErasureState;
  asking: boolean;
  pending: boolean;
  error: string | null;
  onAsk: () => void;
  onCancel: () => void;
  onApprove: () => void;
  onTakeBack: () => void;
}

/** The card itself, with nothing of its own to remember. */
export function ErasureCard({ state, asking, pending, error, onAsk, onCancel, onApprove, onTakeBack }: CardProps) {
  if (state.kind === 'not_deleted') return null;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-3">Erasing this account's data</h3>
      <div className="space-y-3 text-sm">
        <p className={state.kind === 'needs_approval' ? 'text-amber-800' : 'text-gray-700'}>{erasureWords(state)}</p>

        {state.kind === 'needs_approval' && !asking && (
          <button
            type="button"
            onClick={onAsk}
            disabled={pending}
            className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg transition-colors disabled:opacity-50"
          >
            Approve the erasure
          </button>
        )}

        {state.kind === 'needs_approval' && asking && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-3 space-y-2">
            <p className="text-red-900 font-medium">Erase this account's data?</p>
            <p className="text-red-900">
              The erasure job takes the account {erasureWhen(state)}. It removes the barber's cuts, expenses, clients,
              appointments and photos, and their records at Stripe, RevenueCat and PostHog. Once the job has started on
              the account, it cannot be restored. You can take the approval back until then.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onApprove}
                disabled={pending}
                className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white disabled:opacity-50"
              >
                {pending ? 'Approving…' : 'Yes, approve the erasure'}
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="px-3 py-1 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 text-gray-800"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {state.kind === 'approved' && (
          <button
            type="button"
            onClick={onTakeBack}
            disabled={pending}
            className="px-3 py-1.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-800 text-sm rounded-lg transition-colors disabled:opacity-50"
          >
            {pending ? 'Taking it back…' : 'Take back the approval'}
          </button>
        )}

        {error && <p className="text-red-600">{error}</p>}
      </div>
    </div>
  );
}

/**
 * On a deleted account's page: whether the erasure job will take it, and the
 * approval the job waits for when the barber did not delete the account
 * themselves in the app.
 */
export default function AccountErasure({ userId, user }: { userId: string; user: ErasureFacts }) {
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const approval = useMutation({
    mutationFn: (approved: boolean) => adminApi.setErasureApproval(userId, approved),
    onSuccess: () => {
      setAsking(false);
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['admin-user', userId] });
    },
    onError: (err: unknown) => {
      setAsking(false);
      setError(err instanceof Error ? err.message : 'Could not change the approval');
      // The account may have moved on (erased, or the job started): show how it stands now.
      queryClient.invalidateQueries({ queryKey: ['admin-user', userId] });
    },
  });

  return (
    <ErasureCard
      state={erasureState(user)}
      asking={asking}
      pending={approval.isPending}
      error={error}
      onAsk={() => {
        setError(null);
        setAsking(true);
      }}
      onCancel={() => setAsking(false)}
      onApprove={() => approval.mutate(true)}
      onTakeBack={() => approval.mutate(false)}
    />
  );
}
