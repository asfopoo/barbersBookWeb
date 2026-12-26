import { describe, expect, test } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import TaxCalculator from './TaxCalculator'
import { STARTING_ANSWERS, type Answers } from '../../tax/calculatorView'
import type { TaxLang } from '../../tax/pages'
import type { StateCode } from '../../tax/state'

// The calculator as it is drawn for a set of answers. The page opens on the
// starting answers (see taxPages.test.ts); these are the others.

const drawn = (code: StateCode, changes: Partial<Answers> = {}, lang: TaxLang = 'en') =>
  renderToStaticMarkup(
    <StaticRouter location="/">
      <TaxCalculator code={code} lang={lang} initial={{ ...STARTING_ANSWERS, ...changes }} />
    </StaticRouter>,
  )
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ')

describe('the paycheck fields', () => {
  test('stay out of the way until the box is ticked', () => {
    const page = drawn('MA')

    expect(page).toContain('Someone at home also gets a paycheck You from a second job, or your spouse.')
    expect(page).not.toContain('Your wages')
    expect(page).not.toContain('Box 2 of the W-2')
  })

  test('ask for wages and what was taken out of them', () => {
    const page = drawn('MA', { hasJob: true })

    expect(page).toContain('Your wages')
    expect(page).toContain('Box 1 of your Form W-2, or your pay for the year before tax.')
    expect(page).toContain('Federal income tax taken out of paychecks')
    expect(page).toContain('State income tax taken out of paychecks')
    expect(page).toContain('Box 17 of the W-2.')
  })

  test("ask for a spouse's wages only from a couple filing together", () => {
    expect(drawn('MA', { hasJob: true })).not.toContain("Your spouse's wages")
    expect(drawn('MA', { hasJob: true, filingStatus: 'joint' })).toContain("Your spouse's wages")
  })

  test('do not ask for state tax taken out where the state has no income tax', () => {
    const page = drawn('TX', { hasJob: true })

    expect(page).toContain('Federal income tax taken out of paychecks')
    expect(page).not.toContain('State income tax taken out of paychecks')
    expect(page).not.toContain('Box 17')
  })
})

describe('tax already taken out of paychecks', () => {
  const withJob = { filingStatus: 'joint', hasJob: true, spouseWages: '40,000', federalWithheld: '3,000', stateWithheld: '1,500' } as const

  test('comes off under a total, with what is left for the return', () => {
    const page = drawn('MA', withJob)

    expect(page).toContain('Estimated tax for 2026 $18,631')
    expect(page).toContain('Total $18,631')
    expect(page).toContain('Already taken out of paychecks \u2212$4,500')
    expect(page).toContain(
      'Left for the 2026 return, due April 15, 2027: $11,271 to the IRS and $2,860 to Massachusetts. Take off any estimated payments you already sent in for 2026.',
    )
    expect(page).toContain('What paychecks will cover is already taken off.')
  })

  test('is left out of the page while there is none', () => {
    const page = drawn('MA')

    expect(page).not.toContain('Already taken out of paychecks')
    expect(page).not.toContain('Left for the 2026 return')
    expect(page).not.toContain('What paychecks will cover')
  })

  test('shows a refund as money back', () => {
    const page = drawn('TX', { profit: '2,000', hasJob: true, wages: '30,000', federalWithheld: '6,000' })

    expect(page).toMatch(/Left for the 2026 return, due April 15, 2027: about \$[\d,]+ back from the IRS\. Take off/)
  })

  test('puts away only what the business adds', () => {
    expect(drawn('MA', withJob)).toContain(
      'That is $16,391 of tax that comes from the $60,000 you kept from cutting hair, on top of what the paychecks alone would bring.',
    )
  })

  test('reads the same in Spanish', () => {
    const page = drawn('MA', withJob, 'es')

    expect(page).toContain('Ya descontado de la nómina \u2212$4,500')
    expect(page).toContain('Lo que queda para la declaración de 2026, que vence el 15 de abril de 2027: $11,271 al IRS y $2,860 a Massachusetts.')
  })
})

describe('tips', () => {
  test('get a line of their own when the federal deduction applies', () => {
    expect(drawn('TX', { tips: '10,000' })).toContain(
      'Federal deduction for tips: $10,000 of your tips is left out of the income the federal income tax is worked on. Self-employment tax still applies to tips, and states have their own rules.',
    )
    expect(drawn('TX')).not.toContain('Federal deduction for tips')
  })

  test('are held to what the barber kept, and the form says so', () => {
    expect(drawn('TX', { profit: '10,000', tips: '15,000' })).toContain('Tips are part of what you kept, so the estimate counts them up to that amount.')
    expect(drawn('TX', { tips: '10,000' })).not.toContain('Tips are part of what you kept')
  })
})

describe('the lines of the estimate', () => {
  test('add the Additional Medicare tax on high earnings', () => {
    expect(drawn('MA', { profit: '400,000' })).toContain('Additional Medicare tax On high earnings $1,525')
    expect(drawn('MA')).not.toContain('Additional Medicare tax')
  })

  test('drop the share to put away when nothing was kept', () => {
    const page = drawn('MA', { profit: '0' })

    expect(page).toContain('Estimated tax for 2026 $0')
    expect(page).not.toContain('Put away about')
  })
})

describe('the payment plan', () => {
  test('says None where one side asks for nothing on a date', () => {
    const page = drawn('IA')

    expect(page).toContain('Apr 15, 2027 $3,010 None $3,010')
    expect(page).toContain('Apr 30, 2027 None $292 $292')
  })

  test('has no table on an income too low for payments ahead, and says why', () => {
    const page = drawn('TX', { profit: '3,000' })

    expect(page).not.toContain('Together')
    expect(page).toContain('On an income like this, the IRS does not ask for payments ahead in 2027.')
  })

  test('says when the IRS asks for a tenth more', () => {
    expect(drawn('MA', { profit: '400,000' })).toContain('in four parts, plus 10% because your income was over $150,000.')
  })

  test('says when a state asks for nothing, or goes only by the new year', () => {
    expect(drawn('AZ')).toContain('On an income like this, Arizona does not ask for payments ahead.')
    expect(drawn('CA', { profit: '1,500,000' })).toContain("California looks only at 2027's own tax at this income, so its payments here assume 2027 matches 2026.")
    expect(drawn('TX')).not.toContain('Texas does not ask')
  })
})
