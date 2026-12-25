import { expect, test } from 'vitest'
import analyticsSource from './analytics.ts?raw'

// The analytics library was a fifth of the public script until 1.15.0. It
// draws nothing, so it has no business holding up the page.
test('the analytics library is fetched after the page shows, not with it', () => {
  expect(analyticsSource).not.toMatch(/^import\s+(?!type\b)[^;]*?from\s+['"]posthog-js['"]/m)
  expect(analyticsSource).toMatch(/import\(['"]posthog-js['"]\)/)
})

// The library counts pages itself once it is there. Until then the app has to
// say which pages were opened, or a page left early is never counted.
test('the app reports every page it opens', async () => {
  const appSource = (await import('../App.tsx?raw')).default
  expect(appSource).toMatch(/useEffect\(\(\) => \{\s*pageSeen\(\)\s*\}, \[pathname\]\)/)
})
