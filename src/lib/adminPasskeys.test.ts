import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

// Signing in to the admin console with a passkey: what the page does with the
// browser and the server. The browser's own passkey prompt is stood in for.

vi.mock('@simplewebauthn/browser', () => ({
  browserSupportsWebAuthn: vi.fn(() => true),
  startAuthentication: vi.fn(),
  startRegistration: vi.fn(),
}))

import { startAuthentication, startRegistration } from '@simplewebauthn/browser'
import { AdminApiError, adminAuth } from './adminApi'
import {
  addPasskey,
  adminAccessErrorMessage,
  passkeyErrorMessage,
  registerWithSetupLink,
  removePasskey,
  setAdminAccess,
  signInWithPasskey,
  suggestedPasskeyName,
} from './adminPasskeys'

type Call = { url: string; method: string; body: unknown; auth: string | null }
const calls: Call[] = []
let answers: Array<{ status: number; body: unknown }> = []

const answer = (status: number, body: unknown) => answers.push({ status, body })

beforeEach(() => {
  calls.length = 0
  answers = []
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  })
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const headers = (init.headers ?? {}) as Record<string, string>
      calls.push({
        url: new URL(url).pathname,
        method: init.method ?? 'GET',
        body: init.body ? JSON.parse(init.body as string) : undefined,
        auth: headers.Authorization ?? null,
      })
      const next = answers.shift()
      if (!next) throw new Error(`no answer ready for ${url}`)
      return { ok: next.status < 400, status: next.status, json: async () => next.body }
    }),
  )
  vi.mocked(startAuthentication).mockReset()
  vi.mocked(startRegistration).mockReset()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const inFourHours = () => new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString()
const owner = { id: 'u1', email: 'owner@example.test', firstName: 'Ed', lastName: 'Owner', isAdmin: true }

function answerSignIn(token = 'session-1') {
  answer(200, { challengeId: 'c1', options: { challenge: 'abc', rpId: 'localhost' } })
  answer(200, { token, expiresAt: inFourHours(), user: owner })
}

describe('signing in', () => {
  test('asks the server a question, has the passkey answer it, and keeps the session', async () => {
    answerSignIn()
    vi.mocked(startAuthentication).mockResolvedValue({ id: 'cred' } as never)

    await signInWithPasskey()

    expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual([
      'POST /api/admin-auth/sign-in/options',
      'POST /api/admin-auth/sign-in/verify',
    ])
    expect(vi.mocked(startAuthentication)).toHaveBeenCalledWith({
      optionsJSON: { challenge: 'abc', rpId: 'localhost' },
    })
    expect(calls[1].body).toEqual({ challengeId: 'c1', response: { id: 'cred' } })
    expect(adminAuth.getToken()).toBe('session-1')
    expect(adminAuth.getUser()).toMatchObject({ email: 'owner@example.test' })
    expect(adminAuth.isAuthenticated()).toBe(true)
  })

  test('keeps nothing when the server says no', async () => {
    answer(200, { challengeId: 'c1', options: { challenge: 'abc' } })
    answer(401, { error: 'That passkey did not sign you in' })
    vi.mocked(startAuthentication).mockResolvedValue({ id: 'cred' } as never)

    await expect(signInWithPasskey()).rejects.toThrow('That passkey did not sign you in')
    expect(adminAuth.isAuthenticated()).toBe(false)
  })

  test('keeps nothing when the passkey prompt is closed', async () => {
    answer(200, { challengeId: 'c1', options: { challenge: 'abc' } })
    vi.mocked(startAuthentication).mockRejectedValue(Object.assign(new Error('denied'), { name: 'NotAllowedError' }))

    await expect(signInWithPasskey()).rejects.toThrow()
    expect(calls).toHaveLength(1)
    expect(adminAuth.isAuthenticated()).toBe(false)
  })
})

describe('the session the page keeps', () => {
  test('is over when its four hours are', () => {
    adminAuth.startSession({ token: 't', user: owner, expiresAt: new Date(Date.now() + 1000).toISOString() })
    expect(adminAuth.isAuthenticated()).toBe(true)

    adminAuth.startSession({ token: 't', user: owner, expiresAt: new Date(Date.now() - 1000).toISOString() })
    expect(adminAuth.isAuthenticated()).toBe(false)
    // It is cleared, not left lying in the browser.
    expect(adminAuth.getToken()).toBeNull()
    expect(adminAuth.getUser()).toBeNull()
  })

  test('from a password sign-in opens nothing and is thrown away', () => {
    // What the old password form left in a browser: a token with no end time.
    localStorage.setItem('admin_token', 'old')
    localStorage.setItem('admin_user', JSON.stringify(owner))
    localStorage.setItem('admin_signed_in_with', 'password')
    expect(adminAuth.isAuthenticated()).toBe(false)
    expect(adminAuth.getToken()).toBeNull()
    expect(adminAuth.getUser()).toBeNull()
    expect(localStorage.getItem('admin_signed_in_with')).toBeNull()
  })

  test('with an end time that cannot be read is thrown away too', () => {
    localStorage.setItem('admin_token', 'odd')
    localStorage.setItem('admin_user', JSON.stringify(owner))
    localStorage.setItem('admin_token_expires', 'not a date')
    expect(adminAuth.isAuthenticated()).toBe(false)
    expect(adminAuth.getToken()).toBeNull()
  })

  test('is gone after logging out', () => {
    adminAuth.startSession({ token: 't', user: owner, expiresAt: inFourHours() })
    adminAuth.logout()
    expect(adminAuth.isAuthenticated()).toBe(false)
    expect(adminAuth.getToken()).toBeNull()
    expect(localStorage.getItem('admin_token_expires')).toBeNull()
  })
})

describe('registering with a setup link', () => {
  test('sends the link with both steps and the name that was typed', async () => {
    answer(200, { challengeId: 'c9', options: { challenge: 'xyz' }, email: 'owner@example.test' })
    answer(200, { passkey: { id: 'p1', name: 'MacBook' } })
    vi.mocked(startRegistration).mockResolvedValue({ id: 'new-cred' } as never)

    await registerWithSetupLink('the-secret', 'MacBook')

    expect(calls[0]).toMatchObject({ url: '/api/admin-auth/setup/options', body: { setupToken: 'the-secret' } })
    expect(vi.mocked(startRegistration)).toHaveBeenCalledWith({ optionsJSON: { challenge: 'xyz' } })
    expect(calls[1]).toMatchObject({
      url: '/api/admin-auth/setup/verify',
      body: { setupToken: 'the-secret', challengeId: 'c9', response: { id: 'new-cred' }, name: 'MacBook' },
    })
    // Registering does not sign in: the new passkey is tried for real on the login page.
    expect(adminAuth.isAuthenticated()).toBe(false)
  })

  test('passes on what the server says about a dead link', async () => {
    answer(401, { error: 'This setup link has been used or has run out. Make a new one on the server.' })
    await expect(registerWithSetupLink('old', 'MacBook')).rejects.toThrow(/used or has run out/)
    expect(vi.mocked(startRegistration)).not.toHaveBeenCalled()
  })
})

describe('adding and removing a passkey', () => {
  beforeEach(() => {
    adminAuth.startSession({ token: 'session-1', user: owner, expiresAt: inFourHours() })
  })

  test('adds one straight away when the passkey was touched just now', async () => {
    answer(200, { challengeId: 'c2', options: { challenge: 'reg' } })
    answer(200, { passkey: { id: 'p2', name: 'Phone', current: false } })
    vi.mocked(startRegistration).mockResolvedValue({ id: 'phone-cred' } as never)

    const added = await addPasskey('Phone')

    expect(added).toMatchObject({ id: 'p2', name: 'Phone' })
    expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual([
      'POST /api/admin-auth/passkeys/options',
      'POST /api/admin-auth/passkeys',
    ])
    expect(calls[0].auth).toBe('Bearer session-1')
    expect(calls[1].body).toEqual({ challengeId: 'c2', response: { id: 'phone-cred' }, name: 'Phone' })
    expect(vi.mocked(startAuthentication)).not.toHaveBeenCalled()
  })

  test('asks for a touch first when the last one is too old, then carries on', async () => {
    answer(403, { error: 'Touch your passkey again to do this', code: 'admin_fresh_touch_required' })
    answerSignIn('session-2')
    answer(200, { challengeId: 'c2', options: { challenge: 'reg' } })
    answer(200, { passkey: { id: 'p2', name: 'Phone', current: false } })
    vi.mocked(startAuthentication).mockResolvedValue({ id: 'cred' } as never)
    vi.mocked(startRegistration).mockResolvedValue({ id: 'phone-cred' } as never)

    await addPasskey('Phone')

    expect(calls.map((c) => c.url)).toEqual([
      '/api/admin-auth/passkeys/options',
      '/api/admin-auth/sign-in/options',
      '/api/admin-auth/sign-in/verify',
      '/api/admin-auth/passkeys/options',
      '/api/admin-auth/passkeys',
    ])
    expect(calls[3].auth).toBe('Bearer session-2')
    expect(calls[4].auth).toBe('Bearer session-2')
  })

  test('a touch that went stale while the new passkey was being made is asked for again, and the same passkey is kept', async () => {
    // The device has made the passkey by now. Dropping it here would leave one the server never heard of.
    answer(200, { challengeId: 'c2', options: { challenge: 'reg' } })
    answer(403, { error: 'Touch your passkey again to do this', code: 'admin_fresh_touch_required' })
    answerSignIn('session-2')
    answer(200, { passkey: { id: 'p2', name: 'Phone', current: false } })
    vi.mocked(startAuthentication).mockResolvedValue({ id: 'cred' } as never)
    vi.mocked(startRegistration).mockResolvedValue({ id: 'phone-cred' } as never)

    const added = await addPasskey('Phone')

    expect(added).toMatchObject({ id: 'p2' })
    expect(calls.map((c) => c.url)).toEqual([
      '/api/admin-auth/passkeys/options',
      '/api/admin-auth/passkeys',
      '/api/admin-auth/sign-in/options',
      '/api/admin-auth/sign-in/verify',
      '/api/admin-auth/passkeys',
    ])
    expect(vi.mocked(startRegistration)).toHaveBeenCalledTimes(1)
    expect(calls[4].body).toEqual(calls[1].body)
    expect(calls[4].auth).toBe('Bearer session-2')
  })

  test('removes one, asking for a touch first when needed', async () => {
    answer(403, { error: 'Touch your passkey again to do this', code: 'admin_fresh_touch_required' })
    answerSignIn('session-2')
    answer(200, { removed: 'p2' })
    vi.mocked(startAuthentication).mockResolvedValue({ id: 'cred' } as never)

    await removePasskey('p2')

    expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual([
      'DELETE /api/admin-auth/passkeys/p2',
      'POST /api/admin-auth/sign-in/options',
      'POST /api/admin-auth/sign-in/verify',
      'DELETE /api/admin-auth/passkeys/p2',
    ])
  })

  test('does not ask for a touch twice', async () => {
    answer(403, { error: 'Touch your passkey again to do this', code: 'admin_fresh_touch_required' })
    answerSignIn('session-2')
    answer(403, { error: 'Touch your passkey again to do this', code: 'admin_fresh_touch_required' })
    vi.mocked(startAuthentication).mockResolvedValue({ id: 'cred' } as never)

    await expect(removePasskey('p2')).rejects.toThrow('Touch your passkey again to do this')
    expect(vi.mocked(startAuthentication)).toHaveBeenCalledTimes(1)
  })

  test('passes on a refusal that a touch would not fix', async () => {
    answer(409, { error: 'This is your only passkey. Add another before you remove it.' })
    await expect(removePasskey('p1')).rejects.toThrow(/only passkey/)
    expect(vi.mocked(startAuthentication)).not.toHaveBeenCalled()
  })
})

describe('changing who is an admin', () => {
  beforeEach(() => {
    adminAuth.startSession({ token: 'session-1', user: owner, expiresAt: inFourHours() })
  })

  test('sends the change straight away when the passkey was touched just now', async () => {
    answer(200, { user: { id: 'u2', isAdmin: true } })

    await setAdminAccess('u2', true)

    expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual(['PATCH /api/admin/users/u2'])
    expect(calls[0].body).toEqual({ isAdmin: true })
    expect(calls[0].auth).toBe('Bearer session-1')
    expect(vi.mocked(startAuthentication)).not.toHaveBeenCalled()
  })

  test('asks for a touch when the last one is too old, then sends the same change again', async () => {
    answer(403, { error: 'Touch your passkey again to do this', code: 'admin_fresh_touch_required' })
    answerSignIn('session-2')
    answer(200, { user: { id: 'u2', isAdmin: false } })
    vi.mocked(startAuthentication).mockResolvedValue({ id: 'cred' } as never)

    await setAdminAccess('u2', false)

    expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual([
      'PATCH /api/admin/users/u2',
      'POST /api/admin-auth/sign-in/options',
      'POST /api/admin-auth/sign-in/verify',
      'PATCH /api/admin/users/u2',
    ])
    expect(calls[3].body).toEqual({ isAdmin: false })
    expect(calls[3].auth).toBe('Bearer session-2')
  })

  test('changes nothing when the passkey prompt is closed', async () => {
    answer(403, { error: 'Touch your passkey again to do this', code: 'admin_fresh_touch_required' })
    answer(200, { challengeId: 'c1', options: { challenge: 'abc' } })
    vi.mocked(startAuthentication).mockRejectedValue(Object.assign(new Error('denied'), { name: 'NotAllowedError' }))

    await expect(setAdminAccess('u2', true)).rejects.toMatchObject({ name: 'NotAllowedError' })
    expect(calls.filter((c) => c.method === 'PATCH')).toHaveLength(1)
  })

  test('passes on a refusal that is not about the touch, without asking for one', async () => {
    answer(400, { error: 'isAdmin must be true or false' })

    await expect(setAdminAccess('u2', true)).rejects.toThrow('isAdmin must be true or false')
    expect(vi.mocked(startAuthentication)).not.toHaveBeenCalled()
  })

  test('says it in the server words when the passkey sign-in is refused', async () => {
    answer(403, { error: 'Touch your passkey again to do this', code: 'admin_fresh_touch_required' })
    answer(200, { challengeId: 'c1', options: { challenge: 'abc' } })
    answer(401, { error: 'That passkey did not sign you in' })
    vi.mocked(startAuthentication).mockResolvedValue({ id: 'cred' } as never)

    const error = await setAdminAccess('u2', true).catch((e: unknown) => e)

    expect(adminAccessErrorMessage(error)).toBe('That passkey did not sign you in')
    expect(calls.filter((c) => c.method === 'PATCH')).toHaveLength(1)
  })

  test('says why it did not happen', () => {
    // The server's own words.
    const refused = { error: 'isAdmin must be true or false' }
    expect(adminAccessErrorMessage(new AdminApiError(refused.error, 400, refused))).toBe(
      'isAdmin must be true or false',
    )
    // An answer with no words of the server's own (a missing route, a crash page).
    expect(adminAccessErrorMessage(new AdminApiError('Request failed', 404, {}))).toBe(
      'Admin access was not changed. Try again.',
    )
    // The session ended: the console is already going to the sign-in page, so nothing is said.
    expect(adminAccessErrorMessage(new Error('Unauthorized'))).toBe('')
    // The passkey prompt.
    expect(adminAccessErrorMessage(Object.assign(new Error('denied'), { name: 'NotAllowedError' }))).toBe(
      'The passkey prompt was closed or timed out. Try again.',
    )
    // Anything else, a lost connection included, is not blamed on the passkey.
    expect(adminAccessErrorMessage(new TypeError('Failed to fetch'))).toBe('Admin access was not changed. Try again.')
    expect(adminAccessErrorMessage('nope')).toBe('Admin access was not changed. Try again.')
  })
})

describe('what the page says when a passkey prompt fails', () => {
  const named = (name: string, code?: string) => Object.assign(new Error('browser words'), { name, code })

  test('a closed or timed-out prompt', () => {
    expect(passkeyErrorMessage(named('NotAllowedError'))).toBe(
      'The passkey prompt was closed or timed out. Try again.',
    )
    expect(passkeyErrorMessage(named('AbortError'))).toBe('The passkey prompt was closed or timed out. Try again.')
  })

  test('a passkey that is already registered', () => {
    expect(passkeyErrorMessage(named('InvalidStateError', 'ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED'))).toBe(
      'That passkey is already registered. Use a different device or key.',
    )
  })

  test('a page on the wrong address', () => {
    expect(passkeyErrorMessage(named('SecurityError'))).toBe(
      'Passkeys do not work on this address. Open the admin console on its usual address.',
    )
  })

  test("the server's own words, and a plain line for anything else", () => {
    expect(passkeyErrorMessage(new Error('That passkey did not sign you in'))).toBe('That passkey did not sign you in')
    expect(passkeyErrorMessage(named('UnknownError'))).toBe('The passkey did not work. Try again.')
    expect(passkeyErrorMessage('nope')).toBe('The passkey did not work. Try again.')
  })
})

describe('the name suggested for a new passkey', () => {
  test.each([
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36', 'Mac'],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 Version/26.1 Mobile Safari/604.1', 'iPhone'],
    ['Mozilla/5.0 (iPad; CPU OS 26_1 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1', 'iPad'],
    ['Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36', 'Android phone'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36', 'Windows PC'],
    ['Mozilla/5.0 (X11; Linux x86_64) Gecko/20100101 Firefox/140.0', 'Linux PC'],
    ['something else', 'Passkey'],
  ])('%s', (userAgent, name) => {
    expect(suggestedPasskeyName(userAgent)).toBe(name)
  })
})
