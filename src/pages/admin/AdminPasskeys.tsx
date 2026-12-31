import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi, adminAuth, type Passkey } from '../../lib/adminApi';
import {
  SETUP_COMMAND,
  addPasskey,
  passkeyErrorMessage,
  passkeysSupported,
  removePasskey,
  suggestedPasskeyName,
} from '../../lib/adminPasskeys';
import AdminLayout from '../../components/admin/AdminLayout';

// The admin's passkeys: the list, adding a spare, removing one. Adding and
// removing ask for a touch of the current passkey when the last touch is
// more than five minutes old. Every change is also emailed as an alert.

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : 'Never');

interface PasskeyListProps {
  passkeys: Passkey[];
  /** The passkey whose Remove was clicked and waits for a yes. */
  confirmingId: string | null;
  /** The passkey being removed right now. */
  busyId: string | null;
  onAsk: (id: string) => void;
  onCancel: () => void;
  onRemove: (id: string) => void;
}

export function PasskeyList({ passkeys, confirmingId, busyId, onAsk, onCancel, onRemove }: PasskeyListProps) {
  const only = passkeys.length === 1;
  return (
    <ul className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-200">
      {passkeys.map((passkey) => (
        <li key={passkey.id} className="p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-gray-900">
                {passkey.name}
                {passkey.current && (
                  <span className="ml-2 align-middle px-2 py-0.5 rounded-full bg-green-100 text-green-800 text-xs font-medium">
                    Signed in with this one
                  </span>
                )}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {passkey.synced ? 'Synced in a keychain, so it is on all your devices' : 'On one device or key only'}
              </p>
              <p className="text-sm text-gray-500">
                Added {when(passkey.createdAt)} · Last used {when(passkey.lastUsedAt)}
              </p>
            </div>

            {confirmingId === passkey.id ? (
              <div className="w-full rounded-lg bg-red-50 border border-red-100 p-3">
                <p className="text-sm text-gray-800 mb-2">
                  Remove "{passkey.name}"? It stops working at once.
                  {passkey.current && ' You will be signed out, since you signed in with it.'}
                </p>
                <button
                  type="button"
                  onClick={() => onRemove(passkey.id)}
                  disabled={busyId === passkey.id}
                  className="px-3 py-1.5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:bg-red-300 rounded-lg"
                >
                  {busyId === passkey.id ? 'Removing...' : 'Yes, remove it'}
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={busyId === passkey.id}
                  className="ml-2 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
              </div>
            ) : only ? (
              <p className="text-sm text-gray-500 max-w-xs text-right">
                Your only passkey. Add another before you can remove it.
              </p>
            ) : (
              <button
                type="button"
                onClick={() => onAsk(passkey.id)}
                className="px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 rounded-lg"
              >
                Remove
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

interface AddPasskeyCardProps {
  supported: boolean;
  name: string;
  busy: boolean;
  /** Set when the admin has just one passkey: a spare is worth having. */
  nudge: boolean;
  onName: (value: string) => void;
  onAdd: () => void;
}

export function AddPasskeyCard({ supported, name, busy, nudge, onName, onAdd }: AddPasskeyCardProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5">
      <h2 className="font-semibold text-gray-900">Add a passkey</h2>
      <p className="text-sm text-gray-500 mt-1 mb-4">
        {nudge
          ? 'You have one passkey. Add a spare on another device or a security key, so losing one does not lock you out.'
          : 'Add one for another device or a security key.'}{' '}
        You may be asked to touch your current passkey first.
      </p>
      {supported ? (
        <div className="flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="block text-sm font-medium text-gray-700 mb-1">Name</span>
            <input
              type="text"
              maxLength={60}
              value={name}
              onChange={(e) => onName(e.target.value)}
              className="w-64 max-w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </label>
          <button
            type="button"
            onClick={onAdd}
            disabled={busy}
            className="px-4 py-2 text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 disabled:bg-gray-500 rounded-lg"
          >
            {busy ? 'Waiting for your passkey...' : 'Add passkey'}
          </button>
        </div>
      ) : (
        <p className="text-sm text-amber-800">This browser cannot use passkeys here.</p>
      )}
    </div>
  );
}

/** Shown in place of the list to an admin who came in with the password. */
export function PasswordSessionNotice() {
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-lg p-5 text-amber-900">
      <h2 className="font-semibold">You signed in with your password</h2>
      <p className="text-sm mt-2 leading-relaxed">
        Passkeys can be seen and changed only after a passkey sign-in. To register your first one, make a setup link
        on the server and open it in this browser:{' '}
        <code className="text-xs bg-amber-100 px-1 py-0.5 rounded">{SETUP_COMMAND}</code>
      </p>
      <p className="text-sm mt-2 leading-relaxed">Then log out and sign in with the passkey.</p>
    </div>
  );
}

function PasskeyManager() {
  const queryClient = useQueryClient();
  const [name, setName] = useState(() => suggestedPasskeyName(navigator.userAgent));
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const { data, isLoading, error: loadError } = useQuery({
    queryKey: ['admin-passkeys'],
    queryFn: () => adminApi.getPasskeys(),
    staleTime: 0,
  });
  const reload = () => queryClient.invalidateQueries({ queryKey: ['admin-passkeys'] });

  const add = async () => {
    setError('');
    setNotice('');
    setAdding(true);
    try {
      const added = await addPasskey(name);
      setNotice(`"${added.name}" was added. An alert email is on its way.`);
      setName(suggestedPasskeyName(navigator.userAgent));
    } catch (err) {
      setError(passkeyErrorMessage(err));
    } finally {
      setAdding(false);
      reload();
    }
  };

  const remove = async (id: string) => {
    const target = data?.passkeys.find((p) => p.id === id);
    setError('');
    setNotice('');
    setBusyId(id);
    try {
      await removePasskey(id);
      setNotice(`"${target?.name ?? 'The passkey'}" was removed. An alert email is on its way.`);
    } catch (err) {
      setError(passkeyErrorMessage(err));
    } finally {
      setBusyId(null);
      setConfirmingId(null);
      // Removing the passkey this session came from ends the session: the
      // reload gets a 401 and lands on the login page.
      reload();
    }
  };

  if (isLoading) return <p className="text-gray-500">Loading...</p>;
  if (loadError || !data) return <p className="text-red-700">Could not load your passkeys. Reload the page.</p>;

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg">
          {notice}
        </div>
      )}
      <PasskeyList
        passkeys={data.passkeys}
        confirmingId={confirmingId}
        busyId={busyId}
        onAsk={setConfirmingId}
        onCancel={() => setConfirmingId(null)}
        onRemove={remove}
      />
      <AddPasskeyCard
        supported={passkeysSupported()}
        name={name}
        busy={adding}
        nudge={data.passkeys.length === 1}
        onName={setName}
        onAdd={add}
      />
    </div>
  );
}

export default function AdminPasskeys() {
  return (
    <AdminLayout>
      <div className="max-w-3xl">
        <h1 className="text-2xl font-bold text-gray-900">Passkeys</h1>
        <p className="text-gray-500 mt-1 mb-6">
          What opens this console. A sign-in lasts four hours. If every passkey is lost, a setup link made on the
          server registers a new one.
        </p>
        {adminAuth.signedInWith() === 'password' ? <PasswordSessionNotice /> : <PasskeyManager />}
      </div>
    </AdminLayout>
  );
}
