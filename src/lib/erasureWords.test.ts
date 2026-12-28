import { afterEach, describe, expect, test, vi } from 'vitest'
import { ERASE_AFTER_DAYS, erasureState, erasureWhen, erasureWords } from './erasureWords'
import { localDate } from './noShowWords'

// What the admin console says about a deleted account and the job that
// erases its data, and which of the two buttons it offers.

const deletedAt = '2026-11-27T15:00:00.000Z'
const dueAt = '2026-12-22T15:00:00.000Z'
const account = { deletedAt, deletedBy: null, erasureApprovedAt: null, erasedAt: null }
const before = new Date('2026-12-01T12:00:00.000Z')
const after = new Date('2026-12-28T12:00:00.000Z')

describe('where a deleted account stands', () => {
  test('an account that is not deleted has nothing to say', () => {
    expect(erasureState({ ...account, deletedAt: null }, after)).toEqual({ kind: 'not_deleted' })
  })

  test('the job waits the same number of days as the server', () => {
    // The server's src/config/accountErasure.ts.
    expect(ERASE_AFTER_DAYS).toBe(25)
  })

  test('a deletion the barber made in the app needs no approval', () => {
    expect(erasureState({ ...account, deletedBy: 'barber' }, before)).toEqual({
      kind: 'by_barber',
      dueAt,
      due: false,
    })
    expect(erasureState({ ...account, deletedBy: 'barber' }, after)).toMatchObject({ kind: 'by_barber', due: true })
  })

  test('an account closed from the admin console waits for an approval', () => {
    expect(erasureState({ ...account, deletedBy: 'admin' }, after)).toEqual({
      kind: 'needs_approval',
      closedBy: 'admin',
      dueAt,
      due: true,
    })
  })

  test('so does one deleted before who closed it was recorded', () => {
    expect(erasureState(account, after)).toMatchObject({ kind: 'needs_approval', closedBy: 'unknown' })
    // A server that does not send the fields yet reads the same way.
    expect(erasureState({ deletedAt }, after)).toMatchObject({ kind: 'needs_approval', closedBy: 'unknown' })
  })

  test('an approval is shown with its date', () => {
    const approved = { ...account, deletedBy: 'admin' as const, erasureApprovedAt: '2026-12-28T09:00:00.000Z' }
    expect(erasureState(approved, after)).toEqual({
      kind: 'approved',
      approvedAt: '2026-12-28T09:00:00.000Z',
      dueAt,
      due: true,
    })
  })

  test('once the job has started on an account, nothing else about it matters', () => {
    const started = {
      ...account,
      deletedBy: 'admin' as const,
      erasureApprovedAt: dueAt,
      erasureStartedAt: '2026-12-29T09:40:00.000Z',
    }
    expect(erasureState(started, after)).toEqual({ kind: 'started', startedAt: '2026-12-29T09:40:00.000Z' })
    expect(erasureState({ ...started, deletedBy: 'barber' }, after)).toMatchObject({ kind: 'started' })
    // Erased wins over started.
    expect(erasureState({ ...started, erasedAt: '2026-12-29T09:41:00.000Z' }, after)).toMatchObject({ kind: 'erased' })
  })

  test('an erased account is erased, whatever else the row says', () => {
    const erased = { ...account, deletedBy: 'admin' as const, erasureApprovedAt: dueAt, erasedAt: '2026-12-29T09:40:00.000Z' }
    expect(erasureState(erased, after)).toEqual({ kind: 'erased', erasedAt: '2026-12-29T09:40:00.000Z' })
  })
})

describe('the words', () => {
  test('say when the job takes the account', () => {
    expect(erasureWhen({ dueAt, due: false })).toBe(`on or after ${localDate(dueAt)}`)
    expect(erasureWhen({ dueAt, due: true })).toBe('on its next daily run')
  })

  test('for a deletion the barber made', () => {
    const words = erasureWords(erasureState({ ...account, deletedBy: 'barber' }, before))
    expect(words).toContain('The barber deleted this account in the app.')
    expect(words).toContain(`on or after ${localDate(dueAt)}`)
    expect(words).toContain('No approval is needed.')
  })

  test('for an account closed from the admin console', () => {
    const words = erasureWords(erasureState({ ...account, deletedBy: 'admin' }, after))
    expect(words).toContain('This account was closed from the admin console')
    expect(words).toContain('its data stays until the erasure is approved')
    expect(words).toContain('Leave it as it is for an account closed for fraud or abuse.')
  })

  test('for an account deleted before who closed it was recorded', () => {
    const words = erasureWords(erasureState(account, after))
    expect(words).toContain('This account was deleted before the app recorded who closed it')
    expect(words).toContain('its data stays until the erasure is approved')
  })

  test('for an approved erasure', () => {
    const approved = { ...account, deletedBy: 'admin' as const, erasureApprovedAt: '2026-12-28T09:00:00.000Z' }
    const words = erasureWords(erasureState(approved, after))
    expect(words).toContain(`Erasure approved on ${localDate('2026-12-28T09:00:00.000Z')}.`)
    expect(words).toContain('on its next daily run')
  })

  test('for an erasure that has started', () => {
    const words = erasureWords({ kind: 'started', startedAt: '2026-12-29T09:40:00.000Z' })
    expect(words).toContain(`The erasure job started on this account on ${localDate('2026-12-29T09:40:00.000Z')}.`)
    expect(words).toContain('it cannot be restored and the approval cannot be changed')
    expect(words).toContain('The job finishes it on a later daily run')
  })

  test('for an erased account', () => {
    const words = erasureWords({ kind: 'erased', erasedAt: '2026-12-29T09:40:00.000Z' })
    expect(words).toContain(`Erased on ${localDate('2026-12-29T09:40:00.000Z')}.`)
    expect(words).toContain('It cannot be restored.')
    expect(words).toContain('The record of card payments made through the app is kept.')
  })

  test('never use an em dash', () => {
    const states = [
      erasureState({ ...account, deletedBy: 'barber' }, before),
      erasureState({ ...account, deletedBy: 'admin' }, after),
      erasureState(account, after),
      erasureState({ ...account, erasureApprovedAt: dueAt }, after),
      erasureState({ ...account, erasedAt: dueAt }, after),
    ]
    for (const state of states) expect(erasureWords(state)).not.toContain('\u2014')
  })
})

describe('telling the server', () => {
  afterEach(() => vi.unstubAllGlobals())

  test('an approval, or taking one back, goes to the account erasure route', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ erasureApprovedAt: '2026-12-28T09:00:00.000Z' }),
    })
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('localStorage', { getItem: () => 'token-for-the-test', removeItem: () => undefined })
    const { adminApi } = await import('./adminApi')

    const result = await adminApi.setErasureApproval('user-1', true)
    await adminApi.setErasureApproval('user-1', false)

    expect(result).toEqual({ erasureApprovedAt: '2026-12-28T09:00:00.000Z' })
    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toMatch(/\/api\/admin\/users\/user-1\/erasure$/)
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({ approved: true })
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ approved: false })
  })
})
