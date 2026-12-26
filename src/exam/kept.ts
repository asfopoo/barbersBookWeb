// What the practice page keeps in the visitor's own browser. Nothing here is
// sent anywhere: there is no account behind the page.
//
// Between visits (localStorage): how often each question was shown and which
// ones were missed, so the next round brings new questions and "What I
// missed" has its list.
//
// In this tab (sessionStorage): the round under way, so a reload, or the
// switch to the same page in the other language, does not lose it.

import type { Kept, Practice, Round } from './practice'

export const KEPT_KEY = 'bb_exam_tx_v1'
export const ROUND_KEY = 'bb_exam_tx_round'

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const NOTHING: Store = { getItem: () => null, setItem: () => {}, removeItem: () => {} }

// The browser's storage, or one that keeps nothing. Some browsers refuse to
// hand it over at all when site data is blocked: reading the property throws.
export function storeFrom(get: () => Store): Store {
  try {
    return get()
  } catch {
    return NOTHING
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

function read(storage: Pick<Store, 'getItem'>, key: string): unknown {
  try {
    const raw = storage.getItem(key)
    return raw === null ? null : JSON.parse(raw)
  } catch {
    // Storage is switched off, or holds something that is not ours.
    return null
  }
}

function write(storage: Pick<Store, 'setItem'>, key: string, value: unknown): void {
  try {
    storage.setItem(key, JSON.stringify(value))
  } catch {
    // The page still works. It only forgets.
  }
}

function drop(storage: Pick<Store, 'removeItem'>, key: string): void {
  try {
    storage.removeItem(key)
  } catch {
    // Nothing was kept, so there is nothing to drop.
  }
}

export function loadKept(storage: Pick<Store, 'getItem'>): Kept {
  const found = read(storage, KEPT_KEY)
  if (!isRecord(found)) return { seen: {}, missed: [] }
  const seen = isRecord(found.seen)
    ? Object.fromEntries(Object.entries(found.seen).filter((entry): entry is [string, number] => Number.isInteger(entry[1]) && (entry[1] as number) > 0))
    : {}
  const missed = Array.isArray(found.missed) ? found.missed.filter((id): id is string => typeof id === 'string') : []
  return { seen, missed }
}

export function saveKept(storage: Pick<Store, 'setItem'>, kept: Kept): void {
  write(storage, KEPT_KEY, kept)
}

const isChoice = (value: unknown): value is number => value === 0 || value === 1 || value === 2 || value === 3

// A round as it was saved, or null when what is there cannot be drawn.
function asRound(value: unknown, known: (id: string) => boolean): Round | null {
  if (!isRecord(value)) return null
  const { mode, ids, orders, answers, at, startedAt, endedAt } = value
  if (mode !== 'quick' && mode !== 'full' && mode !== 'missed') return null
  if (!Array.isArray(ids) || ids.length === 0 || !ids.every((id): id is string => typeof id === 'string' && known(id))) return null
  if (!isRecord(orders) || !isRecord(answers)) return null
  for (const id of ids) {
    const order = orders[id]
    if (!Array.isArray(order) || order.length !== 4 || [0, 1, 2, 3].some((choice) => !order.includes(choice))) return null
  }
  if (!Object.entries(answers).every(([id, choice]) => ids.includes(id) && isChoice(choice))) return null
  if (!Number.isInteger(at) || (at as number) < 0 || (at as number) >= ids.length) return null
  if (typeof startedAt !== 'number' || (endedAt !== null && typeof endedAt !== 'number')) return null
  return { mode, ids, orders: orders as Record<string, number[]>, answers: answers as Record<string, number>, at: at as number, startedAt, endedAt }
}

// The round this tab was in the middle of, or showing the score of. `known`
// says whether the page has a question: a round saved before the questions
// changed is dropped.
export function loadRound(storage: Pick<Store, 'getItem' | 'removeItem'>, known: (id: string) => boolean): { view: 'question' | 'result'; round: Round } | null {
  const found = read(storage, ROUND_KEY)
  if (found === null) return null
  const round = isRecord(found) ? asRound(found.round, known) : null
  if (round && isRecord(found)) {
    if (found.view === 'result' && round.endedAt !== null) return { view: 'result', round }
    if (found.view === 'question' && round.endedAt === null) return { view: 'question', round }
  }
  drop(storage, ROUND_KEY)
  return null
}

export function saveRound(storage: Pick<Store, 'setItem' | 'removeItem'>, practice: Practice): void {
  if (practice.view === 'start' || !practice.round) drop(storage, ROUND_KEY)
  else write(storage, ROUND_KEY, { view: practice.view, round: practice.round })
}
