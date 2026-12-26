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
      const { text, leftOut } = FACTS[code]!.dependents

      expect(figures(text.es), code).toEqual(figures(text.en))
      if (leftOut) expect(figures(leftOut.es), code).toEqual(figures(leftOut.en))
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

  test("is on the state's page, with the credits for parents that are left out", () => {
    expect(stateFacts('IL', 'en').how).toContain(
      'Each dependent brings one more exemption of $2,925. Left out of this estimate: the Illinois earned income tax credit and child tax credit.',
    )
    expect(stateFacts('IL', 'es').how).toContain(
      'Cada dependiente suma otra exención de $2,925. Fuera de este estimado: el crédito por ingreso del trabajo y el crédito por hijos de Illinois.',
    )
    expect(stateFacts('NC', 'en').how.join(' ')).not.toContain('Left out of this estimate')
    expect(stateFacts('TX', 'en').how.join(' ')).not.toMatch(/\bdependent/)
  })

  test('hands the calculator the credits for parents to name', () => {
    expect(stateFacts('IL', 'en').parentCredits).toBe('the Illinois earned income tax credit and child tax credit')
    expect(stateFacts('NC', 'en').parentCredits).toBeUndefined()
    expect(stateFacts('TX', 'en').parentCredits).toBeUndefined()
  })

  test('says the check covered families too', () => {
    expect(stateFacts('IL', 'en').checked).toContain('What a dependent changes was checked the same way, on 59 family cases')
    expect(stateFacts('TX', 'en').checked).not.toContain('family cases')
  })
})
