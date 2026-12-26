import type { OtherStateTax } from '../tax/state'
import en from './tax.en'
import es from './tax.es'

// Copy for the tax calculator's pages. It is kept out of DICTS on purpose:
// that set rides along on every page of the site, and this one is fetched
// with the calculator, on a tax page only. Titles and descriptions live with
// the list of pages (src/tax/pages.ts), which every page does read.
//
// Tax wording stays an estimate. The page explains what a rule does and
// never tells a barber what to claim.

// An amount as the page shows it, already formatted: "$1,234".
type Money = string

export type TaxCopy = {
  eyebrow: string
  lede: (state: string, incomeTax: boolean) => string
  // A date from the engine (2027-04-15) as the page shows it.
  date: (iso: string) => string
  // The link to the page that lists the states.
  otherStates: string

  form: {
    heading: string
    filing: string
    status: { single: string; joint: string; head: string }
    profit: string
    profitHint: string
    tips: string
    tipsHint: string
    tipsHeld: string
    hasJob: string
    hasJobHint: string
    wages: string
    wagesHint: string
    spouseWages: string
    federalWithheld: string
    federalWithheldHint: string
    stateWithheld: string
    stateWithheldHint: string
  }

  result: {
    total: string
    selfEmployment: string
    selfEmploymentNote: string
    federalIncome: string
    additionalMedicare: string
    additionalMedicareNote: string
    stateIncome: (state: string) => string
    noIncomeTax: (state: string) => string
    sum: string
    withheld: string
    // What is left for the return. `back` is a refund. No state part where
    // the state has no income tax.
    left: (federal: { amount: Money; back: boolean }, state: { name: string; amount: Money; back: boolean } | null) => string
  }

  putAway: {
    title: (percent: number) => string
    plain: (tax: Money, profit: Money, percent: number) => string
    withJob: (tax: Money, profit: Money) => string
    // The sentence about the app, around the rate, which is set in bold.
    appBefore: string
    appAfter: string
    cta: string
  }

  tipsLine: (amount: Money) => string

  plan: {
    heading: string
    due: string
    irs: string
    together: string
    none: string
    federal: { fourParts: string; fourPartsPlusTenth: string; none: string }
    state: { sameWay: (state: string) => string; ownYear: (state: string) => string; none: (state: string) => string }
    roundedUp: string
    withheld: string
    readAgain: string
  }

  notIn: {
    heading: string
    dependents: string
    itemized: string
    penalty: string
    payments: string
    other: Record<OtherStateTax, string>
  }

  facts: {
    heading: (state: string) => string
    examplesHeading: (state: string) => string
    examples: { kept: string; federal: string; total: string; putAway: string }
    sourcesHeading: string
    federalSources: string[]
  }

  disclaimer: string

  hub: {
    lede: string
    noIncomeTax: string
    coming: (states: string[]) => string
  }
}

export const TAX_COPY: Record<'en' | 'es', TaxCopy> = { en, es }
