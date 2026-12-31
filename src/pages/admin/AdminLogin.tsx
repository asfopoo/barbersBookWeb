import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminAuth } from '../../lib/adminApi';
import {
  passkeyErrorMessage,
  passkeysSupported,
  passwordSignInAllowed,
  signInWithPasskey,
} from '../../lib/adminPasskeys';

// The admin console opens with a passkey. The password form stays on the
// page only while the server still takes it (before ADMIN_PASSKEY_ONLY is
// switched on), tucked behind a link.

interface LoginCardProps {
  /** false in a browser that cannot do passkeys. */
  supported: boolean;
  busy: boolean;
  error: string;
  /** The server still takes the password for the console. */
  passwordAllowed: boolean;
  passwordOpen: boolean;
  email: string;
  password: string;
  onPasskey: () => void;
  onTogglePassword: () => void;
  onEmail: (value: string) => void;
  onPassword: (value: string) => void;
  onPasswordSubmit: (e: FormEvent) => void;
}

export function LoginCard(props: LoginCardProps) {
  const inputClass =
    'w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent';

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

          {props.passwordAllowed && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              {!props.passwordOpen ? (
                <button
                  type="button"
                  onClick={props.onTogglePassword}
                  className="text-sm text-gray-500 hover:text-gray-900 underline"
                >
                  Use password instead
                </button>
              ) : (
                <form onSubmit={props.onPasswordSubmit} className="space-y-4">
                  <p className="text-sm text-gray-500">
                    The password stops opening the console once passkey sign-in is switched on.
                  </p>
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                      Email Address
                    </label>
                    <input
                      id="email"
                      type="email"
                      autoComplete="username"
                      value={props.email}
                      onChange={(e) => props.onEmail(e.target.value)}
                      required
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                      Password
                    </label>
                    <input
                      id="password"
                      type="password"
                      autoComplete="current-password"
                      value={props.password}
                      onChange={(e) => props.onPassword(e.target.value)}
                      required
                      className={inputClass}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={props.busy}
                    className="w-full bg-white border border-gray-300 hover:bg-gray-50 disabled:text-gray-400 text-gray-900 font-semibold py-3 px-6 rounded-lg transition-colors"
                  >
                    {props.busy ? 'Signing in...' : 'Sign in with password'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [passwordAllowed, setPasswordAllowed] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let live = true;
    passwordSignInAllowed().then((allowed) => {
      if (live) setPasswordAllowed(allowed);
    });
    return () => {
      live = false;
    };
  }, []);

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

  const withPassword = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await adminAuth.login(email, password);
      navigate('/admin/users');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <LoginCard
      supported={passkeysSupported()}
      busy={busy}
      error={error}
      passwordAllowed={passwordAllowed}
      passwordOpen={passwordOpen}
      email={email}
      password={password}
      onPasskey={withPasskey}
      onTogglePassword={() => setPasswordOpen(true)}
      onEmail={setEmail}
      onPassword={setPassword}
      onPasswordSubmit={withPassword}
    />
  );
}
