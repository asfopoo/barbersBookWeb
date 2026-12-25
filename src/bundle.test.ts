import { expect, test } from 'vitest'
import appSource from './App.tsx?raw'
import mainSource from './main.tsx?raw'

// What a visitor to a public page has to download. Each of these was in the
// one public script until 1.15.0 and made it twice the size it needed to be.

// `import x from '...'`, but not `import type`, which leaves nothing behind.
const staticImports = (source: string) =>
  [...source.matchAll(/^import\s+(?!type\b)[^;]*?from\s+['"]([^'"]+)['"]/gm)].map((m) => m[1])

test('the public app does not pull in the admin console', () => {
  const admin = staticImports(appSource).filter((from) => from.includes('/admin'))

  expect(admin).toEqual([])
})

test('the page starts without the data library only the admin console uses', () => {
  expect(staticImports(mainSource)).not.toContain('@tanstack/react-query')
})
