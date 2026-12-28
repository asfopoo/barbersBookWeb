import { Link } from 'react-router-dom'
import { LegalShell } from '../components/LegalShell'
import { LEGAL_PATH } from '../legal/pages'

// The Privacy Policy in Spanish: a translation of PrivacyPolicy.tsx, piece for
// piece (src/legalPages.test.ts compares them). Change the English first, then
// say the same here.
export default function PrivacyPolicyEs() {
  return (
    <LegalShell id="privacy" lang="es" title="Política de privacidad">
      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Introducción</h2>
        <p className="text-gray-700 mb-4">
          EAN Solutions LLC ("nosotros" o "nuestro") opera la aplicación móvil BarbersBook y los servicios relacionados (el "Servicio"). Esta Política de privacidad explica cómo recopilamos, usamos, divulgamos y protegemos tu información cuando usas nuestro Servicio.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">2. Información que recopilamos</h2>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">2.1 Información personal</h3>
        <p className="text-gray-700 mb-4">
          Recopilamos información directamente de dos grupos de usuarios: los barberos y otros profesionales de servicios que usan nuestra app para llevar su negocio, y los clientes finales que reservan citas con esos profesionales por medio de nuestro flujo de reservas en línea.
        </p>
        <p className="text-gray-700 mb-4">De los <strong>barberos y profesionales de servicios</strong> recopilamos:</p>
        <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
          <li>Información de la cuenta (nombre, correo electrónico, número de teléfono)</li>
          <li>Información del negocio (nombre de la barbería, servicios que ofreces, precios)</li>
          <li>Datos financieros (ingresos, gastos, cómo se pagó cada servicio, tu estructura de pago y los montos que registras como apartados para impuestos)</li>
          <li>Información de clientes que ingresas en la app (nombres, números de teléfono, correos electrónicos y notas sobre tus clientes), junto con el historial de visitas y el gasto de cada cliente, que armamos a partir de los servicios y las citas que registras</li>
          <li>Información de referidos (tu código de referido, quién te invitó y los barberos que invitaste)</li>
        </ul>
        <p className="text-gray-700 mb-4">De los <strong>clientes finales</strong> que reservan citas por medio del flujo de reservas recopilamos:</p>
        <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
          <li>Nombre, número de teléfono y correo electrónico</li>
          <li>Detalles de la cita (servicio elegido, hora, notas para el barbero)</li>
          <li>Estado del consentimiento para SMS y la fecha y hora en que se dio (cuando marcas la casilla de consentimiento en el formulario de reserva)</li>
        </ul>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">2.2 Información recopilada automáticamente</h3>
        <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
          <li>Información del dispositivo (tipo de dispositivo, sistema operativo)</li>
          <li>Datos de uso (funciones usadas, tiempo en la app)</li>
          <li>Registros del sistema (dirección IP, horas de acceso, errores), incluida la dirección IP usada al registrarte, que usamos para detectar autorreferidos y cuentas duplicadas</li>
          <li>Visitas a enlaces de invitación: cuando abres el enlace de invitación de un barbero o de un aliado, guardamos un hash unidireccional de tu dirección IP hasta por 3 días para que el código de invitación pueda aplicarse si te registras desde la misma red. No guardamos la dirección en sí para esto</li>
          <li>Software de publicidad en la app: La app no muestra anuncios. Sí incluye el software Mobile Ads de Google, que puede iniciarse al abrir la app y puede recopilar información sobre tu dispositivo, como un identificador de publicidad, según se describe en la política de privacidad de Google (consulta la Sección 10)</li>
        </ul>
        <p className="text-gray-700 mb-4">
          Nuestra <Link to={LEGAL_PATH.cookies.es} className="text-blue-600 hover:underline">Política de cookies</Link> detalla lo que nuestro sitio web, nuestras páginas de reservas y de fila de espera, y la app guardan en tu dispositivo.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">2.3 Pagos con tarjeta</h3>
        <p className="text-gray-700 mb-4">
          El Servicio no procesa pagos generales con tarjeta. La única excepción es la protección contra inasistencias, que permite a un cliente guardar una tarjeta al reservar con un barbero que usa esa protección. Stripe recopila y almacena los datos de la tarjeta. Nosotros recibimos y conservamos solo datos limitados de una tarjeta guardada: su marca, los últimos 4 dígitos, si es de crédito o de débito, el país donde se emitió y un identificador de Stripe que nos permite reconocer la misma tarjeta otra vez. Los conservamos, junto con el nombre y el número de teléfono dados para la reserva, para mostrar qué tarjeta está guardada, para cobrar un cargo por inasistencia que el cliente aceptó y para detectar fraude. Nunca almacenamos números de tarjeta completos. Para que se elimine una tarjeta guardada, escribe a <a href="mailto:support@thebarbersbook.com" className="text-blue-600 hover:underline">support@thebarbersbook.com</a>.
        </p>
        <p className="text-gray-700 mb-4">
          Un barbero que se suscribe a Premium Protect confirma su identidad una sola vez por medio de Stripe, mostrando una identificación oficial con foto y una selfie. Stripe recopila y almacena esas imágenes y las revisa, lo que incluye comparar el rostro de la selfie con la foto de la identificación. Nosotros no recibimos ni almacenamos las imágenes. Recibimos y conservamos el resultado de la verificación, el nombre que aparece en la identificación y el número de intentos, para confirmar a quién le pagamos y para detectar fraude.
        </p>
        <p className="text-gray-700 mb-4">
          Para detectar si un barbero cobra a su propia tarjeta, conservamos la dirección IP desde la que se guardó una tarjeta, y las redes desde las que se ha conectado la app de un barbero, hasta por 90 días.
        </p>
        <p className="text-gray-700 mb-4">
          Si antes conectaste una cuenta de pagos por medio de Stripe, Stripe sigue tratando los datos de esa cuenta, incluidos los pagos que recibes, los reembolsos y las disputas. Conservamos registros limitados de transacciones pasadas (montos, fechas, últimos 4 dígitos de la tarjeta) como parte de tu historial de ingresos. Nunca hemos almacenado números de tarjeta completos.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">2.4 Datos de SMS / mensajes de texto</h3>
        <p className="text-gray-700 mb-4">
          Cuando reservas una cita por medio de The Barbers Book y aceptas recibir mensajes de texto, recopilamos tu número de celular para enviarte SMS transaccionales: confirmaciones de reserva, recordatorios de cita y avisos si cambia la hora o el estado de tu cita. También registramos la fecha, la hora y el origen de tu consentimiento para mantener un historial de auditoría de cumplimiento.
        </p>
        <p className="text-gray-700 mb-4">
          <strong>No compartimos la información móvil.</strong> La información móvil (incluidos tu número de teléfono, tu consentimiento y los datos relacionados con SMS) no se compartirá con terceros ni con empresas afiliadas para fines de marketing o promoción. Todas las demás categorías de datos compartidos descritas en esta Política de privacidad excluyen los datos de aceptación (opt-in) y el consentimiento para recibir mensajes de texto. Esta información nunca se comparte con terceros para su propio marketing.
        </p>
        <p className="text-gray-700 mb-4">
          <strong>Proveedores de servicio de SMS.</strong> Usamos Twilio y/o AWS End User Messaging (Amazon SNS) para entregar mensajes de texto en nuestro nombre. Estos proveedores tratan tu número de teléfono únicamente para transmitir los mensajes que nosotros iniciamos y tienen prohibido por contrato usarlo para cualquier otro fin.
        </p>
        <p className="text-gray-700 mb-4">
          <strong>Darte de baja.</strong> Puedes dejar de recibir SMS en cualquier momento respondiendo <strong>STOP</strong> a cualquier mensaje. Responde <strong>HELP</strong> para recibir ayuda. Pueden aplicarse tarifas estándar de mensajes y datos.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">3. Cómo usamos tu información</h2>
        <p className="text-gray-700 mb-4">Usamos la información recopilada para:</p>
        <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
          <li>Ofrecer, mantener y mejorar nuestro Servicio</li>
          <li>Procesar transacciones y enviar información relacionada</li>
          <li>Enviar notificaciones sobre novedades de la fila de espera</li>
          <li>Dar soporte al cliente</li>
          <li>Supervisar y analizar patrones de uso</li>
          <li>Detectar y prevenir fraude o abuso</li>
          <li>Operar el programa de referidos, lo que incluye entregar meses gratis y prevenir abusos</li>
          <li>Enviar correos de primeros pasos y de producto, de los que puedes darte de baja en cualquier momento con el enlace que trae cada correo</li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">4. Cómo compartimos y divulgamos los datos</h2>
        <p className="text-gray-700 mb-4">Podemos compartir tu información con:</p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">Proveedores de servicios</h3>
        <p className="text-gray-700 mb-4">Proveedores externos que prestan servicios en nuestro nombre:</p>
        <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
          <li><strong>AWS:</strong> Alojamiento en la nube, almacenamiento (S3), correo electrónico (SES) y entrega de SMS (AWS End User Messaging / SNS)</li>
          <li><strong>Twilio:</strong> Entrega de SMS (confirmaciones y recordatorios transaccionales de reservas)</li>
          <li><strong>PostHog:</strong> Analítica e información sobre el producto</li>
          <li><strong>Sentry:</strong> Seguimiento y monitoreo de errores</li>
          <li><strong>RevenueCat:</strong> Gestión de suscripciones, lo que incluye verificar si te suscribes por medio del App Store de Apple o de Google Play y si tu suscripción se renueva, para poder entregar las recompensas por referidos</li>
          <li><strong>Apple y Google:</strong> Procesan las compras de tu suscripción. Cuando ganas una recompensa por referidos, podemos pedirle a Google Play que mueva tu fecha de renovación, o a Apple que aplique una oferta promocional que canjeas en la app.</li>
        </ul>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">Requisitos legales</h3>
        <p className="text-gray-700 mb-4">
          Podemos divulgar información cuando la ley lo exija o para proteger nuestros derechos.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">Transferencias del negocio</h3>
        <p className="text-gray-700 mb-4">
          En relación con una fusión, venta o adquisición de nuestro negocio.
        </p>

        <p className="text-gray-700 mb-4 font-semibold">
          No vendemos tu información personal a terceros.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Seguridad de los datos</h2>
        <p className="text-gray-700 mb-4">
          Aplicamos medidas técnicas y organizativas adecuadas para proteger tu información, entre ellas:
        </p>
        <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
          <li>Cifrado de los datos en tránsito y en reposo</li>
          <li>Servidores y bases de datos seguros</li>
          <li>Controles de acceso y autenticación</li>
          <li>Auditorías de seguridad periódicas</li>
        </ul>
        <p className="text-gray-700 mb-4">
          Sin embargo, ningún método de transmisión por Internet es 100% seguro. No podemos garantizar una seguridad absoluta.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">6. Tus derechos</h2>
        <p className="text-gray-700 mb-4">Tienes derecho a:</p>
        <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
          <li>Acceder a tu información personal</li>
          <li>Corregir información inexacta</li>
          <li>Solicitar que se elimine tu información</li>
          <li>Exportar tus datos</li>
          <li>Darte de baja de las comunicaciones de marketing</li>
          <li>Retirar tu consentimiento en cualquier momento</li>
        </ul>
        <p className="text-gray-700 mb-4">
          Para ejercer estos derechos, escríbenos a support@thebarbersbook.com o usa los ajustes de la app.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">7. Conservación de los datos</h2>
        <p className="text-gray-700 mb-4">
          Conservamos tu información durante el tiempo necesario para ofrecer nuestro Servicio y cumplir con las obligaciones legales. Puedes solicitar que se elimine tu cuenta en cualquier momento desde los ajustes de la app. Después de la eliminación, borraremos tu información personal en un plazo de 30 días, salvo cuando la ley exija conservarla.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">8. Privacidad de los menores</h2>
        <p className="text-gray-700 mb-4">
          Nuestro Servicio no está dirigido a menores de 13 años. No recopilamos a sabiendas información de menores de 13 años. Si crees que hemos recopilado información de un menor de 13 años, contáctanos de inmediato.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">9. Transferencias internacionales de datos</h2>
        <p className="text-gray-700 mb-4">
          Tu información puede transferirse a los Estados Unidos y a otros países, y tratarse allí. Nos aseguramos de que existan las garantías adecuadas para esas transferencias, en cumplimiento de las leyes de protección de datos aplicables.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">10. Servicios de terceros</h2>
        <p className="text-gray-700 mb-4">
          Nuestro Servicio usa servicios de terceros que tienen sus propias políticas de privacidad:
        </p>
        <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
          <li>Stripe (tarjetas guardadas para la protección contra inasistencias, verificaciones de identidad de barberos y cuentas de pagos conectadas): <a href="https://stripe.com/privacy" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">https://stripe.com/privacy</a></li>
          <li>RevenueCat (suscripciones): <a href="https://www.revenuecat.com/privacy" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">https://www.revenuecat.com/privacy</a></li>
          <li>AWS (alojamiento y almacenamiento): <a href="https://aws.amazon.com/privacy" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">https://aws.amazon.com/privacy</a></li>
          <li>PostHog (analítica): <a href="https://posthog.com/privacy" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">https://posthog.com/privacy</a></li>
          <li>Sentry (seguimiento de errores): <a href="https://sentry.io/privacy" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">https://sentry.io/privacy</a></li>
          <li>Google (el software Mobile Ads incluido en la app y las tipografías de nuestro sitio web): <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">https://policies.google.com/privacy</a></li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">11. Cambios a esta política</h2>
        <p className="text-gray-700 mb-4">
          Podemos actualizar esta Política de privacidad de vez en cuando. Te avisaremos de cualquier cambio importante publicando la nueva política en la app y actualizando la fecha de "Última actualización". Si sigues usando el Servicio después de los cambios, aceptas la política actualizada.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">12. Contáctanos</h2>
        <p className="text-gray-700 mb-4">
          Si tienes preguntas sobre esta Política de privacidad, escríbenos a:
        </p>
        <p className="text-gray-700">
          <strong>EAN Solutions LLC</strong><br />
          Correo electrónico: support@thebarbersbook.com<br />
          Soporte: support@thebarbersbook.com
        </p>
      </section>
    </LegalShell>
  )
}
