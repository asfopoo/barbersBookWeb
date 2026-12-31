import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  passkeyErrorMessage,
  passkeysSupported,
  registerWithSetupLink,
  setupTokenFrom,
  suggestedPasskeyName,
} from '../../lib/adminPasskeys';

// Where a setup link from the server command lands: /admin/passkey-setup#<secret>.
// This is how the first passkey is registered, and the way back in when every
// passkey is lost. The page takes no sign-in; the link is what lets it work.

export type SetupStep = 'no-link' | 'unsupported' | 'ready' | 'busy' | 'done';

interface SetupCardProps {
  step: SetupStep;
  name: string;
  error: string;
  onName: (value: string) => void;
  onCreate: () => void;
}

export function SetupCard({ step, name, error, onName, onCreate }: SetupCardProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Register a passkey</h1>

          {step === 'no-link' && (
            <p className="text-gray-600 leading-relaxed">
              This page opens from a setup link. Make one on the server and open it in this browser.
            </p>
          )}

          {step === 'unsupported' && (
            <p className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-lg text-sm">
              This browser cannot use passkeys here. Open the setup link in a current Chrome, Safari, Edge or Firefox.
              The link still works: it is used up only when a passkey is registered.
            </p>
          )}

          {(step === 'ready' || step === 'busy') && (
            <>
              <p className="text-gray-600 leading-relaxed mb-6">
                For the Barber's Book admin console. Your browser will ask for Touch ID, your phone or a security key.
                The link works once and runs out ten minutes after it was made.
              </p>

              {error && (
                <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
                  {error}
                </div>
              )}

              <label htmlFor="passkey-name" className="block text-sm font-medium text-gray-700 mb-2">
                A name for it, to tell your passkeys apart
              </label>
              <input
                id="passkey-name"
                type="text"
                maxLength={60}
                value={name}
                onChange={(e) => onName(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-4"
              />
              <button
                type="button"
                onClick={onCreate}
                disabled={step === 'busy'}
                className="w-full bg-gray-900 hover:bg-gray-800 disabled:bg-gray-500 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
              >
                {step === 'busy' ? 'Waiting for your passkey...' : 'Create passkey'}
              </button>
            </>
          )}

          {step === 'done' && (
            <>
              <p className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg mb-6">
                Passkey registered. The setup link is used up. Sign in with the passkey to check that it works.
              </p>
              <Link
                to="/admin/login"
                className="block text-center w-full bg-gray-900 hover:bg-gray-800 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
              >
                Go to sign in
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminPasskeySetup() {
  // Read once, then taken out of the address bar and this tab's history.
  const [token] = useState(() => setupTokenFrom(window.location.hash));
  useEffect(() => {
    if (window.location.hash) window.history.replaceState(null, '', window.location.pathname);
    // A link pasted into a tab that already shows this page only changes what
    // is after the #, which loads nothing. Start over with the new link.
    const reopen = () => {
      if (setupTokenFrom(window.location.hash)) window.location.reload();
    };
    window.addEventListener('hashchange', reopen);
    return () => window.removeEventListener('hashchange', reopen);
  }, []);
  const [name, setName] = useState(() => suggestedPasskeyName(navigator.userAgent));
  const [error, setError] = useState('');
  const [step, setStep] = useState<SetupStep>(() =>
    !token ? 'no-link' : passkeysSupported() ? 'ready' : 'unsupported',
  );

  const create = async () => {
    setError('');
    setStep('busy');
    try {
      await registerWithSetupLink(token, name);
      setStep('done');
    } catch (err) {
      setError(passkeyErrorMessage(err));
      setStep('ready');
    }
  };

  return <SetupCard step={step} name={name} error={error} onName={setName} onCreate={create} />;
}
