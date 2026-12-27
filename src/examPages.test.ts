import { describe, expect, test } from 'vitest'
import { llmsTxt, render } from './entry-server'
import appSource from './App.tsx?raw'
import footerSource from './components/home/Footer.tsx?raw'
import { EXAM_PATH } from './exam/pages'
import { QUESTIONS as EN } from './exam/questions/tx.en'
import { QUESTIONS as ES } from './exam/questions/tx.es'

// The exam practice pages as the build writes them (scripts/prerender.mjs):
// what a visitor, and a search engine, gets before any script runs.

// The words on a page, without the markup.
const words = (html: string) =>
  html
    .replace(/<!--.*?-->/g, '')
    .replace(/<(script|style)[^>]*>.*?<\/\1>/gs, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')

const page = (path: string) => words(render(path))

describe('the Texas practice page', () => {
  const html = render(EXAM_PATH.en)
  const texas = page(EXAM_PATH.en)

  test('is headed by what it is: practice for the law and sanitation questions', () => {
    expect(html).toMatch(/<h1[^>]*>Texas barber exam practice: the law and sanitation questions<\/h1>/)
    expect(texas).toContain('Texas · Class A Barber · written exam')
    expect(texas).toContain('Practice questions written from Texas law and the state barber rules.')
    expect(texas).toContain('No sign-up.')
  })

  test('gives the exam in four figures', () => {
    expect(texas).toContain('85 scored questions')
    expect(texas).toContain('90 minutes')
    expect(texas).toContain('70% to pass')
    expect(texas).toContain('45% of exams taken in fiscal year 2026 were passed')
  })

  test('opens on the choice of round', () => {
    expect(texas).toContain('Pick a round')
    expect(texas).toContain('Quick 10')
    expect(texas).toContain('Law round: 38 questions')
    expect(texas).toContain('Haircutting, shaving, hair color and the other topics come from textbooks and are not in this practice test.')
  })

  test('lists the eight topics of the real exam and says which are practiced here', () => {
    expect(texas).toContain('What is on the Texas written exam')
    expect(texas).toContain('Licensing and Regulation 13 Yes')
    expect(texas).toContain('Infection Control 25 Yes: what comes from the rules')
    expect(texas).toContain('Shaving 15 No: from textbooks')
    for (const topic of ['Hair and Scalp Care 4', 'Haircutting and Hairstyling 12', 'Haircoloring 6', 'Chemical Texture Services 6', 'Nail and Skin Care 4']) {
      expect(texas).toContain(topic)
    }
  })

  test('says how the exam works', () => {
    expect(texas).toContain('How the exam works')
    expect(texas).toContain('85 questions count, and you have 90 minutes for them. 8 more questions do not count and add 10 minutes.')
    expect(texas).toContain('You need 70% to pass. The exam is closed book.')
    expect(texas).toContain('The written exam costs $61 each time you take it.')
    expect(texas).toContain('English, Spanish, Vietnamese, Korean or Simplified Chinese')
    expect(texas).toContain('when you reach 900 of the 1,000 course hours')
    expect(texas).toContain('you can take it again after 24 hours')
  })

  test('says how many pass, counted the way the state counts', () => {
    expect(texas).toContain('How many pass')
    expect(texas).toContain('2026 3,779 8,384 45%')
    expect(texas).toContain('2025 3,150 8,457 37%')
    expect(texas).toContain('2024 2,650 7,602 35%')
    expect(texas).toContain('a person who takes it twice is counted twice')
  })

  test('says where the questions come from, and that they are not the real ones', () => {
    expect(texas).toContain('Where these questions come from')
    expect(texas).toContain('Texas Occupations Code, Chapter 1603')
    expect(texas).toContain('These are not the questions on the real exam. Texas keeps those confidential, and we have never seen them.')
    expect(texas).toContain('This is study help, not legal advice.')
    expect(texas).toContain("Barber’s Book is not part of TDLR or PSI.")
  })

  test('links each source', () => {
    for (const url of [
      'https://www.tdlr.texas.gov/barbering-and-cosmetology/individuals/examinations',
      'https://www.tdlr.texas.gov/barbering-and-cosmetology/individuals/examinations/exam-stats-2026.htm',
      'https://test-takers.psiexams.com/api/content/bulletin/701',
      'https://statutes.capitol.texas.gov/Docs/OC/htm/OC.1603.htm',
      'https://www.tdlr.texas.gov/barbering-and-cosmetology/laws-rules.htm',
    ]) {
      expect(html).toContain(`href="${url}"`)
    }
  })

  test('does not say licensed barbers read the questions until they have', () => {
    expect(texas).not.toContain('Licensed barbers read')
    expect(texas).not.toMatch(/Texas-licensed/i)
  })

  test('makes no promise about the real exam', () => {
    expect(texas).not.toMatch(/guarantee|real exam questions|actual exam questions|you will pass/i)
  })

  test('carries no question: they are fetched when a round starts', () => {
    for (const q of EN.slice(0, 10)) expect(texas).not.toContain(q.stem)
  })

  test('leads to the same page in Spanish', () => {
    expect(html).toMatch(/<a[^>]*href="\/es\/examen-de-barbero\/texas"[^>]*>ES<\/a>/)
  })

  test('has no em dash anywhere', () => {
    expect(html).not.toContain('\u2014')
  })
})

describe('the page in Spanish', () => {
  const html = render(EXAM_PATH.es)
  const texas = page(EXAM_PATH.es)

  test('is the same page, in Spanish', () => {
    expect(html).toMatch(/<h1[^>]*>Práctica para el examen de barbero de Texas: las preguntas de leyes y sanidad<\/h1>/)
    expect(texas).toContain('Texas · Barbero Clase A · examen escrito')
    expect(texas).toContain('85 preguntas con puntaje')
    expect(texas).toContain('45% de los exámenes presentados en el año fiscal 2026 se aprobaron')
    expect(texas).toContain('Elige una ronda')
    expect(texas).toContain('10 rápidas')
    expect(texas).toContain('Ronda de leyes: 38 preguntas')
    expect(texas).toContain('Qué entra en el examen escrito de Texas')
    expect(texas).toContain('Otorgamiento de licencias y reglamentación 13 Sí')
    expect(texas).toContain('Rasurado 15 No: sale de los libros de texto')
    expect(texas).toContain('Cómo es el examen')
    expect(texas).toContain('El examen escrito cuesta $61 cada vez que lo presentas.')
    expect(texas).toContain('Cuántos aprueban')
    expect(texas).toContain('De dónde salen estas preguntas')
    expect(texas).toContain('No son las preguntas del examen real.')
    expect(texas).toContain('Barber’s Book no es parte del TDLR ni de PSI.')
  })

  test('does not say licensed barbers read the questions until they have', () => {
    expect(texas).not.toContain('Barberos con licencia leyeron')
  })

  test('carries no question', () => {
    for (const q of ES.slice(0, 10)) expect(texas).not.toContain(q.stem)
  })

  test('leads to the same page in English', () => {
    expect(html).toMatch(/<a[^>]*href="\/barber-exam\/texas"[^>]*>EN<\/a>/)
  })

  test('gives no dollar price for Premium', () => {
    expect(html).not.toContain('$4.99')
  })

  test('has no em dash anywhere', () => {
    expect(html).not.toContain('\u2014')
  })
})

describe('the way to the practice pages', () => {
  test('the site fetches the page, and its questions, only when it is opened', () => {
    expect(appSource).toContain("lazy(() => import('./pages/exam/ExamPage'))")
    expect(appSource).not.toMatch(/^import .*pages\/exam/m)
    expect(appSource).not.toMatch(/^import .*exam\/questions/m)
  })

  test('the footer of every page links to it', () => {
    expect(footerSource).toContain('EXAM_PATH[lang]')
    expect(render('/')).toMatch(/<a[^>]*href="\/barber-exam\/texas"[^>]*>Texas barber exam practice<\/a>/)
    expect(render('/es')).toMatch(/<a[^>]*href="\/es\/examen-de-barbero\/texas"[^>]*>Práctica para el examen de barbero de Texas<\/a>/)
  })

  test('the summary for AI assistants lists it in both languages', () => {
    const summary = llmsTxt()

    expect(summary).toContain('- [Texas barber exam practice: the law and sanitation questions](https://www.thebarbersbook.com/barber-exam/texas): Free practice questions for the Texas Class A Barber written exam')
    expect(summary).toContain('- [Práctica para el examen de barbero de Texas: las preguntas de leyes y sanidad](https://www.thebarbersbook.com/es/examen-de-barbero/texas): ')
  })
})
