import { expect, test } from 'vitest'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import type { Passkey } from '../../lib/adminApi'
import { LoginCard } from './AdminLogin'
import { setupTokenFrom } from '../../lib/adminPasskeys'
import { SetupCard, type SetupStep } from './AdminPasskeySetup'
import { AddPasskeyCard, PasskeyList } from './AdminPasskeys'
import routesSource from './AdminRoutes.tsx?raw'
import loginSource from './AdminLogin.tsx?raw'
import passkeysPageSource from './AdminPasskeys.tsx?raw'
import usersSource from './AdminUsers.tsx?raw'
import passkeysSource from '../../lib/adminPasskeys.ts?raw'
import adminApiSource from '../../lib/adminApi.ts?raw'
import layoutSource from '../../components/admin/AdminLayout.tsx?raw'

// What the admin sees on the three pages that passkey sign-in added or changed.

const noop = () => undefined

// ─── The login page ──────────────────────────────────────────────────────────

const login = (more: Partial<Parameters<typeof LoginCard>[0]> = {}) =>
  renderToString(
    <LoginCard
      supported
      busy={false}
      error=""
      onPasskey={noop}
      {...more}
    />,
  )

test('the login page is one passkey button, with no email or password to type', () => {
  const html = login()
  expect(html).toContain('Sign in with passkey')
  expect(html).not.toContain('type="password"')
  expect(html).not.toContain('type="email"')
  expect(html).not.toContain('Use password instead')
})

test('it says how to get back in when every passkey is lost, without spelling out the server command', () => {
  const html = login()
  expect(html).toContain('a setup link made on the server registers a new one')
  expect(html).not.toContain('scripts/')
})

test('nothing in the console can take a password or send one', () => {
  // The password form is gone for good: no field for it, no call to the
  // app's sign-in, and no asking the server whether the password still works.
  for (const source of [loginSource, passkeysPageSource, passkeysSource, adminApiSource]) {
    expect(source).not.toContain('type="password"')
    expect(source).not.toContain('/api/auth/login')
    expect(source).not.toContain('admin-auth/status')
  }
  // The sign-in pages do not so much as mention one.
  for (const source of [loginSource, passkeysPageSource, passkeysSource]) {
    expect(source).not.toMatch(/password/i)
  }
})

test('a browser without passkeys is told so, with no dead button', () => {
  const html = login({ supported: false })
  expect(html).toContain('This browser cannot use passkeys here.')
  expect(html).not.toContain('Sign in with passkey')
})

test('it shows what went wrong and that it is waiting', () => {
  expect(login({ error: 'The passkey prompt was closed or timed out. Try again.' })).toContain(
    'The passkey prompt was closed or timed out. Try again.',
  )
  const waiting = login({ busy: true })
  expect(waiting).toContain('Waiting for your passkey...')
  expect(waiting).toMatch(/<button[^>]*disabled/)
})

// ─── The setup page ──────────────────────────────────────────────────────────

const setup = (step: SetupStep, error = '') =>
  renderToString(
    <MemoryRouter>
      <SetupCard step={step} name="Mac" error={error} onName={noop} onCreate={noop} />
    </MemoryRouter>,
  )

test('the setup page takes the secret from after the # and nothing that is not one', () => {
  const secret = 'Zk3vX9aQ_b-1'.repeat(4)
  expect(setupTokenFrom(`#${secret}`)).toBe(secret)
  expect(setupTokenFrom('')).toBe('')
  expect(setupTokenFrom('#')).toBe('')
  expect(setupTokenFrom('#short')).toBe('')
  expect(setupTokenFrom('#<script>alert(1)</script>aaaaaaaaaaaaaaaaaaaa')).toBe('')
})

test('opened without a link, it says where links come from', () => {
  const html = setup('no-link')
  expect(html).toContain('This page opens from a setup link.')
  expect(html).not.toContain('scripts/')
  expect(html).not.toContain('Create passkey')
})

test('opened from a link, it asks for a name and offers to create the passkey', () => {
  const html = setup('ready')
  expect(html).toContain('Create passkey')
  expect(html).toContain('value="Mac"')
  expect(html).toContain('The link works once')
})

test('a failed try says why and can be tried again', () => {
  const html = setup('ready', 'This setup link has been used or has run out. Make a new one on the server.')
  expect(html).toContain('This setup link has been used or has run out.')
  expect(html).toContain('Create passkey')
})

test('once registered, it sends the admin to sign in with it', () => {
  const html = setup('done')
  expect(html).toContain('Passkey registered.')
  expect(html).toContain('href="/admin/login"')
  expect(html).not.toContain('Create passkey')
})

test('a browser without passkeys keeps the link for one that has them', () => {
  const html = setup('unsupported')
  expect(html).toContain('This browser cannot use passkeys here.')
  expect(html).toContain('it is used up only when a passkey is registered')
})

// ─── The passkeys page ───────────────────────────────────────────────────────

const mac: Passkey = {
  id: 'p1',
  name: 'MacBook',
  synced: true,
  createdAt: '2026-12-31T18:00:00.000Z',
  lastUsedAt: '2026-12-31T19:00:00.000Z',
  current: true,
}
const key: Passkey = { id: 'p2', name: 'YubiKey', synced: false, createdAt: '2026-12-31T18:05:00.000Z', lastUsedAt: null, current: false }

const list = (passkeys: Passkey[], more: { confirmingId?: string; busyId?: string } = {}) =>
  renderToString(
    <PasskeyList
      passkeys={passkeys}
      confirmingId={more.confirmingId ?? null}
      busyId={more.busyId ?? null}
      onAsk={noop}
      onCancel={noop}
      onRemove={noop}
    />,
  )

test('the list names each passkey, where it lives, and the one in use', () => {
  const html = list([mac, key])
  expect(html).toContain('MacBook')
  expect(html).toContain('YubiKey')
  expect(html.match(/Signed in with this one/g)).toHaveLength(1)
  expect(html).toContain('Synced in a keychain, so it is on all your devices')
  expect(html).toContain('On one device or key only')
  expect(html).toContain('Last used <!-- -->Never')
  expect(html.match(/>Remove</g)).toHaveLength(2)
})

test('an only passkey cannot be removed, and the page says what to do first', () => {
  const html = list([mac])
  expect(html).toContain('Your only passkey. Add another before you can remove it.')
  expect(html).not.toContain('>Remove<')
})

test('removing asks once more, in the page, and warns when it is the one in use', () => {
  const spare = list([mac, key], { confirmingId: 'p2' })
  expect(spare).toContain('Remove &quot;<!-- -->YubiKey<!-- -->&quot;? It stops working at once.')
  expect(spare).toContain('Yes, remove it')
  expect(spare).toContain('Cancel')
  expect(spare).not.toContain('You will be signed out')

  const own = list([mac, key], { confirmingId: 'p1' })
  expect(own).toContain('You will be signed out, since you signed in with it.')

  expect(list([mac, key], { confirmingId: 'p2', busyId: 'p2' })).toContain('Removing...')
})

test('with one passkey, adding a spare is urged', () => {
  const add = (nudge: boolean, supported = true) =>
    renderToString(<AddPasskeyCard supported={supported} name="iPhone" busy={false} nudge={nudge} onName={noop} onAdd={noop} />)
  expect(add(true)).toContain('so losing one does not lock you out')
  expect(add(false)).not.toContain('so losing one does not lock you out')
  expect(add(true)).toContain('You may be asked to touch your current passkey first.')
  expect(add(true)).toContain('value="iPhone"')
  expect(add(true, false)).not.toContain('Add passkey</button>')
})


// ─── The users page ──────────────────────────────────────────────────────────

test('Make Admin and Remove Admin ask for a passkey touch when one is needed, and say why when they fail', () => {
  // The server wants the passkey touched in the last five minutes for this one
  // change. Sent plainly, a refusal left the button looking as if it did nothing.
  expect(usersSource).toContain('setAdminAccess(id, isAdmin)')
  expect(usersSource).toContain('const message = adminAccessErrorMessage(err)')
  expect(usersSource).toContain('if (message) window.alert(message)')
  // The list is read again after a failure too: a dropped connection can hide a change that went through.
  expect(usersSource).toMatch(/onSettled: \(\) => \{[^}]*invalidateQueries\(\{ queryKey: \['admin-users'\] \}\)/)
  expect(usersSource).not.toContain('adminApi.updateUser')
})

// ─── Where the pages sit ─────────────────────────────────────────────────────

test('the setup page takes no sign-in, and the passkeys page does', () => {
  expect(routesSource).toMatch(/path="passkey-setup" element=\{<AdminPasskeySetup \/>\}/)
  expect(routesSource).toMatch(/path="passkeys" element=\{guarded\(<AdminPasskeys \/>\)\}/)
})

test('the passkeys page is in the console menu', () => {
  expect(layoutSource).toContain("{ path: '/admin/passkeys', label: 'Passkeys' }")
})
