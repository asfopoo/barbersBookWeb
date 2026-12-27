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
    children: string
    childrenHint: string
    olderChildren: string
    olderChildrenHint: string
    // Shown to a filer who picked single and counted a child.
    singleParent: string
    // What the two buttons beside a count do, for a screen reader.
    // Asked only where a state credit turns on a younger age.
    youngChildren: (age: number) => string
    youngChildrenHint: (state: string) => string
    oneFewer: (label: string) => string
    oneMore: (label: string) => string
  }

  result: {
    total: string
    // In place of `total` when the credits come to more than the tax, and
    // the sentence under the amount. `left` then says who sends what.
    totalBack: string
    backNote: string
    selfEmployment: string
    selfEmploymentNote: string
    federalIncome: string
    childTaxCredit: string
    childTaxCreditNote: string
    earnedIncomeCredit: string
    earnedIncomeCreditNote: string
    additionalMedicare: string
    additionalMedicareNote: string
    stateIncome: (state: string) => string
    noIncomeTax: (state: string) => string
    // What the state gives on top of its return, with the credits by name.
    stateCredits: (state: string) => string
    stateCreditsNote: (credits: string) => string
    sum: string
    withheld: string
    // What is left for the return. `back` is a refund. No state part where
    // the state has no income tax.
    left: (federal: { amount: Money; back: boolean }, state: { name: string; amount: Money; back: boolean } | null) => string
  }

  putAway: {
    title: (percent: number) => string
    plain: (tax: Money, profit: Money, percent: number) => string
    // Without a paycheck, when one of the IRS and the state is still owed
    // and the other sends money back: the tax is what is still owed.
    plainLeft: (tax: Money, profit: Money, percent: number) => string
    withJob: (tax: Money, profit: Money) => string
    // With a paycheck at home, when less is left to pay than the business
    // adds: the tax is what is left.
    withJobLeft: (tax: Money, profit: Money) => string
    // The sentence about the app, around the rate, which is set in bold.
    appBefore: string
    appAfter: string
    cta: string
    // In place of the card, for a parent whose credits cover what the
    // business adds.
    noneWithChildren: string
    // In place of the card, when the business adds tax and nothing is left
    // to pay all the same.
    noneLeft: string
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
    // Without children, in a state with no income tax and in one with it,
    // and with children.
    noChildren: string
    noChildrenWithState: string
    withChildren: string
    otherDependents: string
    // The state's credits that are left out, named as facts.ts names them.
    stateCreditsLeftOut: (credits: string, state: string) => string
    itemized: string
    penalty: string
    payments: string
    other: Record<OtherStateTax, string>
  }

  facts: {
    heading: (state: string) => string
    examplesHeading: (state: string) => string
    parentExamplesHeading: (state: string) => string
    // `back` is an amount that comes back, in a cell of the table.
    examples: { kept: string; federal: string; total: string; putAway: string; back: (amount: Money) => string }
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
