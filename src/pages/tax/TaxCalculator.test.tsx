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

  test('puts away only what the business adds while more than that is left to pay', () => {
    const page = drawn('MA', { ...withJob, federalWithheld: '', stateWithheld: '' })

    expect(page).toContain('Put away about 28% of what you keep')
    expect(page).toContain(
      'That is $16,391 of tax that comes from the $60,000 you kept from cutting hair, on top of what the paychecks alone would bring.',
    )
  })

  test('puts away no more than what is left to pay', () => {
    const page = drawn('MA', withJob)

    expect(page).toContain('Put away about 24% of what you keep')
    expect(page).toContain(
      'That is the $14,131 left to pay for the year, set against the $60,000 you kept from cutting hair. Your business adds more tax than that, and the money the paychecks alone would have brought back covers the rest.',
    )
    expect(page).toContain('Set your tax rate to 24% in the app')
  })

  test('does not speak of paychecks to a parent who has none', () => {
    // A state that pays its credit for children whatever the income: with
    // the credit, nothing is left to pay, though the business adds $126.
    const page = drawn('MA', { filingStatus: 'head', profit: '45,000', children: 2, youngChildren: 1 })

    expect(page).not.toContain('Put away about')
    expect(page).toContain('Nothing to put away on these numbers: the credits for your children come to more than the tax your business adds.')
    expect(page).not.toContain('paychecks alone would have brought back')
  })

  test('puts away what the state is still owed when the IRS part comes back', () => {
    const page = drawn('MA', { ...withJob, federalWithheld: '20,000' })

    expect(page).toContain('Left for the 2026 return, due April 15, 2027: about $5,729 back from the IRS and $2,860 to Massachusetts.')
    expect(page).toContain('Put away about 5% of what you keep')
    expect(page).toContain('That is the $2,860 left to pay for the year, set against the $60,000 you kept from cutting hair.')
    expect(page).not.toContain('Nothing to put away')
  })

  test('says so when the paychecks already paid the year', () => {
    const page = drawn('MA', { ...withJob, federalWithheld: '20,000', stateWithheld: '5,000' })

    expect(page).not.toContain('Put away about')
    expect(page).toContain(
      'Nothing to put away on these numbers: nothing is left to pay for the year. What the paychecks alone would have brought back covers the tax your business adds.',
    )
  })

  test('reads the same in Spanish', () => {
    const page = drawn('MA', withJob, 'es')

    expect(page).toContain('Ya descontado de la nómina \u2212$4,500')
    expect(page).toContain('Lo que queda para la declaración de 2026, que vence el 15 de abril de 2027: $11,271 al IRS y $2,860 a Massachusetts.')
    expect(page).toContain('Aparta cerca del 24% de lo que te queda')
    expect(page).toContain(
      'Son los $14,131 que quedan por pagar del año, frente a los $60,000 que te quedaron de cortar pelo. Tu negocio agrega más impuesto que eso, y el dinero a favor que habrían dejado los cheques de nómina por sí solos cubre el resto.',
    )
    expect(drawn('MA', { ...withJob, federalWithheld: '20,000', stateWithheld: '5,000' }, 'es')).toContain(
      'Con estos números no hay nada que apartar: no queda nada por pagar del año. Lo que habrían dejado a favor los cheques de nómina por sí solos cubre el impuesto que agrega tu negocio.',
    )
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

describe('children', () => {
  test('are asked about in two groups, by the credit each brings', () => {
    const page = drawn('MA')

    expect(page).toContain('Children under 17')
    expect(page).toContain('At the end of 2026. Count children who lived with you for more than half the year and have a Social Security number.')
    expect(page).toContain('Children 17 or 18, or students under 24')
    expect(page).toContain('They bring a smaller credit.')
  })

  test('remind a parent who files single that there is a status for a single parent', () => {
    const note = 'An unmarried parent who pays most of the cost of the home usually files as head of household, which has lower rates.'

    expect(drawn('TX', { children: 1 })).toContain(note)
    expect(drawn('TX')).not.toContain(note)
    expect(drawn('TX', { filingStatus: 'head', children: 1 })).not.toContain(note)
    expect(drawn('TX', { filingStatus: 'joint', olderChildren: 1 })).not.toContain(note)
  })

  test('add a line for each credit, and none without them', () => {
    const parent = drawn('TX', { filingStatus: 'head', children: 2 })
    expect(parent).toContain('Child tax credit')
    expect(parent).toContain('\u2212$4,400')
    expect(parent).toContain('Earned income credit')
    expect(parent).toContain('\u2212$604')
    expect(parent).toContain('Estimated tax for 2026 $6,154')

    const alone = drawn('TX', { filingStatus: 'head' })
    expect(alone).not.toContain('Child tax credit')
    expect(alone).not.toContain('Earned income credit')
  })

  test('say so when more comes back than is owed', () => {
    const page = drawn('TX', { filingStatus: 'head', profit: '30,000', children: 2 })

    expect(page).toContain('Estimated for 2026: money back $5,637')
    expect(page).toContain('On these numbers your credits come to more than your tax for the year.')
    expect(page).toContain('Left for the 2026 return, due April 15, 2027: about $5,637 back from the IRS.')
    expect(page).toContain('Nothing to put away on these numbers: the credits for your children come to more than the tax your business adds.')
    expect(page).not.toContain('Put away about')
  })

  test('say who is owed and who pays back when the IRS part comes back and the state part is owed', () => {
    // North Carolina has no credit on top of its return: $110 of tax.
    const page = drawn('NC', { filingStatus: 'head', profit: '30,000', children: 2 })

    expect(page).toContain('Estimated for 2026: money back $5,527')
    expect(page).toContain('Left for the 2026 return, due April 15, 2027: about $5,637 back from the IRS and $110 to North Carolina.')
    // With tax to pay on both sides and no paychecks, the lines say it all.
    expect(drawn('IL', { filingStatus: 'head', children: 2 })).not.toContain('Left for the 2026 return')
  })

  test('say who is owed when the state sends money back and the IRS is still owed', () => {
    // Minnesota pays its credit for children past the tax: $908 to the IRS
    // and $2,922 back from the state, with no paycheck in the house.
    const page = drawn('MN', { filingStatus: 'head', profit: '55,000', children: 3 })

    expect(page).toContain('Left for the 2026 return, due April 15, 2027: $908 to the IRS and about $2,922 back from Minnesota.')
    expect(page).toContain('Put away about 2% of what you keep')
    expect(page).toContain(
      'That is the $908 left to pay for the year on the $55,000 you kept, or about $2 out of every $100. Money that comes back after you file is not taken off it.',
    )
    expect(drawn('MN', { filingStatus: 'head', profit: '55,000', children: 3 }, 'es')).toContain(
      'Son los $908 que quedan por pagar del año sobre los $55,000 que te quedaron, o unos $2 de cada $100. El dinero a favor que llega después de declarar no se le resta.',
    )
  })

  test("show the state's own credits as a line, named, and what comes back from the state", () => {
    // Illinois: $946 of tax, and 20% of the federal earned income credit of
    // $6,476 is $1,295, paid out past the tax.
    const page = drawn('IL', { filingStatus: 'head', profit: '30,000', children: 2 })

    expect(page).toContain('Illinois income tax $946')
    expect(page).toContain('Illinois credits Earned income tax credit and child tax credit \u2212$1,295')
    expect(page).toContain('Estimated for 2026: money back $5,986')
    expect(page).toContain('Left for the 2026 return, due April 15, 2027: about $5,637 back from the IRS and about $349 back from Illinois.')
  })

  test('show no line for state credits where there are none', () => {
    expect(drawn('NC', { filingStatus: 'head', profit: '30,000', children: 2 })).not.toContain('North Carolina credits')
    expect(drawn('TX', { filingStatus: 'head', profit: '30,000', children: 2 })).not.toContain('Texas credits')
    expect(drawn('IL')).not.toContain('Illinois credits')
  })

  test('ask how many are under an age where the state gives more for a younger child', () => {
    const georgia = drawn('GA', { filingStatus: 'head', children: 2 })
    expect(georgia).toContain('How many of them are under 6?')
    expect(georgia).toContain('Georgia gives more for a younger child.')
    expect(drawn('VT', { filingStatus: 'head', children: 1 })).toContain('How many of them are under 7?')
    expect(drawn('NY', { filingStatus: 'head', children: 1 })).toContain('How many of them are under 4?')

    // Not before there is a child under 17, and not where no credit turns on it.
    expect(drawn('GA')).not.toContain('How many of them')
    expect(drawn('GA', { filingStatus: 'head', olderChildren: 1 })).not.toContain('How many of them')
    expect(drawn('MI', { filingStatus: 'head', children: 2 })).not.toContain('How many of them')
    expect(drawn('TX', { filingStatus: 'head', children: 2 })).not.toContain('How many of them')
  })

  test('count the young children in the estimate', () => {
    // Georgia: $250 off the tax for each child under 6.
    const none = drawn('GA', { filingStatus: 'head', children: 2 })
    const two = drawn('GA', { filingStatus: 'head', children: 2, youngChildren: 2 })

    expect(none).not.toContain('Georgia credits')
    expect(two).toContain('Georgia credits Credit for children under 6 \u2212$500')
  })

  test('leave the state out of that sentence when nothing is owed to it or back from it', () => {
    // South Carolina's own amounts for two children leave no tax at $30,000.
    const page = drawn('SC', { filingStatus: 'head', profit: '30,000', children: 2 })

    expect(page).toContain('Left for the 2026 return, due April 15, 2027: about $5,637 back from the IRS. Take off')
    expect(page).not.toContain('$0 to South Carolina')
  })

  test('change what the estimate says it leaves out', () => {
    const alone = drawn('MA')
    expect(alone).toContain(
      'The earned income credit for a filer with no children, which depends on your age, and any state credit built on it. On a low income you may owe less than this.',
    )
    expect(alone).toContain('Dependents who are not your children, and the credit for child care costs.')
    expect(alone).not.toContain('Social Security number that')

    const parent = drawn('MA', { filingStatus: 'head', children: 1 })
    expect(parent).toContain('Dependents who are not your children, and the credit for child care costs.')
    expect(parent).toContain('The credits for children are worked as if you and each child have a Social Security number. Without one, some or all of them do not apply.')
    expect(parent).not.toContain('a filer with no children')

    // Texas has no income tax, so no state credit to speak of.
    expect(drawn('TX')).toContain('The earned income credit for a filer with no children, which depends on your age. On a low income you may owe less than this.')
  })

  test('name the state credits that are still left out, to a parent or not', () => {
    const line = 'The Colorado child tax credit. On a low or middle income you may owe Colorado less than this.'
    expect(drawn('CO', { filingStatus: 'head', children: 1 })).toContain(line)
    expect(drawn('CO')).toContain(line)
    expect(drawn('MI')).toContain("Michigan's home heating credit, for low incomes. On a low or middle income you may owe Michigan less than this.")

    // Massachusetts and North Carolina have none left out, and Texas no income tax.
    for (const code of ['MA', 'NC', 'TX'] as const) expect(drawn(code, { filingStatus: 'head', children: 1 })).not.toContain('On a low or middle income you may owe')
  })

  test('read the same in Spanish', () => {
    const page = drawn('TX', { filingStatus: 'head', children: 2 }, 'es')

    expect(page).toContain('Hijos menores de 17 años')
    expect(page).toContain('Hijos de 17 o 18 años, o estudiantes menores de 24')
    expect(page).toContain('Crédito tributario por hijos')
    expect(page).toContain('Crédito por ingreso del trabajo')

    const georgia = drawn('GA', { filingStatus: 'head', children: 2, youngChildren: 1 }, 'es')
    expect(georgia).toContain('¿Cuántos de ellos son menores de 6 años?')
    expect(georgia).toContain('Georgia da más por un hijo más pequeño.')
    expect(georgia).toContain('Créditos de Georgia Crédito por hijos menores de 6 años \u2212$250')
    expect(drawn('CO', {}, 'es')).toContain('El crédito por hijos de Colorado. Con ingresos bajos o medios, podrías deberle a Colorado menos que esto.')
  })
})

// The note about the January 15, 2027 payment is for a few weeks only. It is
// added in the browser, by the day (TaxCalculator.browser.test.tsx), so that
// no stored copy of a page says it after the day has passed.
describe('the page as it is built', () => {
  test('does not carry the note about the January payment', () => {
    for (const lang of ['en', 'es'] as const) {
      const page = drawn('CA', {}, lang)

      expect(page).not.toContain('2026:')
      expect(page).not.toMatch(/January 15, 2027|15 de enero de 2027/)
    }
  })
})
