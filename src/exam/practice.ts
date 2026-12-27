// The steps of the practice page: start a round, answer, move on, see the
// score. Each step takes what is on screen and returns what comes next, so
// the page itself only draws (pages/exam/ExamPractice.tsx).

import { choiceOrders, pickRound, type Question, type RoundMode } from './round'

// What the browser remembers between visits (kept.ts): how often each
// question was shown, and the ones answered wrong and not yet put right.
export type Kept = { seen: Record<string, number>; missed: string[] }

export type Round = {
  mode: RoundMode
  ids: string[]
  // For each question, the order its choices are shown in.
  orders: Record<string, number[]>
  // The choice picked, by its place in the question's own list.
  answers: Record<string, number>
  // The question on screen.
  at: number
  startedAt: number
  endedAt: number | null
}

export type Practice = {
  view: 'start' | 'question' | 'result'
  round: Round | null
  kept: Kept
}

export const START: Practice = { view: 'start', round: null, kept: { seen: {}, missed: [] } }

export function begin(p: Practice, mode: RoundMode, questions: Question[], rand: () => number, now: number): Practice {
  const ids = pickRound(mode, questions, p.kept.seen, p.kept.missed, rand)
  if (ids.length === 0) return p
  return {
    ...p,
    view: 'question',
    round: { mode, ids, orders: choiceOrders(ids, rand), answers: {}, at: 0, startedAt: now, endedAt: null },
  }
}

// Records the answer to the question on screen. `answer` is its right choice.
export function choose(p: Practice, choice: number, answer: number): Practice {
  const round = p.round
  if (!round || p.view !== 'question') return p
  const id = round.ids[round.at]
  if (id in round.answers) return p

  const wasMissed = p.kept.missed.includes(id)
  let missed = p.kept.missed
  if (choice === answer) {
    if (wasMissed) missed = missed.filter((other) => other !== id)
  } else if (!wasMissed) {
    missed = [...missed, id]
  }
  return {
    ...p,
    round: { ...round, answers: { ...round.answers, [id]: choice } },
    kept: { seen: { ...p.kept.seen, [id]: (p.kept.seen[id] ?? 0) + 1 }, missed },
  }
}

const finish = (p: Practice, round: Round, now: number): Practice => ({ ...p, view: 'result', round: { ...round, endedAt: now } })

// The next question, or the score after the last one. Waits for an answer.
export function next(p: Practice, now: number): Practice {
  const round = p.round
  if (!round || p.view !== 'question') return p
  if (!(round.ids[round.at] in round.answers)) return p
  if (round.at + 1 >= round.ids.length) return finish(p, round, now)
  return { ...p, round: { ...round, at: round.at + 1 } }
}

// Out of a round early: the score for what was answered, or the start when
// nothing was.
export function leave(p: Practice, now: number): Practice {
  const round = p.round
  if (!round || p.view !== 'question') return p
  return Object.keys(round.answers).length > 0 ? finish(p, round, now) : home(p)
}

export function home(p: Practice): Practice {
  return { ...p, view: 'start', round: null }
}
