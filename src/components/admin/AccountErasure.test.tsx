import { expect, test } from 'vitest'
import { renderToString } from 'react-dom/server'
import { ErasureCard } from './AccountErasure'
import type { ErasureState } from '../../lib/erasureWords'
import detailSource from '../../pages/admin/AdminUserDetail.tsx?raw'

// The card on a deleted account's page: what it offers in each state.

const dueAt = '2026-12-22T15:00:00.000Z'
const noop = () => undefined
const card = (state: ErasureState, more: { asking?: boolean; pending?: boolean; error?: string | null } = {}) =>
  renderToString(
    <ErasureCard
      state={state}
      asking={more.asking ?? false}
      pending={more.pending ?? false}
      error={more.error ?? null}
      onAsk={noop}
      onCancel={noop}
      onApprove={noop}
      onTakeBack={noop}
    />,
  )

const waiting: ErasureState = { kind: 'needs_approval', closedBy: 'admin', dueAt, due: true }

test('an account that waits for an approval gets the button to approve', () => {
  const html = card(waiting)
  expect(html).toContain('Erasing this account&#x27;s data')
  expect(html).toContain('Approve the erasure')
  expect(html).not.toContain('Take back the approval')
  expect(html).not.toContain('Yes, approve the erasure')
})

test('approving asks once more and says it cannot be undone after the job starts', () => {
  const html = card(waiting, { asking: true })
  expect(html).toContain('Yes, approve the erasure')
  expect(html).toContain('Cancel')
  expect(html).toContain('Once the job has started on the account, it cannot be restored.')
  expect(html).toContain('You can take the approval back until then.')
})

test('an approved erasure can be taken back', () => {
  const html = card({ kind: 'approved', approvedAt: '2026-12-28T09:00:00.000Z', dueAt, due: true })
  expect(html).toContain('Take back the approval')
  expect(html).not.toContain('Approve the erasure')
})

test('nothing is offered for a deletion the barber made, or an erased account', () => {
  for (const state of [
    { kind: 'by_barber', dueAt, due: false },
    { kind: 'started', startedAt: '2026-12-29T09:40:00.000Z' },
    { kind: 'erased', erasedAt: '2026-12-29T09:40:00.000Z' },
  ] as ErasureState[]) {
    const html = card(state)
    expect(html).not.toContain('<button')
  }
})

test('what the server refused is shown', () => {
  const html = card(waiting, { error: 'The erasure of this account has started. The approval cannot be changed.' })
  expect(html).toContain('The erasure of this account has started. The approval cannot be changed.')
})

test('an account that is not deleted shows no card', () => {
  expect(card({ kind: 'not_deleted' })).toBe('')
})

// The account's page.

test("a deleted account's page shows the card", () => {
  expect(detailSource).toMatch(/\{id && user\.deletedAt && <AccountErasure userId=\{id\} user=\{user\} \/>\}/)
})

test('an account is not offered a restore once its erasure has started, or when it is erased', () => {
  expect(detailSource).toMatch(/\{!user\.erasedAt && !user\.erasureStartedAt && \(\s*<button\s+onClick=\{handleRestoreUser\}/)
  expect(detailSource).toContain('Account deleted, erasure started')
  expect(detailSource).toContain('Account erased')
  expect(detailSource).not.toContain('their settings\n                and data are preserved')
})
