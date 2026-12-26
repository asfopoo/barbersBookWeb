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
  // Income tax employers take out of wages in a year.
  federalWithheld?: number
  stateWithheld?: number
}

export type TaxEstimate = {
  federal: FederalEstimate
  state: StateEstimate
  // The year's tax: self-employment tax, federal income tax and state income
  // tax.
  totalTax: number
  // What is left of it after what employers took out of wages. Below zero
  // when more was taken out than the tax comes to. Payments already sent in
  // for the year are not known here and come off after.
  leftToPay: { federal: number; state: number }
  // What the business adds to the year's tax, next to the same year without
  // it, and that as a share of the profit: what to put away from each dollar
  // the business makes. The share is 0 without a profit.
  fromTheBusiness: { tax: number; shareOfProfit: number }
  nextYear: { federal: NextYearPlan; state: NextYearPlan }
}

type Both = { federal: FederalEstimate; state: StateEstimate; totalTax: number }

function both(state: StateCode, input: FederalInput): Both {
  const federal = estimateFederal(input)
  const stateEstimate = estimateState(stateInputFrom(state, input, federal))
  return { federal, state: stateEstimate, totalTax: federal.totalTax + stateEstimate.incomeTax }
}

export function estimateTaxes(answers: Answers): TaxEstimate {
  const { state, federalWithheld, stateWithheld, ...input } = answers
  const federalPaid = atLeastZero(amount('federalWithheld', federalWithheld))
  const statePaid = atLeastZero(amount('stateWithheld', stateWithheld))

  const year = both(state, input)
  const withoutTheBusiness = both(state, { ...input, netProfit: 0, reportedTips: 0 })
  const tax = year.totalTax - withoutTheBusiness.totalTax

  return {
    federal: year.federal,
    state: year.state,
    totalTax: year.totalTax,
    leftToPay: { federal: year.federal.totalTax - federalPaid, state: year.state.incomeTax - statePaid },
    fromTheBusiness: { tax, shareOfProfit: input.netProfit > 0 ? atLeastZero(tax) / input.netProfit : 0 },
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
        stateTax: year.state.incomeTax,
        adjustedGrossIncome: year.federal.adjustedGrossIncome,
        withheld: statePaid,
      }),
    },
  }
}
