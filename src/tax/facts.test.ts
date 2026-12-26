import { describe, expect, test } from 'vitest'
import { estimateTaxes } from './estimate'
import { FACTS, stateFacts } from './facts'
import { STATE_PAGES, statePage } from './pages'
import { stateEstimatedPayments } from './statePayments'
import type { StateCode } from './state'

// What each state's page says in words about how the state taxes a barber.
// The numbers on the page come from the engine; these hold the words to it.

const WITH_INCOME_TAX = STATE_PAGES.filter((page) => page.incomeTax).map((page) => page.code)
const WITHOUT = STATE_PAGES.filter((page) => !page.incomeTax).map((page) => page.code)

// Every dollar amount, percentage and count in a text, in order of size.
const figures = (text: string) => (text.match(/\$?\d[\d,]*(\.\d+)?%?/g) ?? []).map((f) => f.replace(/,$/, '')).sort()

describe('every state with an income tax', () => {
  test('has its own facts, and no state without one does', () => {
    expect(Object.keys(FACTS).sort()).toEqual([...WITH_INCOME_TAX].sort())
  })

  test('says how it taxes, where the numbers come from and how they were checked', () => {
    for (const code of WITH_INCOME_TAX) {
      for (const lang of ['en', 'es'] as const) {
        const facts = stateFacts(code, lang)

        expect(facts.how.length, code).toBeGreaterThanOrEqual(4)
        expect(facts.sources.length, code).toBeGreaterThanOrEqual(1)
        expect(facts.checked, code).toMatch(lang === 'en' ? /independent calculator/ : /calculadora independiente/)
      }
    }
  })

  test('gives the same figures in Spanish as in English', () => {
    for (const code of WITH_INCOME_TAX) {
      const en = stateFacts(code, 'en')
      const es = stateFacts(code, 'es')

      expect(es.how.length, code).toBe(en.how.length)
      en.how.forEach((paragraph, i) => expect(figures(es.how[i]), `${code} paragraph ${i + 1}`).toEqual(figures(paragraph)))
      expect(figures(es.checked), `${code} checked`).toEqual(figures(en.checked))
    }
  })

  test('names the state in its first paragraph, in the language of the page', () => {
    for (const code of WITH_INCOME_TAX) {
      expect(stateFacts(code, 'en').how[0], code).toContain(statePage(code).name.en)
      expect(stateFacts(code, 'es').how[0], code).toContain(statePage(code).name.es)
    }
  })
})

describe('what a page says about tips', () => {
  const stateTaxableIncome = (state: StateCode, reportedTips: number) =>
    estimateTaxes({ year: 2026, state, filingStatus: 'single', netProfit: 60_000, reportedTips }).state.taxableIncome

  test('matches what the engine does with them', () => {
    for (const code of WITH_INCOME_TAX) {
      const lower = stateTaxableIncome(code, 10_000) < stateTaxableIncome(code, 0) - 1

      expect(FACTS[code]!.tips.comeOff, code).toBe(lower)
    }
  })

  test('is the plain sentence unless the state has a rule of its own', () => {
    expect(stateFacts('IL', 'en').how).toContain('Illinois has no deduction for tips: they are taxed like the rest of what you keep.')
    expect(stateFacts('AZ', 'en').how).toContain('The federal deduction for tips comes off Arizona income too.')
    expect(stateFacts('GA', 'en').how.join(' ')).toContain('$1,750')
  })
})

describe('what a page says about paying ahead', () => {
  const asked = (state: StateCode, stateTax: number) =>
    stateEstimatedPayments({
      year: 2026,
      state,
      filingStatus: 'single',
      stateTax,
      adjustedGrossIncome: 60_000,
      lastYear: { stateTax: 5_000, adjustedGrossIncome: 60_000 },
    }).required

  test('gives the line the engine uses, wherever it gives a line', () => {
    let lines = 0
    for (const code of WITH_INCOME_TAX) {
      const line = FACTS[code]!.payAhead
      if ('en' in line) continue
      lines++
      if ('over' in line) {
        expect(asked(code, line.over), `${code} at the line`).toBe(false)
        expect(asked(code, line.over + 1), `${code} over the line`).toBe(true)
      } else {
        expect(asked(code, line.from - 1), `${code} under the line`).toBe(false)
        expect(asked(code, line.from), `${code} at the line`).toBe(true)
      }
    }
    expect(lines).toBeGreaterThanOrEqual(25)
  })

  test('is put in words', () => {
    expect(stateFacts('MA', 'en').how).toContain('Massachusetts asks for payments through the year when you expect to owe more than $400.')
    expect(stateFacts('NC', 'en').how).toContain('North Carolina asks for payments through the year when you expect to owe $1,000 or more.')
    expect(stateFacts('NC', 'es').how).toContain('Carolina del Norte pide pagos durante el año cuando esperas deber $1,000 o más.')
  })
})

describe('a state with no income tax on earnings', () => {
  test('says so, and that there is nothing to pay the state through the year', () => {
    for (const code of WITHOUT) {
      const name = statePage(code).name.en
      const facts = stateFacts(code, 'en')

      expect(facts.how[0], code).toBe(`${name} has no income tax on what a barber earns, so the estimate here is the federal part only: self-employment tax and federal income tax.`)
      expect(facts.how.at(-1), code).toBe('There are no state income tax payments to make through the year.')
      expect(facts.sources).toEqual([])
      expect(facts.checked).toBe('The federal part is checked against an independent calculator and the IRS worksheets.')
    }
  })

  test('names the business tax three of them do charge', () => {
    expect(stateFacts('WA', 'en').how.join(' ')).toContain('business and occupation tax')
    expect(stateFacts('TN', 'en').how.join(' ')).toContain('business tax')
    expect(stateFacts('NH', 'en').how.join(' ')).toContain('business profits tax')
    expect(stateFacts('TX', 'en').how).toHaveLength(2)
  })
})

describe('the wording', () => {
  const all = STATE_PAGES.flatMap(({ code }) =>
    (['en', 'es'] as const).flatMap((lang) => {
      const facts = stateFacts(code, lang)
      return [...facts.how, ...facts.sources, facts.checked].map((text) => ({ code, lang, text }))
    }),
  )

  test('has no em dash anywhere', () => {
    for (const { code, lang, text } of all) expect(text, `${code} ${lang}`).not.toContain('\u2014')
  })

  test('stays an estimate: nothing is promised and nothing is called deductible', () => {
    for (const { code, lang, text } of all) {
      expect(text, `${code} ${lang}`).not.toMatch(/deductible|write it off|IRS-approved|audit-proof|guarantee|you save|save \$|deducible|garantiz|ahorras/i)
    }
  })

  test('says when a page is read again because the final return is not out', () => {
    expect(stateFacts('MA', 'en').checked).toMatch(/final 2026 return is not out yet, so this page is read again when it is\.$/)
    expect(stateFacts('MA', 'es').checked).toMatch(/todavía no sale, así que esta página se vuelve a revisar cuando salga\.$/)
    expect(stateFacts('IL', 'en').checked).not.toMatch(/read again/)
  })
})

describe('what a state gives for a dependent', () => {
  const usd = (amount: number) => '$' + amount.toLocaleString('en-US')
  const answer = (code: StateCode, children: number, income: { netProfit: number; ownWages?: number } = { netProfit: 100_000 }) =>
    estimateTaxes({ year: 2026, state: code, filingStatus: 'head', children, ...income }).state

  test('is said for every state with an income tax, the same in both languages', () => {
    for (const code of WITH_INCOME_TAX) {
      const { text, leftOut, counted } = FACTS[code]!.dependents

      expect(figures(text.es), code).toEqual(figures(text.en))
      if (leftOut) expect(figures(leftOut.es), code).toEqual(figures(leftOut.en))
      if (counted) expect(figures(counted.text.es), code).toEqual(figures(counted.text.en))
    }
  })

  test('says a dependent lowers the tax only where the engine lowers it', () => {
    for (const code of WITH_INCOME_TAX) {
      const lower = [{ netProfit: 60_000 }, { netProfit: 0, ownWages: 80_000 }].some(
        (income) => answer(code, 2, income).incomeTax < answer(code, 0, income).incomeTax - 0.005,
      )

      expect(FACTS[code]!.dependents.lowersTax, code).toBe(lower)
    }
  })

  test('names the amount the engine takes off, from income or from the tax', () => {
    const withAnAmount = WITH_INCOME_TAX.filter((code) => FACTS[code]!.dependents.amount)
    expect(withAnAmount.length).toBeGreaterThanOrEqual(20)

    for (const code of withAnAmount) {
      const { amount, text } = FACTS[code]!.dependents
      const [none, one] = [answer(code, 0), answer(code, 1)]
      const off = amount!.off === 'income' ? none.taxableIncome - one.taxableIncome : none.incomeTax - one.incomeTax

      expect(Math.round(off * 100) / 100, code).toBe(amount!.each)
      expect(text.en, code).toContain(usd(amount!.each))
    }
  })

  test("is on the state's page, with the credits counted on top and the ones left out", () => {
    expect(stateFacts('IL', 'en').how).toContain(
      "Each dependent brings one more exemption of $2,925. With children, this estimate also counts the Illinois earned income tax credit, 20% of the federal one, and its child tax credit, 40% of that amount more when a child is under 12. Both are paid out even when they are more than the tax. This part follows the state's law and its 2025 forms, and is read again when the 2026 forms are out.",
    )
    expect(stateFacts('IL', 'es').how).toContain(
      'Cada dependiente suma otra exención de $2,925. Con hijos, este estimado también cuenta el crédito por ingreso del trabajo de Illinois, el 20% del federal, y su crédito por hijos, un 40% más de esa cantidad cuando un hijo es menor de 12 años. Los dos se pagan aunque superen el impuesto. Esta parte sigue la ley del estado y sus formularios de 2025, y se vuelve a revisar cuando salgan los de 2026.',
    )
    expect(stateFacts('CO', 'en').how.join(' ')).toContain('paid out even when it is more than the tax. Left out of this estimate: the Colorado child tax credit.')
    expect(stateFacts('NC', 'en').how.join(' ')).not.toContain('Left out of this estimate')
    expect(stateFacts('NC', 'en').how.join(' ')).not.toContain('also counts')
    expect(stateFacts('TX', 'en').how.join(' ')).not.toMatch(/\bdependent/)
  })

  test('hands the calculator the credits it counts and the ones it leaves out, to name', () => {
    expect(stateFacts('IL', 'en').creditsCounted).toBe('earned income tax credit and child tax credit')
    expect(stateFacts('IL', 'es').creditsCounted).toBe('crédito por ingreso del trabajo y crédito por hijos')
    expect(stateFacts('IL', 'en').creditsLeftOut).toBeUndefined()
    expect(stateFacts('CO', 'en').creditsLeftOut).toBe('the Colorado child tax credit')
    expect(stateFacts('NC', 'en').creditsCounted).toBeUndefined()
    expect(stateFacts('NC', 'en').creditsLeftOut).toBeUndefined()
    expect(stateFacts('TX', 'en').creditsCounted).toBeUndefined()
  })

  // Enough kinds of filer to reach every credit the engine has: parents on a
  // low and a middle income, with young children where a state asks, a parent
  // with wages, and filers without children on a low income.
  const FILERS = [
    { filingStatus: 'head', netProfit: 30_000, children: 2, youngChildren: 2 },
    { filingStatus: 'head', netProfit: 60_000, children: 2, youngChildren: 2 },
    { filingStatus: 'head', netProfit: 5_000, ownWages: 40_000, children: 2 },
    { filingStatus: 'single', netProfit: 14_000 },
    { filingStatus: 'joint', netProfit: 13_000 },
  ] as const

  test('says a credit is counted on top exactly where the engine counts one', () => {
    for (const code of WITH_INCOME_TAX) {
      const counts = FILERS.some((filer) => estimateTaxes({ year: 2026, state: code, ...filer }).state.credits > 0.005)

      expect(Boolean(FACTS[code]!.dependents.counted), code).toBe(counts)
    }
  })

  test('names the share of the federal earned income credit the engine gives', () => {
    const withAShare = WITH_INCOME_TAX.filter((code) => FACTS[code]!.dependents.counted?.share)
    expect(withAShare.length).toBeGreaterThanOrEqual(12)

    for (const code of withAShare) {
      const { share, text } = FACTS[code]!.dependents.counted!
      // $60,000 kept: enough state tax everywhere for a credit that only
      // takes tax off to be used whole.
      const e = estimateTaxes({ year: 2026, state: code, filingStatus: 'head', netProfit: 60_000, children: 2 })
      const expected = (share!.percent / 100) * e.federal.earnedIncomeCredit

      expect(Math.round(e.state.credits * 100), code).toBe(Math.round(expected * 100))
      expect(e.state.creditsPaidOut > 0.005, code).toBe(share!.paidOut)
      expect(text.en, code).toContain(`${share!.percent}% of the federal`)
      expect(text.es, code).toContain(`el ${share!.percent}% del `)
    }
  })

  test('says so where a credit rests on the 2025 forms', () => {
    expect(stateFacts('MI', 'en').how.join(' ')).toContain("This part follows the state's law and its 2025 forms, and is read again when the 2026 forms are out.")
    expect(stateFacts('CT', 'en').how.join(' ')).not.toContain('2025 forms')
  })

  test('says the check covered families too', () => {
    expect(stateFacts('IL', 'en').checked).toContain(
      'Those cases are filers without children, compared before any credit that is paid out. What a family changes was checked the same way on 59 family cases, credits included: any difference is one named on this page, or a credit this page names as left out. So was what a young child changes, on 48 more.',
    )
    expect(stateFacts('MI', 'en').checked).toContain('credits included')
    expect(stateFacts('MI', 'en').checked).not.toContain('young child')
    expect(stateFacts('TX', 'en').checked).not.toContain('family cases')
  })
})
