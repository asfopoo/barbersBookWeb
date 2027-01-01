import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { passkeyErrorMessage, passkeysSupported, signInWithPasskey } from '../../lib/adminPasskeys';

// The admin console opens with a passkey and nothing else. There is no email
// or secret word to type here: the server turns every other sign-in away.

interface LoginCardProps {
  /** false in a browser that cannot do passkeys. */
  supported: boolean;
  busy: boolean;
  error: string;
  onPasskey: () => void;
}

export function LoginCard(props: LoginCardProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Barber's Book admin</h1>
            <p className="text-gray-600">Sign in with your passkey</p>
          </div>

          {props.error && (
            <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
              {props.error}
            </div>
          )}

          {props.supported ? (
            <button
              type="button"
              onClick={props.onPasskey}
              disabled={props.busy}
              className="w-full bg-gray-900 hover:bg-gray-800 disabled:bg-gray-500 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
            >
              {props.busy ? 'Waiting for your passkey...' : 'Sign in with passkey'}
            </button>
          ) : (
            <p className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-lg text-sm">
              This browser cannot use passkeys here. Open the admin console in a current Chrome, Safari, Edge or
              Firefox.
            </p>
          )}

          <p className="mt-6 text-sm text-gray-500 leading-relaxed">
            No passkey on this device? Pick your phone when the browser asks. If every passkey is lost, a setup link
            made on the server registers a new one.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function AdminLogin() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const withPasskey = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithPasskey();
      navigate('/admin/users');
    } catch (err) {
      setError(passkeyErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return <LoginCard supported={passkeysSupported()} busy={busy} error={error} onPasskey={withPasskey} />;
}
