import { Link } from 'react-router-dom'
import { LegalShell } from '../components/LegalShell'
import { LEGAL_PATH } from '../legal/pages'

// The Terms of Service in Spanish: a translation of TermsOfService.tsx, piece
// for piece (src/legalPages.test.ts compares them). Change the English first,
// then say the same here.
//
// Section 6.1 gives the United States price of Premium in dollars, as the
// English does. The Spanish marketing pages give no dollar figure for Premium
// (most Spanish readers pay a local price), but a contract has to say what the
// English contract says, and this sentence names the country it applies to.
export default function TermsOfServiceEs() {
  return (
    <LegalShell id="terms" lang="es" title="Términos del servicio">
      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Aceptación de los términos</h2>
        <p className="text-gray-700 mb-4">
          Al acceder a BarbersBook (el "Servicio"), operado por EAN Solutions LLC (la "Empresa", "nosotros" o "nuestro"), o al usarlo, aceptas quedar obligado por estos Términos del servicio. Si no estás de acuerdo con estos términos, no uses el Servicio.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">2. Descripción del servicio</h2>
        <p className="text-gray-700 mb-4">
          BarbersBook es una aplicación móvil que ofrece herramientas para que los barberos y profesionales de salón puedan:
        </p>
        <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
          <li>Registrar ingresos y gastos</li>
          <li>Administrar servicios y precios</li>
          <li>Operar una fila de espera digital</li>
          <li>Administrar citas y reservas en línea</li>
          <li>Ver estadísticas y análisis</li>
          <li>Administrar la información de sus clientes</li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">3. Cuentas de usuario</h2>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">3.1 Registro</h3>
        <p className="text-gray-700 mb-4">
          Debes crear una cuenta para usar el Servicio. Aceptas dar información exacta, actual y completa al registrarte y actualizarla cuando sea necesario.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">3.2 Seguridad de la cuenta</h3>
        <p className="text-gray-700 mb-4">
          Eres responsable de mantener la confidencialidad de las credenciales de tu cuenta y de toda la actividad que ocurra en ella. Debes avisarnos de inmediato de cualquier acceso no autorizado.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">3.3 Elegibilidad</h3>
        <p className="text-gray-700 mb-4">
          Debes tener al menos 18 años para usar el Servicio. Al usar el Servicio, declaras que cumples este requisito.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">4. Estimación de impuestos y cuentas de pagos</h2>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">4.1 Cuentas de pagos conectadas anteriormente</h3>
        <p className="text-gray-700 mb-4">
          El Servicio no ofrece procesamiento general de pagos con tarjeta dentro de la app. La única excepción es la protección contra inasistencias, descrita en la Sección 4.3. Si antes conectaste una cuenta de pagos por medio de Stripe, esa cuenta, incluido cualquier saldo restante, así como los pagos que recibes, los reembolsos y las disputas, sigue rigiéndose por el Acuerdo de cuenta conectada de Stripe (Stripe Connected Account Agreement), disponible en <a href="https://stripe.com/legal/connect-account" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">https://stripe.com/legal/connect-account</a>. Sigues siendo responsable de los reembolsos y las disputas de los pagos que procesaste.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">4.2 Funciones de estimación de impuestos</h3>
        <p className="text-gray-700 mb-4">
          Las funciones de estimación de impuestos que ofrece el Servicio son solo para fines informativos y de planificación. Estas funciones NO constituyen asesoría fiscal y NO deben usarse como base para presentar tus impuestos.
        </p>
        <p className="text-gray-700 mb-4">
          Los estimados de impuestos se basan en los ingresos y gastos que registras y en la estructura de pago que defines (como la parte de cada servicio que le corresponde a tu barbería). La tasa de impuestos que se aplica es una tasa que tú defines o, si le pides a la app que calcule tu tasa, una tasa calculada a partir de tus respuestas (como tu estado, cómo presentas tu declaración, tus hijos, y los salarios y el impuesto retenido de un empleo) y de nuestra lectura de las reglas federales y estatales de ese año fiscal. En ambos casos es un estimado. Tu obligación fiscal real depende de factores que aquí no se consideran, que incluyen, entre otros: ingresos que la app no conoce, deducciones detalladas, créditos que el estimado no cubre, e impuestos municipales y otros impuestos locales. Un estimado también puede estar equivocado si tus registros o tus respuestas están incompletos o desactualizados, o si una regla cambió después de que la leímos.
        </p>
        <p className="text-gray-700 mb-4">
          Los montos que registras como apartados para impuestos son solo un registro tuyo. No guardamos, movemos ni administramos dinero por ti. Las fechas de pago trimestral que muestra la app son las fechas generales de impuestos estimados federales de EE. UU., y se dan como recordatorio; tus propias fechas límite pueden ser distintas.
        </p>
        <p className="text-gray-700 mb-4">
          Recomendamos encarecidamente consultar a un profesional de impuestos calificado (contador público autorizado, agente registrado o abogado especializado en impuestos) para recibir orientación fiscal precisa para tu situación. La plataforma y sus operadores no son responsables de ninguna inexactitud en los estimados de impuestos ni de las consecuencias de confiar en ellos.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">4.3 Protección contra inasistencias</h3>
        <p className="text-gray-700 mb-4">
          La protección contra inasistencias permite a un barbero pedir a sus clientes que guarden una tarjeta al reservar en línea, y cobrar un cargo si un cliente falta a la cita. Es parte de la suscripción Premium Protect descrita en la Sección 6.1, que se vende en los Estados Unidos. También requiere una cuenta de Stripe conectada, que se rige por el Acuerdo de cuenta conectada de Stripe, y una verificación de identidad que se hace una sola vez, descrita más abajo. Podemos pausar o terminar el acceso de un barbero a la protección contra inasistencias en cualquier momento, incluso de forma automática cuando nuestros sistemas detectan actividad inusual con tarjetas. Una pausa no cancela tu suscripción: puedes cancelarla tú mismo como se describe en la Sección 6.4.
        </p>
        <p className="text-gray-700 mb-4">
          <strong>Si eres un barbero que usa la protección contra inasistencias:</strong>
        </p>
        <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
          <li>Tú eliges tu cargo entre los montos que ofrece la app. El cargo por una cita nunca es mayor que el precio del servicio reservado.</li>
          <li>Puedes cobrar el cargo solo cuando un cliente que guardó una tarjeta para esa cita no se presentó y no canceló antes de la hora límite de cancelación gratuita que se le mostró. No se puede cobrar una cita que fue cancelada, o que se movió a otra fecha u hora después de guardarse la tarjeta. El número de cargos que puedes cobrar en un día y en una semana es limitado.</li>
          <li>No nos quedamos con una parte de tus cargos. De cada cargo se descuentan los costos de procesamiento de la tarjeta, y el monto se te muestra en la app antes de que actives la función (actualmente el 3.5% del cargo más $0.50). El resto se paga a tu cuenta de Stripe conectada después de un período de retención, actualmente de 7 días.</li>
          <li>Antes de que a tus clientes se les pida una tarjeta, confirmas tu identidad una sola vez mostrando a Stripe una identificación oficial con foto y una selfie. Hasta que pases esa verificación, la protección contra inasistencias permanece desactivada, y tu suscripción continúa hasta que la canceles.</li>
          <li>Revisamos tu primer pago antes de enviártelo, lo que puede demorarlo. También podemos retener los pagos que te corresponden mientras revisamos la actividad de tu cuenta.</li>
          <li>Cobrar a una tarjeta que es tuya, o de alguien que actúa por ti, es un uso indebido. Nuestros sistemas buscan señales de ello y pueden pausar tu acceso mientras revisamos.</li>
          <li>Podemos reembolsar un cargo a un cliente cuando creamos que se cobró por error. Si un cargo se reembolsa o se disputa, tu parte no se paga, y si ya se pagó, puede retirarse de tu cuenta conectada.</li>
          <li>Eres responsable de cobrar solo a clientes que de verdad faltaron a su cita. Cobrar a clientes que sí se presentaron, que cancelaron a tiempo o a quienes tú rechazaste es un uso indebido y pone fin a tu acceso.</li>
        </ul>
        <p className="text-gray-700 mb-4">
          <strong>Si reservas con un barbero que usa la protección contra inasistencias:</strong>
        </p>
        <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
          <li>Se te pide guardar una tarjeta antes de que se confirme tu reserva. No se te cobra al guardarla.</li>
          <li>Al guardar la tarjeta autorizas al barbero, por medio de The Barber's Book, a cobrar el cargo por inasistencia que se te mostró al reservar si faltas a esa cita sin cancelar antes de la hora límite de cancelación gratuita que se te mostró. Puedes cancelar sin costo hasta esa hora con el enlace que viene en tu mensaje de texto de confirmación.</li>
          <li>Stripe recopila y almacena los datos de tu tarjeta. No vemos ni guardamos el número completo de tu tarjeta.</li>
          <li>La tarjeta queda guardada con ese barbero para que tu próxima reserva con él sea más rápida. Cada reserva posterior muestra su propio cargo y su hora límite de cancelación gratuita antes de que la confirmes.</li>
          <li>Para que se elimine una tarjeta guardada, o para cuestionar un cobro, escribe a <a href="mailto:support@thebarbersbook.com" className="text-blue-600 hover:underline">support@thebarbersbook.com</a>.</li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Servicio de SMS / mensajes de texto</h2>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">5.1 Descripción del programa</h3>
        <p className="text-gray-700 mb-4">
          Cuando aceptas recibir mensajes de texto durante el flujo de reservas en app.thebarbersbook.com, The Barbers Book envía mensajes de texto transaccionales para confirmar tu cita, enviarte recordatorios y avisarte de cualquier cambio. Los SMS son estrictamente transaccionales. No enviamos mensajes de marketing.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">5.2 Consentimiento</h3>
        <p className="text-gray-700 mb-4">
          Das tu consentimiento para recibir SMS al marcar la casilla de consentimiento en el formulario de reserva. El consentimiento no es una condición para reservar; puedes completar una reserva y elegir correo electrónico o ninguna notificación.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">5.3 Frecuencia de los mensajes</h3>
        <p className="text-gray-700 mb-4">
          La frecuencia de los mensajes varía y suele ser de 1 a 3 mensajes por cita.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">5.4 Tarifas de mensajes y datos</h3>
        <p className="text-gray-700 mb-4">
          Pueden aplicarse tarifas estándar de mensajes y datos, según el plan de tu compañía de telefonía celular. The Barbers Book no es responsable de los cargos de tu compañía.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">5.5 Darte de baja</h3>
        <p className="text-gray-700 mb-4">
          Puedes dejar de recibir SMS en cualquier momento respondiendo <strong>STOP</strong> a cualquier mensaje. Responde <strong>HELP</strong> para recibir ayuda, o escríbenos a support@thebarbersbook.com. Después de que respondas STOP, dejaremos de enviar mensajes de texto a tu número, aunque es posible que recibas un último mensaje de confirmación.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">5.6 Aviso sobre las compañías de telefonía</h3>
        <p className="text-gray-700 mb-4">
          Las compañías de telefonía celular no son responsables de los mensajes demorados o no entregados.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">5.7 Privacidad</h3>
        <p className="text-gray-700 mb-4">
          Para saber cómo tratamos los datos de SMS, consulta nuestra <Link to={LEGAL_PATH.privacy.es} className="text-blue-600 hover:underline">Política de privacidad</Link>.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">6. Suscripción y facturación</h2>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">6.1 Planes de suscripción</h3>
        <p className="text-gray-700 mb-4">
          Ofrecemos un plan Gratis y dos suscripciones de pago, Premium y Premium Protect. En los Estados Unidos, Premium cuesta $4.99 al mes y Premium Protect cuesta $12.99 al mes. Premium Protect se vende solo en los Estados Unidos. En otros países, el precio de Premium se fija por país y moneda, y tu tienda de apps te lo muestra antes de suscribirte. Las suscripciones de pago se cobran de forma recurrente cada mes por medio de la tienda de apps que elijas (App Store de Apple o Google Play Store).
        </p>
        <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
          <li><strong>Gratis:</strong> Registro ilimitado de ingresos y propinas, registro de gastos, lo que te queda del mes actual y del anterior, un estimado de impuestos al día, tu enlace de reservas y tu fila de espera para clientes sin cita, tu lista de clientes con sus visitas recientes y la administración de servicios.</li>
          <li><strong>Premium:</strong> Todo lo de Gratis, más historial ilimitado (incluido el historial de lo que te queda y la vista anual), control del apartado para impuestos, clientes que deben volver e historial completo de visitas de cada cliente, citas recurrentes, exportación de datos ilimitada, ubicaciones adicionales de barbería, texto personalizado para los mensajes de texto y correos que reciben tus clientes, y la marca de tu barbería en todo lo que ven tus clientes (página de reservas, fila de espera, mensajes de texto, correos).</li>
          <li><strong>Premium Protect:</strong> Todo lo de Premium, más la protección contra inasistencias, como se describe en la Sección 4.3.</li>
        </ul>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">6.2 Prueba gratis</h3>
        <p className="text-gray-700 mb-4">
          Los nuevos suscriptores de Premium pueden ser elegibles para una prueba gratis de 14 días. La elegibilidad la determina el App Store de Apple o Google Play, y por lo general se limita a usuarios que no se han suscrito antes a Premium. La prueba comienza cuando inicias la suscripción. Si no cancelas antes de que termine el período de prueba de 14 días, tu suscripción se convertirá automáticamente en una suscripción Premium de pago al precio mensual que tu tienda de apps te mostró cuando iniciaste la prueba, y se cobrará al método de pago que tienes registrado en la tienda de apps. Puedes cancelar en cualquier momento durante la prueba desde los ajustes de tu cuenta en la tienda de apps para evitar el cobro. Premium Protect no tiene prueba gratis: el cobro empieza el día que te suscribes.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">6.3 Renovación automática</h3>
        <p className="text-gray-700 mb-4">
          Las suscripciones de pago se renuevan automáticamente cada mes hasta que se cancelen. Tu tienda de apps cobrará la renovación a tu método de pago dentro de las 24 horas anteriores al final del período en curso. Puedes administrar y cancelar la renovación automática en los ajustes de tu cuenta en la tienda de apps.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">6.4 Cancelación</h3>
        <p className="text-gray-700 mb-4">
          Puedes cancelar tu suscripción en cualquier momento desde los ajustes de tu cuenta en la tienda de apps. Las cancelaciones surten efecto al final del período de facturación en curso; conservas lo que incluye tu suscripción hasta que ese período termine. Si cambias entre Premium y Premium Protect, tu tienda de apps hace el cambio y se encarga de cualquier crédito por el tiempo que ya pagaste. Los reembolsos se manejan según la política de reembolsos de la tienda de apps.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">6.5 Recompensas por referidos</h3>
        <p className="text-gray-700 mb-4">
          Puedes invitar a otros barberos al Servicio con tu código o enlace de referido. Cuando un barbero que invitaste se registra con tu código y se vuelve activo, lo que actualmente significa registrar al menos 5 servicios en al menos 2 días distintos dentro de los 30 días siguientes a su registro, tú y el barbero invitado ganan cada uno un mes gratis (30 días) de Premium. Puedes ganar hasta 12 meses gratis por referidos.
        </p>
        <p className="text-gray-700 mb-4">Cómo recibes un mes gratis depende de cómo pagas Premium:</p>
        <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
          <li>Si no pagas Premium por medio de una tienda de apps, agregamos 30 días de Premium gratis a tu cuenta.</li>
          <li>Si te suscribes por medio de Google Play, le pedimos a Google Play que atrase 30 días tu próxima fecha de renovación, para que no se te cobre ese mes.</li>
          <li>Si te suscribes por medio del App Store de Apple, el mes gratis se guarda en tu cuenta. Puedes canjearlo en la app, y Apple lo aplica a una próxima renovación para que no se te cobre ese período. Si tu suscripción termina antes de que se haya aplicado un mes guardado, agregamos ese tiempo guardado a tu cuenta como Premium gratis.</li>
        </ul>
        <p className="text-gray-700 mb-4">
          Los meses gratis no tienen valor en efectivo y no se pueden transferir, vender ni intercambiar. No modifican las condiciones de cobro de tu tienda de apps para ningún otro período. Podemos revisar los referidos y retener, demorar o revertir las recompensas que razonablemente creamos que involucran autorreferidos, cuentas duplicadas o falsas, u otro abuso del programa. Podemos cambiar o terminar el programa de referidos en cualquier momento; los meses gratis que hayas ganado antes de un cambio se respetarán.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">7. Uso aceptable</h2>
        <p className="text-gray-700 mb-4">Te comprometes a no:</p>
        <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
          <li>Usar el Servicio para ningún fin ilegal</li>
          <li>Violar leyes o reglamentos</li>
          <li>Procesar transacciones fraudulentas</li>
          <li>Infringir derechos de propiedad intelectual</li>
          <li>Transmitir código malicioso o virus</li>
          <li>Intentar obtener acceso no autorizado al Servicio</li>
          <li>Interferir con el uso del Servicio por parte de otros usuarios</li>
          <li>Extraer o recolectar datos del Servicio</li>
          <li>Hacerte pasar por otra persona o entidad</li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">8. Contenido del usuario</h2>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">8.1 Tu contenido</h3>
        <p className="text-gray-700 mb-4">
          Conservas la propiedad de todo el contenido que envías al Servicio (datos de ingresos, información de clientes, etc.). Nos otorgas una licencia para usar, almacenar y tratar ese contenido con el fin de prestar el Servicio.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">8.2 Responsabilidad</h3>
        <p className="text-gray-700 mb-4">
          Eres responsable de la exactitud y la legalidad de tu contenido. Debes tener derecho a compartir cualquier información de clientes que ingreses en el Servicio.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">9. Propiedad intelectual</h2>
        <p className="text-gray-700 mb-4">
          El Servicio, incluidos su diseño, sus funciones y su contenido, es propiedad de EAN Solutions LLC y está protegido por las leyes de derechos de autor, de marcas y otras leyes. No puedes copiar, modificar ni distribuir ninguna parte del Servicio sin nuestro permiso.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">10. Exención de garantías</h2>
        <p className="text-gray-700 mb-4">
          EL SERVICIO SE OFRECE "TAL CUAL" Y "SEGÚN DISPONIBILIDAD", SIN GARANTÍAS DE NINGÚN TIPO. NO GARANTIZAMOS QUE EL SERVICIO SEA ININTERRUMPIDO, SEGURO O LIBRE DE ERRORES. USAS EL SERVICIO BAJO TU PROPIO RIESGO.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">11. Limitación de responsabilidad</h2>
        <p className="text-gray-700 mb-4">
          EN LA MÁXIMA MEDIDA PERMITIDA POR LA LEY, EAN SOLUTIONS LLC NO SERÁ RESPONSABLE DE NINGÚN DAÑO INDIRECTO, INCIDENTAL, ESPECIAL, CONSECUENTE O PUNITIVO, NI DE NINGUNA PÉRDIDA DE GANANCIAS O INGRESOS, YA SEA QUE SE INCURRA EN ELLA DE FORMA DIRECTA O INDIRECTA, NI DE NINGUNA PÉRDIDA DE DATOS O DE USO, NI DE OTRAS PÉRDIDAS INTANGIBLES.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">12. Indemnización</h2>
        <p className="text-gray-700 mb-4">
          Aceptas indemnizar y mantener indemne a EAN Solutions LLC frente a cualquier reclamación, daño o gasto que surja de tu uso del Servicio o de tu incumplimiento de estos Términos.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">13. Terminación</h2>
        <p className="text-gray-700 mb-4">
          Podemos suspender o cancelar tu cuenta en cualquier momento si incumples estos Términos o por cualquier otro motivo. Puedes eliminar tu cuenta en cualquier momento desde los ajustes de la app.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">14. Ley aplicable</h2>
        <p className="text-gray-700 mb-4">
          Estos Términos se rigen por las leyes de los Estados Unidos, sin tener en cuenta las disposiciones sobre conflicto de leyes. Cualquier disputa se resolverá en los tribunales correspondientes.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">15. Cambios a los términos</h2>
        <p className="text-gray-700 mb-4">
          Podemos modificar estos Términos en cualquier momento. Te avisaremos de los cambios importantes por correo electrónico o por medio del Servicio. Si sigues usando el Servicio después de los cambios, aceptas los nuevos Términos.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">16. Información de contacto</h2>
        <p className="text-gray-700 mb-4">
          Si tienes preguntas sobre estos Términos, escríbenos a:
        </p>
        <p className="text-gray-700">
          <strong>EAN Solutions LLC</strong><br />
          Correo electrónico: support@thebarbersbook.com
        </p>
      </section>
    </LegalShell>
  )
}
