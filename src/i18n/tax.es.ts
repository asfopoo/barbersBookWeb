import type { TaxCopy } from './tax'

// Spanish copy for the tax calculator's pages. Mirrors tax.en.ts. The words
// for each tax follow the IRS's own Spanish. No dollar price for Premium
// appears here: the page names the free plan only.

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

const es: TaxCopy = {
  eyebrow: 'Año fiscal 2026',
  lede: (state, incomeTax) =>
    `Lo que debe en 2026 un barbero que trabaja por su cuenta: el impuesto sobre el trabajo por cuenta propia, el impuesto federal sobre los ingresos y ${
      incomeTax ? `el impuesto estatal de ${state}` : `nada a ${state}, que no cobra impuesto sobre lo que ganas`
    }. Y cuánto pagar por adelantado en 2027 para que no se acumule una multa por pagar tarde. Un estimado, no asesoría fiscal.`,
  date: (iso) => {
    const [year, month, day] = iso.split('-').map(Number)
    return `${day} ${MONTHS[month - 1]} ${year}`
  },
  otherStates: 'Otro estado',

  form: {
    heading: 'Tu 2026',
    filing: 'Cómo declaras',
    status: { single: 'Soltero', joint: 'Casado, en conjunto', head: 'Cabeza de familia' },
    profit: 'Lo que te quedó de cortar pelo',
    profitHint:
      'Todo lo que te pagaron los clientes en 2026, propinas incluidas, después de la renta de silla o la parte de la barbería, los materiales y otros gastos del negocio.',
    tips: 'Propinas con tarjeta que salen en un 1099',
    tipsHint:
      'En 2026, para la deducción federal por propinas solo cuentan las que una app de pagos o la barbería reporta en la casilla de propinas de un Formulario 1099. Las propinas en efectivo que ningún formulario reporta no cuentan.',
    tipsHeld: 'Las propinas son parte de lo que te quedó, así que el estimado las cuenta hasta esa cantidad.',
    hasJob: 'En casa también entra un cheque de nómina',
    hasJobHint: 'Tuyo por un segundo trabajo, o de tu cónyuge.',
    wages: 'Tu salario',
    wagesHint: 'La casilla 1 de tu Formulario W-2, o tu paga del año antes de impuestos.',
    spouseWages: 'El salario de tu cónyuge',
    federalWithheld: 'Impuesto federal sobre los ingresos descontado de la nómina',
    federalWithheldHint: 'La casilla 2 del W-2. Suma los dos si declaran en conjunto.',
    stateWithheld: 'Impuesto estatal sobre los ingresos descontado de la nómina',
    stateWithheldHint: 'La casilla 17 del W-2.',
    children: 'Hijos menores de 17 años',
    childrenHint: 'Al terminar 2026. Cuenta a los hijos que vivieron contigo más de la mitad del año y tienen número de Seguro Social.',
    olderChildren: 'Hijos de 17 o 18 años, o estudiantes menores de 24',
    olderChildrenHint: 'Dan un crédito menor.',
    singleParent: 'Una madre o un padre sin pareja que paga la mayor parte de los gastos del hogar suele declarar como cabeza de familia, que tiene tasas más bajas.',
    youngChildren: (age) => `¿Cuántos de ellos son menores de ${age} años?`,
    youngChildrenHint: (state) => `${state} da más por un hijo más pequeño.`,
    oneFewer: (label) => `Uno menos: ${label}`,
    oneMore: (label) => `Uno más: ${label}`,
  },

  result: {
    total: 'Impuesto estimado de 2026',
    totalBack: 'Estimado de 2026: dinero a tu favor',
    backNote: 'Con estos números, tus créditos suman más que tu impuesto del año.',
    selfEmployment: 'Impuesto sobre el trabajo por cuenta propia',
    selfEmploymentNote: 'Seguro Social y Medicare sobre lo que te quedó',
    federalIncome: 'Impuesto federal sobre los ingresos',
    childTaxCredit: 'Crédito tributario por hijos',
    childTaxCreditNote: 'Hasta $2,200 por cada hijo menor de 17 años y $500 por uno mayor',
    earnedIncomeCredit: 'Crédito por ingreso del trabajo',
    earnedIncomeCreditNote: 'Para madres y padres que trabajan, con ingresos bajos o medios',
    additionalMedicare: 'Impuesto Adicional del Medicare',
    additionalMedicareNote: 'Sobre ingresos altos',
    stateIncome: (state) => `Impuesto estatal de ${state}`,
    noIncomeTax: (state) => `${state} no cobra impuesto sobre lo que ganas`,
    stateCredits: (state) => `Créditos de ${state}`,
    stateCreditsNote: (credits) => `${credits[0].toUpperCase()}${credits.slice(1)}`,
    sum: 'Total',
    withheld: 'Ya descontado de la nómina',
    left: (federal, state) => {
      const parts = [federal.back ? `unos ${federal.amount} de vuelta del IRS` : `${federal.amount} al IRS`]
      if (state) parts.push(state.back ? `unos ${state.amount} de vuelta de ${state.name}` : `${state.amount} a ${state.name}`)
      return `Lo que queda para la declaración de 2026, que vence el 15 de abril de 2027: ${parts.join(' y ')}. Resta los pagos estimados que ya hayas enviado para 2026.`
    },
  },

  putAway: {
    title: (percent) => `Aparta cerca del ${percent}% de lo que te queda`,
    plain: (tax, profit, percent) => `Son ${tax} de impuestos sobre los ${profit} que te quedaron, o unos $${percent} de cada $100.`,
    plainLeft: (tax, profit, percent) =>
      `Son los ${tax} que quedan por pagar del año sobre los ${profit} que te quedaron, o unos $${percent} de cada $100. El dinero a favor que llega después de declarar no se le resta.`,
    withJob: (tax, profit) =>
      `Son ${tax} de impuestos que salen de los ${profit} que te quedaron de cortar pelo, además de lo que traerían los cheques de nómina por sí solos.`,
    withJobLeft: (tax, profit) =>
      `Son los ${tax} que quedan por pagar del año, frente a los ${profit} que te quedaron de cortar pelo. Tu negocio agrega más impuesto que eso, y el dinero a favor que habrían dejado los cheques de nómina por sí solos cubre el resto.`,
    appBefore: "Barber's Book lleva un estimado al día de cuánto apartar, con cada corte que registras. Pon tu tasa para impuestos en ",
    appAfter: ' en la app y el número se mantiene al día todo el año. El estimado de impuestos está en el plan gratis.',
    cta: "Descarga Barber's Book",
    noneWithChildren: 'Con estos números no hay nada que apartar: los créditos por tus hijos suman más que el impuesto que agrega tu negocio.',
    noneLeft:
      'Con estos números no hay nada que apartar: no queda nada por pagar del año. Lo que habrían dejado a favor los cheques de nómina por sí solos cubre el impuesto que agrega tu negocio.',
  },

  tipsLine: (amount) =>
    `Deducción federal por propinas: ${amount} de tus propinas quedan fuera del ingreso sobre el que se calcula el impuesto federal sobre los ingresos. El impuesto sobre el trabajo por cuenta propia sí se aplica a las propinas, y cada estado tiene sus reglas.`,

  plan: {
    heading: 'Tu plan de pagos de 2027',
    due: 'Vence',
    irs: 'IRS',
    together: 'En total',
    none: 'Nada',
    federal: {
      fourParts:
        'Los pagos al IRS son tu impuesto federal de 2026 en cuatro partes. Según la regla del IRS, esa cantidad basta para evitar la multa por pagar tarde, aunque ganes más en 2027.',
      fourPartsPlusTenth:
        'Los pagos al IRS son tu impuesto federal de 2026 en cuatro partes, más un 10% porque tu ingreso pasó de $150,000. Según la regla del IRS, esa cantidad basta para evitar la multa por pagar tarde, aunque ganes más en 2027.',
      none: 'Con un ingreso así, el IRS no pide pagos por adelantado en 2027.',
    },
    state: {
      sameWay: (state) => `${state} funciona igual, a partir de tu impuesto de ${state} de 2026.`,
      ownYear: (state) => `${state} solo mira el impuesto del propio 2027 con este ingreso, así que sus pagos aquí suponen que 2027 será igual que 2026.`,
      none: (state) => `Con un ingreso así, ${state} no pide pagos por adelantado.`,
    },
    roundedUp: 'Cada pago se redondea hacia arriba al dólar.',
    withheld: 'Lo que cubrirán los cheques de nómina ya está restado.',
    readAgain: 'Las fechas y los montos se vuelven a revisar con los formularios de 2027 cuando se publiquen.',
  },

  notIn: {
    heading: 'Lo que no entra en este estimado',
    noChildren: 'El crédito por ingreso del trabajo para quien no tiene hijos, que depende de tu edad. Con ingresos bajos podrías deber menos que esto.',
    noChildrenWithState:
      'El crédito por ingreso del trabajo para quien no tiene hijos, que depende de tu edad, y cualquier crédito estatal que se base en él. Con ingresos bajos podrías deber menos que esto.',
    withChildren: 'Los créditos por hijos se calculan como si tú y cada hijo tuvieran número de Seguro Social. Sin él, algunos o todos no aplican.',
    otherDependents: 'Dependientes que no son tus hijos, y el crédito por gastos de cuidado de hijos.',
    stateCreditsLeftOut: (credits, state) =>
      `${credits[0].toUpperCase()}${credits.slice(1)}. Con ingresos bajos o medios, podrías deberle a ${state} menos que esto.`,
    itemized: 'Deducciones detalladas y otros créditos fiscales.',
    penalty: 'Cualquier multa por no pagar por adelantado durante 2026.',
    payments: 'Los pagos estimados que ya hayas enviado para 2026.',
    other: {
      'wa-business-and-occupation-tax': 'El impuesto de negocios y ocupación de Washington.',
      'tn-business-tax': 'El impuesto de negocios de Tennessee.',
      'nh-business-profits-tax': 'El impuesto sobre las ganancias de negocios de Nuevo Hampshire.',
      'mi-city-income-tax': 'Los impuestos municipales sobre los ingresos en Michigan, entre ellos el de Detroit.',
      'oh-city-income-tax': 'Los impuestos municipales sobre los ingresos en Ohio.',
      'oh-school-district-income-tax': 'Los impuestos de distritos escolares sobre los ingresos en Ohio.',
      'pa-local-income-tax': 'El impuesto local sobre el ingreso del trabajo en Pensilvania.',
      'ny-new-york-city-income-tax': 'El impuesto sobre los ingresos de la ciudad de Nueva York.',
      'ny-yonkers-income-tax-surcharge': 'El recargo de Yonkers al impuesto sobre los ingresos.',
      'ny-commuter-district-tax': 'El impuesto del distrito de transporte en la ciudad de Nueva York y sus alrededores.',
      'ny-new-york-city-business-tax': 'El impuesto de la ciudad de Nueva York a los negocios no incorporados.',
      'in-county-income-tax': 'Los impuestos de condado sobre los ingresos en Indiana.',
      'mo-city-earnings-tax': 'El impuesto sobre las ganancias en Kansas City y St. Louis.',
      'ky-local-occupational-tax': 'Los impuestos ocupacionales de ciudades y condados en Kentucky.',
      'ia-school-district-surtax': 'Los recargos de distritos escolares en Iowa.',
      'ia-emergency-medical-services-surtax': 'Los recargos de condado para servicios médicos de emergencia en Iowa.',
      'co-city-occupational-privilege-tax': 'El impuesto mensual por persona que cobran Denver y algunas otras ciudades de Colorado.',
      'hi-general-excise-tax': 'El impuesto general sobre ventas de Hawái (general excise tax), que se cobra sobre lo que cobras, no sobre tu ganancia.',
      'de-wilmington-earned-income-tax': 'El impuesto de Wilmington sobre el ingreso del trabajo, si vives o trabajas en la ciudad.',
      'wv-city-service-fee': 'La cuota semanal de servicio municipal en Charleston, Huntington y algunas otras ciudades de Virginia Occidental.',
    },
  },

  facts: {
    heading: (state) => `Cómo cobra impuestos ${state} a un barbero por cuenta propia en 2026`,
    examplesHeading: (state) => `Lo que debe en ${state} un barbero soltero sin otros ingresos`,
    parentExamplesHeading: (state) => `Lo que debe en ${state} una madre o un padre solo con dos hijos menores de 17 años`,
    examples: { kept: 'Te quedó', federal: 'Federal', total: 'Total', putAway: 'Aparta', back: (amount) => `${amount} a favor` },
    sourcesHeading: 'De dónde salen los números',
    federalSources: [
      'Formulario 1040-ES del IRS para 2026 y Anexo SE',
      'Procedimiento Tributario 2025-32 del IRS (tramos, deducciones y créditos de 2026)',
      'Anexo 8812 del IRS de 2026 y sus instrucciones (créditos por hijos)',
      'Sección 6654 del Código de Impuestos Internos (pagos por adelantado)',
    ],
  },

  disclaimer: 'Esta página estima y organiza. No es asesoría fiscal y no reemplaza a un profesional de impuestos ni a los formularios mismos.',

  hub: {
    lede: 'Elige tu estado. Cada página calcula lo que debe en 2026 un barbero que trabaja por su cuenta: el impuesto sobre el trabajo por cuenta propia, el impuesto federal sobre los ingresos y el impuesto estatal. Y cuánto pagar por adelantado en 2027. Un estimado, no asesoría fiscal.',
    noIncomeTax: 'Sin impuesto estatal sobre lo que ganas',
    coming: (states) => `${states.slice(0, -1).join(', ')} y ${states.at(-1)} se agregan cuando salgan sus formularios finales de 2026.`,
  },
}

export default es
