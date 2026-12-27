import { describe, expect, test } from 'vitest'
import { OPENING, step, type PageState } from './steps'
import { seeded } from './round'
import { QUESTIONS } from './questions/tx.en'

const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]))
const NOTHING_KEPT = { seen: {}, missed: [] }

const loaded = (state: PageState = OPENING) => step(state, { type: 'loaded', questions: QUESTIONS, kept: NOTHING_KEPT, open: null })
const started = () => step(loaded(), { type: 'start', mode: 'quick', seed: 7, now: 1000 })
const onScreen = (state: PageState) => byId[state.practice.round!.ids[state.practice.round!.at]]

describe('a repeatable source of chance', () => {
  test('gives the same numbers for the same seed, each from 0 up to 1', () => {
    const a = seeded(12345)
    const b = seeded(12345)
    const numbers = Array.from({ length: 200 }, () => a())

    expect(numbers).toEqual(Array.from({ length: 200 }, () => b()))
    for (const n of numbers) expect(n >= 0 && n < 1).toBe(true)
    expect(new Set(numbers).size).toBeGreaterThan(190)
  })

  test('gives other numbers for another seed', () => {
    expect(seeded(1)()).not.toBe(seeded(2)())
  })
})

describe('when the questions arrive', () => {
  test('the page has them, and what the browser kept', () => {
    const kept = { seen: { 'tx-lr-001': 1 }, missed: ['tx-lr-001'] }
    const state = step(OPENING, { type: 'loaded', questions: QUESTIONS, kept, open: null })

    expect(state.questions).toBe(QUESTIONS)
    expect(state.practice).toEqual({ view: 'start', round: null, kept })
    expect(state.restored).toBe(true)
  })

  test('a round that was under way in this tab is back on screen', () => {
    const round = started().practice.round!
    const state = step(OPENING, { type: 'loaded', questions: QUESTIONS, kept: NOTHING_KEPT, open: { view: 'question', round } })

    expect(state.practice.view).toBe('question')
    expect(state.practice.round).toBe(round)
  })

  test('a start asked for while they were on their way begins now, on what the browser kept', () => {
    const kept = { seen: Object.fromEntries(QUESTIONS.slice(0, 80).map((q) => [q.id, 1])), missed: [] }
    const waiting = step(OPENING, { type: 'start', mode: 'quick', seed: 7, now: 1000 })
    expect(waiting.practice.view).toBe('start')
    expect(waiting.wanted).toEqual({ mode: 'quick', seed: 7, now: 1000 })

    const state = step(waiting, { type: 'loaded', questions: QUESTIONS, kept, open: null })

    expect(state.practice.view).toBe('question')
    expect(state.practice.round!.ids).toHaveLength(10)
    expect(state.practice.round!.startedAt).toBe(1000)
    expect(state.practice.kept).toBe(kept)
    expect(state.wanted).toBeNull()
  })

  test('that start wins over a round left open earlier', () => {
    const old = started().practice.round!
    const waiting = step(OPENING, { type: 'start', mode: 'full', seed: 9, now: 5000 })
    const state = step(waiting, { type: 'loaded', questions: QUESTIONS, kept: NOTHING_KEPT, open: { view: 'question', round: old } })

    expect(state.practice.round!.mode).toBe('full')
    expect(state.practice.round!.ids).toHaveLength(38)
  })

  test('when they do not arrive, the page says so and stops waiting', () => {
    const state = step(step(OPENING, { type: 'start', mode: 'quick', seed: 7, now: 0 }), { type: 'failed' })

    expect(state.failed).toBe(true)
    expect(state.wanted).toBeNull()
    expect(state.practice.view).toBe('start')
  })
})

describe('the steps of a round', () => {
  test('the same start gives the same round, so it can be worked out twice', () => {
    const again = step(loaded(), { type: 'start', mode: 'quick', seed: 7, now: 1000 })

    expect(again.practice.round).toEqual(started().practice.round)
    expect(step(loaded(), { type: 'start', mode: 'quick', seed: 8, now: 1000 }).practice.round!.ids).not.toEqual(started().practice.round!.ids)
  })

  test('an answer is checked against the question on screen', () => {
    const state = started()
    const q = onScreen(state)
    const right = step(state, { type: 'choose', choice: q.answer })
    const wrong = step(state, { type: 'choose', choice: (q.answer + 1) % 4 })

    expect(right.practice.kept.missed).toEqual([])
    expect(wrong.practice.kept.missed).toEqual([q.id])
  })

  test('next, leave and home move through the round', () => {
    const state = started()
    const answered = step(state, { type: 'choose', choice: onScreen(state).answer })

    expect(step(answered, { type: 'next', now: 2000 }).practice.round!.at).toBe(1)
    expect(step(answered, { type: 'leave', now: 3000 }).practice).toMatchObject({ view: 'result', round: { endedAt: 3000 } })
    expect(step(answered, { type: 'home' }).practice).toMatchObject({ view: 'start', round: null })
  })

  test('nothing can be answered before the questions are here', () => {
    expect(step(OPENING, { type: 'choose', choice: 0 })).toBe(OPENING)
  })
})
