// Holds analytics events until the analytics library has been fetched, so the
// library can load after the page shows without an early tap going missing.
// Kept apart from analytics.ts so it runs in a test without a browser.

export type TrackerClient = {
  capture: (event: string, props?: Record<string, unknown>, options?: { timestamp?: Date }) => void
}

type Waiting = { event: string; props?: Record<string, unknown>; at: number; page?: boolean }

const PAGE_VIEW = '$pageview'

// `where` says which page the visitor is on right now (the address, as the
// library itself would record it). The library can arrive after the visitor
// has moved on, so what waits here remembers its own page.
export function createTracker(
  load: () => Promise<TrackerClient>,
  now: () => number = Date.now,
  where?: () => Record<string, unknown>,
) {
  let client: TrackerClient | null = null
  let loading: Promise<void> | null = null
  let failed = false
  const waiting: Waiting[] = []

  // Fetches the library once. Safe to call again: later calls get the same wait.
  function start(): Promise<void> {
    loading ??= load().then(
      (loaded) => {
        client = loaded
        // The library counts the page it arrives on by itself, so that one
        // is not sent twice. Pages the visitor already left are sent here.
        const pages = waiting.filter((w) => w.page)
        const last = pages[pages.length - 1]
        const arrivedOnLast = last && where && last.props?.$pathname === where().$pathname
        // Each event keeps the time it happened, not the time it was sent.
        for (const w of waiting.splice(0)) {
          if (arrivedOnLast && w === last) continue
          loaded.capture(w.event, w.props, { timestamp: new Date(w.at) })
        }
      },
      () => {
        // Blocked or offline: there is nowhere to send these.
        failed = true
        waiting.length = 0
      },
    )
    return loading
  }

  function track(event: string, props?: Record<string, unknown>): void {
    if (failed) return
    if (client) {
      client.capture(event, props)
      return
    }
    waiting.push({ event, props: where ? { ...where(), ...props } : props, at: now() })
    void start()
  }

  // Call on every page the visitor opens. Until the library arrives this
  // notes the page; afterwards the library counts pages itself.
  function page(): void {
    if (failed || client || !where) return
    waiting.push({ event: PAGE_VIEW, props: where(), at: now(), page: true })
  }

  return { start, track, page }
}
