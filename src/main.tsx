import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { initAnalytics, reportCrash } from './lib/analytics'
import { watchForCrashes } from './lib/crashes'

initAnalytics()
watchForCrashes(window, reportCrash)

const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
)

// Public pages are prerendered at build time (scripts/prerender.mjs), so
// hydrate them; every other route gets the empty SPA shell.
const root = document.getElementById('root')!
if (root.firstElementChild) {
  hydrateRoot(root, app)
} else {
  createRoot(root).render(app)
}
