import type { ExamFacts, ExamSourceKey, ExamTopicKey } from '../exam/facts'
import en from './exam.en'
import es from './exam.es'

// Copy for the exam practice pages. Like the tax calculator's, it is kept out
// of DICTS: that set rides along on every page of the site, and this one is
// fetched with the practice page only. Titles and descriptions live with the
// list of pages (src/exam/pages.ts), which every page does read.
//
// The page is practice written from the law. It never says its questions are
// the real exam's, and never promises a pass.

export type ExamCopy = {
  eyebrow: string
  lede: string

  // The four figures under the heading.
  strip: {
    scored: string
    minutes: string
    toPass: string
    passed: (year: string) => string
  }

  pick: {
    heading: string
    quick: { name: string; body: (minutes: number) => string }
    full: { name: string; body: (minutes: number) => string }
    missed: { name: (count: number) => string; body: string }
    start: string
    // What the practice covers and what it leaves out.
    coverage: string
    loadFailed: string
  }

  question: {
    of: (n: number, total: number) => string
    right: string
    wrong: string
    answerIs: string
    why: string
    law: string
    lawWords: string
    // Spanish only: opens the official English words.
    official: string
    next: string
    finish: string
    leave: string
  }

  result: {
    title: (right: number, total: number) => string
    percent: (percent: number) => string
    line: (total: number, line: number) => string
    caution: string
    byTopic: string
    ofTotal: (right: number, total: number) => string
    time: (took: number, pace: number, total: number) => string
    again: string
    allRight: string
    answer: string
    practiceMissed: string
    another: string
  }

  // The app, offered once: after the score.
  app: { title: string; body: string }

  topics: Record<ExamTopicKey, string>

  facts: {
    onExam: {
      heading: string
      intro: string
      topic: string
      count: string
      here: string
      hereWords: Record<'yes' | 'part' | 'no', string>
      note: string
    }
    how: { heading: string; lines: (facts: ExamFacts) => string[] }
    pass: { heading: string; intro: string; year: string; passed: string; taken: string; share: string; note: string }
    from: {
      heading: string
      paragraphs: string[]
      // Shown only once licensed barbers have read the questions (exam/facts.ts).
      readers: string
      sourcesHeading: string
      sources: Record<ExamSourceKey, string>
    }
  }

  notPartOf: string
}

export const EXAM_COPY: Record<'en' | 'es', ExamCopy> = { en, es }
