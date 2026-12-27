// Errors nobody caught: what is worth reporting, and the watching for them.
// Kept apart from analytics.ts so it runs in a test without a browser.

/** Errors that say nothing about our code: another site's script, and a browser's layout notice. */
const NOISE = /^Script error\.?$|ResizeObserver loop/

/** The error inside a browser's "error" or "unhandledrejection" event, or null when there is nothing worth sending. */
export function crashFrom(event: { error?: unknown; reason?: unknown; message?: unknown }): Error | null {
  const thrown = event.error ?? event.reason
  if (thrown instanceof Error) return NOISE.test(thrown.message) ? null : thrown
  const words = typeof thrown === 'string' ? thrown : typeof event.message === 'string' ? event.message : ''
  return words === '' || NOISE.test(words) ? null : new Error(words)
}

/** A page that keeps failing says so a few times, not hundreds. */
const MOST_PER_PAGE = 5

/** Calls `report` for each new crash on `page`. Returns what stops the watching. */
export function watchForCrashes(page: EventTarget, report: (error: Error) => void): () => void {
  const seen = new Set<string>()
  const hear = (event: Event) => {
    const error = crashFrom(event as { error?: unknown; reason?: unknown; message?: unknown })
    if (!error || seen.size >= MOST_PER_PAGE) return
    const key = `${error.name}: ${error.message}`
    if (seen.has(key)) return
    seen.add(key)
    try {
      report(error)
    } catch {
      // Reporting a crash must never cause one.
    }
  }
  page.addEventListener('error', hear)
  page.addEventListener('unhandledrejection', hear)
  return () => {
    page.removeEventListener('error', hear)
    page.removeEventListener('unhandledrejection', hear)
  }
}
