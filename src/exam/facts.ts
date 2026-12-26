// What the page says about the written exam itself. Read on December 25,
// 2026 from the candidate bulletin of PSI (the company that gives the exam,
// cover date November 30, 2026) and from the pages of the Texas Department of
// Licensing and Regulation (TDLR). Read them again when either changes: the
// bulletin was last reworked on October 1, 2025.

import type { ExamCode } from './pages'

// The practice questions were written from the law and checked against it
// word for word. This line may only go on the page once licensed barbers
// have read them: until then the page does not say so.
export const READ_BY_LICENSED_BARBERS = false

export type ExamTopicKey = 'lr' | 'ic' | 'hair' | 'cut' | 'color' | 'texture' | 'nail' | 'shave'

export type ExamSourceKey = 'tdlrExam' | 'tdlrStats' | 'bulletin' | 'code' | 'rules'

export type ExamFacts = {
  scored: number
  minutes: number
  // Questions that do not count, and the minutes they add.
  unscored: number
  unscoredMinutes: number
  passPercent: number
  // What one sitting of the written exam costs, in dollars.
  fee: number
  // Hours of school before the written exam, out of the course's hours.
  hoursBefore: number
  courseHours: number
  // Questions on the real exam by topic, and whether the topic is practiced
  // here: all of it, the part that comes from the state's rules, or none.
  topics: { key: ExamTopicKey; count: number; here: 'yes' | 'part' | 'no' }[]
  // Written exams passed and taken, newest fiscal year first. A Texas fiscal
  // year runs from September to August. These count exams, not people.
  passRows: { year: string; passed: number; taken: number; share: number }[]
  sources: { key: ExamSourceKey; url: string }[]
}

export const EXAM: Record<ExamCode, ExamFacts> = {
  TX: {
    scored: 85,
    minutes: 90,
    unscored: 8,
    unscoredMinutes: 10,
    passPercent: 70,
    // The English bulletin. The Spanish bulletin still prints an older fee.
    fee: 61,
    hoursBefore: 900,
    courseHours: 1000,
    topics: [
      { key: 'lr', count: 13, here: 'yes' },
      { key: 'ic', count: 25, here: 'part' },
      { key: 'hair', count: 4, here: 'no' },
      { key: 'cut', count: 12, here: 'no' },
      { key: 'color', count: 6, here: 'no' },
      { key: 'texture', count: 6, here: 'no' },
      { key: 'nail', count: 4, here: 'no' },
      { key: 'shave', count: 15, here: 'no' },
    ],
    passRows: [
      { year: '2026', passed: 3779, taken: 8384, share: 45 },
      { year: '2025', passed: 3150, taken: 8457, share: 37 },
      { year: '2024', passed: 2650, taken: 7602, share: 35 },
    ],
    sources: [
      { key: 'tdlrExam', url: 'https://www.tdlr.texas.gov/barbering-and-cosmetology/individuals/examinations' },
      { key: 'tdlrStats', url: 'https://www.tdlr.texas.gov/barbering-and-cosmetology/individuals/examinations/exam-stats-2026.htm' },
      { key: 'bulletin', url: 'https://test-takers.psiexams.com/api/content/bulletin/701' },
      { key: 'code', url: 'https://statutes.capitol.texas.gov/Docs/OC/htm/OC.1603.htm' },
      { key: 'rules', url: 'https://www.tdlr.texas.gov/barbering-and-cosmetology/laws-rules.htm' },
    ],
  },
}
