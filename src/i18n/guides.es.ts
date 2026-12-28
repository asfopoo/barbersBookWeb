import type { GuidesDict } from './guides'

// Spanish copy for the guide pages. Mirrors guides.en.ts. Premium is named
// without a dollar figure here: the price depends on the country. Premium
// Protect is sold in the United States only, so its $12.99 is stated.

const es: GuidesDict = {
  updatedIso: '2026-12-11',
  updated: 'Actualizado en diciembre de 2026',
  faqHeading: 'Preguntas comunes',
  moreHeading: 'Más para barberos',
  ctaTitle: 'Llévalo en cada corte, gratis.',
  ctaBody:
    "Barber's Book es una app gratis para iPhone y Android. Registra un corte en segundos y ve cuánto te queda de verdad.",
  footerHeading: 'Guías',
  guides: {
    calculator: {
      path: '/es/calculadora',
      navLabel: 'Calculadora de lo que te queda',
      metaTitle: 'Calculadora de ganancias para barberos: comisión o renta de silla',
      metaDescription:
        'Calculadora gratis para barberos. Pon tu semana y ve cuánto te queda después de la comisión o la renta de silla, tus gastos y lo que apartas para impuestos.',
      eyebrow: 'Calculadora de lo que te queda',
      title: 'Calculadora de ganancias para barberos',
      lede: 'Pon una semana normal y ve cuánto te queda de verdad después de la parte de la barbería, tus gastos y lo que apartas para impuestos. Sirve si trabajas por comisión o si rentas tu silla.',
      calculator: true,
      sections: [
        {
          heading: 'Cómo se hace la cuenta',
          blocks: [
            { type: 'p', text: 'Lo que te queda es lo que sobra de tus servicios y propinas después de quitar tres cosas, en este orden:' },
            {
              type: 'ol',
              items: [
                'La parte de la barbería. Por comisión es un porcentaje de tus servicios, y las propinas se quedan contigo. Con renta de silla es una cantidad fija cada semana.',
                'Tus gastos: productos, herramientas y todo lo demás que te cuesta la silla.',
                'Tu apartado para impuestos: un porcentaje de lo que queda después de la barbería y tus gastos.',
              ],
            },
            { type: 'p', text: 'Lo que sobra es tuyo. La calculadora multiplica la semana por 52 para mostrar más o menos cuánto es en un año.' },
          ],
        },
        {
          heading: 'Un ejemplo',
          blocks: [
            {
              type: 'p',
              text: 'La misma semana de dos formas: $1,200 en servicios, $160 en propinas y $40 en gastos, con el control de impuestos donde empieza la calculadora (25%). Por comisión la barbería se lleva el 40% de los servicios. Con renta, la silla cuesta $240 a la semana.',
            },
            {
              type: 'table',
              head: ['', 'Comisión del 40%', 'Renta de $240'],
              rows: [
                ['Servicios', '$1,200', '$1,200'],
                ['Propinas', '$160', '$160'],
                ['Parte de la barbería', '-$480', '-$240'],
                ['Gastos', '-$40', '-$40'],
                ['Apartado para impuestos (25%)', '-$210', '-$270'],
                ['Te queda', '$630', '$810'],
              ],
              total: true,
            },
            { type: 'link', label: 'Renta de silla o comisión: dónde está el punto de equilibrio', to: 'rentVsCommission' },
          ],
        },
        {
          heading: '¿Dónde pongo el control de impuestos?',
          blocks: [
            {
              type: 'p',
              text: 'Depende de dónde vives y de cuánto ganas, así que pídele tu número a un contador y pon el control ahí. Donde empieza el control es solo un punto de partida, no una recomendación. La app funciona igual: tú pones tu tasa y la puedes cambiar cuando quieras.',
            },
            {
              type: 'p',
              text: 'Para empezar con un número más cercano, la calculadora de impuestos por estado estima lo que debe en el año un barbero que trabaja por su cuenta: el impuesto sobre el trabajo por cuenta propia, el impuesto federal sobre los ingresos y el impuesto estatal.',
            },
            { type: 'link', label: 'Abre la calculadora de impuestos de tu estado', to: 'taxCalculator' },
            { type: 'note', text: 'Es un estimado para ayudarte a apartar dinero poco a poco. No es asesoría fiscal.' },
          ],
        },
        {
          heading: 'Llévalo de verdad',
          blocks: [
            {
              type: 'p',
              text: "Una calculadora muestra una semana normal. Barber's Book hace estas mismas cuentas con cada corte que registras, así que el número es tu semana, tu mes y tu año de verdad. Registrar cortes, ver lo que te queda, los gastos y el estimado de impuestos son gratis.",
            },
          ],
        },
      ],
    },

    rentVsCommission: {
      path: '/es/renta-de-silla-o-comision',
      navLabel: 'Renta de silla o comisión',
      metaTitle: 'Renta de silla o comisión: ¿con cuál gana más un barbero?',
      metaDescription:
        'La renta de silla te deja más cuando la comisión sobre tus servicios supera la renta. Ve el punto de equilibrio, un ejemplo y lo que los números no cuentan.',
      eyebrow: 'Guía',
      title: 'Renta de silla o comisión: ¿con cuál te queda más?',
      lede: 'La renta de silla te deja más cuando la comisión que pagarías sobre tus servicios es mayor que la renta. Un barbero que hace $1,200 a la semana en servicios con comisión del 40% le deja $480 a la barbería. Si la silla se renta en $240, rentar le deja $240 más a la semana antes de gastos e impuestos.',
      sections: [
        {
          heading: 'El punto de equilibrio',
          blocks: [
            {
              type: 'p',
              text: 'Divide la renta semanal entre el porcentaje de comisión. Una renta de $240 con comisión del 40% se empareja en $600 a la semana en servicios. Arriba de eso, rentar te deja más. Abajo, la comisión. La tabla muestra lo que recibe la barbería en cada caso.',
            },
            {
              type: 'table',
              head: ['Servicios a la semana', 'Comisión del 40%', 'Renta de $240', 'Te queda más con'],
              rows: [
                ['$400', '$160', '$240', 'Comisión (+$80)'],
                ['$600', '$240', '$240', 'Igual'],
                ['$900', '$360', '$240', 'Renta de silla (+$120)'],
                ['$1,200', '$480', '$240', 'Renta de silla (+$240)'],
                ['$1,800', '$720', '$240', 'Renta de silla (+$480)'],
              ],
            },
            { type: 'note', text: 'Las propinas no se cuentan porque en casi todas las barberías se quedan con el barbero en los dos casos.' },
          ],
        },
        {
          heading: 'Lo que los números no cuentan',
          blocks: [
            {
              type: 'ul',
              items: [
                'Las semanas flojas. La renta se paga cortes 10 cabezas o 60. La comisión se mueve contigo.',
                'Quién trae a los clientes. Una barbería por comisión casi siempre te pasa los clientes sin cita y lleva las reservas. El que renta arma su propia clientela.',
                'Quién compra los productos. El que renta casi siempre paga sus productos, herramientas y toallas. Cuéntalo en tus gastos.',
                'Cómo te pagan y cómo se declaran los impuestos. El papeleo puede cambiar entre una forma y otra, así que pregunta en la barbería y a un contador antes de cambiarte.',
              ],
            },
            {
              type: 'p',
              text: 'Algunas barberías cobran una cuota por corte. La idea es la misma: multiplica la cuota por los cortes que haces en la semana y compárala con la renta.',
            },
          ],
        },
        {
          heading: 'Hazlo con tus números',
          blocks: [
            { type: 'p', text: 'La calculadora te deja cambiar entre comisión y renta de silla con tu propia semana.' },
            { type: 'link', label: 'Abre la calculadora', to: 'calculator' },
            {
              type: 'p',
              text: "Barber's Book lo hace con cada corte que registras. Dile cómo te pagan (comisión, renta de silla o cuota por corte) y Dinero te muestra lo que queda después de la barbería, tus gastos y tu estimado de impuestos.",
            },
          ],
        },
      ],
      faq: [
        {
          q: '¿Qué le conviene a un barbero que va empezando, renta o comisión?',
          a: 'La comisión suele ser más segura mientras armas tu clientela, porque lo que le debes a la barbería baja en una semana floja. La renta empieza a ganar cuando tus servicios de la semana se mantienen arriba del punto de equilibrio: la renta dividida entre el porcentaje de comisión.',
        },
        {
          q: '¿Cómo saco mi punto de equilibrio?',
          a: 'Divide tu renta semanal entre el porcentaje de comisión. Con renta de $240 y comisión del 40% son $600 a la semana en servicios. Si ganas más que eso, rentar te deja más.',
        },
        {
          q: '¿Las propinas entran en la comisión?',
          a: 'Depende de la barbería, pero casi siempre las propinas se quedan con el barbero. La calculadora saca la comisión solo de los servicios. Si en tu barbería es distinto, ajusta el porcentaje.',
        },
      ],
    },

    cashAndTips: {
      path: '/es/efectivo-y-propinas',
      navLabel: 'Cómo llevar efectivo y propinas',
      metaTitle: 'Cómo llevan los barberos la cuenta del efectivo y las propinas',
      metaDescription:
        'Anota cada corte en el momento: precio, propina y cómo te pagaron. Qué anotar, por qué las propinas van aparte y cómo apartar para impuestos poco a poco.',
      eyebrow: 'Guía',
      title: 'Cómo llevar la cuenta del efectivo y las propinas',
      lede: 'Anota cada corte en el momento: el precio, la propina y cómo te pagó el cliente. El efectivo es el dinero que se olvida, y un registro hecho en la silla es el único en el que puedes confiar cuando llegan los impuestos.',
      sections: [
        {
          heading: 'Qué anotar en cada corte',
          blocks: [
            {
              type: 'ul',
              items: [
                'El servicio y el precio.',
                'La propina, en su propio renglón.',
                'Cómo te pagaron: efectivo, Venmo, Cash App, Zelle o lo que aceptes.',
                'La fecha. El nombre del cliente también ayuda, para ver a quién le toca volver.',
              ],
            },
            {
              type: 'p',
              text: 'Toma unos segundos mientras se sienta el siguiente cliente. Hacerlo de memoria al final de la semana es donde se pierde el efectivo.',
            },
          ],
        },
        {
          heading: 'Por qué las propinas van aparte',
          blocks: [
            {
              type: 'p',
              text: 'Las propinas y los servicios no se comportan igual. La comisión casi siempre sale de los servicios, no de las propinas. Y cuando revisas el año, quieres saber qué ganaron tus precios y qué pusieron tus clientes encima.',
            },
          ],
        },
        {
          heading: 'Lleva los gastos en el mismo lugar',
          blocks: [
            {
              type: 'p',
              text: 'Lo que entró no es lo que te quedó. De ahí salen la renta de silla, los productos y las herramientas. Anota cada gasto cuando lo pagas y guarda una foto del recibo, para que un solo lugar muestre lo que entró, lo que salió y lo que queda.',
            },
          ],
        },
        {
          heading: 'Aparta dinero poco a poco',
          blocks: [
            {
              type: 'p',
              text: 'Cuando trabajas por tu cuenta, casi nunca te descuentan los impuestos antes de que te llegue el dinero. Un estimado al día, armado con todo lo que registraste, efectivo incluido, te dice cuánto apartar cada semana en lugar de enterarte en abril.',
            },
            {
              type: 'p',
              text: 'En Estados Unidos, los pagos estimados trimestrales vencen alrededor del 15 de abril, 15 de junio, 15 de septiembre y 15 de enero.',
            },
            { type: 'link', label: 'Abre la calculadora de impuestos de tu estado', to: 'taxCalculator' },
            { type: 'note', text: 'Un estimado para ayudarte a ahorrar, no asesoría fiscal. Pregúntale a un contador qué aplica en tu caso.' },
          ],
        },
        {
          heading: 'Libreta, hoja de cálculo o app',
          blocks: [
            {
              type: 'ul',
              items: [
                'Una libreta sirve si sumas todo cada semana. Casi todos dejan de sumar.',
                'Una hoja de cálculo sirve si la abres entre clientes. Casi ningún barbero lo hace.',
                'Una app sirve si registrar un corte es más rápido que escribirlo y ella hace las sumas.',
              ],
            },
            {
              type: 'p',
              text: "Barber's Book está hecha para lo tercero. Registras un corte con el precio, la propina y cómo te pagaron. Lleva las propinas aparte, quita la parte de la barbería y tus gastos, y mantiene un estimado de impuestos al día. Esa parte es gratis. Al final del año puedes mandarte una exportación por correo para tu contador.",
            },
            { type: 'link', label: 'Ve cuánto te deja una semana normal', to: 'calculator' },
          ],
        },
      ],
      faq: [
        {
          q: '¿El estimado de impuestos incluye el efectivo y las propinas?',
          a: 'Sí. Cada corte y cada propina que registras cuenta para el estimado, efectivo incluido. Lo que dicen las reglas en tu caso es una pregunta para un contador, y llevar las propinas aparte todo el año hace esa plática corta.',
        },
        {
          q: '¿Cuál es la forma más fácil de llevar el efectivo como barbero?',
          a: 'Registra cada corte en el momento, con el precio, la propina y la forma de pago. Una app que lo hace en unos toques le gana a una libreta que luego tienes que sumar.',
        },
        {
          q: "¿Barber's Book cobra pagos?",
          a: 'No. Lleva la cuenta de tu dinero y nunca lo toca. Tú anotas cómo pagó cada cliente; no hay pagos con tarjeta, depósitos a tu banco ni comisiones por procesar. La única excepción es un cargo por inasistencia con Premium Protect, que se cobra a la tarjeta que tu cliente guardó al reservar.',
        },
      ],
    },

    compare: {
      path: '/es/comparar',
      navLabel: "Barber's Book y las apps de reservas",
      metaTitle: "Barber's Book vs Booksy, Squire y theCut: para qué sirve cada una",
      metaDescription:
        "Booksy, Squire y theCut giran en torno a las citas y los pagos con tarjeta. Barber's Book gira en torno a lo que ganas y te queda. Cuándo conviene cada una.",
      eyebrow: 'Comparación',
      title: "Barber's Book frente a apps de reservas como Booksy, Squire y theCut",
      lede: "Booksy, Squire y theCut giran alrededor de las citas y los pagos con tarjeta. Barber's Book gira alrededor de tu dinero: lo que hiciste, lo que se llevaron la barbería y tus gastos, y lo que te queda. Muchos barberos usan una app de reservas y Barber's Book al mismo tiempo.",
      sections: [
        {
          heading: "Qué hace Barber's Book",
          blocks: [
            {
              type: 'ul',
              items: [
                'Registra cada corte en segundos, sin importar cómo te pagaron: efectivo, Venmo, Cash App, Zelle o tus propios tipos.',
                'Muestra lo que te queda después de la parte de la barbería (comisión, renta de silla o cuota por corte), tus gastos y un estimado de impuestos.',
                'Te da un enlace de reservas y un calendario de citas gratis, con confirmaciones y recordatorios para tus clientes.',
                'Lleva tu lista de clientes y una fila de espera con código QR.',
                'Funciona en inglés y en español, en iPhone y Android.',
              ],
            },
          ],
        },
        {
          heading: 'Qué no hace',
          blocks: [
            {
              type: 'ul',
              items: [
                'No cobra tus cortes con tarjeta. Lleva la cuenta de ese dinero y nunca lo toca.',
                'No cobra anticipos. Los cargos por inasistencia son parte de Premium Protect, en Estados Unidos.',
                'No es un directorio donde clientes nuevos buscan barbero.',
                'No es una caja registradora, ni un sistema de nómina o inventario para una barbería grande.',
              ],
            },
          ],
        },
        {
          heading: 'Cuándo conviene más una app de reservas',
          blocks: [
            {
              type: 'ul',
              items: [
                'Quieres que tus clientes paguen con tarjeta dentro de la app.',
                'Necesitas cobrar anticipos.',
                'Quieres que clientes nuevos te encuentren en un directorio.',
                'Tienes una barbería que necesita caja, nómina e inventario en un solo sistema.',
              ],
            },
          ],
        },
        {
          heading: '¿Y la protección contra inasistencias?',
          blocks: [
            {
              type: 'p',
              text: 'Está en la app como Premium Protect: $12.99 al mes, en Estados Unidos, sin prueba gratis. Incluye todo lo de Premium. Tu cliente guarda una tarjeta al reservar, y tú puedes cobrarle el cargo que definas si falta sin cancelar. El costo de procesar la tarjeta (3.5% más 50 centavos) sale de cada cargo y el resto es tuyo, enviado a tu cuenta de pagos 7 días después del cobro. Antes de tu primera tarjeta configuras tus pagos con una cuenta bancaria en EE. UU. y muestras una identificación con foto una sola vez.',
            },
            { type: 'link', label: 'Cómo funciona Premium Protect', to: 'protect' },
          ],
        },
        {
          heading: "Cuándo conviene más Barber's Book",
          blocks: [
            {
              type: 'ul',
              items: [
                'Casi todo tu dinero entra en efectivo, Venmo, Cash App o Zelle.',
                'Quieres saber cuánto te queda de verdad después de la renta de silla o la comisión, no solo cuánto entró.',
                'Quieres un número para impuestos antes de abril.',
                'Quieres un enlace de reservas sin pagar una mensualidad.',
              ],
            },
          ],
        },
        {
          heading: 'Usar las dos',
          blocks: [
            {
              type: 'p',
              text: "Una app de reservas puede seguir llenando tu agenda mientras Barber's Book lleva tus cuentas. Registra cada corte en Barber's Book sin importar dónde se agendó, y será el único lugar que muestra tu semana completa, efectivo incluido.",
            },
          ],
        },
        {
          heading: 'Cuánto cuesta cada una',
          blocks: [
            {
              type: 'p',
              text: "Barber's Book es gratis. Premium tiene 14 días de prueba gratis y después se paga por mes; el precio depende de tu país y tu tienda de apps te lo muestra antes de suscribirte. Las apps de reservas ponen sus propias mensualidades y comisiones por pago, y las cambian, así que revisa el precio actual en el sitio de cada una.",
            },
          ],
        },
      ],
      faq: [
        {
          q: "¿Barber's Book reemplaza a Booksy, Squire o theCut?",
          a: "Solo si lo que necesitas son reservas en línea gratis y ver claro tu dinero. Si necesitas pagos con tarjeta, anticipos o un directorio de clientes, quédate con la app de reservas y usa Barber's Book para llevar la cuenta de lo que te queda.",
        },
        {
          q: "¿Barber's Book tiene reservas en línea?",
          a: 'Sí. Cada barbero recibe un enlace de reservas y un calendario de citas gratis. Los clientes eligen un servicio y una hora sin crear cuenta ni descargar una app.',
        },
        {
          q: "¿Puedo usar Barber's Book junto con otra app de reservas?",
          a: "Sí. Registra cada corte en Barber's Book cuando lo terminas, sin importar cómo reservó o pagó el cliente.",
        },
      ],
    },

    protect: {
      path: '/es/premium-protect',
      navLabel: 'Protección contra inasistencias',
      metaTitle: 'Protección contra inasistencias para barberos: Premium Protect',
      metaDescription:
        'Premium Protect: el cliente guarda una tarjeta al reservar y puedes cobrar el cargo que definas si falta sin cancelar. $12.99 al mes, solo en Estados Unidos.',
      eyebrow: 'Premium Protect',
      title: 'Protección contra inasistencias para barberos',
      lede: "Premium Protect es el nivel de Barber's Book con protección contra inasistencias. Tu cliente guarda una tarjeta al reservar en línea, y tú puedes cobrarle el cargo que definas si falta a la cita sin cancelar. Cuesta $12.99 al mes, se vende solo en Estados Unidos y no tiene prueba gratis.",
      cta: {
        title: 'Obtén Premium Protect en la app',
        body: "Descarga Barber's Book, abre Reservas y toca Protección contra inasistencias. $12.99 al mes en Estados Unidos, sin prueba gratis.",
      },
      sections: [
        {
          heading: 'Cómo funciona',
          blocks: [
            {
              type: 'ol',
              items: [
                'Suscríbete a Premium Protect en la app. El cobro empieza ese día.',
                'Configúralo una sola vez: agrega una cuenta bancaria en EE. UU. para tus pagos, muestra una identificación con foto y elige tu cargo. A tus clientes no se les pide una tarjeta hasta que hagas las tres cosas.',
                'El cliente que reserva en línea recibe un mensaje de texto con un enlace para añadir una tarjeta. La reserva cuenta cuando la añade. No se cobra nada al reservar.',
                'Antes de añadir la tarjeta, tu cliente ve el cargo y hasta cuándo puede cancelar sin costo.',
                'Si falta a la cita sin cancelar, puedes cobrar el cargo desde la cita, en la app. Tú decides cada vez: nada se cobra de forma automática.',
                'Tu parte se envía a tu cuenta de pagos 7 días después del cobro.',
              ],
            },
          ],
        },
        {
          heading: 'Cuánto cuesta',
          blocks: [
            {
              type: 'table',
              head: ['Lo que pagas', 'Costo'],
              rows: [
                ['Premium Protect', '$12.99 al mes'],
                ['Procesar la tarjeta, se descuenta de cada cargo', '3.5% + 50 centavos'],
              ],
            },
            {
              type: 'p',
              text: 'En un cargo de $20, procesar la tarjeta cuesta $1.20 y $18.80 son tuyos. Premium Protect incluye todo lo de Premium, así que no pagas los dos.',
            },
            { type: 'note', text: 'No tiene prueba gratis. Puedes cancelar cuando quieras desde tu tienda de apps.' },
          ],
        },
        {
          heading: 'El cargo y cuándo puedes cobrarlo',
          blocks: [
            {
              type: 'ul',
              items: [
                'Tú eliges un cargo: $10, $15, $20, $25, $30, $35, $40 o $50.',
                'Un cargo nunca es más que el precio del servicio reservado.',
                'Puedes cobrarlo a partir de 15 minutos después de la hora de inicio de la cita y hasta por 7 días.',
                'El cargo deja de aplicar si mueves o cancelas la cita, o si el cliente cancela a tiempo.',
                'Hay un límite de cargos que puedes cobrar por día y por semana.',
                'La app lista cada cargo que cobraste y dónde está su dinero, en Tus cargos.',
              ],
            },
          ],
        },
        {
          heading: 'Qué ve tu cliente',
          blocks: [
            {
              type: 'ul',
              items: [
                'Un mensaje de texto con un enlace para añadir una tarjeta, después de reservar en línea. No necesita la app ni una cuenta.',
                'El cargo, y hasta cuándo puede cancelar sin costo, antes de añadir la tarjeta.',
                'Ningún cobro al guardar la tarjeta.',
                'Un enlace para cancelar en su mensaje de confirmación.',
                'Un mensaje de texto si se le cobra el cargo.',
              ],
            },
            { type: 'note', text: 'Los datos de la tarjeta los recibe y los guarda Stripe.' },
          ],
        },
        {
          heading: 'Qué necesitas',
          blocks: [
            {
              type: 'ul',
              items: [
                "Barber's Book en iPhone o Android, versión 4.23.0 o posterior.",
                'Una cuenta bancaria en EE. UU. para tus pagos.',
                'Una verificación de identidad, una sola vez: licencia de conducir, pasaporte o identificación estatal, más una selfie. La verificación la hace Stripe.',
              ],
            },
            { type: 'note', text: 'Tu primer pago se revisa antes de enviarse, lo que puede sumar unos días.' },
          ],
        },
        {
          heading: 'Qué no es',
          blocks: [
            {
              type: 'ul',
              items: [
                'No es un anticipo ni un pago por adelantado. No se cobra nada cuando un cliente reserva.',
                'No cobra tus cortes ni tus propinas con tarjeta. Tú sigues anotando cómo pagó cada cliente.',
                'No es una promesa del dinero. Una tarjeta puede ser rechazada, y el banco del cliente puede revertir un cobro.',
                'No se vende fuera de Estados Unidos.',
              ],
            },
          ],
        },
      ],
      faq: [
        {
          q: '¿Premium Protect tiene prueba gratis?',
          a: 'No. El cobro empieza el día que te suscribes. Puedes cancelar cuando quieras desde tu tienda de apps.',
        },
        {
          q: '¿Necesito también Premium?',
          a: 'No. Premium Protect incluye todo lo de Premium.',
        },
        {
          q: '¿Se le cobra al cliente de forma automática cuando falta?',
          a: 'No. Tú decides cada vez. Si un cliente falta sin cancelar, puedes cobrar el cargo desde esa cita, a partir de 15 minutos después de su hora de inicio y hasta por 7 días.',
        },
        {
          q: '¿Con cuánto de un cargo me quedo?',
          a: "Con todo menos el costo de procesar la tarjeta, que es el 3.5% del cargo más 50 centavos. Barber's Book no cobra comisión sobre tus cargos. De un cargo de $20 te quedan $18.80.",
        },
        {
          q: '¿Cuándo recibo mi pago?',
          a: 'Tu parte se envía a tu cuenta de pagos 7 días después del cobro. Tu primer pago se revisa antes de enviarse, lo que puede sumar unos días.',
        },
        {
          q: '¿Qué pasa si un cargo se reembolsa o se disputa?',
          a: 'Si un cargo se reembolsa, o el banco del cliente se lo devuelve, no se te paga. Mientras un banco decide una disputa, tu parte queda retenida. Una parte que ya se envió se puede recuperar.',
        },
        {
          q: '¿Puedo usarlo fuera de Estados Unidos?',
          a: 'No. Premium Protect se vende solo en Estados Unidos, y los pagos necesitan una cuenta bancaria en EE. UU.',
        },
      ],
    },

    faq: {
      path: '/es/preguntas',
      navLabel: 'Preguntas frecuentes',
      metaTitle: "Preguntas frecuentes de Barber's Book: precio y cómo funciona",
      metaDescription:
        "Respuestas sobre Barber's Book: qué es, qué es gratis, qué incluye Premium, si cobra con tarjeta, el estimado de impuestos, las reservas y tus datos.",
      eyebrow: 'Preguntas frecuentes',
      title: "Barber's Book: preguntas y respuestas",
      lede: "Barber's Book es una app gratis para barberos en iPhone, iPad y Android. Registras cada corte en unos segundos y te muestra cuánto te queda de verdad después de la parte de la barbería, tus gastos y un estimado de impuestos. También te da un enlace de reservas gratis, un calendario, tu lista de clientes y una fila de espera.",
      sections: [],
      faq: [
        {
          q: "¿Barber's Book es gratis de verdad?",
          a: 'Sí. Registrar cortes y propinas, ver lo que te queda, los gastos, el estimado de impuestos, las reservas en línea, el calendario, la lista de clientes y la fila de espera son gratis, sin tarjeta. En Dinero, la versión gratis muestra este mes y el pasado.',
        },
        {
          q: '¿Cuánto cuesta Premium?',
          a: 'Premium tiene 14 días de prueba gratis y después se paga por mes. El precio depende de tu país y tu moneda, y tu tienda de apps te lo muestra antes de suscribirte. Puedes cancelar cuando quieras desde tu tienda de apps.',
        },
        {
          q: '¿Qué agrega Premium?',
          a: 'Todo tu historial de dinero (cada mes y año), clientes que deben volver, control del apartado para impuestos, citas recurrentes, el estilo de tu barbería en tus páginas de reservas y de fila de espera, mensajes y correos automáticos de la fila de espera, exportación de datos sin límite, una página de reservas para toda la barbería, tu propio texto para los días cerrados y más de una ubicación.',
        },
        {
          q: "¿Barber's Book cobra con tarjeta?",
          a: 'No. Lleva la cuenta de tu dinero y nunca lo toca. No hay pagos con tarjeta, depósitos a tu banco, anticipos ni comisiones por procesar. Tú anotas cómo pagó cada cliente: efectivo, Venmo, Cash App, Zelle o un tipo que tú agregues. La única excepción es un cargo por inasistencia con Premium Protect, que se cobra a la tarjeta que tu cliente guardó al reservar.',
        },
        {
          q: "¿Barber's Book tiene protección contra inasistencias?",
          a: 'Sí, en Estados Unidos, con Premium Protect ($12.99 al mes, sin prueba gratis). Tu cliente guarda una tarjeta al reservar, y tú puedes cobrarle el cargo que definas si falta sin cancelar. El costo de procesar la tarjeta (3.5% más 50 centavos) sale de cada cargo, y el resto se envía a tu cuenta de pagos 7 días después del cobro.',
        },
        {
          q: '¿Sirve si rento mi silla o trabajo por comisión?',
          a: 'Sí. Le dices cómo te pagan (comisión, renta de silla o cuota por corte) y quita la parte de la barbería antes de mostrarte lo que te queda. También sirve para dueños de barbería.',
        },
        {
          q: '¿Cómo funciona el estimado de impuestos?',
          a: 'Es un estimado al día, armado con todo lo que registraste, efectivo incluido: tu propia tasa sobre lo que queda después de la barbería y tus gastos. Tú pones la tasa y la puedes cambiar cuando quieras. Es un estimado, no asesoría fiscal, y la app nunca guarda tu dinero.',
        },
        {
          q: '¿Mis clientes necesitan la app para reservar?',
          a: 'No. Abren tu enlace de reservas, eligen un servicio y una hora libre, y ponen su nombre y un teléfono o correo. Sin cuenta y sin descargar nada.',
        },
        {
          q: '¿La página de reservas cuesta algo?',
          a: 'No. El enlace de reservas, el calendario, las confirmaciones y los recordatorios para tus clientes son gratis, sin cargo por reserva. Premium agrega tu logo y colores, citas recurrentes y una página para toda la barbería.',
        },
        {
          q: '¿En qué se diferencia de las apps de reservas?',
          a: "Las apps de reservas giran alrededor de las citas y los pagos con tarjeta. Barber's Book gira alrededor de lo que ganas y lo que te queda, y nunca maneja el dinero. Muchos barberos usan las dos.",
        },
        {
          q: '¿Está en español?',
          a: 'Sí. La app, la página de reservas y los mensajes que reciben tus clientes funcionan en español y en inglés.',
        },
        {
          q: '¿En qué teléfonos funciona?',
          a: 'En iPhone y iPad desde el App Store, y en teléfonos Android desde Google Play.',
        },
        {
          q: '¿Qué pasa con mi historial en la versión gratis?',
          a: 'No se borra nada. La versión gratis muestra este mes y el pasado en Dinero. Lo anterior queda guardado y vuelve a verse con Premium.',
        },
        {
          q: '¿Puedo sacar mis datos?',
          a: 'Sí. Puedes mandarte una exportación por correo. La versión gratis incluye una exportación al año y con Premium no hay límite.',
        },
        {
          q: "¿Quién hace Barber's Book y cómo contacto a soporte?",
          a: "Barber's Book es de EAN Solutions LLC. Escribe a support@thebarbersbook.com.",
        },
      ],
    },
  },
}

export default es
