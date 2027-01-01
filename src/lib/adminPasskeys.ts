// Signing in to the admin console with a passkey, and looking after the
// passkeys: what the pages do with the browser's passkey prompt and the
// server. The server side is services/adminAuth in barbersBookServer.

import { browserSupportsWebAuthn, startAuthentication, startRegistration } from '@simplewebauthn/browser'
import { API_URL, AdminApiError, adminApi, adminAuth, type Passkey } from './adminApi'

type AuthenticationOptions = Parameters<typeof startAuthentication>[0]['optionsJSON']
type RegistrationOptions = Parameters<typeof startRegistration>[0]['optionsJSON']

/** The secret after the # of a setup link's address, or '' when there is none. */
export function setupTokenFrom(hash: string): string {
  const token = hash.replace(/^#/, '').trim()
  return /^[A-Za-z0-9_-]{20,200}$/.test(token) ? token : ''
}

/** false in a browser too old for passkeys, and on a page not served over https. */
export const passkeysSupported = (): boolean => browserSupportsWebAuthn()

/** A call that carries no sign-in: the steps before there is a session. */
async function open<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
  const parsed: unknown = await response.json().catch(() => null)
  const data = (parsed && typeof parsed === 'object' ? parsed : {}) as Record<string, unknown>
  if (!response.ok) {
    throw new Error(typeof data.error === 'string' && data.error ? data.error : 'Something went wrong. Try again.')
  }
  return data as T
}

/** The browser shows its passkey prompt; a good answer opens a four-hour session. */
export async function signInWithPasskey(): Promise<void> {
  const asked = await open<{ challengeId: string; options: AuthenticationOptions }>(
    'POST',
    '/api/admin-auth/sign-in/options',
    {},
  )
  const response = await startAuthentication({ optionsJSON: asked.options })
  const session = await open<{
    token: string
    expiresAt: string
    user: { id: string; email: string; firstName: string; lastName: string; isAdmin: boolean }
  }>('POST', '/api/admin-auth/sign-in/verify', { challengeId: asked.challengeId, response })
  adminAuth.startSession({ token: session.token, user: session.user, expiresAt: session.expiresAt })
}

/**
 * Registers a passkey with a setup link from the server command. It does not
 * sign in: the new passkey gets its first real use on the login page.
 */
export async function registerWithSetupLink(setupToken: string, name: string): Promise<void> {
  const asked = await open<{ challengeId: string; options: RegistrationOptions }>(
    'POST',
    '/api/admin-auth/setup/options',
    { setupToken },
  )
  const response = await startRegistration({ optionsJSON: asked.options })
  await open('POST', '/api/admin-auth/setup/verify', { setupToken, challengeId: asked.challengeId, response, name })
}

const needsTouch = (error: unknown) =>
  error instanceof AdminApiError && error.code === 'admin_fresh_touch_required'

/**
 * Adding or removing a passkey, and changing who is an admin, want the
 * current passkey touched in the last five minutes. When the server says the
 * touch is too old, ask for one (a fresh sign-in) and try once more.
 */
async function withFreshTouch<T>(action: () => Promise<T>): Promise<T> {
  try {
    return await action()
  } catch (error) {
    if (!needsTouch(error)) throw error
    await signInWithPasskey()
    return action()
  }
}

export async function addPasskey(name: string): Promise<Passkey> {
  const asked = await withFreshTouch(() => adminApi.passkeyOptions())
  const response = await startRegistration({ optionsJSON: asked.options as RegistrationOptions })
  // The device holds the new passkey from here on. If the touch went stale
  // while its prompt was open, ask for another and send the same passkey:
  // the server has not used the question up.
  const saved = await withFreshTouch(() => adminApi.savePasskey({ challengeId: asked.challengeId, response, name }))
  return saved.passkey
}

export async function removePasskey(id: string): Promise<void> {
  await withFreshTouch(() => adminApi.deletePasskey(id))
}

/** Make Admin and Remove Admin on the users page. */
export async function setAdminAccess(id: string, isAdmin: boolean): Promise<void> {
  await withFreshTouch(() => adminApi.updateUser(id, { isAdmin }))
}

/**
 * What to tell the admin when that change fails. Empty when there is nothing
 * to say: the session ended and the console is already going to the sign-in.
 */
export function adminAccessErrorMessage(error: unknown): string {
  const fallback = 'Admin access was not changed. Try again.'
  if (!(error instanceof Error)) return fallback
  // The server's own words, when its answer carried any.
  if (error instanceof AdminApiError) {
    return typeof error.body.error === 'string' && error.body.error ? error.message : fallback
  }
  // The passkey prompt's own trouble.
  if (['NotAllowedError', 'AbortError', 'SecurityError'].includes(error.name)) return passkeyErrorMessage(error)
  // A plain Error is the server's words from the passkey sign-in, or the end of the session.
  if (error.name === 'Error') return error.message === 'Unauthorized' ? '' : error.message || fallback
  // Anything else, a lost connection included, is not the passkey's doing.
  return fallback
}

/** What to tell the admin when a passkey step fails. */
export function passkeyErrorMessage(error: unknown): string {
  const fallback = 'The passkey did not work. Try again.'
  if (!(error instanceof Error)) return fallback
  const code = (error as { code?: unknown }).code
  if (code === 'ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED' || error.name === 'InvalidStateError') {
    return 'That passkey is already registered. Use a different device or key.'
  }
  // The browser gives one error for "closed", "timed out" and "no passkey here".
  if (error.name === 'NotAllowedError' || error.name === 'AbortError') {
    return 'The passkey prompt was closed or timed out. Try again.'
  }
  if (error.name === 'SecurityError') {
    return 'Passkeys do not work on this address. Open the admin console on its usual address.'
  }
  // A plain Error carries the server's own words; the browser's errors have other names.
  return error.name === 'Error' || error.name === 'AdminApiError' ? error.message : fallback
}

/** A starting name for a new passkey, from the device the page is open on. */
export function suggestedPasskeyName(userAgent: string): string {
  if (/iPhone/.test(userAgent)) return 'iPhone'
  if (/iPad/.test(userAgent)) return 'iPad'
  if (/Android/.test(userAgent)) return 'Android phone'
  if (/Macintosh/.test(userAgent)) return 'Mac'
  if (/Windows/.test(userAgent)) return 'Windows PC'
  if (/Linux/.test(userAgent)) return 'Linux PC'
  return 'Passkey'
}
