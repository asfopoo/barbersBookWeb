import type { TaxCopy } from './tax'

// English copy for the tax calculator's pages. tax.es.ts must say the same.
// Tax wording stays at "estimate": the page does not give tax advice.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const en: TaxCopy = {
  eyebrow: '2026 tax year',
  lede: (state, incomeTax) =>
    `What a self-employed barber owes for 2026: self-employment tax, federal income tax and ${
      incomeTax ? `${state} income tax` : `nothing to ${state}, which has no income tax on earnings`
    }. Then what to pay ahead in 2027 so no late-payment penalty builds up. An estimate, not tax advice.`,
  date: (iso) => {
    const [year, month, day] = iso.split('-').map(Number)
    return `${MONTHS[month - 1]} ${day}, ${year}`
  },
  otherStates: 'Another state',

  form: {
    heading: 'Your 2026',
    filing: 'How you file',
    status: { single: 'Single', joint: 'Married, together', head: 'Head of household' },
    profit: 'What you kept from cutting hair',
    profitHint: "Everything clients paid you in 2026, tips included, after booth rent or the shop's cut, supplies and other business costs.",
    tips: 'Card tips shown on a 1099',
    tipsHint:
      'Only tips a payment app or shop reports in the tip box of a Form 1099 count for the federal tips deduction in 2026. Cash tips that no form reports do not.',
    tipsHeld: 'Tips are part of what you kept, so the estimate counts them up to that amount.',
    hasJob: 'Someone at home also gets a paycheck',
    hasJobHint: 'You from a second job, or your spouse.',
    wages: 'Your wages',
    wagesHint: 'Box 1 of your Form W-2, or your pay for the year before tax.',
    spouseWages: "Your spouse's wages",
    federalWithheld: 'Federal income tax taken out of paychecks',
    federalWithheldHint: 'Box 2 of the W-2. Add both of yours if you file together.',
    stateWithheld: 'State income tax taken out of paychecks',
    stateWithheldHint: 'Box 17 of the W-2.',
    children: 'Children under 17',
    childrenHint: 'At the end of 2026. Count children who lived with you for more than half the year and have a Social Security number.',
    olderChildren: 'Children 17 or 18, or students under 24',
    olderChildrenHint: 'They bring a smaller credit.',
    singleParent: 'An unmarried parent who pays most of the cost of the home usually files as head of household, which has lower rates.',
    youngChildren: (age) => `How many of them are under ${age}?`,
    youngChildrenHint: (state) => `${state} gives more for a younger child.`,
    oneFewer: (label) => `One fewer: ${label}`,
    oneMore: (label) => `One more: ${label}`,
  },

  result: {
    total: 'Estimated tax for 2026',
    totalBack: 'Estimated for 2026: money back',
    backNote: 'On these numbers your credits come to more than your tax for the year.',
    selfEmployment: 'Self-employment tax',
    selfEmploymentNote: 'Social Security and Medicare on what you kept',
    federalIncome: 'Federal income tax',
    childTaxCredit: 'Child tax credit',
    childTaxCreditNote: 'Up to $2,200 for each child under 17 and $500 for an older one',
    earnedIncomeCredit: 'Earned income credit',
    earnedIncomeCreditNote: 'For working parents on a low or middle income',
    additionalMedicare: 'Additional Medicare tax',
    additionalMedicareNote: 'On high earnings',
    stateIncome: (state) => `${state} income tax`,
    noIncomeTax: (state) => `${state} has no income tax on earnings`,
    stateCredits: (state) => `${state} credits`,
    stateCreditsNote: (credits) => `${credits[0].toUpperCase()}${credits.slice(1)}`,
    sum: 'Total',
    withheld: 'Already taken out of paychecks',
    left: (federal, state) => {
      const part = (who: string, { amount, back }: { amount: string; back: boolean }) => (back ? `about ${amount} back from ${who}` : `${amount} to ${who}`)
      const parts = [part('the IRS', federal), ...(state ? [part(state.name, state)] : [])]
      return `Left for the 2026 return, due April 15, 2027: ${parts.join(' and ')}. Take off any estimated payments you already sent in for 2026.`
    },
  },

  putAway: {
    title: (percent) => `Put away about ${percent}% of what you keep`,
    plain: (tax, profit, percent) => `That is ${tax} of tax on the ${profit} you kept, or about $${percent} out of every $100.`,
    plainLeft: (tax, profit, percent) =>
      `That is the ${tax} left to pay for the year on the ${profit} you kept, or about $${percent} out of every $100. Money that comes back after you file is not taken off it.`,
    withJob: (tax, profit) => `That is ${tax} of tax that comes from the ${profit} you kept from cutting hair, on top of what the paychecks alone would bring.`,
    withJobLeft: (tax, profit) =>
      `That is the ${tax} left to pay for the year, set against the ${profit} you kept from cutting hair. Your business adds more tax than that, and the money the paychecks alone would have brought back covers the rest.`,
    appBefore: "Barber's Book keeps a running estimate of what to put away, from every cut you log. Set your tax rate to ",
    appAfter: ' in the app and the number stays current all year. The tax estimate is on the free plan.',
    cta: "Get Barber's Book",
    noneWithChildren: 'Nothing to put away on these numbers: the credits for your children come to more than the tax your business adds.',
    noneLeft:
      'Nothing to put away on these numbers: nothing is left to pay for the year. What the paychecks alone would have brought back covers the tax your business adds.',
  },

  tipsLine: (amount) =>
    `Federal deduction for tips: ${amount} of your tips is left out of the income the federal income tax is worked on. Self-employment tax still applies to tips, and states have their own rules.`,

  plan: {
    heading: 'Your 2027 payment plan',
    due: 'Due',
    irs: 'IRS',
    together: 'Together',
    none: 'None',
    federal: {
      fourParts:
        'The IRS payments are your 2026 federal tax in four parts. Under the IRS rule that amount is enough to avoid the penalty for paying late, even if you earn more in 2027.',
      fourPartsPlusTenth:
        'The IRS payments are your 2026 federal tax in four parts, plus 10% because your income was over $150,000. Under the IRS rule that amount is enough to avoid the penalty for paying late, even if you earn more in 2027.',
      none: 'On an income like this, the IRS does not ask for payments ahead in 2027.',
    },
    state: {
      sameWay: (state) => `${state} works the same way, from your 2026 ${state} tax.`,
      ownYear: (state) => `${state} looks only at 2027's own tax at this income, so its payments here assume 2027 matches 2026.`,
      none: (state) => `On an income like this, ${state} does not ask for payments ahead.`,
    },
    roundedUp: 'Each payment is rounded up to a whole dollar.',
    withheld: 'What paychecks will cover is already taken off.',
    readAgain: 'Dates and amounts are read again against the 2027 forms when they are posted.',
  },

  notIn: {
    heading: 'Not in this estimate',
    noChildren: 'The earned income credit for a filer with no children, which depends on your age. On a low income you may owe less than this.',
    noChildrenWithState:
      'The earned income credit for a filer with no children, which depends on your age, and any state credit built on it. On a low income you may owe less than this.',
    withChildren:
      'The credits for children are worked as if you and each child have a Social Security number. Without one, some or all of them do not apply.',
    otherDependents: 'Dependents who are not your children, and the credit for child care costs.',
    stateCreditsLeftOut: (credits, state) =>
      `${credits[0].toUpperCase()}${credits.slice(1)}. On a low or middle income you may owe ${state} less than this.`,
    itemized: 'Itemized deductions and other tax credits.',
    penalty: 'Any penalty for not paying ahead during 2026.',
    payments: 'Estimated payments you already sent in for 2026.',
    other: {
      'wa-business-and-occupation-tax': "Washington's business and occupation tax.",
      'tn-business-tax': "Tennessee's business tax.",
      'nh-business-profits-tax': "New Hampshire's business profits tax.",
      'mi-city-income-tax': 'City income taxes in Michigan, Detroit among them.',
      'oh-city-income-tax': 'City income taxes in Ohio.',
      'oh-school-district-income-tax': 'School district income taxes in Ohio.',
      'pa-local-income-tax': 'Local earned income tax in Pennsylvania.',
      'ny-new-york-city-income-tax': 'New York City income tax.',
      'ny-yonkers-income-tax-surcharge': 'The Yonkers income tax surcharge.',
      'ny-commuter-district-tax': 'The commuter district tax in and around New York City.',
      'ny-new-york-city-business-tax': "New York City's unincorporated business tax.",
      'in-county-income-tax': 'County income taxes in Indiana.',
      'mo-city-earnings-tax': 'The earnings tax in Kansas City and St. Louis.',
      'ky-local-occupational-tax': 'City and county occupational taxes in Kentucky.',
      'ia-school-district-surtax': 'School district surtaxes in Iowa.',
      'ia-emergency-medical-services-surtax': 'County emergency medical services surtaxes in Iowa.',
      'co-city-occupational-privilege-tax': 'The monthly head tax in Denver and a few other Colorado cities.',
      'hi-general-excise-tax': "Hawaii's general excise tax, which is charged on what you take in, not on your profit.",
      'de-wilmington-earned-income-tax': "Wilmington's earned income tax, if you live or work in the city.",
      'wv-city-service-fee': 'The weekly city service fee in Charleston, Huntington and some other West Virginia cities.',
    },
  },

  facts: {
    heading: (state) => `How ${state} taxes a self-employed barber in 2026`,
    examplesHeading: (state) => `What a single barber with no other income owes in ${state}`,
    parentExamplesHeading: (state) => `What a single parent with two children under 17 owes in ${state}`,
    examples: { kept: 'Kept', federal: 'Federal', total: 'Total', putAway: 'Put away', back: (amount) => `${amount} back` },
    sourcesHeading: 'Where the numbers come from',
    federalSources: [
      'IRS Form 1040-ES for 2026 and Schedule SE',
      'IRS Revenue Procedure 2025-32 (2026 brackets, deductions and credits)',
      'IRS Schedule 8812 for 2026 and its instructions (credits for children)',
      'Internal Revenue Code section 6654 (paying ahead)',
    ],
  },

  disclaimer: 'This page estimates and organizes. It is not tax advice, and it does not replace a tax professional or the forms themselves.',

  hub: {
    lede: "Pick your state. Each page estimates what a self-employed barber owes for 2026: self-employment tax, federal income tax and the state's own income tax. Then what to pay ahead in 2027. An estimate, not tax advice.",
    noIncomeTax: 'No income tax on earnings',
    coming: (states) => `${states.slice(0, -1).join(', ')} and ${states.at(-1)} are added when their 2026 forms are final.`,
  },
}

export default en
