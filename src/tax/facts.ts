// What each state's page says in words: how the state taxes what a barber
// keeps, which of its documents the numbers were read from, and how the
// state's part compares with an independent calculator. English and Spanish
// sit side by side so a figure cannot change in one and not the other.
//
// Every figure here is one the engine uses (state.ts, statePayments.ts, with
// the documents quoted at the top of each). Two statements are held to the
// engine by tests: whether tips come off, and the line for paying ahead.
// So is what a dependent brings: whether it lowers the tax, and the amount.
// And so is what is counted on top of the return: a state says a credit is
// counted exactly where the engine counts one, at the share the engine uses.
// Tax wording stays an estimate: the page explains a rule and never tells a
// barber what to claim.

import { statePage, type TaxLang } from './pages'
import { youngChildUnder, type StateCode } from './state'

type Text = Record<TaxLang, string>

type Facts = {
  // The rate, what comes off before it, and anything a barber would not
  // guess. A paragraph each.
  how: Text[]
  // What the state's return gives for a dependent, and what it gives parents
  // that the estimate leaves out.
  dependents: Dependents
  // Whether tips lower the state's tax. With no text, the plain sentence for
  // each case is used.
  tips: { comeOff: boolean; text?: Text }
  // When the state asks for payments through the year: owing more than
  // `over`, or `from` and up, with any more to say after it. Or the whole
  // rule in words, where it is not a plain line.
  payAhead: ({ over: number } | { from: number }) & { more?: Text } | Text
  // The state's own documents, named as the state names them.
  sources: string[]
  checked: Text
  // The state's final 2026 return is not out: the page says it is read again.
  awaitsFinalReturn?: true
}

type Dependents = {
  // Whether a dependent lowers the state's tax in this estimate.
  lowersTax: boolean
  text: Text
  // Where the text names one amount for each dependent: what comes off, and
  // whether off income or off the tax. A test holds it to the engine.
  amount?: { off: 'income' | 'tax'; each: number }
  // What the estimate counts on top of the state's return (CREDITS in
  // state.ts).
  counted?: Counted
  // Credits the state gives on top of its return that the estimate leaves
  // out (state.ts says why): a phrase that names them.
  leftOut?: Text
}

type Counted = {
  // The credits by name, for the calculator's line.
  names: Text
  // What they are, for the state's page. A sentence or more.
  text: Text
  // Where it is one plain share of the federal earned income credit: the
  // percent, and whether it is paid out past the tax. A test holds it to the
  // engine.
  share?: { percent: number; paidOut: boolean }
  // The state's 2026 form for it is not out: read from its law and 2025 form.
  from2025?: true
}

const usd = (amount: number) => '$' + amount.toLocaleString('en-US')
const p = (en: string, es: string): Text => ({ en, es })
const name = (code: StateCode) => statePage(code).name

const oneRate = (code: StateCode, rate: string): Text =>
  p(`${name(code).en} taxes income at one rate, ${rate}.`, `${name(code).es} cobra una sola tasa sobre los ingresos: ${rate}.`)

const inSteps = (code: StateCode, from: string, to: string): Text =>
  p(`${name(code).en} taxes income in steps, from ${from} up to ${to}.`, `${name(code).es} cobra por tramos, del ${from} al ${to}.`)

// An amount for each way of filing.
const each = (single: number, joint: number, head: number): Text =>
  p(
    `${usd(single)} if you file single, ${usd(joint)} for a couple filing together, ${usd(head)} for a head of household`,
    `${usd(single)} si declaras como soltero, ${usd(joint)} para una pareja que declara en conjunto, ${usd(head)} para un cabeza de familia`,
  )

const standardDeduction = (single: number, joint: number, head: number, more?: Text): Text => {
  const amounts = each(single, joint, head)
  return p(
    `A standard deduction comes off first: ${amounts.en}.${more ? ' ' + more.en : ''}`,
    `Primero se resta una deducción estándar: ${amounts.es}.${more ? ' ' + more.es : ''}`,
  )
}

const exemptionEach = (amount: number): Text => p(`Then an exemption of ${usd(amount)} a person.`, `Después, una exención de ${usd(amount)} por persona.`)

const FROM_FEDERAL_TAXABLE_INCOME = p(
  'It starts from federal taxable income, so the federal standard deduction, half of your self-employment tax and the federal deduction for business income carry through.',
  'Parte del ingreso tributable federal, así que la deducción estándar federal, la mitad de tu impuesto sobre el trabajo por cuenta propia y la deducción federal por ingreso de negocio se mantienen.',
)

const cases = (count: number, en: string, es: string): Text =>
  p(
    `Checked against an independent calculator on ${count} test cases: ${en}`,
    `Comparado con una calculadora independiente en ${count} casos de prueba: ${es}`,
  )

const allMatch = (count: number): Text => cases(count, `all ${count} match to the cent.`, `los ${count} coinciden al centavo.`)

// What a dependent brings, in the three plain shapes most states use, with
// anything more to say after it.
const after = (more?: Text) => ({ en: more ? ' ' + more.en : '', es: more ? ' ' + more.es : '' })

const oneMoreExemption = (amount: number, more?: Text): Dependents => ({
  lowersTax: true,
  amount: { off: 'income', each: amount },
  text: p(`Each dependent brings one more exemption of ${usd(amount)}.${after(more).en}`, `Cada dependiente suma otra exención de ${usd(amount)}.${after(more).es}`),
})

const offIncome = (amount: number, more?: Text): Dependents => ({
  lowersTax: true,
  amount: { off: 'income', each: amount },
  text: p(
    `For each dependent, ${usd(amount)} more comes off income.${after(more).en}`,
    `Por cada dependiente se restan ${usd(amount)} más del ingreso.${after(more).es}`,
  ),
})

const creditEach = (amount: number, more?: Text): Dependents => ({
  lowersTax: true,
  amount: { off: 'tax', each: amount },
  text: p(
    `Each dependent brings a credit of ${usd(amount)} against the tax.${after(more).en}`,
    `Cada dependiente da un crédito de ${usd(amount)} contra el impuesto.${after(more).es}`,
  ),
})

const nothingFor = (code: StateCode, more?: Text): Dependents => ({
  lowersTax: false,
  text: p(
    `${name(code).en}'s return has no exemption, deduction or credit for a dependent.${after(more).en}`,
    `La declaración de ${name(code).es} no tiene exención, deducción ni crédito por dependiente.${after(more).es}`,
  ),
})

// What most states give on top: a share of the federal earned income credit,
// for a filer with children.
const PAID_OUT = p('paid out even when it is more than the tax', 'que se paga aunque supere el impuesto')
const OFF_TAX = p('which lowers the tax but is not paid out past it', 'que baja el impuesto pero no se paga más allá de él')
const BOTH_PAID_OUT = p('Both are paid out even when they are more than the tax.', 'Los dos se pagan aunque superen el impuesto.')
const WITH_CHILDREN = p('With children, this estimate also counts', 'Con hijos, este estimado también cuenta')
const ALSO_COUNTS = p('This estimate also counts', 'Este estimado también cuenta')

const earnedIncomeCreditName = (tax: boolean): Text => p(`earned income ${tax ? 'tax ' : ''}credit`, 'crédito por ingreso del trabajo')

const shareOfFederal = (
  code: StateCode,
  percent: number,
  { paidOut = true, tax = true, from2025 = false, called }: { paidOut?: boolean; tax?: boolean; from2025?: boolean; called?: Text } = {},
): Counted => {
  const names = called ?? earnedIncomeCreditName(tax)
  const how = paidOut ? PAID_OUT : OFF_TAX
  // A credit with a name of its own says what the federal one is.
  const federal = called ? p('the federal earned income credit', 'crédito federal por ingreso del trabajo') : p('the federal one', 'federal')
  return {
    names,
    share: { percent, paidOut },
    ...(from2025 ? { from2025: true as const } : {}),
    text: p(
      `${WITH_CHILDREN.en} the ${name(code).en} ${names.en}: ${percent}% of ${federal.en}, ${how.en}.`,
      `${WITH_CHILDREN.es} el ${names.es} de ${name(code).es}: el ${percent}% del ${federal.es}, ${how.es}.`,
    ),
  }
}

const TAXED = { comeOff: false } as const
const COME_OFF = { comeOff: true } as const

export const FACTS: Partial<Record<StateCode, Facts>> = {
  AZ: {
    how: [oneRate('AZ', '2.5%'), standardDeduction(16_100, 32_200, 24_150)],
    dependents: {
      lowersTax: true,
      amount: { off: 'tax', each: 125 },
      text: p(
        `Each dependent brings a credit against the tax: $125 for a child under 17 and $25 for an older one. It shrinks once income passes $200,000 ($400,000 for a couple filing together).`,
        `Cada dependiente da un crédito contra el impuesto: $125 por un hijo menor de 17 años y $25 por uno mayor. Se reduce cuando el ingreso pasa de $200,000 ($400,000 para una pareja que declara en conjunto).`,
      ),
      leftOut: p(
        'the Arizona credit for increased excise taxes and family income tax credit, both for low incomes',
        'el crédito de Arizona por aumento de impuestos al consumo y su crédito tributario por ingreso familiar, ambos para ingresos bajos',
      ),
    },
    tips: COME_OFF,
    payAhead: p(
      'Arizona asks for payments through the year only when your income is over $75,000 ($150,000 for a couple filing together) two years in a row and you expect to owe $1,000 or more.',
      'Arizona pide pagos durante el año solo cuando tu ingreso pasa de $75,000 ($150,000 para una pareja que declara en conjunto) dos años seguidos y esperas deber $1,000 o más.',
    ),
    sources: ['Arizona Department of Revenue, 2026 Form 140 and its instructions', 'Arizona Form 221 and A.R.S. 43-581 (estimated payments)'],
    checked: allMatch(54),
  },
  CA: {
    how: [
      p(
        'California taxes income in steps, from 1% up to 12.3%, with 1% more on income over $1,000,000.',
        'California cobra por tramos, del 1% al 12.3%, con un 1% más sobre el ingreso que pasa de $1,000,000.',
      ),
      p(
        'A standard deduction comes off first: $5,900 if you file single, $11,800 for a couple filing together or a head of household. Then an exemption credit of $158 a person comes off the tax itself.',
        'Primero se resta una deducción estándar: $5,900 si declaras como soltero, $11,800 para una pareja que declara en conjunto o un cabeza de familia. Después, un crédito de exención de $158 por persona se resta del impuesto mismo.',
      ),
    ],
    dependents: {
      ...creditEach(491, p('Like the credit for the filer, it shrinks at high incomes.', 'Como el crédito del contribuyente, se reduce con ingresos altos.')),
      leftOut: p(
        'the California earned income tax credit and young child tax credit',
        'el crédito por ingreso del trabajo y el crédito por hijos pequeños de California',
      ),
    },
    tips: TAXED,
    payAhead: {
      from: 500,
      more: p('They come in three uneven parts: 30% in April, 40% in June and 30% in January.', 'Se hacen en tres partes desiguales: 30% en abril, 40% en junio y 30% en enero.'),
    },
    sources: [
      'California Franchise Tax Board, 2026 Tax Rate Schedules',
      'California Franchise Tax Board, Tax News, October 2026 (standard deduction and exemption credit)',
      '2026 Form 540-ES (estimated payments)',
    ],
    checked: cases(
      168,
      "154 match to the cent and 2 more are within 5 cents. The other 12, all at high incomes, come out $12 to $84 higher here: California has not yet printed the 2026 income line above which the exemption credit shrinks, so this page uses last year's line, which is lower.",
      '154 coinciden al centavo y 2 más quedan a menos de 5 centavos. Los otros 12, todos con ingresos altos, salen de $12 a $84 más altos aquí: California todavía no publica la línea de ingreso de 2026 a partir de la cual se reduce el crédito de exención, así que esta página usa la del año pasado, que es más baja.',
    ),
  },
  CO: {
    how: [
      oneRate('CO', '4.4%'),
      FROM_FEDERAL_TAXABLE_INCOME,
      p(
        'From $300,000 of income, Colorado adds back all but $1,000 of the standard deduction ($2,000 for a couple filing together).',
        'A partir de $300,000 de ingreso, Colorado vuelve a sumar la deducción estándar salvo $1,000 ($2,000 para una pareja que declara en conjunto).',
      ),
    ],
    dependents: {
      ...nothingFor('CO'),
      counted: shareOfFederal('CO', 25),
      leftOut: p('the Colorado child tax credit', 'el crédito por hijos de Colorado'),
    },
    tips: {
      comeOff: true,
      text: p(
        'The federal deduction for tips carries through as well: Colorado does not add it back.',
        'La deducción federal por propinas también se mantiene: Colorado no la vuelve a sumar.',
      ),
    },
    payAhead: { over: 1_000 },
    sources: [
      'Colorado Department of Revenue, Individual Income Tax Guide (revised January 2026)',
      '2026 Form DR 0104EP (estimated payments)',
      'Colorado Revised Statutes 39-22-104',
      'Colorado Department of Revenue, Earned Income Tax Credit and Child Tax Credit page (credits for 2026)',
    ],
    checked: cases(
      239,
      '199 match to the cent. The other 40 all combine tips with wages, where that calculator works the federal deduction for business income another way. The difference is in the federal figure Colorado starts from, not in a Colorado rule.',
      '199 coinciden al centavo. Los otros 40 combinan propinas con salario, donde esa calculadora calcula de otra forma la deducción federal por ingreso de negocio. La diferencia está en la cifra federal de la que parte Colorado, no en una regla de Colorado.',
    ),
    awaitsFinalReturn: true,
  },
  CT: {
    how: [
      inSteps('CT', '2%', '6.99%'),
      p(
        `There is no standard deduction. A personal exemption comes off in its place: ${each(15_000, 24_000, 19_000).en}. It loses $1,000 for each $1,000 of income above $30,000 ($48,000 for a couple, $38,000 for a head of household).`,
        `No hay deducción estándar. En su lugar se resta una exención personal: ${each(15_000, 24_000, 19_000).es}. Pierde $1,000 por cada $1,000 de ingreso por encima de $30,000 ($48,000 para una pareja, $38,000 para un cabeza de familia).`,
      ),
      p(
        'At lower incomes a personal credit takes a share off the tax. At higher incomes the benefit of the lowest steps is taken back.',
        'Con ingresos bajos, un crédito personal quita una parte del impuesto. Con ingresos altos se retira el beneficio de los tramos más bajos.',
      ),
    ],
    dependents: {
      ...nothingFor('CT'),
      counted: {
        names: earnedIncomeCreditName(true),
        text: p(
          `${WITH_CHILDREN.en} the Connecticut earned income tax credit: 40% of the federal one plus $250, ${PAID_OUT.en}.`,
          `${WITH_CHILDREN.es} el crédito por ingreso del trabajo de Connecticut: el 40% del federal más $250, ${PAID_OUT.es}.`,
        ),
      },
    },
    tips: TAXED,
    payAhead: { from: 1_000 },
    sources: [
      'Connecticut Department of Revenue Services, 2026 Form CT-1040 TCS (Rev. 12/26), Tables A to E',
      '2026 Form CT-1040ES (estimated payments)',
      'Connecticut Department of Revenue Services, 2026 Form CT-1040 instructions (earned income tax credit)',
    ],
    checked: allMatch(218),
  },
  DE: {
    how: [
      p(
        'Delaware taxes income in steps: nothing on the first $2,000, then from 2.2% up to 6.6% on income over $60,000.',
        'Delaware cobra por tramos: nada sobre los primeros $2,000, y después del 2.2% al 6.6% sobre el ingreso que pasa de $60,000.',
      ),
      p(
        'A standard deduction comes off first: $3,250, or $6,500 for a couple filing together. Then a personal credit of $110 a person comes off the tax.',
        'Primero se resta una deducción estándar: $3,250, o $6,500 para una pareja que declara en conjunto. Después, un crédito personal de $110 por persona se resta del impuesto.',
      ),
    ],
    dependents: {
      ...creditEach(
        110,
        p(
          'When a couple files in two columns, the credit for a dependent goes in either one.',
          'Cuando una pareja declara en dos columnas, el crédito por un dependiente va en cualquiera de las dos.',
        ),
      ),
      counted: {
        names: earnedIncomeCreditName(false),
        from2025: true,
        text: p(
          `${WITH_CHILDREN.en} the Delaware earned income credit: 20% of the federal one against the tax or 4.5% of it paid out, whichever is worth more.`,
          `${WITH_CHILDREN.es} el crédito por ingreso del trabajo de Delaware: el 20% del federal contra el impuesto o el 4.5% pagado aunque supere el impuesto, lo que valga más.`,
        ),
      },
    },
    tips: TAXED,
    payAhead: { over: 800, more: p('The first one is due April 30, not April 15.', 'El primero vence el 30 de abril, no el 15 de abril.') },
    sources: [
      'Delaware Division of Revenue, 2026 Form PIT-EST and its instructions',
      'Delaware Division of Revenue, 2026 tax table',
      '2025 Form PIT-RES instructions',
      'Delaware Code, Title 30, section 1117 (earned income credit)',
    ],
    checked: cases(
      257,
      "248 match to the cent. The other 9 are low earners without children, lower in that calculator by Delaware's earned income credit, which this page counts only with children.",
      '248 coinciden al centavo. Los otros 9 son personas sin hijos con ingresos bajos, que salen más bajos en esa calculadora por el crédito por ingreso del trabajo de Delaware, que esta página solo cuenta con hijos.',
    ),
    awaitsFinalReturn: true,
  },
  GA: {
    how: [
      oneRate('GA', '4.99%'),
      p(
        'A standard deduction comes off first: $15,000, or $30,000 for a couple filing together.',
        'Primero se resta una deducción estándar: $15,000, o $30,000 para una pareja que declara en conjunto.',
      ),
    ],
    dependents: {
      ...offIncome(5_000),
      counted: {
        names: p('credit for children under 6', 'crédito por hijos menores de 6 años'),
        text: p(
          `${ALSO_COUNTS.en} Georgia's credit of $250 for each child under 6, ${OFF_TAX.en}.`,
          `${ALSO_COUNTS.es} el crédito de Georgia de $250 por cada hijo menor de 6 años, ${OFF_TAX.es}.`,
        ),
      },
      leftOut: p('the Georgia low income credit', 'el crédito por ingresos bajos de Georgia'),
    },
    tips: {
      comeOff: true,
      text: p(
        "Georgia's own 2026 law takes up to $1,750 of tips off. This estimate reads it as covering the tips a self-employed barber reports. The Department of Revenue has not said so in those words.",
        'La ley de Georgia para 2026 resta hasta $1,750 de propinas. Este estimado entiende que cubre las propinas que reporta un barbero por cuenta propia. El Departamento de Ingresos no lo ha dicho con esas palabras.',
      ),
    },
    payAhead: p(
      'Georgia asks for payments through the year on income that no tax is taken out of, with no small amount left out.',
      'Georgia pide pagos durante el año sobre el ingreso al que no se le descuenta impuesto, sin dejar fuera montos pequeños.',
    ),
    sources: ['Georgia Department of Revenue, 2026 IT-511 booklet', 'Georgia House Bill 463 (tips)', 'Form 500 UET (estimated payments)'],
    checked: cases(
      108,
      '102 match to the cent. The other 6 are at $545,000 kept, where that calculator itemizes deductions and this estimate does not.',
      '102 coinciden al centavo. Los otros 6 son con $545,000 de ganancia, donde esa calculadora detalla deducciones y este estimado no.',
    ),
  },
  HI: {
    how: [inSteps('HI', '1.4%', '11%'), standardDeduction(8_000, 16_000, 12_000, exemptionEach(1_144))],
    dependents: {
      ...oneMoreExemption(1_144),
      counted: shareOfFederal('HI', 40, { from2025: true }),
      leftOut: p('the Hawaii food/excise tax credit', 'el crédito por alimentos e impuesto al consumo de Hawái'),
    },
    tips: {
      comeOff: true,
      text: p(
        'Hawaii has a tips deduction of its own, up to $25,000, worked the same way as the federal one.',
        'Hawái tiene su propia deducción por propinas, de hasta $25,000, que se calcula igual que la federal.',
      ),
    },
    payAhead: { from: 500, more: p('They are due on the 20th of the month, not the 15th.', 'Vencen el día 20 del mes, no el 15.') },
    sources: [
      'Hawaii Department of Taxation, 2026 Form N-11 instructions and Tax Rate Schedules',
      'Hawaii Act 46 of 2024 and Act 35 of 2026',
      'Hawaii Department of Taxation, earned income tax credit flyer, and Hawaii Revised Statutes 235-55.75',
    ],
    checked: cases(
      251,
      'all are within 40 cents. Hawaii prints whole dollars in its rate schedule, which this page follows, and that calculator adds the steps up exactly.',
      'todos quedan a menos de 40 centavos. Hawái imprime dólares enteros en su tabla de tasas, que es la que sigue esta página, y esa calculadora suma los tramos con exactitud.',
    ),
    awaitsFinalReturn: true,
  },
  IA: {
    how: [
      oneRate('IA', '3.8%'),
      FROM_FEDERAL_TAXABLE_INCOME,
      p(
        'A credit of $40 comes off the tax, $80 for a couple filing together or a head of household.',
        'Del impuesto se resta un crédito de $40, u $80 para una pareja que declara en conjunto o un cabeza de familia.',
      ),
    ],
    dependents: { ...creditEach(40), counted: shareOfFederal('IA', 15, { from2025: true }) },
    tips: {
      comeOff: true,
      text: p('The federal deduction for tips carries through too: Iowa follows it.', 'La deducción federal por propinas también se mantiene: Iowa la sigue.'),
    },
    payAhead: {
      from: 1_000,
      more: p(
        'They are due at the end of the month: April 30, June 30, September 30 and January 31.',
        'Vencen a fin de mes: 30 de abril, 30 de junio, 30 de septiembre y 31 de enero.',
      ),
    },
    sources: [
      'Iowa Department of Revenue, 2026 IA 1040',
      '2026 IA 1040ES (estimated payments)',
      'Iowa Department of Revenue, 2025 expanded instructions (earned income tax credit)',
    ],
    checked: cases(
      218,
      '174 match to the cent. The rest follow from the federal figure Iowa starts from, where that calculator works the deduction for business income another way when there are tips, or itemizes deductions.',
      '174 coinciden al centavo. El resto viene de la cifra federal de la que parte Iowa, donde esa calculadora calcula de otra forma la deducción por ingreso de negocio cuando hay propinas, o detalla deducciones.',
    ),
  },
  IL: {
    how: [
      oneRate('IL', '4.95%'),
      p(
        'There is no standard deduction. An exemption of $2,925 a person comes off, and none at all above $250,000 of income ($500,000 for a couple filing together).',
        'No hay deducción estándar. Se resta una exención de $2,925 por persona, y ninguna cuando el ingreso pasa de $250,000 ($500,000 para una pareja que declara en conjunto).',
      ),
    ],
    dependents: {
      ...oneMoreExemption(2_925),
      counted: {
        names: p('earned income tax credit and child tax credit', 'crédito por ingreso del trabajo y crédito por hijos'),
        from2025: true,
        text: p(
          `${WITH_CHILDREN.en} the Illinois earned income tax credit, 20% of the federal one, and its child tax credit, 40% of that amount more when a child is under 12. ${BOTH_PAID_OUT.en}`,
          `${WITH_CHILDREN.es} el crédito por ingreso del trabajo de Illinois, el 20% del federal, y su crédito por hijos, un 40% más de esa cantidad cuando un hijo es menor de 12 años. ${BOTH_PAID_OUT.es}`,
        ),
      },
    },
    tips: TAXED,
    payAhead: { over: 1_000 },
    sources: [
      'Illinois Department of Revenue, 2026 Form IL-1040-ES',
      'Illinois Department of Revenue, Booklet IL-700-T (R-12/25)',
      'Illinois Department of Revenue, 2026 Form IL-1040 instructions and Publication 132 (credits)',
    ],
    checked: allMatch(54),
  },
  IN: {
    how: [oneRate('IN', '2.95%'), p('An exemption of $1,000 a person comes off first.', 'Primero se resta una exención de $1,000 por persona.')],
    dependents: {
      lowersTax: true,
      amount: { off: 'income', each: 2_500 },
      text: p(
        'For each dependent, $1,000 more comes off income, and $1,500 on top of that for a dependent child: $2,500 for a child.',
        'Por cada dependiente se restan $1,000 más del ingreso, y $1,500 adicionales por un hijo dependiente: $2,500 por un hijo.',
      ),
      counted: shareOfFederal('IN', 10, { tax: false }),
    },
    tips: COME_OFF,
    payAhead: { over: 1_000 },
    sources: [
      'Indiana Department of Revenue, 2026 Form IT-40',
      'Form ES-40 (estimated payments)',
      '2026 IT-40 booklet, Schedule 5 (earned income credit)',
    ],
    checked: allMatch(218),
  },
  KS: {
    how: [
      p(
        'Kansas taxes income in two steps: 5.2%, then 5.58% on taxable income over $23,000 ($46,000 for a couple filing together).',
        'Kansas cobra en dos tramos: 5.2%, y después 5.58% sobre el ingreso tributable que pasa de $23,000 ($46,000 para una pareja que declara en conjunto).',
      ),
      standardDeduction(3_605, 8_240, 6_180),
      p(`Then an exemption allowance: ${each(9_160, 18_320, 11_480).en}.`, `Después, una exención: ${each(9_160, 18_320, 11_480).es}.`),
    ],
    dependents: { ...offIncome(2_320), counted: shareOfFederal('KS', 17) },
    tips: TAXED,
    payAhead: { from: 500 },
    sources: ['Kansas Department of Revenue, 2026 Form K-40 and its booklet', '2026 Form K-40ES (estimated payments)'],
    checked: cases(
      242,
      "236 match to the cent. The other 6 are single filers without children on low earnings, lower in that calculator by Kansas's earned income credit, which this page counts only with children.",
      '236 coinciden al centavo. Los otros 6 son solteros sin hijos con ingresos bajos, que salen más bajos en esa calculadora por el crédito por ingreso del trabajo de Kansas, que esta página solo cuenta con hijos.',
    ),
  },
  KY: {
    how: [
      oneRate('KY', '3.5%'),
      p(
        'A standard deduction of $3,360 comes off first. In a couple who both have income, each can take one.',
        'Primero se resta una deducción estándar de $3,360. En una pareja donde los dos tienen ingresos, cada quien puede tomar la suya.',
      ),
    ],
    dependents: {
      ...nothingFor('KY'),
      counted: {
        names: p('family size tax credit', 'crédito por tamaño de familia'),
        text: p(
          `${ALSO_COUNTS.en} the Kentucky family size tax credit, which takes off all or part of the tax at low incomes and reaches higher incomes the larger the family.`,
          `${ALSO_COUNTS.es} el crédito por tamaño de familia de Kentucky, que quita todo o parte del impuesto con ingresos bajos y alcanza ingresos más altos cuanto más grande es la familia.`,
        ),
      },
    },
    tips: {
      comeOff: false,
      text: p(
        'Kentucky law leaves the federal deduction for tips out by name, so tips are taxed like the rest of what you keep.',
        'La ley de Kentucky deja fuera por nombre la deducción federal por propinas, así que las propinas pagan impuesto como el resto de lo que te queda.',
      ),
    },
    payAhead: { over: 500 },
    sources: [
      'Kentucky Revised Statutes 141.020 and 141.019',
      '2026 Form 740-ES (estimated payments)',
      '2025 Form 740 packet (how a couple files)',
      'Kentucky Revised Statutes 141.066 and the Department of Revenue e-file handbook for tax year 2026 (family size tax credit)',
    ],
    checked: allMatch(218),
    awaitsFinalReturn: true,
  },
  LA: {
    how: [
      oneRate('LA', '3%'),
      p(
        'A standard deduction comes off first: $12,875 if you file single, $25,750 for a couple filing together or a head of household.',
        'Primero se resta una deducción estándar: $12,875 si declaras como soltero, $25,750 para una pareja que declara en conjunto o un cabeza de familia.',
      ),
    ],
    dependents: {
      ...nothingFor('LA'),
      counted: shareOfFederal('LA', 5, { tax: false, from2025: true }),
      leftOut: p("Louisiana's child care credits", 'los créditos por cuidado de hijos de Luisiana'),
    },
    tips: TAXED,
    payAhead: { over: 1_000, more: p('For a couple filing together the line is $2,000.', 'Para una pareja que declara en conjunto la línea es de $2,000.') },
    sources: [
      'Louisiana Department of Revenue, 2026 Form IT-540ES and its worksheet',
      'Louisiana Department of Revenue, 2025 Form IT-540 instructions (earned income credit)',
    ],
    checked: cases(
      218,
      'all are within $2.22. The 2026 form prints a standard deduction of $12,875, which this page uses. That calculator has $12,838, which makes $1.11 of difference, or $2.22 for a couple or a head of household.',
      'todos quedan a menos de $2.22. El formulario de 2026 imprime una deducción estándar de $12,875, que es la que usa esta página. Esa calculadora tiene $12,838, lo que da $1.11 de diferencia, o $2.22 para una pareja o un cabeza de familia.',
    ),
    awaitsFinalReturn: true,
  },
  MA: {
    how: [
      p(
        'Massachusetts taxes what you keep at a flat 5%. Income over $1,107,750 pays 4% more.',
        'Massachusetts cobra una tasa fija de 5% sobre lo que te queda. El ingreso que pasa de $1,107,750 paga 4% más.',
      ),
      p(
        `Before the 5%, up to $2,000 comes off for the Social Security and Medicare tax you paid, self-employment tax included. Then a personal exemption comes off: ${each(4_400, 8_800, 6_800).en}.`,
        `Antes del 5% se restan hasta $2,000 por el impuesto del Seguro Social y Medicare que pagaste, incluido el impuesto sobre el trabajo por cuenta propia. Después se resta una exención personal: ${each(4_400, 8_800, 6_800).es}.`,
      ),
      p(
        'The half of self-employment tax that the federal return takes off does not come off here.',
        'La mitad del impuesto sobre el trabajo por cuenta propia que resta la declaración federal no se resta aquí.',
      ),
      p(
        'There is no state income tax at all up to $8,000 of income ($16,400 for a couple, $14,400 for a head of household), and the tax eases in just above that.',
        'No hay impuesto estatal sobre los ingresos hasta $8,000 de ingreso ($16,400 para una pareja, $14,400 para un cabeza de familia), y el impuesto entra poco a poco justo por encima.',
      ),
    ],
    dependents: {
      ...offIncome(
        1_000,
        p(
          'Each one also lifts the income under which a couple or a head of household owes no tax.',
          'Cada uno también sube el ingreso por debajo del cual una pareja o un cabeza de familia no debe impuesto.',
        ),
      ),
      counted: {
        names: p('earned income credit and child and family tax credit', 'crédito por ingreso del trabajo y crédito por hijos y familia'),
        text: p(
          `${WITH_CHILDREN.en} the Massachusetts earned income credit, 40% of the federal one, and its child and family tax credit, $440 for each child under 13. ${BOTH_PAID_OUT.en}`,
          `${WITH_CHILDREN.es} el crédito por ingreso del trabajo de Massachusetts, el 40% del federal, y su crédito por hijos y familia, $440 por cada hijo menor de 13 años. ${BOTH_PAID_OUT.es}`,
        ),
      },
    },
    tips: TAXED,
    payAhead: { over: 400 },
    sources: [
      'Massachusetts Department of Revenue, draft 2026 Form 1 instructions (draft of December 3, 2026)',
      'Massachusetts Department of Revenue, draft 2026 Schedule 4% Surtax',
      'Massachusetts Department of Revenue, Tax Expenditure Budget for fiscal year 2027 (credits)',
    ],
    checked: allMatch(240),
    awaitsFinalReturn: true,
  },
  ME: {
    how: [
      p('Maine taxes income in three steps: 5.8%, 6.75% and 7.15%.', 'Maine cobra en tres tramos: 5.8%, 6.75% y 7.15%.'),
      standardDeduction(15_700, 31_400, 23_550, exemptionEach(5_300)),
      p('Both shrink at higher incomes.', 'Las dos se reducen con ingresos altos.'),
    ],
    dependents: {
      lowersTax: false,
      text: p(
        "Maine's return has no exemption or deduction for a dependent.",
        'La declaración de Maine no tiene exención ni deducción por dependiente.',
      ),
      counted: {
        names: p('earned income credit and dependent exemption tax credit', 'crédito por ingreso del trabajo y crédito tributario de exención por dependiente'),
        from2025: true,
        text: p(
          `${WITH_CHILDREN.en} the Maine earned income credit, 25% of the federal one, and its dependent exemption tax credit: $305 for each dependent, the amount Maine printed for 2025, and as much again for a child under 6. It shrinks once income passes ${each(100_000, 150_000, 125_000).en}. ${BOTH_PAID_OUT.en}`,
          `${WITH_CHILDREN.es} el crédito por ingreso del trabajo de Maine, el 25% del federal, y su crédito tributario de exención por dependiente: $305 por cada dependiente, la cantidad que Maine publicó para 2025, y otro tanto por un hijo menor de 6 años. Se reduce cuando el ingreso pasa de ${each(100_000, 150_000, 125_000).es}. ${BOTH_PAID_OUT.es}`,
        ),
      },
      leftOut: p(
        "Maine's sales tax fairness credit and property tax fairness credit, for low incomes",
        'el crédito de equidad por impuesto a las ventas y el crédito de equidad por impuesto a la propiedad de Maine, para ingresos bajos',
      ),
    },
    tips: TAXED,
    payAhead: {
      from: 1_000,
      more: p("Only if last year's Maine tax was $1,000 or more too.", 'Solo si tu impuesto de Maine del año pasado también fue de $1,000 o más.'),
    },
    sources: [
      'Maine Revenue Services, 2026 tax rate schedules and phaseout worksheets',
      '2026 Form 1040ES-ME (estimated payments)',
      'Maine Revised Statutes, Title 36, sections 5219-S and 5219-SS, and the 2025 Form 1040ME instructions (credits)',
    ],
    checked: cases(
      257,
      'that calculator uses an exemption of $5,250 where Maine has printed $5,300 for 2026, and adds the steps up exactly where Maine prints whole dollars. With those two things set its way, 212 match to the cent and the other 45 are within 10 cents.',
      'esa calculadora usa una exención de $5,250 donde Maine publicó $5,300 para 2026, y suma los tramos con exactitud donde Maine imprime dólares enteros. Con esas dos cosas puestas a su manera, 212 coinciden al centavo y los otros 45 quedan a menos de 10 centavos.',
    ),
    awaitsFinalReturn: true,
  },
  MI: {
    how: [
      oneRate('MI', '4.25%'),
      p(
        'An exemption of $5,900 a person comes off first. The half of self-employment tax that the federal return takes off is added back here.',
        'Primero se resta una exención de $5,900 por persona. La mitad del impuesto sobre el trabajo por cuenta propia que resta la declaración federal se vuelve a sumar aquí.',
      ),
    ],
    dependents: {
      ...oneMoreExemption(5_900),
      counted: shareOfFederal('MI', 30, { from2025: true }),
      leftOut: p("Michigan's home heating credit, for low incomes", 'el crédito de calefacción del hogar de Michigan, para ingresos bajos'),
    },
    tips: COME_OFF,
    payAhead: { over: 500 },
    sources: [
      'Michigan Department of Treasury, notice of the 4.25% income tax rate for 2026',
      'Michigan Department of Treasury, 2026 withholding guide (personal exemption)',
      'Michigan Compiled Laws 206.30',
      'Form MI-1040ES (estimated payments)',
      'Michigan Department of Treasury, 2025 Form MI-1040, and Michigan Compiled Laws 206.272 (earned income tax credit)',
    ],
    checked: allMatch(108),
  },
  MN: {
    how: [
      inSteps('MN', '5.35%', '9.85%'),
      standardDeduction(15_300, 30_600, 23_000, p('It shrinks above $244,400 of income.', 'Se reduce cuando el ingreso pasa de $244,400.')),
      p(
        'A couple who both earn can get the marriage credit, which this estimate works out.',
        'Una pareja donde los dos ganan puede recibir el crédito por matrimonio, que este estimado sí calcula.',
      ),
    ],
    dependents: {
      ...offIncome(
        5_300,
        p(`It shrinks once income passes ${each(244_500, 366_700, 305_600).en}.`, `Se reduce cuando el ingreso pasa de ${each(244_500, 366_700, 305_600).es}.`),
      ),
      counted: {
        names: p('child tax credit and working family credit', 'crédito por hijos y crédito para familias trabajadoras'),
        text: p(
          `${WITH_CHILDREN.en} the Minnesota child tax credit, $1,800 for each child under 17, and its working family credit: 4% of earnings up to $9,690, plus $1,020 to $2,770 for older children. Together they shrink once income passes $32,680 ($38,770 for a couple filing together). ${BOTH_PAID_OUT.en} Minnesota gives the $1,800 for a 17-year-old too. This page counts a 17-year-old as an older child, so for that family the tax here runs high.`,
          `${WITH_CHILDREN.es} el crédito por hijos de Minnesota, $1,800 por cada hijo menor de 17 años, y su crédito para familias trabajadoras: el 4% de lo ganado hasta $9,690, más de $1,020 a $2,770 por hijos mayores. Juntos se reducen cuando el ingreso pasa de $32,680 ($38,770 para una pareja que declara en conjunto). ${BOTH_PAID_OUT.es} Minnesota también da los $1,800 por un hijo de 17 años. Esta página cuenta a un hijo de 17 años como hijo mayor, así que para esa familia el impuesto aquí sale alto.`,
        ),
      },
    },
    tips: TAXED,
    payAhead: { from: 500 },
    sources: [
      'Minnesota Department of Revenue, 2026 Form M1 instructions',
      'Schedule M1MA (marriage credit)',
      'Minnesota Statutes 289A.25 (estimated payments)',
      'Minnesota Department of Revenue, 2026 Schedule M1CWFC (child tax credit and working family credit)',
    ],
    checked: cases(
      218,
      '210 match to the cent. The other 8 are couples, within about $7: this page follows the marriage credit table Minnesota prints, and that calculator works the credit out exactly.',
      '210 coinciden al centavo. Los otros 8 son parejas, a unos $7 de diferencia: esta página sigue la tabla del crédito por matrimonio que imprime Minnesota, y esa calculadora calcula el crédito con exactitud.',
    ),
  },
  MO: {
    how: [
      p(
        'Missouri taxes income in steps that top out at 4.7%, on taxable income over $9,436.',
        'Missouri cobra por tramos que llegan a 4.7%, sobre el ingreso tributable que pasa de $9,436.',
      ),
      p(
        `Three things come off first. One is 20% of your business profit. One is the federal standard deduction: ${each(16_100, 32_200, 24_150).en}, and a head of household takes $1,400 more. One is a share of your federal income tax, which gets smaller as income rises: 35% of it up to $25,000 of income, none above $125,000, and never more than $5,000 ($10,000 for a couple).`,
        `Primero se restan tres cosas. Una es el 20% de la ganancia de tu negocio. Otra es la deducción estándar federal: ${each(16_100, 32_200, 24_150).es}, y un cabeza de familia resta $1,400 más. La otra es una parte de tu impuesto federal sobre los ingresos, que se reduce al subir el ingreso: el 35% hasta $25,000 de ingreso, nada por encima de $125,000, y nunca más de $5,000 ($10,000 para una pareja).`,
      ),
      p(
        'A couple who both earn split their income between them, and each share is taxed by itself.',
        'Una pareja donde los dos ganan reparte su ingreso entre los dos, y cada parte paga impuesto por separado.',
      ),
    ],
    dependents: {
      ...nothingFor(
        'MO',
        p(
          'The share of federal income tax that Missouri takes off income is worked on the tax left after the federal credits for children, so it is smaller for a parent.',
          `La parte del impuesto federal sobre el ingreso que ${name('MO').es} resta del ingreso se calcula sobre el impuesto que queda después de los créditos federales por hijos, así que es menor para madres y padres.`,
        ),
      ),
      counted: shareOfFederal('MO', 20, { paidOut: false, called: p('working family tax credit', 'crédito tributario para familias trabajadoras') }),
    },
    tips: TAXED,
    payAhead: { from: 100 },
    sources: ['Missouri Department of Revenue, 2026 Form MO-1040 booklet and Form MO-A', 'Form MO-1040ES (estimated payments)'],
    checked: cases(
      218,
      "that calculator leaves out Missouri's 20% deduction for business income, which is in the state's 2026 booklet. With that allowed for, along with the whole dollars and whole percentages Missouri prints, 210 match to the cent. The other 8 are cases where that calculator itemizes deductions.",
      'esa calculadora deja fuera la deducción de Missouri del 20% por ingreso de negocio, que está en el folleto de 2026 del estado. Tomando eso en cuenta, junto con los dólares enteros y los porcentajes enteros que imprime Missouri, 210 coinciden al centavo. Los otros 8 son casos donde esa calculadora detalla deducciones.',
    ),
  },
  MS: {
    how: [
      p(
        'Mississippi charges nothing on the first $10,000 of taxable income and 4% on the rest.',
        'Mississippi no cobra nada sobre los primeros $10,000 de ingreso tributable y cobra 4% sobre el resto.',
      ),
      p(
        'A standard deduction comes off first: $2,300 if you file single, $4,600 for a couple filing together, $3,400 for a head of family. Then an exemption: $6,000, $12,000 for a couple, $8,000 for a head of family.',
        'Primero se resta una deducción estándar: $2,300 si declaras como soltero, $4,600 para una pareja que declara en conjunto, $3,400 para un cabeza de familia. Después, una exención: $6,000, $12,000 para una pareja, $8,000 para un cabeza de familia.',
      ),
      p(
        'In a couple who both have income, each gets a first $10,000 at no tax.',
        'En una pareja donde los dos tienen ingresos, cada quien tiene sus primeros $10,000 sin impuesto.',
      ),
    ],
    dependents: offIncome(
      1_500,
      p(
        'A head of family counts the dependent that way of filing calls for.',
        'Un cabeza de familia cuenta al dependiente que esa forma de declarar exige.',
      ),
    ),
    tips: {
      comeOff: false,
      text: p(
        'Mississippi has no deduction for tips: the Department of Revenue counts them as taxable income.',
        'Mississippi no tiene deducción por propinas: el Departamento de Ingresos las cuenta como ingreso tributable.',
      ),
    },
    payAhead: p(
      "Mississippi asks for payments through the year when the year's tax is over $200 and less than 80% of it is taken out of paychecks.",
      'Mississippi pide pagos durante el año cuando el impuesto del año pasa de $200 y de la nómina se descuenta menos del 80%.',
    ),
    sources: [
      'Mississippi Department of Revenue, Pub. 89-700, Withholding Income Tax Tables (Rev. 07/25), tax year 2026 figures',
      '2025 Form 80-100 instructions',
      '2025 Form 80-320 (estimated payments)',
    ],
    checked: allMatch(263),
    awaitsFinalReturn: true,
  },
  MT: {
    how: [
      p(
        'Montana taxes income in two steps: 4.7%, then 5.65% on taxable income over $47,500 ($95,000 for a couple filing together, $71,250 for a head of household).',
        'Montana cobra en dos tramos: 4.7%, y después 5.65% sobre el ingreso tributable que pasa de $47,500 ($95,000 para una pareja que declara en conjunto, $71,250 para un cabeza de familia).',
      ),
      p(
        'It starts from federal taxable income, so the federal standard deduction and half of your self-employment tax come off. The federal deduction for business income does not.',
        'Parte del ingreso tributable federal, así que se restan la deducción estándar federal y la mitad de tu impuesto sobre el trabajo por cuenta propia. La deducción federal por ingreso de negocio no.',
      ),
    ],
    dependents: { ...nothingFor('MT'), counted: shareOfFederal('MT', 20, { tax: false }) },
    tips: COME_OFF,
    payAhead: { from: 500 },
    sources: ['Montana Department of Revenue, Publication 1 for 2026', '2025 Form 2 instructions'],
    checked: allMatch(254),
    awaitsFinalReturn: true,
  },
  NC: {
    how: [oneRate('NC', '3.99%'), standardDeduction(12_750, 25_500, 19_125)],
    dependents: {
      lowersTax: true,
      text: p(
        `For each child under 17, an amount comes off income that steps down as income rises, from $3,000 to $500. There is none once income passes ${each(70_000, 140_000, 105_000).en}, and none for an older child.`,
        `Por cada hijo menor de 17 años se resta del ingreso una cantidad que baja conforme sube el ingreso, de $3,000 a $500. No hay ninguna cuando el ingreso pasa de ${each(70_000, 140_000, 105_000).es}, ni por un hijo mayor.`,
      ),
    },
    tips: TAXED,
    payAhead: { from: 1_000 },
    sources: ['North Carolina General Statutes 105-153.7 (rate) and 105-153.5 (standard deduction)', 'Form NC-40 (estimated payments)'],
    checked: allMatch(54),
  },
  ND: {
    how: [
      p(
        'North Dakota charges nothing on the first $49,575 of taxable income ($82,800 for a couple filing together, $66,400 for a head of household), then 1.95%, and 2.5% at the top.',
        'Dakota del Norte no cobra nada sobre los primeros $49,575 de ingreso tributable ($82,800 para una pareja que declara en conjunto, $66,400 para un cabeza de familia), después cobra 1.95%, y 2.5% en el tramo más alto.',
      ),
      FROM_FEDERAL_TAXABLE_INCOME,
      p('Many barbers owe North Dakota nothing.', 'Muchos barberos no le deben nada a Dakota del Norte.'),
    ],
    dependents: nothingFor('ND'),
    tips: { comeOff: true, text: p('The federal deduction for tips carries through too.', 'La deducción federal por propinas también se mantiene.') },
    payAhead: {
      from: 1_000,
      more: p(
        "Only if last year's North Dakota tax was $1,000 or more too.",
        'Solo si tu impuesto de Dakota del Norte del año pasado también fue de $1,000 o más.',
      ),
    },
    sources: ['North Dakota Office of State Tax Commissioner, 2026 Form ND-1ES'],
    checked: cases(
      254,
      "230 match to the cent. Of the rest, 17 combine tips with wages, where that calculator's federal taxable income comes out lower, and 7 are couples who both earn, where it gives the marriage penalty credit, which is left out here.",
      '230 coinciden al centavo. Del resto, 17 combinan propinas con salario, donde el ingreso tributable federal de esa calculadora sale más bajo, y 7 son parejas donde los dos ganan, donde aplica el crédito por penalización matrimonial, que aquí queda fuera.',
    ),
    awaitsFinalReturn: true,
  },
  NE: {
    how: [
      inSteps('NE', '2.46%', '4.55%'),
      standardDeduction(8_850, 17_700, 12_950, p('Then a credit of $176 a person comes off the tax.', 'Después, un crédito de $176 por persona se resta del impuesto.')),
    ],
    dependents: { ...creditEach(176), counted: shareOfFederal('NE', 10, { tax: false }) },
    tips: TAXED,
    payAhead: { from: 500 },
    sources: ['Nebraska Department of Revenue, 2026 Form 1040N booklet and Tax Calculation Schedule', '2026 Form 1040N-ES (estimated payments)'],
    checked: cases(
      242,
      "240 match to the cent. The other 2 are cases where a limit tied to the federal tax applies and that calculator's federal figure differs.",
      '240 coinciden al centavo. Los otros 2 son casos donde aplica un límite ligado al impuesto federal y la cifra federal de esa calculadora es distinta.',
    ),
  },
  NJ: {
    how: [
      inSteps('NJ', '1.4%', '10.75%'),
      p(
        'It taxes your whole business profit: half of self-employment tax and the federal deductions do not come off. An exemption of $1,000 a person does.',
        'Cobra sobre toda la ganancia de tu negocio: la mitad del impuesto sobre el trabajo por cuenta propia y las deducciones federales no se restan. Una exención de $1,000 por persona sí.',
      ),
      p(
        'No tax is owed at $10,000 of income or less ($20,000 for a couple filing together or a head of household).',
        'No se debe impuesto con $10,000 de ingreso o menos ($20,000 para una pareja que declara en conjunto o un cabeza de familia).',
      ),
    ],
    dependents: {
      ...offIncome(1_500),
      counted: {
        names: p('earned income tax credit and child tax credit', 'crédito por ingreso del trabajo y crédito por hijos'),
        text: p(
          `${WITH_CHILDREN.en} the New Jersey earned income tax credit, 40% of the federal one, and its child tax credit for each child under 6: $1,250 at taxable incomes up to $30,000, stepping down to $250, and none past $80,000. ${BOTH_PAID_OUT.en}`,
          `${WITH_CHILDREN.es} el crédito por ingreso del trabajo de Nueva Jersey, el 40% del federal, y su crédito por hijos por cada hijo menor de 6 años: $1,250 con ingreso tributable de hasta $30,000, que baja por escalones hasta $250, y ninguno después de $80,000. ${BOTH_PAID_OUT.es}`,
        ),
      },
    },
    tips: TAXED,
    payAhead: { over: 400 },
    sources: ['New Jersey Division of Taxation, 2026 NJ-1040 instructions', '2026 Form NJ-1040-ES (rate tables and estimated payments)'],
    checked: allMatch(218),
  },
  NM: {
    how: [
      inSteps('NM', '1.5%', '5.9%'),
      p(
        `The federal standard deduction comes off first: ${each(16_100, 32_200, 24_150).en}. At lower incomes an exemption of up to $2,500 a person comes off too.`,
        `Primero se resta la deducción estándar federal: ${each(16_100, 32_200, 24_150).es}. Con ingresos bajos también se resta una exención de hasta $2,500 por persona.`,
      ),
    ],
    dependents: {
      lowersTax: true,
      text: p(
        'A couple or a head of household takes $4,000 off income for each dependent after the first. At lower incomes each dependent also brings the same exemption as the filer, up to $2,500.',
        'Una pareja o un cabeza de familia resta $4,000 del ingreso por cada dependiente después del primero. Con ingresos bajos, cada dependiente también da la misma exención que el contribuyente, de hasta $2,500.',
      ),
      counted: shareOfFederal('NM', 25, { from2025: true, called: p('working families tax credit', 'crédito tributario para familias trabajadoras') }),
      leftOut: p(
        'the New Mexico child income tax credit and low income rebate',
        'el crédito por hijos y el reembolso por ingresos bajos de Nuevo México',
      ),
    },
    tips: {
      comeOff: false,
      text: p(
        'New Mexico does not follow the federal deduction for tips, so tips are taxed like the rest of what you keep.',
        'Nuevo México no sigue la deducción federal por propinas, así que las propinas pagan impuesto como el resto de lo que te queda.',
      ),
    },
    payAhead: { from: 1_000 },
    sources: [
      'New Mexico Laws 2024, House Bill 252 (rates)',
      'New Mexico Taxation and Revenue Department, 2025 Form PIT-1 instructions',
      'Form PIT-ES instructions (estimated payments)',
      'New Mexico Taxation and Revenue Department, August 2026 notice, and New Mexico Statutes 7-2-18.15 (working families tax credit)',
    ],
    checked: allMatch(254),
    awaitsFinalReturn: true,
  },
  NY: {
    how: [
      inSteps('NY', '3.9%', '10.9%'),
      standardDeduction(
        8_000,
        16_050,
        11_200,
        p(
          'Above $107,650 of income, the benefit of the lower steps is taken back bit by bit.',
          'Cuando el ingreso pasa de $107,650, el beneficio de los tramos más bajos se retira poco a poco.',
        ),
      ),
    ],
    dependents: {
      ...offIncome(1_000),
      counted: {
        names: p('household credit, earned income credit and Empire State child credit', 'crédito por hogar, crédito por ingreso del trabajo y crédito por hijos Empire State'),
        text: p(
          `${ALSO_COUNTS.en} New York's household credit, a small amount off the tax at low incomes. With children it counts the New York earned income credit, 30% of the federal one less the household credit, and the Empire State child credit: $1,000 for each child under 4 and $500 for each child from 4 to 16, smaller once income passes $75,000 ($110,000 for a couple filing together). Those two are paid out even when they are more than the tax.`,
          `${ALSO_COUNTS.es} el crédito por hogar de Nueva York, una cantidad pequeña que baja el impuesto con ingresos bajos. Con hijos cuenta el crédito por ingreso del trabajo de Nueva York, el 30% del federal menos el crédito por hogar, y el crédito por hijos Empire State: $1,000 por cada hijo menor de 4 años y $500 por cada hijo de 4 a 16 años, menor cuando el ingreso pasa de $75,000 ($110,000 para una pareja que declara en conjunto). Esos dos se pagan aunque superen el impuesto.`,
        ),
      },
    },
    tips: {
      comeOff: true,
      text: p(
        'New York takes off the tips the federal return deducted, up to $25,000.',
        'Nueva York resta las propinas que dedujo la declaración federal, hasta $25,000.',
      ),
    },
    payAhead: { from: 300 },
    sources: [
      'New York State Department of Taxation and Finance, 2026 instructions for Form IT-201',
      'Form IT-225 (subtraction S-145, tips)',
      'Form IT-2105-I (estimated payments)',
      '2026 Form IT-215 and the instructions for Form IT-213 (credits)',
    ],
    checked: cases(
      168,
      "New York prints whole dollars in its rate schedule, so the cases without tips land within $1.25. That calculator does not have New York's 2026 subtraction for tips yet. With tips set aside, the cases with tips are within $1.25 too.",
      'Nueva York imprime dólares enteros en su tabla de tasas, así que los casos sin propinas quedan a menos de $1.25. Esa calculadora todavía no tiene la resta de Nueva York por propinas de 2026. Dejando las propinas aparte, los casos con propinas también quedan a menos de $1.25.',
    ),
  },
  OH: {
    how: [
      p(
        'Ohio does not tax the first $250,000 of business income, so most self-employed barbers owe Ohio nothing on what they keep from cutting hair.',
        'Ohio no cobra impuesto sobre los primeros $250,000 de ingreso de negocio, así que la mayoría de los barberos por cuenta propia no le deben nada a Ohio por lo que les queda de cortar pelo.',
      ),
      p(
        'Business income above that is taxed at 3%. Other income, such as wages, pays nothing up to $26,050 and 2.75% above it, after an exemption of $1,900 to $2,400 a person that goes by income.',
        'El ingreso de negocio por encima de eso paga 3%. Otros ingresos, como el salario, no pagan nada hasta $26,050 y pagan 2.75% por encima, después de una exención de $1,900 a $2,400 por persona según el ingreso.',
      ),
    ],
    dependents: {
      lowersTax: true,
      text: p(
        'Each dependent brings one more exemption, the same amount the filer has at that income.',
        'Cada dependiente suma otra exención, de la misma cantidad que tiene el contribuyente con ese ingreso.',
      ),
      counted: {
        names: earnedIncomeCreditName(false),
        text: p(
          `${WITH_CHILDREN.en} the Ohio earned income credit: 30% of the federal one, ${OFF_TAX.en}.`,
          `${WITH_CHILDREN.es} el crédito por ingreso del trabajo de Ohio: el 30% del federal, ${OFF_TAX.es}.`,
        ),
      },
    },
    tips: {
      comeOff: false,
      text: p(
        'Tips are part of business income, so they fall under the same $250,000.',
        'Las propinas son parte del ingreso de negocio, así que entran en los mismos $250,000.',
      ),
    },
    payAhead: { over: 500 },
    sources: ['Ohio Department of Taxation, draft 2026 IT 1040 booklet', 'Ohio Schedule of Business Income', 'Form IT 1040 ES (estimated payments)'],
    checked: allMatch(108),
    awaitsFinalReturn: true,
  },
  OK: {
    how: [
      p(
        'Oklahoma taxes income in steps: nothing on the first $3,750 of taxable income ($7,500 for a couple filing together or a head of household), then 2.5%, 3.5% and 4.5%.',
        'Oklahoma cobra por tramos: nada sobre los primeros $3,750 de ingreso tributable ($7,500 para una pareja que declara en conjunto o un cabeza de familia), y después 2.5%, 3.5% y 4.5%.',
      ),
      standardDeduction(6_350, 12_700, 9_350, exemptionEach(1_000)),
    ],
    dependents: {
      ...oneMoreExemption(1_000),
      counted: {
        names: p('child tax credit and earned income credit', 'crédito por hijos y crédito por ingreso del trabajo'),
        text: p(
          `${WITH_CHILDREN.en} the Oklahoma child tax credit, 5% of the federal one at incomes up to $100,000, ${OFF_TAX.en}, and its earned income credit, 5% of the federal one as it stood for 2020, ${PAID_OUT.en}.`,
          `${WITH_CHILDREN.es} el crédito por hijos de Oklahoma, el 5% del federal con ingresos de hasta $100,000, ${OFF_TAX.es}, y su crédito por ingreso del trabajo, el 5% del federal tal como era para 2020, ${PAID_OUT.es}.`,
        ),
      },
      leftOut: p("Oklahoma's sales tax relief credit, for low incomes", 'el crédito de alivio del impuesto a las ventas de Oklahoma, para ingresos bajos'),
    },
    tips: TAXED,
    payAhead: p(
      "Oklahoma asks for payments through the year when you expect to owe $500 or more and the year's tax is $1,000 or more.",
      'Oklahoma pide pagos durante el año cuando esperas deber $500 o más y el impuesto del año es de $1,000 o más.',
    ),
    sources: [
      'Oklahoma Tax Commission, 2026 Form 511 packet',
      'Oklahoma House Bill 2764 of 2025 (rates)',
      'Form OW-8-ES (estimated payments)',
      '2026 Form 511-EIC, and IRS Revenue Procedure 2019-44 (earned income credit as it stood for 2020)',
    ],
    checked: cases(
      218,
      '210 match to the cent. The other 8 are cases where that calculator itemizes deductions, which this estimate does not.',
      '210 coinciden al centavo. Los otros 8 son casos donde esa calculadora detalla deducciones, cosa que este estimado no hace.',
    ),
  },
  PA: {
    how: [
      oneRate('PA', '3.07%'),
      p(
        'Nothing comes off first. There is no standard deduction and no exemption, and half of self-employment tax does not come off either: the rate applies to your whole business profit.',
        'Antes no se resta nada. No hay deducción estándar ni exención, y la mitad del impuesto sobre el trabajo por cuenta propia tampoco se resta: la tasa se aplica a toda la ganancia de tu negocio.',
      ),
    ],
    dependents: {
      ...nothingFor('PA'),
      counted: {
        names: p('tax forgiveness and Working Pennsylvanians Tax Credit', 'perdón de impuestos y crédito tributario para trabajadores de Pensilvania'),
        from2025: true,
        text: p(
          `${ALSO_COUNTS.en} Pennsylvania's tax forgiveness, which takes off all or part of the tax at low incomes and reaches higher incomes with each dependent. With children it counts the Working Pennsylvanians Tax Credit too: 10% of the federal earned income credit, ${PAID_OUT.en}.`,
          `${ALSO_COUNTS.es} el perdón de impuestos de Pensilvania, que quita todo o parte del impuesto con ingresos bajos y alcanza ingresos más altos con cada dependiente. Con hijos también cuenta el crédito tributario para trabajadores de Pensilvania: el 10% del crédito federal por ingreso del trabajo, ${PAID_OUT.es}.`,
        ),
      },
    },
    tips: TAXED,
    payAhead: { from: 430 },
    sources: [
      'Pennsylvania Department of Revenue, REV-413 (I) for 2026',
      'Pennsylvania Department of Revenue, REV-414 (I) (estimated payments)',
      'Pennsylvania Department of Revenue, Personal Income Tax Guide, Tax Forgiveness, and its Working Pennsylvanians Tax Credit page',
    ],
    checked: allMatch(108),
  },
  RI: {
    how: [
      p('Rhode Island taxes income in three steps: 3.75%, 4.75% and 5.99%.', 'Rhode Island cobra en tres tramos: 3.75%, 4.75% y 5.99%.'),
      standardDeduction(11_200, 22_400, 16_800, exemptionEach(5_250)),
      p('Both shrink above $261,000 of income.', 'Las dos se reducen cuando el ingreso pasa de $261,000.'),
    ],
    dependents: {
      ...oneMoreExemption(5_250, p("It shrinks at high incomes the same way as the filer's.", 'Se reduce con ingresos altos igual que la del contribuyente.')),
      counted: shareOfFederal('RI', 16, { tax: false }),
    },
    tips: {
      comeOff: false,
      text: p(
        'Rhode Island has cut itself loose from the federal deduction for tips, so tips are taxed like the rest of what you keep.',
        'Rhode Island se separó de la deducción federal por propinas, así que las propinas pagan impuesto como el resto de lo que te queda.',
      ),
    },
    payAhead: { from: 250 },
    sources: [
      'Rhode Island Division of Taxation, 2026 Form RI-1040ES',
      'Rhode Island Regulation 280-RICR-20-55-17 (tips)',
      '2025 Form RI-2210',
      'Rhode Island Division of Taxation, draft 2026 Form RI-1040 instructions (Schedule EIC)',
    ],
    checked: allMatch(263),
    awaitsFinalReturn: true,
  },
  SC: {
    how: [
      p(
        'South Carolina taxes income in two steps: 1.99% on taxable income under $30,000, then 5.21%.',
        'Carolina del Sur cobra en dos tramos: 1.99% sobre el ingreso tributable menor de $30,000, y después 5.21%.',
      ),
      p(
        `A deduction comes off first: ${each(15_000, 30_000, 22_500).en}. It shrinks as income rises above $40,000 ($80,000 for a couple, $60,000 for a head of household).`,
        `Primero se resta una deducción: ${each(15_000, 30_000, 22_500).es}. Se reduce cuando el ingreso pasa de $40,000 ($80,000 para una pareja, $60,000 para un cabeza de familia).`,
      ),
      p(
        'A couple who both earn get the two wage earner credit, which this estimate works out.',
        'Una pareja donde los dos ganan recibe el crédito por dos salarios, que este estimado sí calcula.',
      ),
      p(
        'A business owner may choose a flat 3% on business income in place of these rates. This page uses the ordinary rates.',
        'El dueño de un negocio puede elegir una tasa fija de 3% sobre el ingreso de negocio en lugar de estas tasas. Esta página usa las tasas normales.',
      ),
    ],
    dependents: {
      ...offIncome(
        5_040,
        p('The same amount comes off again for a child under 6.', 'La misma cantidad se resta otra vez por un hijo menor de 6 años.'),
      ),
      counted: {
        names: earnedIncomeCreditName(false),
        text: p(
          `${WITH_CHILDREN.en} the South Carolina earned income credit: 125% of the federal one, up to $200, ${OFF_TAX.en}.`,
          `${WITH_CHILDREN.es} el crédito por ingreso del trabajo de Carolina del Sur: el 125% del federal, hasta $200, ${OFF_TAX.es}.`,
        ),
      },
    },
    tips: TAXED,
    payAhead: { from: 100 },
    sources: [
      'South Carolina Department of Revenue, Information Letter 26-20 (Act 110 of 2026)',
      'South Carolina Code 12-6-3330 (two wage earner credit)',
      'Form SC1040ES (estimated payments)',
      'South Carolina Department of Revenue, 2026 SC1040 instructions (dependents under 6, earned income credit)',
    ],
    checked: allMatch(218),
    awaitsFinalReturn: true,
  },
  VA: {
    how: [
      p(
        'Virginia taxes income in steps, from 2% up to 5.75% on taxable income over $17,000.',
        'Virginia cobra por tramos, del 2% al 5.75% sobre el ingreso tributable que pasa de $17,000.',
      ),
      p(
        'A standard deduction comes off first: $8,750, or $17,500 for a couple filing together. Then an exemption of $930 a person.',
        'Primero se resta una deducción estándar: $8,750, o $17,500 para una pareja que declara en conjunto. Después, una exención de $930 por persona.',
      ),
      p(
        'No tax is owed under $11,950 of income ($23,900 for a couple filing together).',
        'No se debe impuesto con menos de $11,950 de ingreso ($23,900 para una pareja que declara en conjunto).',
      ),
      p(
        'A couple who both earn get the Spouse Tax Adjustment, up to $259, which this estimate works out.',
        'Una pareja donde los dos ganan recibe el Ajuste de Impuesto del Cónyuge (Spouse Tax Adjustment), de hasta $259, que este estimado sí calcula.',
      ),
    ],
    dependents: {
      ...oneMoreExemption(930),
      counted: {
        names: p('earned income credit or credit for low-income individuals', 'crédito por ingreso del trabajo o crédito para personas de bajos ingresos'),
        text: p(
          `${ALSO_COUNTS.en} the better of two Virginia credits: with children, 20% of the federal earned income credit, ${PAID_OUT.en}, or at low incomes $300 a person against the tax.`,
          `${ALSO_COUNTS.es} el mejor de dos créditos de Virginia: con hijos, el 20% del crédito federal por ingreso del trabajo, ${PAID_OUT.es}, o con ingresos bajos $300 por persona contra el impuesto.`,
        ),
      },
    },
    tips: TAXED,
    payAhead: { over: 1_000, more: p('The first one is due May 1, not April 15.', 'El primero vence el 1 de mayo, no el 15 de abril.') },
    sources: ['Virginia Department of Taxation, 2026 Form 760 instructions', 'Form 760ES (estimated payments)'],
    checked: cases(
      218,
      "184 match to the cent. Of the rest, 22 differ by $1.50, because Virginia's worksheet prints a top spouse adjustment of $259 where its rate schedule works out to $257.50. The other 12 are cases above $300,000 where that calculator itemizes deductions.",
      '184 coinciden al centavo. Del resto, 22 difieren por $1.50, porque la hoja de trabajo de Virginia imprime un ajuste máximo del cónyuge de $259 donde su tabla de tasas da $257.50. Los otros 12 son casos por encima de $300,000 donde esa calculadora detalla deducciones.',
    ),
  },
  VT: {
    how: [
      inSteps('VT', '3.35%', '8.75%'),
      standardDeduction(7_850, 15_700, 11_800, exemptionEach(5_400)),
      p(
        "The figure here includes Vermont's Child Care Contribution, 0.11% of self-employment earnings.",
        'La cifra aquí incluye la Contribución para el Cuidado Infantil de Vermont (Child Care Contribution), 0.11% de las ganancias del trabajo por cuenta propia.',
      ),
    ],
    dependents: {
      ...oneMoreExemption(5_400),
      counted: {
        names: p('earned income tax credit and child tax credit', 'crédito por ingreso del trabajo y crédito por hijos'),
        from2025: true,
        text: p(
          `${WITH_CHILDREN.en} the Vermont earned income tax credit, 38% of the federal one, and its child tax credit: $1,000 for each child of 6 or under, smaller once income passes $125,000. ${BOTH_PAID_OUT.en}`,
          `${WITH_CHILDREN.es} el crédito por ingreso del trabajo de Vermont, el 38% del federal, y su crédito por hijos: $1,000 por cada hijo de 6 años o menos, menor cuando el ingreso pasa de $125,000. ${BOTH_PAID_OUT.es}`,
        ),
      },
    },
    tips: TAXED,
    payAhead: { from: 500 },
    sources: [
      'Vermont Department of Taxes, 2026 Form IN-114 instructions (preliminary 2026 rates)',
      'Vermont Department of Taxes, October 2026 presentation (standard deduction and exemption)',
      '2025 Form IN-111 instructions (Child Care Contribution)',
      'Vermont Statutes, Title 32, sections 5828b and 5830f (credits)',
    ],
    checked: cases(
      263,
      'all are within 45 cents. Vermont prints whole dollars in its rate schedule, which this page follows, and that calculator adds the steps up exactly. The 2026 rates are the preliminary ones Vermont has printed.',
      'todos quedan a menos de 45 centavos. Vermont imprime dólares enteros en su tabla de tasas, que es la que sigue esta página, y esa calculadora suma los tramos con exactitud. Las tasas de 2026 son las preliminares que publicó Vermont.',
    ),
    awaitsFinalReturn: true,
  },
  WI: {
    how: [
      inSteps('WI', '3.5%', '7.65%'),
      p(
        'A standard deduction comes off first: up to $13,960 if you file single, $25,840 for a couple filing together, $18,030 for a head of household. It shrinks as income rises and runs out at higher incomes. Then an exemption of $700 a person.',
        'Primero se resta una deducción estándar: hasta $13,960 si declaras como soltero, $25,840 para una pareja que declara en conjunto, $18,030 para un cabeza de familia. Se reduce al subir el ingreso y se acaba con ingresos altos. Después, una exención de $700 por persona.',
      ),
      p(
        'A couple who both earn get the married couple credit, 3% of the smaller earnings up to $16,000.',
        'Una pareja donde los dos ganan recibe el crédito para parejas casadas, 3% de la ganancia menor hasta $16,000.',
      ),
    ],
    dependents: {
      ...oneMoreExemption(700),
      counted: {
        names: earnedIncomeCreditName(false),
        text: p(
          `${WITH_CHILDREN.en} the Wisconsin earned income credit: 4% of the federal one with one child, 11% with two and 34% with three or more, ${PAID_OUT.en}.`,
          `${WITH_CHILDREN.es} el crédito por ingreso del trabajo de Wisconsin: el 4% del federal con un hijo, el 11% con dos y el 34% con tres o más, ${PAID_OUT.es}.`,
        ),
      },
    },
    tips: TAXED,
    payAhead: { from: 500 },
    sources: [
      'Wisconsin Department of Revenue, 2026 Form 1 instructions (Standard Deduction Table and Schedule 2)',
      'Form 1-ES (rate schedules and estimated payments)',
    ],
    checked: cases(
      218,
      '214 match to the cent. The other 4 are couples, where this page follows Schedule 2 as printed, which does not take half of self-employment tax off earned income.',
      '214 coinciden al centavo. Los otros 4 son parejas, donde esta página sigue el Anexo 2 tal como está impreso, que no resta de la ganancia la mitad del impuesto sobre el trabajo por cuenta propia.',
    ),
  },
  WV: {
    how: [
      p(
        'West Virginia taxes income in steps, from 2.11% up to 4.58% on income over $60,000.',
        'Virginia Occidental cobra por tramos, del 2.11% al 4.58% sobre el ingreso que pasa de $60,000.',
      ),
      p('There is no standard deduction. An exemption of $2,000 a person comes off.', 'No hay deducción estándar. Se resta una exención de $2,000 por persona.'),
      p('With income of $10,000 or less, what you earn is not taxed.', 'Con un ingreso de $10,000 o menos, lo que ganas no paga impuesto.'),
    ],
    dependents: {
      ...oneMoreExemption(2_000),
      leftOut: p(
        'the West Virginia family tax credit, which takes off all or part of the tax at low incomes',
        'el crédito fiscal familiar de Virginia Occidental, que quita todo o parte del impuesto con ingresos bajos',
      ),
    },
    tips: TAXED,
    payAhead: { from: 600 },
    sources: [
      'West Virginia Tax Division, 2026 rate cut page and W. Va. Code 11-21-4j',
      '2025 Form IT-140 booklet',
      'Form IT-140ES instructions (estimated payments)',
    ],
    checked: cases(
      263,
      '246 match to the cent. The other 17 are low earners, where that calculator gives the family tax credit, which is left out here.',
      '246 coinciden al centavo. Los otros 17 son personas con ingresos bajos, donde esa calculadora aplica el crédito fiscal familiar, que aquí queda fuera.',
    ),
    awaitsFinalReturn: true,
  },
}

// A business tax three of the states without an income tax do charge. It is
// named on the page and left out of the figure.
const OTHER_TAX: Partial<Record<StateCode, Text>> = {
  NH: p(
    'New Hampshire does charge a business profits tax once a business takes in enough to have to file. It is not in this estimate.',
    'Nuevo Hampshire sí cobra un impuesto sobre las ganancias de negocios (business profits tax) cuando un negocio cobra lo suficiente para tener que declarar. No entra en este estimado.',
  ),
  TN: p(
    'Tennessee does charge a business tax, from $100,000 of sales in a county or city. It is not in this estimate.',
    'Tennessee sí cobra un impuesto de negocios (business tax), a partir de $100,000 de ventas en un condado o ciudad. No entra en este estimado.',
  ),
  WA: p(
    'Washington does charge a business and occupation tax on what a business takes in. It is not in this estimate.',
    'Washington sí cobra un impuesto de negocios y ocupación (business and occupation tax) sobre lo que cobra un negocio. No entra en este estimado.',
  ),
}

const NO_INCOME_TAX = (code: StateCode): Text =>
  p(
    `${name(code).en} has no income tax on what a barber earns, so the estimate here is the federal part only: self-employment tax and federal income tax.`,
    `${name(code).es} no cobra impuesto sobre lo que gana un barbero, así que el estimado aquí es solo la parte federal: el impuesto sobre el trabajo por cuenta propia y el impuesto federal sobre los ingresos.`,
  )

const NO_STATE_PAYMENTS = p(
  'There are no state income tax payments to make through the year.',
  'No hay pagos de impuesto estatal sobre los ingresos que hacer durante el año.',
)

const FEDERAL_ONLY_CHECK = p(
  'The federal part is checked against an independent calculator and the IRS worksheets.',
  'La parte federal se comparó con una calculadora independiente y con las hojas de trabajo del IRS.',
)

const READ_AGAIN = p(
  " The state's final 2026 return is not out yet, so this page is read again when it is.",
  ' La declaración final de 2026 del estado todavía no sale, así que esta página se vuelve a revisar cuando salga.',
)

function tipsText(code: StateCode, tips: Facts['tips']): Text {
  if (tips.text) return tips.text
  return tips.comeOff
    ? p(`The federal deduction for tips comes off ${name(code).en} income too.`, `La deducción federal por propinas también se resta del ingreso de ${name(code).es}.`)
    : p(
        `${name(code).en} has no deduction for tips: they are taxed like the rest of what you keep.`,
        `${name(code).es} no tiene deducción por propinas: pagan impuesto como el resto de lo que te queda.`,
      )
}

function payAheadText(code: StateCode, line: Facts['payAhead']): Text {
  if ('en' in line) return line
  const owing =
    'over' in line
      ? p(`more than ${usd(line.over)}`, `más de ${usd(line.over)}`)
      : p(`${usd(line.from)} or more`, `${usd(line.from)} o más`)
  return p(
    `${name(code).en} asks for payments through the year when you expect to owe ${owing.en}.${line.more ? ' ' + line.more.en : ''}`,
    `${name(code).es} pide pagos durante el año cuando esperas deber ${owing.es}.${line.more ? ' ' + line.more.es : ''}`,
  )
}

const LEFT_OUT = p('Left out of this estimate: ', 'Fuera de este estimado: ')

// What is counted on top where the state's 2026 form for it is not out.
const FROM_2025 = p(
  " This part follows the state's law and its 2025 forms, and is read again when the 2026 forms are out.",
  ' Esta parte sigue la ley del estado y sus formularios de 2025, y se vuelve a revisar cuando salgan los de 2026.',
)

// What the cases in `checked` are, and the checks on what a family changes:
// 2,065 family cases across the 35 states, and 384 more with young children
// in the 8 states that ask about them.
const FAMILIES_CHECK = p(
  ' Those cases are filers without children, compared before any credit that is paid out. What a family changes was checked the same way on 59 family cases, credits included: any difference is one named on this page, or a credit this page names as left out.',
  ' Esos casos son contribuyentes sin hijos, comparados antes de cualquier crédito que se paga. Lo que cambia una familia se comparó de la misma manera en 59 casos de familias, con los créditos incluidos: cualquier diferencia es una de las nombradas en esta página, o un crédito que esta página nombra como fuera del estimado.',
)
const YOUNG_CHECK = p(' So was what a young child changes, on 48 more.', ' También lo que cambia un hijo pequeño, en 48 casos más.')

// `creditsCounted` names what the estimate counts on top of the state's
// return, and `creditsLeftOut` what it leaves out, where the state has any,
// for the calculator's own lines.
export type StateFacts = { how: string[]; sources: string[]; checked: string; creditsCounted?: string; creditsLeftOut?: string }

// The facts for one state's page, in one language.
export function stateFacts(code: StateCode, lang: TaxLang): StateFacts {
  const facts = FACTS[code]
  if (!facts) {
    const other = OTHER_TAX[code]
    return {
      how: [NO_INCOME_TAX(code), ...(other ? [other] : []), NO_STATE_PAYMENTS].map((text) => text[lang]),
      sources: [],
      checked: FEDERAL_ONLY_CHECK[lang],
    }
  }
  const { text, counted, leftOut } = facts.dependents
  const forDependents =
    text[lang] +
    (counted ? ` ${counted.text[lang]}${counted.from2025 ? FROM_2025[lang] : ''}` : '') +
    (leftOut ? ` ${LEFT_OUT[lang]}${leftOut[lang]}.` : '')
  return {
    how: [...facts.how.map((paragraph) => paragraph[lang]), forDependents, tipsText(code, facts.tips)[lang], payAheadText(code, facts.payAhead)[lang]],
    sources: facts.sources,
    checked:
      facts.checked[lang] +
      FAMILIES_CHECK[lang] +
      (youngChildUnder(code) === undefined ? '' : YOUNG_CHECK[lang]) +
      (facts.awaitsFinalReturn ? READ_AGAIN[lang] : ''),
    creditsCounted: counted?.names[lang],
    creditsLeftOut: leftOut?.[lang],
  }
}
