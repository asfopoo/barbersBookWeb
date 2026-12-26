import { describe, expect, test } from 'vitest'
import { EXAM_PAGES, EXAM_PATH, examCampaign, examPageMeta } from './pages'
import { EXAM, READ_BY_LICENSED_BARBERS } from './facts'
import { ROUNDS } from './round'
import { ROUTES, jsonLd } from '../seo'

describe('the exam practice pages', () => {
  test('are Texas in English and in Spanish, each at its own address', () => {
    expect(EXAM_PAGES).toEqual([
      { lang: 'en', code: 'TX', path: '/barber-exam/texas' },
      { lang: 'es', code: 'TX', path: '/es/examen-de-barbero/texas' },
    ])
    expect(EXAM_PATH).toEqual({ en: '/barber-exam/texas', es: '/es/examen-de-barbero/texas' })
  })

  test('say in the title what they cover, and that it is practice', () => {
    const en = examPageMeta({ lang: 'en', code: 'TX' })
    const es = examPageMeta({ lang: 'es', code: 'TX' })

    expect(en.heading).toBe('Texas barber exam practice: the law and sanitation questions')
    expect(en.title).toBe("Texas Barber Exam Practice Test: Law and Sanitation | Barber's Book")
    expect(en.description).toContain('Texas Class A Barber written exam')
    expect(es.heading).toBe('Práctica para el examen de barbero de Texas: las preguntas de leyes y sanidad')
    expect(es.description).toContain('examen escrito de barbero Clase A de Texas')
    expect(en.alternates).toEqual(EXAM_PATH)
    expect(es.alternates).toEqual(EXAM_PATH)
  })

  test('never claim to be the real exam or promise a pass', () => {
    for (const lang of ['en', 'es'] as const) {
      const { title, description, heading } = examPageMeta({ lang, code: 'TX' })
      expect(`${title} ${description} ${heading}`).not.toMatch(/real exam questions|actual exam questions|guarantee|preguntas reales|garantiza/i)
    }
  })

  test('are in the list of pages the build writes and search engines are told about', () => {
    for (const page of EXAM_PAGES) {
      const route = ROUTES.find((r) => r.path === page.path)!
      const meta = examPageMeta(page)

      expect(route).toMatchObject({ indexable: true, lang: page.lang, title: meta.title, description: meta.description })
      expect(route.alternates).toEqual({ ...EXAM_PATH, 'x-default': EXAM_PATH.en })
    }
  })

  test('tell search engines where the page sits and that it costs nothing', () => {
    const route = ROUTES.find((r) => r.path === EXAM_PATH.es)!
    const [quiz, crumbs] = jsonLd(route) as [Record<string, unknown>, { itemListElement: { name: string; item: string }[] }]

    expect(quiz).toMatchObject({ '@type': 'Quiz', inLanguage: 'es', isAccessibleForFree: true, url: 'https://www.thebarbersbook.com/es/examen-de-barbero/texas' })
    expect(crumbs.itemListElement.map((c) => c.item)).toEqual(['https://www.thebarbersbook.com/es', 'https://www.thebarbersbook.com/es/examen-de-barbero/texas'])
  })

  test('tag their store links exam-tx in both languages', () => {
    expect(examCampaign('TX')).toBe('exam-tx')
  })
})

describe('the facts about the Texas written exam', () => {
  test('eight topics add up to the 85 scored questions', () => {
    expect(EXAM.TX.topics).toHaveLength(8)
    expect(EXAM.TX.topics.reduce((sum, topic) => sum + topic.count, 0)).toBe(EXAM.TX.scored)
    expect(EXAM.TX.scored).toBe(85)
  })

  test('the law round uses the exam counts of the two topics practiced here', () => {
    const count = (key: string) => EXAM.TX.topics.find((topic) => topic.key === key)!.count

    expect(count('lr')).toBe(ROUNDS.full.lr)
    expect(count('ic')).toBe(ROUNDS.full.ic)
    expect(EXAM.TX.topics.filter((topic) => topic.here !== 'no').map((topic) => topic.key)).toEqual(['lr', 'ic'])
  })

  test('each pass share is the passed count over the taken count', () => {
    for (const row of EXAM.TX.passRows) expect(Math.round((row.passed / row.taken) * 100)).toBe(row.share)
    expect(EXAM.TX.passRows[0]).toEqual({ year: '2026', passed: 3779, taken: 8384, share: 45 })
  })

  test('every source is a public page of the state, its laws or the test company', () => {
    for (const source of EXAM.TX.sources) {
      expect(source.url).toMatch(/^https:\/\/(www\.tdlr\.texas\.gov|statutes\.capitol\.texas\.gov|test-takers\.psiexams\.com)\//)
    }
  })

  test('the line about licensed readers stays off until they have read the questions', () => {
    expect(READ_BY_LICENSED_BARBERS).toBe(false)
  })
})
