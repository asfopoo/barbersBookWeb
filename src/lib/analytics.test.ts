import { expect, test } from 'vitest'
import analyticsSource from './analytics.ts?raw'

// The analytics library was a fifth of the public script until 1.15.0. It
// draws nothing, so it has no business holding up the page.
test('the analytics library is fetched after the page shows, not with it', () => {
  expect(analyticsSource).not.toMatch(/^import\s+(?!type\b)[^;]*?from\s+['"]posthog-js/m)
  expect(analyticsSource).toMatch(/import\(['"]posthog-js\/dist\/module\.slim['"]\)/)
})

// The full build carries session replay, surveys, feature flags, the toolbar
// and more: about 380 kB, of which this site uses page views, clicks and its
// own named events, and since 1.19.3 crash reports. The slim build takes only
// the parts it is handed.
test('the site takes the slim build of the library, with the three parts it uses', () => {
  expect(analyticsSource).not.toMatch(/import\(['"]posthog-js['"]\)/)
  expect(analyticsSource).toMatch(/__extensionClasses:\s*\{\s*autocapture,\s*historyAutocapture,\s*exceptions\s*\}/)
})

// The library counts pages itself once it is there. Until then the app has to
// say which pages were opened, or a page left early is never counted.
test('the app reports every page it opens', async () => {
  const appSource = (await import('../App.tsx?raw')).default
  expect(appSource).toMatch(/useEffect\(\(\) => \{\s*pageSeen\(\)\s*\}, \[pathname\]\)/)
})

// An error nobody caught goes to the same place as the page views. Without
// this a page that breaks for a visitor breaks in silence.
test('the site watches for errors nobody caught and reports them', async () => {
  const mainSource = (await import('../main.tsx?raw')).default
  expect(mainSource).toMatch(/watchForCrashes\(window, reportCrash\)/)
  expect(analyticsSource).toMatch(/export function reportCrash\(error: Error\): void \{\s*if \(!enabled\) return;?\s*tracker\.crash\(error\)/)
})

// Only the part that sends a report it is handed. The part that watches the
// page by itself fetches more script from the analytics host at run time.
test('the crash part that fetches more script at run time is left out', async () => {
  const partsSource = (await import('./analyticsParts.ts?raw')).default
  expect(partsSource).toMatch(/ErrorTrackingExtensions\.exceptions\b/)
  expect(partsSource).not.toMatch(/exceptionObserver/)
})
