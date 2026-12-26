import { describe, expect, test } from 'vitest'
import { START, begin, choose, home, leave, next, type Practice } from './practice'
import { QUESTIONS } from './questions/tx.en'

const rand = () => 0.42
const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]))

// The question on screen, and a right and a wrong choice for it.
const current = (p: Practice) => byId[p.round!.ids[p.round!.at]]
const right = (p: Practice) => current(p).answer
const wrong = (p: Practice) => (current(p).answer + 1) % 4

// Answers the question on screen and moves on.
const answerAndGo = (p: Practice, choice: number, now = 0) => next(choose(p, choice, current(p).answer), now)

describe('starting a round', () => {
  test('opens its first question', () => {
    const p = begin(START, 'quick', QUESTIONS, rand, 1000)

    expect(p.view).toBe('question')
    expect(p.round).toMatchObject({ mode: 'quick', at: 0, answers: {}, startedAt: 1000, endedAt: null })
    expect(p.round!.ids).toHaveLength(10)
    expect(Object.keys(p.round!.orders)).toHaveLength(10)
  })

  test('does nothing when there is nothing to ask', () => {
    expect(begin(START, 'missed', QUESTIONS, rand, 0)).toBe(START)
  })
})

describe('answering', () => {
  test('a wrong answer is kept as missed, and the question as seen', () => {
    const started = begin(START, 'quick', QUESTIONS, rand, 0)
    const id = current(started).id
    const p = choose(started, wrong(started), right(started))

    expect(p.round!.answers).toEqual({ [id]: wrong(started) })
    expect(p.kept.missed).toEqual([id])
    expect(p.kept.seen).toEqual({ [id]: 1 })
    expect(p.view).toBe('question')
  })

  test('a right answer takes the question off the missed list', () => {
    let p = begin(START, 'quick', QUESTIONS, rand, 0)
    const id = current(p).id
    p = home(choose(p, wrong(p), right(p)))
    expect(p.kept.missed).toEqual([id])

    p = begin(p, 'missed', QUESTIONS, rand, 0)
    expect(p.round!.ids).toEqual([id])
    p = choose(p, right(p), right(p))

    expect(p.kept.missed).toEqual([])
    expect(p.kept.seen[id]).toBe(2)
  })

  test('the first answer stands: a second tap changes nothing', () => {
    const started = begin(START, 'quick', QUESTIONS, rand, 0)
    const once = choose(started, wrong(started), right(started))

    expect(choose(once, right(started), right(started))).toBe(once)
  })
})

describe('moving on', () => {
  test('waits for an answer', () => {
    const started = begin(START, 'quick', QUESTIONS, rand, 0)

    expect(next(started, 5)).toBe(started)
  })

  test('goes to the next question, and after the last one to the score', () => {
    let p = begin(START, 'quick', QUESTIONS, rand, 1000)
    for (let i = 0; i < 9; i++) p = answerAndGo(p, right(p))
    expect(p.view).toBe('question')
    expect(p.round!.at).toBe(9)

    p = answerAndGo(p, right(p), 61000)

    expect(p.view).toBe('result')
    expect(p.round!.endedAt).toBe(61000)
    expect(Object.keys(p.round!.answers)).toHaveLength(10)
  })
})

describe('leaving a round', () => {
  test('before any answer goes back to the start', () => {
    const p = leave(begin(START, 'full', QUESTIONS, rand, 0), 9)

    expect(p.view).toBe('start')
    expect(p.round).toBeNull()
  })

  test('after an answer shows the score for what was answered', () => {
    const started = begin(START, 'full', QUESTIONS, rand, 0)
    const p = leave(choose(started, right(started), right(started)), 30000)

    expect(p.view).toBe('result')
    expect(p.round!.endedAt).toBe(30000)
  })

  test('home keeps what was missed and drops the round', () => {
    const started = begin(START, 'quick', QUESTIONS, rand, 0)
    const p = home(choose(started, wrong(started), right(started)))

    expect(p.view).toBe('start')
    expect(p.round).toBeNull()
    expect(p.kept.missed).toHaveLength(1)
  })
})
