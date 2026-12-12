import { useEffect } from 'react'
import { track } from '../lib/analytics'

// Stripe sends a barber here when they finish the photo ID check for no-show
// protection (the server sets this page as the check's return address). The
// check opened in their browser, so this page has one job: get them back into
// the app, where the Booking screen asks how the check ended.
export const ID_CHECK_RETURN_PATH = '/id-check-return'

const APP_LINK = 'barbersbook://booking-settings'

const COPY = {
  en: {
    title: "ID check sent | Barber's Book",
    heading: 'Your ID check was sent',
    body: 'Checking it usually takes a minute or two. Go back to the app to see the answer.',
    button: "Open Barber's Book",
    note: 'If the button does nothing, open the app yourself. You can close this tab.',
  },
  es: {
    title: "Verificación enviada | Barber's Book",
    heading: 'Enviamos tu verificación de identidad',
    body: 'Revisarla suele tardar uno o dos minutos. Vuelve a la app para ver la respuesta.',
    button: "Abrir Barber's Book",
    note: 'Si el botón no hace nada, abre la app por tu cuenta. Puedes cerrar esta pestaña.',
  },
}

// The barber's phone language, since the app they came from follows it too.
function pageLanguage(): 'en' | 'es' {
  if (typeof navigator === 'undefined') return 'en'
  return (navigator.language || '').toLowerCase().startsWith('es') ? 'es' : 'en'
}

export default function IdCheckReturn() {
  const lang = pageLanguage()
  const copy = COPY[lang]

  useEffect(() => {
    document.title = copy.title
    document.documentElement.lang = lang
    track('id_check_return_viewed', { lang })
    // Try the app right away. A browser that wants a tap first ignores this,
    // and the button below is that tap.
    window.location.href = APP_LINK
  }, [copy.title, lang])

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-blue-950 text-white">
      <nav className="container mx-auto px-4 sm:px-6 py-6">
        <a href="/" className="text-2xl font-bold">
          ✂️ Barber's Book
        </a>
      </nav>

      <main className="container mx-auto px-4 sm:px-6 pb-20 pt-10 max-w-xl text-center">
        <div className="w-16 h-16 bg-green-500/15 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold leading-tight mb-4">{copy.heading}</h1>
        <p className="text-lg text-gray-300 leading-relaxed mb-8">{copy.body}</p>

        <a
          href={APP_LINK}
          onClick={() => track('id_check_return_open_tapped', { lang })}
          className="inline-block bg-blue-600 hover:bg-blue-500 text-white font-semibold px-8 py-4 rounded-full transition"
        >
          {copy.button}
        </a>

        <p className="text-sm text-gray-400 mt-6">{copy.note}</p>
      </main>
    </div>
  )
}
