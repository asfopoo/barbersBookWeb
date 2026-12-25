// 404.html is one file for every wrong address, so the host cannot serve it
// in the visitor's language. The build writes the Spanish page into it as a
// <template>, and the lines below, pasted into the file, show that page
// before anything else is drawn when the address or the browser asks for
// Spanish.
//
// Two steps, because the Spanish copy sits at the end of the file and on a
// slow line the English page above it could be drawn first: a line in the
// head holds the page back for a Spanish reader, and the line after the copy
// switches the page and lets it show.

export const NOT_FOUND_ES_ID = 'not-found-es'
export const NOT_FOUND_WAIT_CLASS = 'nf-wait'

// Each function is pasted into the page as source, so it may use nothing from
// outside itself. The rule is the one in notFoundLang (lang.ts); a test keeps
// the three in step.

// In the head: hold the page back if it is about to be switched.
export function holdForSpanish(doc: Document, pathname: string, language: string | undefined): void {
  const spanish =
    pathname === '/es' || pathname.indexOf('/es/') === 0 || (language || '').toLowerCase().indexOf('es') === 0
  if (spanish) doc.documentElement.classList.add('nf-wait')
}

// After the Spanish copy: switch to it, and let the page show either way.
export function showSpanishNotFound(doc: Document, pathname: string, language: string | undefined): void {
  try {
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
  } finally {
    doc.documentElement.classList.remove('nf-wait')
  }
}
