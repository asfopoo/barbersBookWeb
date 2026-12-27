// From the calculator page's form to the lines the page shows. The form holds
// what was typed, as text; this reads it, asks the engine (estimate.ts) and
// lays the answer out. Wording lives with the page's copy (i18n/tax.*.ts):
// nothing here is in a language.

import { estimateTaxes } from './estimate'
import type { FilingStatus } from './federal'
import { statePage } from './pages'
import { youngChildUnder, type OtherStateTax, type StateCode } from './state'

export type Answers = {
  filingStatus: FilingStatus
  // What the barber kept from cutting hair, tips included.
  profit: string
  // The part of it that is tips shown on a Form 1099.
  tips: string
  // "Someone at home also gets a paycheck". The four fields under it count
  // only while this is ticked.
  hasJob: boolean
  wages: string
  spouseWages: string
  federalWithheld: string
  stateWithheld: string
  // Children under 17 at the end of the year, and older ones: 17 or 18, or
  // full-time students under 24.
  children: number
  olderChildren: number
  // How many of the children under 17 are under the age the state asks
  // about. Counted only where it asks, and up to the children under 17.
  youngChildren: number
}

export const STARTING_ANSWERS: Answers = {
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
}

// A typed amount in dollars. Anything that is not a digit or a point is
// passed over, so "$60,000" and "60000" read the same.
export function typed(text: string): number {
  const value = parseFloat(text.replace(/[^0-9.]/g, ''))
  return Number.isFinite(value) ? value : 0
}

// A count of children: a whole number from zero up, whatever reaches the form.
const counted = (value: number) => (Number.isFinite(value) && value > 0 ? Math.floor(value) : 0)

// A payment is shown as the next whole dollar up, so paying what the page
// shows is never a few cents short. Nothing due stays a plain 0, not the
// minus zero that rounding up leaves.
const wholeDollarsUp = (amount: number) => Math.ceil(amount - 1e-9) || 0

export type PlanRow = { due: string; federal: number; state: number; together: number }

export type CalculatorView = {
  // False where the state has no income tax on what a barber earns.
  incomeTaxState: boolean
  // More tips were typed than the barber kept; the estimate counts them up to
  // that amount.
  tipsHeldToProfit: boolean
  profit: number
  // Below zero when the credits for children come to more than the tax: the
  // difference comes back with the return.
  totalTax: number
  selfEmploymentTax: number
  // Before the credits under it.
  federalIncomeTax: number
  // The federal credits for children, 0 without any: the child tax credit,
  // the part taken off the income tax and the part paid out together, and
  // the earned income credit.
  childTaxCredit: number
  earnedIncomeCredit: number
  // Children of both age groups.
  dependents: number
  // The age under which the state's credits count a child apart, where one
  // does, and how many of the children under 17 are counted under it.
  youngChildUnder: number | null
  youngChildren: number
  // 0 except on high earnings.
  additionalMedicareTax: number
  // Before the state's credits under it.
  stateIncomeTax: number
  // What the state gives on top of its return: the part that takes tax off
  // and the part it pays out, together. 0 where there is none.
  stateCredits: number
  // Income tax already taken out of paychecks, federal and state together.
  withheld: number
  // What is left of the year's tax after that. Below zero is a refund.
  leftToPay: { federal: number; state: number }
  // The share of each dollar kept to put away, as a whole percent rounded up,
  // and the tax it stands for: what the business adds, or what is left to
  // pay after the paychecks when that is less (byWhatIsLeft). Null when
  // there is nothing to put away.
  putAway: { percent: number; tax: number; byWhatIsLeft: boolean } | null
  // The business adds tax, and still nothing is left to pay: the paychecks
  // already paid the year, or the household gets money back.
  nothingLeftToPay: boolean
  // The federal deduction for tips. 0 when there is none.
  tipsDeduction: number
  plan: {
    // One row for each date a payment is due, in whole dollars.
    rows: PlanRow[]
    federal: 'fourParts' | 'fourPartsPlusTenth' | 'none'
    // sameWay: last year's tax in parts, like the IRS. ownYear: the state
    // goes only by the new year's tax, so the amounts assume the year repeats.
    state: 'sameWay' | 'ownYear' | 'none'
  }
  // Local and other taxes the estimate names but does not work out.
  notInThisEstimate: readonly OtherStateTax[]
}

export function calculatorView(state: StateCode, answers: Answers): CalculatorView {
  const incomeTaxState = statePage(state).incomeTax
  const joint = answers.filingStatus === 'joint'
  const profit = typed(answers.profit)
  const typedTips = typed(answers.tips)
  const tips = Math.min(typedTips, profit)
  const federalWithheld = answers.hasJob ? typed(answers.federalWithheld) : 0
  const stateWithheld = answers.hasJob && incomeTaxState ? typed(answers.stateWithheld) : 0
  const children = counted(answers.children)
  const olderChildren = counted(answers.olderChildren)
  const youngUnder = youngChildUnder(state) ?? null
  const youngChildren = youngUnder === null ? 0 : Math.min(counted(answers.youngChildren), children)

  const estimate = estimateTaxes({
    year: 2026,
    state,
    filingStatus: answers.filingStatus,
    netProfit: profit,
    reportedTips: tips,
    ownWages: answers.hasJob ? typed(answers.wages) : 0,
    spouseWages: answers.hasJob && joint ? typed(answers.spouseWages) : 0,
    children,
    olderChildren,
    youngChildren,
    federalWithheld,
    stateWithheld,
  })

  const share = estimate.putAway.shareOfProfit
  const federalPlan = estimate.nextYear.federal
  const statePlan = estimate.nextYear.state
  const dueOn = (payments: { due: string; amount: number }[], due: string) =>
    wholeDollarsUp(payments.find((payment) => payment.due === due)?.amount ?? 0)
  const dates = [...new Set([...federalPlan.payments, ...statePlan.payments].map((payment) => payment.due))].sort()

  return {
    incomeTaxState,
    tipsHeldToProfit: typedTips > tips,
    profit,
    totalTax: estimate.totalTax,
    selfEmploymentTax: estimate.federal.selfEmploymentTax,
    federalIncomeTax: estimate.federal.incomeTax,
    childTaxCredit: estimate.federal.childTaxCredit + estimate.federal.additionalChildTaxCredit,
    earnedIncomeCredit: estimate.federal.earnedIncomeCredit,
    dependents: children + olderChildren,
    youngChildUnder: youngUnder,
    youngChildren,
    additionalMedicareTax: estimate.federal.additionalMedicareTax > 0.005 ? estimate.federal.additionalMedicareTax : 0,
    stateIncomeTax: estimate.state.incomeTax,
    stateCredits: estimate.state.credits > 0.005 ? estimate.state.credits : 0,
    withheld: federalWithheld + stateWithheld,
    leftToPay: estimate.leftToPay,
    putAway:
      share > 0 ? { percent: Math.ceil(share * 100 - 1e-9), tax: estimate.putAway.tax, byWhatIsLeft: estimate.putAway.byWhatIsLeft } : null,
    nothingLeftToPay: share <= 0 && estimate.putAway.byWhatIsLeft && estimate.fromTheBusiness.shareOfProfit > 0,
    tipsDeduction: estimate.federal.tipsDeduction,
    plan: {
      rows: dates.map((due) => {
        const federal = dueOn(federalPlan.payments, due)
        const stateDue = dueOn(statePlan.payments, due)
        return { due, federal, state: stateDue, together: federal + stateDue }
      }),
      federal: !federalPlan.required ? 'none' : estimate.federal.adjustedGrossIncome > 150_000 ? 'fourPartsPlusTenth' : 'fourParts',
      state: !statePlan.required ? 'none' : statePlan.coversARise ? 'sameWay' : 'ownYear',
    },
    notInThisEstimate: estimate.state.notInThisEstimate,
  }
}
