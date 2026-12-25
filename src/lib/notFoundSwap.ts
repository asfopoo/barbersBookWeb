// 404.html is one file for every wrong address, so the host cannot serve it
// in the visitor's language. The build writes the Spanish page into it as a
// <template>, and the lines below, pasted into the file, show that page
// before anything is drawn when the address or the browser asks for Spanish.

export const NOT_FOUND_ES_ID = 'not-found-es'

// Pasted into the page as source, so it may use nothing from outside itself.
// The rule is the one in notFoundLang (lang.ts); a test keeps the two in step.
export function showSpanishNotFound(doc: Document, pathname: string, language: string | undefined): void {
  const spanish =
    pathname === '/es' || pathname.indexOf('/es/') === 0 || (language || '').toLowerCase().indexOf('es') === 0
  const copy = doc.getElementById('not-found-es')
  const root = doc.getElementById('root')
  if (!spanish || !copy || !root) return

  root.innerHTML = copy.innerHTML
  doc.documentElement.lang = 'es'
  doc.title = copy.getAttribute('data-title') || doc.title
  const description = doc.querySelector('meta[name="description"]') as HTMLMetaElement | null
  if (description) description.content = copy.getAttribute('data-description') || description.content
}
