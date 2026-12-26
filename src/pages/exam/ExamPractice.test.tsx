import { describe, expect, test } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import ExamPractice from './ExamPractice'
import { PageContext } from '../../components/home/shared'
import { LangContext } from '../../i18n'
import { examCampaign, type ExamLang } from '../../exam/pages'
import { START, begin, choose, leave, next, type Practice } from '../../exam/practice'
import { QUESTIONS as EN } from '../../exam/questions/tx.en'
import { QUESTIONS as ES } from '../../exam/questions/tx.es'

// The practice as it is drawn at each step. The page opens on the start (see
// examPages.test.ts); these are the steps after it.

const SETS = { en: EN, es: ES }
const byId = Object.fromEntries(EN.map((q) => [q.id, q]))
const rand = () => 0.42

const html = (practice: Practice, lang: ExamLang = 'en') =>
  renderToStaticMarkup(
    <StaticRouter location="/">
      <LangContext.Provider value={lang}>
        <PageContext.Provider value={examCampaign('TX')}>
          <ExamPractice code="TX" lang={lang} initial={practice} questions={SETS[lang]} />
        </PageContext.Provider>
      </LangContext.Provider>
    </StaticRouter>,
  )

const words = (markup: string) =>
  markup
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')

const drawn = (practice: Practice, lang: ExamLang = 'en') => words(html(practice, lang))

const current = (p: Practice) => byId[p.round!.ids[p.round!.at]]
const wrongChoice = (p: Practice) => (current(p).answer + 1) % 4
const answer = (p: Practice, how: 'right' | 'wrong') => choose(p, how === 'right' ? current(p).answer : wrongChoice(p), current(p).answer)

const quick = () => begin(START, 'quick', EN, rand, 0)

// A quick round answered to the end: the first question wrong, the rest right.
const finished = (endedAt: number) => {
  let p = quick()
  for (let i = 0; i < 10; i++) p = next(answer(p, i === 0 ? 'wrong' : 'right'), endedAt)
  return p
}

describe('the start', () => {
  test('offers the two rounds and says what they leave out', () => {
    const page = drawn(START)

    expect(page).toContain('Pick a round')
    expect(page).toContain('Quick 10 10 questions from both topics. About 11 minutes at exam pace.')
    expect(page).toContain('Law round: 38 questions 13 on Licensing and Regulation and 25 on Infection Control')
    expect(page).toContain('About 40 minutes at exam pace.')
    expect(page).toContain('These two topics are 38 of the 85 scored questions.')
    expect(page).not.toContain('What I missed')
  })

  test('offers the missed questions once there are some', () => {
    const page = drawn({ ...START, kept: { seen: {}, missed: ['tx-lr-001', 'tx-ic-002'] } })

    expect(page).toContain('What I missed (2)')
    expect(page).toContain('Only the questions you got wrong.')
  })

  test('does not offer missed questions that this page no longer has', () => {
    expect(drawn({ ...START, kept: { seen: {}, missed: ['tx-zz-999'] } })).not.toContain('What I missed')
  })
})

describe('a question', () => {
  test('shows where you are, the question and its four choices in the round order', () => {
    const p = quick()
    const q = current(p)
    const page = drawn(p)

    expect(page).toContain('Question 1 of 10')
    expect(page).toContain(q.stem)
    const order = p.round!.orders[q.id]
    const places = order.map((choice) => page.indexOf(q.choices[choice]))
    expect(places.every((at) => at > 0)).toBe(true)
    expect([...places].sort((a, b) => a - b)).toEqual(places)
    expect(page).toContain('Leave this round')
  })

  test('gives nothing away before it is answered', () => {
    const p = quick()
    const q = current(p)
    const page = drawn(p)

    expect(page).not.toContain('Why')
    expect(page).not.toContain(q.why)
    expect(page).not.toContain(q.cite)
    expect(page).not.toContain('Next question')
    // Every choice is drawn the same way: the markup does not mark the right one.
    const buttons = html(p).match(/<button[^>]*data-choice[^>]*>/g)!
    expect(buttons).toHaveLength(4)
    expect(new Set(buttons).size).toBe(1)
  })

  test('answered wrong: says so, gives the answer, the reason and the law', () => {
    const p = answer(quick(), 'wrong')
    const q = current(p)
    const page = drawn(p)

    expect(page).toContain(`Not that one. The answer: ${q.choices[q.answer]}`)
    expect(page).toContain(`Why ${q.why}`)
    expect(page).toContain(`The law ${q.cite}`)
    expect(page).toContain(q.quote)
    expect(page).toContain('Next question')
    expect(page).not.toContain('Official text, in English')
  })

  test('answered right: says so', () => {
    const page = drawn(answer(quick(), 'right'))

    expect(page).toContain('Correct.')
    expect(page).not.toContain('Not that one.')
    expect(page).not.toContain('The answer:')
  })

  test('once answered, the choices can no longer be picked', () => {
    const buttons = html(answer(quick(), 'wrong')).match(/<button[^>]*data-choice[^>]*>/g)!

    expect(buttons).toHaveLength(4)
    for (const button of buttons) expect(button).toContain('disabled')
  })

  test('the last one leads to the score', () => {
    let p = quick()
    for (let i = 0; i < 9; i++) p = next(answer(p, 'right'), 0)
    const page = drawn(answer(p, 'right'))

    expect(page).toContain('Question 10 of 10')
    expect(page).toContain('See my score')
    expect(page).not.toContain('Next question')
  })

  test('in Spanish: our translation of the law, with the official English words behind it', () => {
    const p = answer(quick(), 'wrong')
    const es = ES.find((q) => q.id === current(p).id)!
    const page = drawn(p, 'es')

    expect(page).toContain('Pregunta 1 de 10')
    expect(page).toContain(es.stem)
    expect(page).toContain(`Esa no es. La respuesta: ${es.choices[es.answer]}`)
    expect(page).toContain('Lo que dice la ley (traducción nuestra)')
    expect(page).toContain(es.quote)
    expect(page).toContain(`Texto oficial, en inglés ${es.quoteEn}`)
    expect(page).toContain('Siguiente pregunta')
  })
})

describe('the score', () => {
  test('of a whole round: the count, the 70% line, the time and each topic', () => {
    const page = drawn(finished(8 * 60000))

    expect(page).toContain('You got 9 of 10')
    expect(page).toContain('That is 90%. The real exam needs 70%.')
    expect(page).toContain('For 10 questions, 70% is 7 right.')
    expect(page).toContain('You took 8 min. The exam allows about 11 min for 10 questions.')
    expect(page).toContain('A score here does not tell you your exam score')
    expect(page).toMatch(/By topic .*Licensing and Regulation [23] of 3 .*Infection Control [67] of 7/)
  })

  test('lists what was missed, with its answer and the section to read', () => {
    const p = finished(60000)
    const missed = byId[p.kept.missed[0]]
    const page = drawn(p)

    expect(page).toContain(`To read again ${missed.stem} Answer: ${missed.choices[missed.answer]} ${missed.cite}`)
    expect(page).toContain('Practice what I missed')
    expect(page).toContain('Another round')
  })

  test('with nothing missed says so, and offers no missed round', () => {
    let p = quick()
    for (let i = 0; i < 10; i++) p = next(answer(p, 'right'), 60000)
    const page = drawn(p)

    expect(page).toContain('You got 10 of 10')
    expect(page).toContain('Nothing missed in this round.')
    expect(page).not.toContain('Practice what I missed')
    expect(page).not.toContain('To read again')
  })

  test('of a round left early counts what was answered, with no 70% line and no time', () => {
    const page = drawn(leave(next(answer(quick(), 'right'), 0), 60000))

    expect(page).toContain('You got 1 of 1')
    expect(page).not.toContain('70% is')
    expect(page).not.toContain('You took')
  })

  test('of a round of missed questions has no 70% line and no time', () => {
    const start: Practice = { ...START, kept: { seen: {}, missed: ['tx-lr-001', 'tx-ic-002'] } }
    let p = begin(start, 'missed', EN, rand, 0)
    for (let i = 0; i < 2; i++) p = next(answer(p, 'right'), 60000)
    const page = drawn(p)

    expect(page).toContain('You got 2 of 2')
    expect(page).not.toContain('70% is')
    expect(page).not.toContain('You took')
  })

  test('offers the app once, with store links that name this page', () => {
    const markup = html(finished(60000))

    expect(words(markup)).toContain('For after you pass Barber’s Book is the app for barbers')
    expect(markup).toContain('ct=web-exam-tx&amp;')
    expect(markup).toContain('utm_campaign%3Dexam-tx%26')
    expect(html(quick())).not.toContain('ct=web-exam-tx')
  })

  test('in Spanish', () => {
    const page = drawn(finished(8 * 60000), 'es')

    expect(page).toContain('Acertaste 9 de 10')
    expect(page).toContain('Eso es 90%. El examen real pide 70%.')
    expect(page).toContain('Para 10 preguntas, el 70% son 7 aciertos.')
    expect(page).toContain('Tardaste 8 min. El examen da unos 11 min para 10 preguntas.')
    expect(page).toContain('Para repasar')
    expect(page).toContain('Para cuando apruebes')
    expect(page).not.toContain('$4.99')
  })
})
