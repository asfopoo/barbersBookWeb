import type { Lang } from '../i18n'

// For pages that are not tied to one language by their address: the browser's
// own language decides. `language` is navigator.language.
export function browserLang(language: string | undefined): Lang {
  return (language || '').toLowerCase().startsWith('es') ? 'es' : 'en'
}

// The not-found page is Spanish under /es, and anywhere for a Spanish browser.
export function notFoundLang(pathname: string, language: string | undefined): Lang {
  if (pathname === '/es' || pathname.startsWith('/es/')) return 'es'
  return browserLang(language)
}
