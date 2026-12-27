// From the calculator page's answers to everything it shows: the year's tax,
// what is left to pay with the return, the share of profit to put away, and
// the payments for the year after. An estimate, not tax advice. What each part
// follows, and what it leaves out, is at the top of federal.ts, state.ts and
// statePayments.ts.

import { amount, atLeastZero, estimateFederal, nextYearPayments, type FederalEstimate, type FederalInput, type NextYearPlan } from './federal'
import { estimateState, stateInputFrom, type StateCode, type StateEstimate } from './state'
import { stateNextYearPayments } from './statePayments'

export type Answers = FederalInput & {
  state: StateCode
  // How many of the children under 17 are under the age a credit of the
  // state turns on (youngChildUnder in state.ts). Counted only there.
  youngChildren?: number
  // Income tax employers take out of wages in a year.
  federalWithheld?: number
  stateWithheld?: number
}

export type TaxEstimate = {
  federal: FederalEstimate
  state: StateEstimate
  // The year's tax: self-employment tax, federal income tax and state income
  // tax, each after its credits.
  totalTax: number
  // What is left of it after what employers took out of wages. Below zero
  // when more was taken out than the tax comes to. Payments already sent in
  // for the year are not known here and come off after.
  leftToPay: { federal: number; state: number }
  // What the business adds to the year's tax, next to the same year without
  // it, and that as a share of the profit: what to put away from each dollar
  // the business makes. The share is 0 without a profit.
  fromTheBusiness: { tax: number; shareOfProfit: number }
  // What to put away from the business for the year, and that as a share of
  // the profit: what the business adds, and never more than what is left to
  // pay once the paychecks have had theirs taken out. A household that would
  // get money back on its paychecks alone has that much less to find. What
  // is left counts the IRS and the state each only while it is still owed.
  // byWhatIsLeft says the second figure is the smaller one. The tax can be
  // below zero; the share never is.
  putAway: { tax: number; shareOfProfit: number; byWhatIsLeft: boolean }
  nextYear: { federal: NextYearPlan; state: NextYearPlan }
}

type Both = { federal: FederalEstimate; state: StateEstimate; totalTax: number }

function both(state: StateCode, input: FederalInput & { youngChildren?: number }): Both {
  const federal = estimateFederal(input)
  const stateEstimate = estimateState(stateInputFrom(state, input, federal))
  return { federal, state: stateEstimate, totalTax: federal.totalTax + stateEstimate.totalTax }
}

export function estimateTaxes(answers: Answers): TaxEstimate {
  const { state, federalWithheld, stateWithheld, ...input } = answers
  const federalPaid = atLeastZero(amount('federalWithheld', federalWithheld))
  const statePaid = atLeastZero(amount('stateWithheld', stateWithheld))

  const year = both(state, input)
  const withoutTheBusiness = both(state, { ...input, netProfit: 0, reportedTips: 0 })
  const tax = year.totalTax - withoutTheBusiness.totalTax
  const leftToPay = { federal: year.federal.totalTax - federalPaid, state: year.state.totalTax - statePaid }
  // What is still owed, to the IRS and to the state. Money one of them sends
  // back comes after the return is filed, so it is not taken off what the
  // other is owed.
  const left = atLeastZero(leftToPay.federal) + atLeastZero(leftToPay.state)
  // A cent of slack: the two figures are the same number, reached two ways,
  // when the business is the only income.
  const byWhatIsLeft = left < tax - 0.005
  const toPutAway = byWhatIsLeft ? left : tax

  return {
    federal: year.federal,
    state: year.state,
    totalTax: year.totalTax,
    leftToPay,
    fromTheBusiness: { tax, shareOfProfit: input.netProfit > 0 ? atLeastZero(tax) / input.netProfit : 0 },
    putAway: { tax: toPutAway, shareOfProfit: input.netProfit > 0 ? atLeastZero(toPutAway) / input.netProfit : 0, byWhatIsLeft },
    nextYear: {
      federal: nextYearPayments({
        year: input.year,
        totalTax: year.federal.totalTax,
        adjustedGrossIncome: year.federal.adjustedGrossIncome,
        withheld: federalPaid,
      }),
      state: stateNextYearPayments({
        year: input.year,
        state,
        filingStatus: input.filingStatus,
        stateTax: atLeastZero(year.state.totalTax),
        adjustedGrossIncome: year.federal.adjustedGrossIncome,
        withheld: statePaid,
      }),
    },
  }
}
