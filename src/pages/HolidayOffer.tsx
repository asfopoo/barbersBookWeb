import { useEffect } from 'react'
import { track } from '../lib/analytics'

// The button in the holiday offer email lands here: mail apps do not open
// barbersbook:// links, so this page does it. The offer itself is in the app,
// and the app decides who gets it.
export const HOLIDAY_OFFER_PATH = '/holiday-offer'

const APP_LINK = 'barbersbook://holiday-offer?surface=email'

// January 4 is the last day, by the barber's own clock.
const ENDS = new Date(2027, 0, 5)

const COPY = {
  en: {
    title: "Premium 60% off | Barber's Book",
    heading: 'Your holiday deal is in the app',
    body: 'Until January 4, Premium is 60% off for your first 3 months. Open the app to get it.',
    endedHeading: 'This holiday deal has ended',
    endedBody: 'It ran until January 4. You can still see what Premium does in the app.',
    button: "Open Barber's Book",
    note: 'Nothing happens? Use the phone that has the app: open it, go to Money and tap Year.',
  },
  es: {
    title: "Premium con 60% de descuento | Barber's Book",
    heading: 'Tu oferta de fin de año está en la app',
    body: 'Hasta el 4 de enero, Premium tiene 60% de descuento en tus primeros 3 meses. Abre la app para obtenerla.',
    endedHeading: 'Esta oferta de fin de año terminó',
    endedBody: 'Duró hasta el 4 de enero. Todavía puedes ver en la app lo que hace Premium.',
    button: "Abrir Barber's Book",
    note: '¿No pasa nada? Usa el teléfono que tiene la app: ábrela, ve a Dinero y toca Año.',
  },
}

// The email says which language it was written in. Otherwise the phone's.
function pageLanguage(): 'en' | 'es' {
  if (typeof window === 'undefined') return 'en'
  const asked = new URLSearchParams(window.location.search).get('lang')
  if (asked === 'en' || asked === 'es') return asked
  return (navigator.language || '').toLowerCase().startsWith('es') ? 'es' : 'en'
}

export default function HolidayOffer() {
  const lang = pageLanguage()
  const copy = COPY[lang]
  const ended = new Date() >= ENDS

  useEffect(() => {
    document.title = copy.title
    document.documentElement.lang = lang
    track('holiday_offer_link_viewed', { lang, ended })
    // Try the app right away. A browser that wants a tap first ignores this,
    // and the button below is that tap.
    if (!ended) window.location.href = APP_LINK
  }, [copy.title, lang, ended])

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-blue-950 text-white">
      <nav className="container mx-auto px-4 sm:px-6 py-6">
        <a href="/" className="text-2xl font-bold">
          ✂️ Barber's Book
        </a>
      </nav>

      <main className="container mx-auto px-4 sm:px-6 pb-20 pt-10 max-w-xl text-center">
        <h1 className="text-3xl sm:text-4xl font-bold leading-tight mb-4">{ended ? copy.endedHeading : copy.heading}</h1>
        <p className="text-lg text-gray-300 leading-relaxed mb-8">{ended ? copy.endedBody : copy.body}</p>

        <a
          href={APP_LINK}
          onClick={() => track('holiday_offer_link_open_tapped', { lang, ended })}
          className="inline-block bg-blue-600 hover:bg-blue-500 text-white font-semibold px-8 py-4 rounded-full transition"
        >
          {copy.button}
        </a>

        {!ended && <p className="text-sm text-gray-400 mt-6">{copy.note}</p>}
      </main>
    </div>
  )
}
