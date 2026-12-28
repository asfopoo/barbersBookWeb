import { Link } from 'react-router-dom'
import { LegalShell } from '../components/LegalShell'
import { LEGAL_PATH } from '../legal/pages'

// The Cookie Policy in Spanish: a translation of CookiePolicy.tsx, piece for
// piece (src/legalPages.test.ts compares them). Change the English first, then
// say the same here.
export default function CookiePolicyEs() {
  return (
    <LegalShell id="cookies" lang="es" title="Política de cookies">
      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Qué cubre esta política</h2>
        <p className="text-gray-700 mb-4">
          EAN Solutions LLC ("nosotros" o "nuestro") opera Barber's Book: el sitio web thebarbersbook.com, las páginas de reservas y de fila de espera que un barbero comparte con sus clientes en app.thebarbersbook.com, y la app móvil Barber's Book. Esta política explica qué guarda cada uno en tu dispositivo y por qué. Nuestra <Link to={LEGAL_PATH.privacy.es} className="text-blue-600 hover:underline">Política de privacidad</Link> cubre el resto de cómo tratamos tus datos.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">2. Qué son las cookies</h2>
        <p className="text-gray-700 mb-4">
          Una cookie es un archivo pequeño que un sitio web guarda en tu navegador. Un sitio web también puede guardar pequeños datos en el almacenamiento de tu navegador, y una app guarda información en tu teléfono. En esta política, "cookies" se refiere a todo esto.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">3. Qué usamos</h2>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">3.1 En nuestro sitio web (thebarbersbook.com)</h3>
        <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
          <li><strong>Analítica (PostHog):</strong> Una cookie y una entrada en el almacenamiento de tu navegador le dan a tu navegador un identificador aleatorio. Con él contamos las visitas y vemos qué páginas se leen y qué botones se tocan, para mejorar el sitio. Si una página falla, recibimos un informe del error. No grabamos tu pantalla.</li>
          <li><strong>Práctica para el examen:</strong> La página de práctica para el examen de barbero guarda tu progreso en el almacenamiento de tu navegador: qué preguntas ya viste, cuáles fallaste y la ronda en la que vas. Así la siguiente ronda trae preguntas nuevas y no pierdes tu lugar si recargas la página.</li>
        </ul>
        <p className="text-gray-700 mb-4">
          No ponemos cookies de publicidad en el sitio web.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">3.2 En las páginas de reservas y de fila de espera (app.thebarbersbook.com)</h3>
        <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
          <li><strong>Analítica (PostHog):</strong> Igual que en el sitio web.</li>
          <li><strong>Tu idioma:</strong> Si cambias una página entre inglés y español, el almacenamiento de tu navegador recuerda tu elección.</li>
          <li><strong>Tu lugar en una fila de espera:</strong> Cuando te unes a una fila de espera, el almacenamiento de tu navegador guarda el código de registro de tu lugar en la fila. Se borra si sales de la fila de espera.</li>
          <li><strong>Traer el historial de pagos:</strong> Cuando un barbero abre su enlace de un solo uso para traer su historial de pagos a la app, el almacenamiento de esa pestaña del navegador mantiene la sesión iniciada en esa página hasta que la sesión termine o se cierre la pestaña.</li>
          <li><strong>Ingreso de tarjeta (Stripe):</strong> Cuando una página pide una tarjeta, el formulario de tarjeta viene de Stripe. Stripe pone sus propias cookies para ayudar a prevenir el fraude. No vemos ni guardamos el número completo de tu tarjeta.</li>
        </ul>
        <p className="text-gray-700 mb-4">
          No ponemos cookies de publicidad en estas páginas.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">3.3 En la app móvil</h3>
        <p className="text-gray-700 mb-4">
          Una app no usa cookies de navegador, pero guarda información en tu teléfono:
        </p>
        <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
          <li><strong>Inicio de sesión:</strong> Un token que mantiene tu sesión iniciada, y tus ajustes.</li>
          <li><strong>Analítica (PostHog):</strong> Para ver qué funciones se usan y así mejorar la app.</li>
          <li><strong>Informes de errores (Sentry):</strong> Para encontrar y corregir fallas.</li>
          <li><strong>Suscripciones (RevenueCat):</strong> Para saber si te suscribes por medio del App Store de Apple o de Google Play.</li>
          <li><strong>Publicidad:</strong> La app no muestra anuncios. Sí incluye el software Mobile Ads de Google, que puede iniciarse al abrir la app y puede recopilar información sobre tu dispositivo, como un identificador de publicidad, según se describe en la <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Política de privacidad de Google</a>. Si algún día empezamos a mostrar anuncios, actualizaremos esta política antes.</li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">4. Solicitudes a otras empresas</h2>
        <p className="text-gray-700 mb-4">
          El sitio web carga sus tipografías desde Google Fonts. Google dice que su servicio de tipografías no pone cookies. Como con cualquier solicitud que hace tu navegador, Google ve tu dirección IP.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Tus opciones</h2>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">5.1 En tu navegador</h3>
        <p className="text-gray-700 mb-4">
          Los ajustes de tu navegador te permiten ver, bloquear y borrar las cookies y la información guardada. Si las bloqueas o las borras, es posible que algunas partes de nuestro sitio web y de las páginas de reservas y de fila de espera no funcionen como se espera. Por ejemplo, una página podría no recordar tu idioma o tu progreso en la práctica para el examen.
        </p>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">5.2 En tu teléfono</h3>
        <p className="text-gray-700 mb-4">
          La configuración de tu teléfono controla el rastreo y el identificador de publicidad:
        </p>
        <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
          <li><strong>iOS:</strong> Configuración → Privacidad y seguridad → Rastreo</li>
          <li><strong>Android:</strong> Configuración → Privacidad → Anuncios (la ruta cambia según el teléfono)</li>
        </ul>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">5.3 No rastrear (Do Not Track)</h3>
        <p className="text-gray-700 mb-4">
          Algunos navegadores pueden enviar una señal de "No rastrear" (Do Not Track). No existe un estándar acordado para responderla, y no cambiamos lo que recopilamos cuando recibimos una.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">6. Cambios a esta política</h2>
        <p className="text-gray-700 mb-4">
          Podemos actualizar esta Política de cookies cuando cambie lo que usamos. Publicaremos la nueva versión en esta página con una fecha nueva.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">7. Contacto</h2>
        <p className="text-gray-700 mb-4">
          Si tienes preguntas sobre esta política, escríbenos a:
        </p>
        <p className="text-gray-700">
          <strong>EAN Solutions LLC</strong><br />
          Correo electrónico: support@thebarbersbook.com
        </p>
      </section>
    </LegalShell>
  )
}
