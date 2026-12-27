import { describe, expect, test } from 'vitest'
import { estimateTaxes } from './estimate'
import { STARTING_ANSWERS, calculatorView, typed, type Answers } from './calculatorView'

// What the calculator page shows for what a barber typed. The tax itself is
// tested with the engine; this is the step from the form to the engine and
// from its answer to the lines on the page.

const answers = (changes: Partial<Answers> = {}): Answers => ({ ...STARTING_ANSWERS, ...changes })
const cents = (n: number) => Math.round(n * 100) / 100

describe('what a barber types', () => {
  test('is read as dollars, with or without commas and a dollar sign', () => {
    expect(typed('60,000')).toBe(60_000)
    expect(typed('$1,234.50')).toBe(1_234.5)
    expect(typed(' 42 ')).toBe(42)
  })

  test('counts as nothing when it is empty or not a number', () => {
    expect(typed('')).toBe(0)
    expect(typed('abc')).toBe(0)
    expect(typed('.')).toBe(0)
  })
})

describe('the page as it opens', () => {
  test('starts from $60,000 kept by a single filer with no other income', () => {
    expect(STARTING_ANSWERS).toEqual({
      filingStatus: 'single',
      profit: '60,000',
      tips: '0',
      hasJob: false,
      wages: '0',
      spouseWages: '0',
      federalWithheld: '0',
      stateWithheld: '0',
      children: 0,
      olderChildren: 0,
      youngChildren: 0,
    })
  })

  test('shows the three taxes and their total', () => {
    const view = calculatorView('MA', STARTING_ANSWERS)

    expect(view.selfEmploymentTax).toBeCloseTo(8_477.73, 2)
    expect(view.federalIncomeTax).toBeCloseTo(3_559.47, 2)
    expect(view.stateIncomeTax).toBeCloseTo(2_680, 2)
    expect(view.totalTax).toBeCloseTo(14_717.2, 2)
    expect(view.additionalMedicareTax).toBe(0)
    expect(view.incomeTaxState).toBe(true)
    expect(view.withheld).toBe(0)
    expect(view.tipsDeduction).toBe(0)
  })

  test('says what share of each dollar to put away, rounded up to a whole percent', () => {
    const view = calculatorView('MA', STARTING_ANSWERS)

    expect(view.putAway).toEqual({ percent: 25, tax: expect.closeTo(14_717.2, 2), byWhatIsLeft: false })
    expect(calculatorView('TX', STARTING_ANSWERS).putAway?.percent).toBe(21)
  })
})

describe('a state with no income tax on earnings', () => {
  test('shows nothing for the state', () => {
    const view = calculatorView('TX', STARTING_ANSWERS)

    expect(view.incomeTaxState).toBe(false)
    expect(view.stateIncomeTax).toBe(0)
    expect(view.totalTax).toBeCloseTo(12_037.2, 2)
  })

  test('ignores state tax taken out of a paycheck, which the page does not ask for there', () => {
    const view = calculatorView('TX', answers({ hasJob: true, wages: '30,000', federalWithheld: '2,000', stateWithheld: '900' }))

    expect(view.withheld).toBe(2_000)
    expect(view.leftToPay.state).toBe(0)
  })

  test('names a business tax the state does charge', () => {
    expect(calculatorView('WA', STARTING_ANSWERS).notInThisEstimate).toEqual(['wa-business-and-occupation-tax'])
    expect(calculatorView('TX', STARTING_ANSWERS).notInThisEstimate).toEqual([])
  })
})

describe('tips', () => {
  test('come off the income the federal income tax is worked on', () => {
    expect(calculatorView('TX', answers({ tips: '10,000' })).tipsDeduction).toBeCloseTo(10_000, 2)
  })

  test('are held to what the barber kept, and the page says so', () => {
    const view = calculatorView('TX', answers({ profit: '10,000', tips: '15,000' }))
    const held = estimateTaxes({ year: 2026, state: 'TX', filingStatus: 'single', netProfit: 10_000, reportedTips: 10_000 })

    expect(view.tipsHeldToProfit).toBe(true)
    expect(view.totalTax).toBeCloseTo(held.totalTax, 2)
    expect(calculatorView('TX', answers({ profit: '10,000', tips: '10,000' })).tipsHeldToProfit).toBe(false)
  })
})

describe('a paycheck at home', () => {
  const withJob = answers({ filingStatus: 'joint', hasJob: true, spouseWages: '40,000', federalWithheld: '3,000', stateWithheld: '1,500' })

  test('adds the wages, and takes off what was already taken out', () => {
    const view = calculatorView('MA', withJob)

    expect(view.totalTax).toBeCloseTo(18_630.8, 2)
    expect(view.withheld).toBe(4_500)
    expect(view.leftToPay.federal).toBeCloseTo(11_270.8, 2)
    expect(view.leftToPay.state).toBeCloseTo(2_860, 2)
  })

  test('puts away only what the business adds while more than that is left to pay', () => {
    // Nothing taken out of the paychecks: all 18,630.80 is left to pay.
    const view = calculatorView('MA', { ...withJob, federalWithheld: '', stateWithheld: '' })

    expect(view.putAway).toEqual({ percent: 28, tax: expect.closeTo(16_390.8, 2), byWhatIsLeft: false })
  })

  test('puts away no more than what is left to pay', () => {
    // 11,270.80 to the IRS and 2,860.00 to the state, 14,130.80 together,
    // under the 16,390.80 the business adds: the paychecks alone would have
    // brought 2,260.00 back. 14,130.80 / 60,000 is 23.6%.
    const view = calculatorView('MA', withJob)

    expect(view.putAway).toEqual({ percent: 24, tax: expect.closeTo(14_130.8, 2), byWhatIsLeft: true })
    expect(view.nothingLeftToPay).toBe(false)
  })

  test('puts away what one side is still owed when the other sends money back', () => {
    // 5,729.20 back from the IRS and 2,860.00 to the state: the state's part
    // is still to pay. 2,860.00 / 60,000 is 4.8%.
    const view = calculatorView('MA', { ...withJob, federalWithheld: '20,000' })

    expect(view.leftToPay.federal).toBeCloseTo(-5_729.2, 2)
    expect(view.putAway).toEqual({ percent: 5, tax: expect.closeTo(2_860, 2), byWhatIsLeft: true })
    expect(view.nothingLeftToPay).toBe(false)
  })

  test('puts nothing away when the paychecks already paid both the IRS and the state', () => {
    const view = calculatorView('MA', { ...withJob, federalWithheld: '20,000', stateWithheld: '5,000' })

    expect(view.leftToPay.federal).toBeCloseTo(-5_729.2, 2)
    expect(view.leftToPay.state).toBeCloseTo(-640, 2)
    expect(view.putAway).toBeNull()
    expect(view.nothingLeftToPay).toBe(true)
  })

  test('counts for nothing while its box is not ticked, whatever is left in the fields', () => {
    const view = calculatorView('MA', { ...withJob, hasJob: false })
    const alone = calculatorView('MA', answers({ filingStatus: 'joint' }))

    expect(view).toEqual(alone)
  })

  test("leaves out a spouse's wages unless the couple files together", () => {
    const view = calculatorView('MA', { ...withJob, filingStatus: 'single' })
    const single = calculatorView('MA', answers({ hasJob: true, federalWithheld: '3,000', stateWithheld: '1,500' }))

    expect(view).toEqual(single)
  })

  test('can leave a refund, shown as an amount below zero', () => {
    const view = calculatorView('MA', answers({ profit: '2,000', hasJob: true, wages: '30,000', federalWithheld: '6,000', stateWithheld: '0' }))

    expect(view.leftToPay.federal).toBeLessThan(0)
  })
})

describe('the 2027 payment plan', () => {
  test('is four payments, each rounded up to a whole dollar', () => {
    const { plan } = calculatorView('MA', STARTING_ANSWERS)

    expect(plan.rows).toEqual([
      { due: '2027-04-15', federal: 3_010, state: 670, together: 3_680 },
      { due: '2027-06-15', federal: 3_010, state: 670, together: 3_680 },
      { due: '2027-09-15', federal: 3_010, state: 670, together: 3_680 },
      { due: '2028-01-18', federal: 3_010, state: 670, together: 3_680 },
    ])
    expect(plan.federal).toBe('fourParts')
    expect(plan.state).toBe('sameWay')
  })

  test('has a row for each date when the state keeps dates of its own', () => {
    const { rows } = calculatorView('IA', STARTING_ANSWERS).plan

    expect(rows.map((row) => row.due)).toEqual(['2027-04-15', '2027-04-30', '2027-06-15', '2027-06-30', '2027-09-15', '2027-09-30', '2028-01-18', '2028-01-31'])
    expect(rows[0]).toEqual({ due: '2027-04-15', federal: 3_010, state: 0, together: 3_010 })
    expect(rows[1]).toEqual({ due: '2027-04-30', federal: 0, state: 292, together: 292 })
  })

  test('has no state amounts where the state asks for none', () => {
    const { plan } = calculatorView('TX', STARTING_ANSWERS)

    expect(plan.rows.every((row) => row.state === 0 && row.together === row.federal)).toBe(true)
    expect(plan.state).toBe('none')
  })

  test('is empty on an income too low for payments ahead', () => {
    const { plan } = calculatorView('TX', answers({ profit: '3,000' }))

    expect(plan.rows).toEqual([])
    expect(plan.federal).toBe('none')
  })

  test('says when the IRS asks for a tenth more, over $150,000 of income', () => {
    expect(calculatorView('MA', answers({ profit: '400,000' })).plan.federal).toBe('fourPartsPlusTenth')
    expect(calculatorView('MA', answers({ profit: '150,000' })).plan.federal).toBe('fourParts')
  })

  test('says when a state goes only by the new year, so its amounts assume the year repeats', () => {
    expect(calculatorView('CA', answers({ profit: '1,500,000' })).plan.state).toBe('ownYear')
    expect(calculatorView('CA', STARTING_ANSWERS).plan.state).toBe('sameWay')
  })
})

describe('high earnings', () => {
  test('show the Additional Medicare tax on a line of its own', () => {
    expect(calculatorView('MA', answers({ profit: '400,000' })).additionalMedicareTax).toBeCloseTo(1_524.6, 2)
  })
})

describe('nothing kept', () => {
  test('gives no share to put away', () => {
    const view = calculatorView('MA', answers({ profit: '0' }))

    expect(view.totalTax).toBe(0)
    expect(view.putAway).toBeNull()
    expect(view.nothingLeftToPay).toBe(false)
  })
})

describe('local taxes', () => {
  test('are named so the page can say they are not in the figure', () => {
    expect(calculatorView('MI', STARTING_ANSWERS).notInThisEstimate).toEqual(['mi-city-income-tax'])
  })
})

// Head of household, $60,000 kept, two children under 17: federal income tax
// 2,680.67, of which the child tax credit takes all; 1,719.33 more of it is
// paid out; earned income credit 603.94 (worked in federal.test.ts).
describe('children', () => {
  const parent = answers({ filingStatus: 'head', children: 2 })

  test('bring the child tax credit, as one amount, and the earned income credit', () => {
    const view = calculatorView('TX', parent)

    expect(cents(view.federalIncomeTax)).toBe(2680.67)
    expect(cents(view.childTaxCredit)).toBe(4400)
    expect(cents(view.earnedIncomeCredit)).toBe(603.94)
    expect(cents(view.totalTax)).toBe(6154.46)
  })

  test('show no credit when there are none', () => {
    const view = calculatorView('TX', answers({ filingStatus: 'head' }))

    expect(view.childTaxCredit).toBe(0)
    expect(view.earnedIncomeCredit).toBe(0)
    expect(view.dependents).toBe(0)
  })

  test("reach the state's tax", () => {
    // Illinois: 4.95% of 55,761.14 less three exemptions of 2,925
    expect(cents(calculatorView('IL', parent).stateIncomeTax)).toBe(2325.81)
    expect(cents(calculatorView('IL', answers({ filingStatus: 'head' })).stateIncomeTax)).toBe(2615.39)
  })

  test('can bring the year below zero: money back, nothing to put away and no payments ahead', () => {
    const view = calculatorView('TX', answers({ filingStatus: 'head', profit: '30,000', children: 2 }))

    // 4,238.86 of self-employment tax less 3,400 and 6,475.59 paid out
    expect(cents(view.totalTax)).toBe(-5636.72)
    expect(view.putAway).toBeNull()
    // The credits cover what the business adds: that is the reason, not the paychecks.
    expect(view.nothingLeftToPay).toBe(false)
    expect(view.plan.rows).toEqual([])
    expect(view.plan.federal).toBe('none')
  })

  test('count an older child for the smaller credit', () => {
    const view = calculatorView('TX', answers({ filingStatus: 'head', olderChildren: 1 }))

    expect(cents(view.childTaxCredit)).toBe(500)
    expect(view.dependents).toBe(1)
  })

  test('are read as whole numbers from zero up, whatever reaches the form', () => {
    const view = calculatorView('TX', answers({ filingStatus: 'head', children: 2.7, olderChildren: -1 }))

    expect(cents(view.childTaxCredit)).toBe(4400)
    expect(view.dependents).toBe(2)
  })
})

// The same parent at $30,000 in Michigan: 522.75 of tax, 1,942.68 of credit.
describe("the state's credits", () => {
  const parent = answers({ filingStatus: 'head', profit: '30,000', children: 2 })

  test('are a line of their own, next to the tax before them', () => {
    const view = calculatorView('MI', parent)

    expect(cents(view.stateIncomeTax)).toBe(522.75)
    expect(cents(view.stateCredits)).toBe(1942.68)
    expect(cents(view.totalTax)).toBe(cents(calculatorView('TX', parent).totalTax + 522.75 - 1942.68))
  })

  test('are 0 where the state has none', () => {
    expect(calculatorView('NC', parent).stateCredits).toBe(0)
    expect(calculatorView('TX', parent).stateCredits).toBe(0)
  })

  test('ask how many children are under an age only where a credit turns on it', () => {
    expect(calculatorView('GA', parent).youngChildUnder).toBe(6)
    expect(calculatorView('NY', parent).youngChildUnder).toBe(4)
    expect(calculatorView('MI', parent).youngChildUnder).toBeNull()
    expect(calculatorView('TX', parent).youngChildUnder).toBeNull()
  })

  test('count the young children, never more than the children under 17', () => {
    const georgia = (youngChildren: number, children = 2) => calculatorView('GA', answers({ filingStatus: 'head', children, youngChildren }))

    expect(georgia(0).stateCredits).toBe(0)
    expect(georgia(1).stateCredits).toBe(250)
    expect(georgia(1).youngChildren).toBe(1)
    expect(georgia(5).stateCredits).toBe(500)
    expect(georgia(5).youngChildren).toBe(2)
    expect(georgia(2, 0).youngChildren).toBe(0)
  })

  test('leave the young children out where the state does not ask', () => {
    const asked = calculatorView('MI', answers({ filingStatus: 'head', profit: '30,000', children: 2, youngChildren: 2 }))

    expect(asked.youngChildren).toBe(0)
    expect(cents(asked.totalTax)).toBe(cents(calculatorView('MI', parent).totalTax))
  })
})
