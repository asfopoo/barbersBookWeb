import { Component, type ReactNode } from 'react'

// The admin console is fetched as its own file when an /admin address is
// opened. If that fetch fails (offline, or a blocked request), this says so
// in place of an empty page. It lives outside the admin folder on purpose: it
// has to be in the script that did arrive. Like the rest of the admin
// console, it is for the owner and in English only.
export class AdminLoadBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center text-zinc-200">
        <p className="text-lg font-semibold text-white">The admin console did not load.</p>
        <p className="text-sm text-zinc-400">Check the connection, then try again.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-zinc-900"
        >
          Reload
        </button>
      </main>
    )
  }
}
