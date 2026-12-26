import { describe, expect, test } from 'vitest'
import { KEPT_KEY, ROUND_KEY, loadKept, loadRound, saveKept, saveRound, storeFrom } from './kept'
import { START, begin, choose, next, type Practice } from './practice'
import { QUESTIONS } from './questions/tx.en'

// A stand-in for the browser's storage.
function fakeStorage(start: Record<string, string> = {}) {
  const held = new Map(Object.entries(start))
  return {
    held,
    getItem: (key: string) => held.get(key) ?? null,
    setItem: (key: string, value: string) => void held.set(key, value),
    removeItem: (key: string) => void held.delete(key),
  }
}

const refusing = {
  getItem: () => {
    throw new Error('storage is off')
  },
  setItem: () => {
    throw new Error('storage is off')
  },
  removeItem: () => {
    throw new Error('storage is off')
  },
}

const known = new Set(QUESTIONS.map((q) => q.id))
const isKnown = (id: string) => known.has(id)
const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]))
const rand = () => 0.3

const midRound = (): Practice => {
  const started = begin(START, 'quick', QUESTIONS, rand, 1000)
  const first = byId[started.round!.ids[0]]
  return next(choose(started, (first.answer + 1) % 4, first.answer), 2000)
}

describe('what the browser remembers between visits', () => {
  test('comes back as it was saved', () => {
    const storage = fakeStorage()
    saveKept(storage, { seen: { 'tx-lr-001': 2 }, missed: ['tx-lr-001'] })

    expect(loadKept(storage)).toEqual({ seen: { 'tx-lr-001': 2 }, missed: ['tx-lr-001'] })
  })

  test('is nothing on a first visit, or when what is there is not ours', () => {
    expect(loadKept(fakeStorage())).toEqual({ seen: {}, missed: [] })
    expect(loadKept(fakeStorage({ [KEPT_KEY]: 'not json' }))).toEqual({ seen: {}, missed: [] })
    expect(loadKept(fakeStorage({ [KEPT_KEY]: '{"seen":[1,2],"missed":"all"}' }))).toEqual({ seen: {}, missed: [] })
  })

  test('drops entries that are not a count or an id', () => {
    const storage = fakeStorage({ [KEPT_KEY]: JSON.stringify({ seen: { a: 1, b: 'x', c: -2 }, missed: ['a', 7, null] }) })

    expect(loadKept(storage)).toEqual({ seen: { a: 1 }, missed: ['a'] })
  })

  test('a browser with storage switched off still works', () => {
    expect(loadKept(refusing)).toEqual({ seen: {}, missed: [] })
    expect(() => saveKept(refusing, { seen: {}, missed: [] })).not.toThrow()
    expect(() => saveRound(refusing, midRound())).not.toThrow()
    expect(loadRound(refusing, isKnown)).toBeNull()
  })
})

describe('a round that is under way', () => {
  test('survives a reload, and the switch to the page in the other language', () => {
    const storage = fakeStorage()
    const p = midRound()
    saveRound(storage, p)

    expect(loadRound(storage, isKnown)).toEqual({ view: 'question', round: p.round })
  })

  test('comes back on its score once it is finished', () => {
    const storage = fakeStorage()
    let p = begin(START, 'quick', QUESTIONS, rand, 0)
    for (let i = 0; i < 10; i++) {
      const q = byId[p.round!.ids[p.round!.at]]
      p = next(choose(p, q.answer, q.answer), 5000)
    }
    saveRound(storage, p)

    expect(loadRound(storage, isKnown)).toEqual({ view: 'result', round: p.round })
  })

  test('is forgotten when the visitor goes back to the start', () => {
    const storage = fakeStorage()
    saveRound(storage, midRound())
    saveRound(storage, START)

    expect(storage.held.has(ROUND_KEY)).toBe(false)
    expect(loadRound(storage, isKnown)).toBeNull()
  })

  test('is dropped when it names a question this page does not have', () => {
    const p = midRound()
    const round = { ...p.round!, ids: ['tx-zz-999', ...p.round!.ids.slice(1)] }
    const storage = fakeStorage({ [ROUND_KEY]: JSON.stringify({ view: 'question', round }) })

    expect(loadRound(storage, isKnown)).toBeNull()
    expect(storage.held.has(ROUND_KEY)).toBe(false)
  })

  test('is dropped when it is not a round at all', () => {
    for (const raw of ['nope', '{}', '{"view":"question","round":{"ids":[]}}', '{"view":"result","round":null}']) {
      expect(loadRound(fakeStorage({ [ROUND_KEY]: raw }), isKnown)).toBeNull()
    }
  })

  test('is dropped when a choice order is not the four choices', () => {
    const p = midRound()
    const id = p.round!.ids[0]
    const round = { ...p.round!, orders: { ...p.round!.orders, [id]: [0, 1, 2, 2] } }
    const storage = fakeStorage({ [ROUND_KEY]: JSON.stringify({ view: 'question', round }) })

    expect(loadRound(storage, isKnown)).toBeNull()
  })
})

describe('the browser storage itself', () => {
  test('is used when the browser hands it over', () => {
    const storage = fakeStorage()

    expect(storeFrom(() => storage)).toBe(storage)
  })

  test('that the browser refuses to hand over is replaced by one that keeps nothing', () => {
    const store = storeFrom(() => {
      throw new Error('The operation is insecure.')
    })

    expect(() => saveKept(store, { seen: { a: 1 }, missed: [] })).not.toThrow()
    expect(loadKept(store)).toEqual({ seen: {}, missed: [] })
    expect(loadRound(store, isKnown)).toBeNull()
  })
})
