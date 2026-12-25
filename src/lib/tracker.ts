// Holds analytics events until the analytics library has been fetched, so the
// library can load after the page shows without an early tap going missing.
// Kept apart from analytics.ts so it runs in a test without a browser.

export type TrackerClient = {
  capture: (event: string, props?: Record<string, unknown>, options?: { timestamp?: Date }) => void
}

type Waiting = { event: string; props?: Record<string, unknown>; at: number }

export function createTracker(load: () => Promise<TrackerClient>, now: () => number = Date.now) {
  let client: TrackerClient | null = null
  let loading: Promise<void> | null = null
  let failed = false
  const waiting: Waiting[] = []

  // Fetches the library once. Safe to call again: later calls get the same wait.
  function start(): Promise<void> {
    loading ??= load().then(
      (loaded) => {
        client = loaded
        // Each event keeps the time it happened, not the time it was sent.
        for (const { event, props, at } of waiting.splice(0)) loaded.capture(event, props, { timestamp: new Date(at) })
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
    waiting.push({ event, props, at: now() })
    void start()
  }

  return { start, track }
}
