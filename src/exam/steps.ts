// Everything that can happen on the practice page, as one function from what
// is on screen and an event to what comes next. It does nothing else: no
// clock, no chance, no storage. Those reach it inside the events, so the
// same event always gives the same page (pages/exam/ExamPractice.tsx).

import { START, begin, choose, home, leave, next, type Kept, type Practice, type Round } from './practice'
import { seeded, type Question, type RoundMode } from './round'

// A round asked for: which one, the seed its order is drawn from, and when.
type Wanted = { mode: RoundMode; seed: number; now: number }

export type PageState = {
  practice: Practice
  // Null until they have been fetched.
  questions: Question[] | null
  // A start pressed while the questions were still on their way.
  wanted: Wanted | null
  // True once what the browser kept has been read. Nothing is saved before,
  // or an empty page would overwrite it.
  restored: boolean
  failed: boolean
}

export const OPENING: PageState = { practice: START, questions: null, wanted: null, restored: false, failed: false }

export type PageEvent =
  | { type: 'loaded'; questions: Question[]; kept: Kept; open: { view: 'question' | 'result'; round: Round } | null }
  | { type: 'failed' }
  | ({ type: 'start' } & Wanted)
  | { type: 'choose'; choice: number }
  | { type: 'next'; now: number }
  | { type: 'leave'; now: number }
  | { type: 'home' }

const started = (practice: Practice, questions: Question[], { mode, seed, now }: Wanted) => begin(home(practice), mode, questions, seeded(seed), now)

export function step(state: PageState, event: PageEvent): PageState {
  switch (event.type) {
    case 'loaded': {
      const back: Practice = { view: event.open?.view ?? 'start', round: event.open?.round ?? null, kept: event.kept }
      const practice = state.wanted ? started(back, event.questions, state.wanted) : back
      return { practice, questions: event.questions, wanted: null, restored: true, failed: false }
    }
    case 'failed':
      return { ...state, wanted: null, failed: true }
    case 'start': {
      const wanted = { mode: event.mode, seed: event.seed, now: event.now }
      if (!state.questions) return { ...state, wanted }
      return { ...state, practice: started(state.practice, state.questions, wanted) }
    }
    case 'choose': {
      const round = state.practice.round
      const question = round && state.questions?.find((q) => q.id === round.ids[round.at])
      if (!question) return state
      return { ...state, practice: choose(state.practice, event.choice, question.answer) }
    }
    case 'next':
      return { ...state, practice: next(state.practice, event.now) }
    case 'leave':
      return { ...state, practice: leave(state.practice, event.now) }
    case 'home':
      return { ...state, practice: home(state.practice) }
  }
}
