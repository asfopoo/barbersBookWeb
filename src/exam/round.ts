// How a practice round is put together and scored.
//
// The Texas Class A Barber written exam has 85 scored questions in 90
// minutes and needs 70% to pass. Two of its eight topics come from the law
// and the state's rules: Licensing and Regulation (13 questions) and
// Infection Control (25). The practice rounds cover those two.

export type Topic = 'lr' | 'ic'

export type Question = {
  id: string
  t: Topic
  stem: string
  choices: string[]
  // The right choice, by its place in `choices`.
  answer: number
  why: string
  // The section of the law, and its words.
  cite: string
  quote: string
  // Spanish only: the official English words behind our translation.
  quoteEn?: string
}

export type RoundMode = 'quick' | 'full' | 'missed'

export const TOPICS: Topic[] = ['lr', 'ic']

// Questions per topic. "full" uses the exam's own counts.
export const ROUNDS: Record<Exclude<RoundMode, 'missed'>, Record<Topic, number>> = {
  quick: { lr: 3, ic: 7 },
  full: { lr: 13, ic: 25 },
}

const EXAM_QUESTIONS = 85
const EXAM_MINUTES = 90
const PASS_SHARE = 0.7

// The fewest right answers that reach 70% of `total`.
export function passLine(total: number): number {
  return Math.ceil(total * PASS_SHARE - 1e-9)
}

// Minutes the real exam would allow for this many questions.
export function paceMinutes(total: number): number {
  return Math.round((total * EXAM_MINUTES) / EXAM_QUESTIONS)
}

// Numbers from 0 up to 1 that are the same every time for the same seed
// (mulberry32). A round built from a seed can be worked out twice and come
// out the same, which the page's state needs (steps.ts).
export function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// A new list in a mixed order. `rand` is Math.random or a stand-in.
function shuffled<T>(list: T[], rand: () => number): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// The question ids of a round. "missed" is the questions answered wrong so
// far. The other rounds take each topic's count, the questions this person
// has seen least first, so a second round is new questions while any are left.
export function pickRound(mode: RoundMode, questions: Question[], seen: Record<string, number>, missed: string[], rand: () => number): string[] {
  if (mode === 'missed') {
    const wanted = new Set(missed)
    return shuffled(
      questions.filter((q) => wanted.has(q.id)).map((q) => q.id),
      rand,
    )
  }
  const picked: string[] = []
  for (const topic of TOPICS) {
    const pool = shuffled(
      questions.filter((q) => q.t === topic),
      rand,
    )
    pool.sort((a, b) => (seen[a.id] ?? 0) - (seen[b.id] ?? 0))
    picked.push(...pool.slice(0, ROUNDS[mode][topic]).map((q) => q.id))
  }
  return shuffled(picked, rand)
}

// For each question, the order its four choices are shown in.
export function choiceOrders(ids: string[], rand: () => number): Record<string, number[]> {
  return Object.fromEntries(ids.map((id) => [id, shuffled([0, 1, 2, 3], rand)]))
}

export type Score = {
  right: number
  // Questions answered. One with no answer is not counted either way.
  total: number
  byTopic: Record<Topic, { right: number; total: number }>
  missed: string[]
}

// `answers` maps a question id to the choice picked: its place in the
// question's own list, not on the screen.
export function scoreRound(ids: string[], answers: Record<string, number>, byId: Record<string, Question>): Score {
  const score: Score = { right: 0, total: 0, byTopic: { lr: { right: 0, total: 0 }, ic: { right: 0, total: 0 } }, missed: [] }
  for (const id of ids) {
    if (!(id in answers)) continue
    const question = byId[id]
    const ok = answers[id] === question.answer
    score.total += 1
    score.byTopic[question.t].total += 1
    if (ok) {
      score.right += 1
      score.byTopic[question.t].right += 1
    } else {
      score.missed.push(id)
    }
  }
  return score
}
