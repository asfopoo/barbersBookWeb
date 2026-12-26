import { describe, expect, test } from 'vitest'
import { ROUNDS, choiceOrders, paceMinutes, passLine, pickRound, scoreRound } from './round'
import { QUESTIONS } from './questions/tx.en'

// A repeatable stand-in for Math.random.
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

const topicOf = Object.fromEntries(QUESTIONS.map((q) => [q.id, q.t]))
const count = (ids: string[], topic: string) => ids.filter((id) => topicOf[id] === topic).length

describe('a round', () => {
  test('the law round has the exam counts for its two topics: 13 and 25', () => {
    const ids = pickRound('full', QUESTIONS, {}, [], seeded(1))

    expect(ids).toHaveLength(38)
    expect(count(ids, 'lr')).toBe(13)
    expect(count(ids, 'ic')).toBe(25)
    expect(new Set(ids).size).toBe(38)
  })

  test('the quick round is 10 questions, 3 and 7', () => {
    const ids = pickRound('quick', QUESTIONS, {}, [], seeded(2))

    expect(ids).toHaveLength(10)
    expect(count(ids, 'lr')).toBe(ROUNDS.quick.lr)
    expect(count(ids, 'ic')).toBe(ROUNDS.quick.ic)
  })

  test('uses every question not seen yet before it repeats one', () => {
    const first = pickRound('full', QUESTIONS, {}, [], seeded(3))
    const seen = Object.fromEntries(first.map((id) => [id, 1]))
    const second = pickRound('full', QUESTIONS, seen, [], seeded(4))

    // 40 and 45 in the pool. After 13 and 25, 27 and 20 are unseen: the
    // second round has to repeat 5 infection control questions and no other.
    const repeats = second.filter((id) => seen[id])
    expect(repeats).toHaveLength(5)
    expect(count(repeats, 'ic')).toBe(5)
  })

  test('is not the same round twice', () => {
    expect(pickRound('quick', QUESTIONS, {}, [], seeded(5))).not.toEqual(pickRound('quick', QUESTIONS, {}, [], seeded(6)))
  })

  test('of missed questions is those questions and nothing else', () => {
    const ids = pickRound('missed', QUESTIONS, {}, ['tx-lr-001', 'tx-ic-003', 'not-a-question'], seeded(7))

    expect([...ids].sort()).toEqual(['tx-ic-003', 'tx-lr-001'])
  })

  test('shows each question its four choices in a mixed order', () => {
    const ids = pickRound('full', QUESTIONS, {}, [], seeded(8))
    const orders = choiceOrders(ids, seeded(9))

    for (const id of ids) expect([...orders[id]].sort()).toEqual([0, 1, 2, 3])
    expect(ids.some((id) => orders[id].join('') !== '0123')).toBe(true)
  })
})

describe('the score', () => {
  const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]))

  test('counts right answers by topic and lists what was missed', () => {
    const answers = {
      'tx-lr-001': byId['tx-lr-001'].answer,
      'tx-lr-002': (byId['tx-lr-002'].answer + 1) % 4,
    }
    // tx-ic-001 is in the round and has no answer: it counts neither way.
    const result = scoreRound(['tx-lr-001', 'tx-lr-002', 'tx-ic-001'], answers, byId)

    expect(result.right).toBe(1)
    expect(result.total).toBe(2)
    expect(result.byTopic).toEqual({ lr: { right: 1, total: 2 }, ic: { right: 0, total: 0 } })
    expect(result.missed).toEqual(['tx-lr-002'])
  })

  test('the 70% line is 27 of 38, 7 of 10 and 60 of 85', () => {
    expect(passLine(38)).toBe(27)
    expect(passLine(10)).toBe(7)
    expect(passLine(85)).toBe(60)
  })

  test('exam pace is 90 minutes for 85 questions', () => {
    expect(paceMinutes(85)).toBe(90)
    expect(paceMinutes(38)).toBe(40)
    expect(paceMinutes(10)).toBe(11)
  })
})
