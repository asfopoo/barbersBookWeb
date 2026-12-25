import { expect, test } from 'vitest'
import { renderToString } from 'react-dom/server'
import appSource from './App.tsx?raw'
import { AdminLoadBoundary } from './pages/AdminLoadBoundary'

// The admin console is its own file since 1.15.0. If that file fails to
// arrive, the owner should be told, not left on an empty page.

test('a failed load is remembered', () => {
  expect(AdminLoadBoundary.getDerivedStateFromError()).toEqual({ failed: true })
})

test('it says what happened and offers to try again', () => {
  const boundary = new AdminLoadBoundary({ children: <p>console</p> })
  boundary.state = { failed: true }

  const html = renderToString(boundary.render())

  expect(html).toContain('The admin console did not load.')
  expect(html).toContain('Reload')
  expect(html).not.toContain('console</p>')
})

test('it shows the console when the load went well', () => {
  const boundary = new AdminLoadBoundary({ children: <p>console</p> })

  expect(renderToString(boundary.render())).toContain('console</p>')
})

test('the app wraps the admin console in it', () => {
  expect(appSource).toMatch(/<AdminLoadBoundary>\s*<Suspense fallback=\{null\}>\s*<AdminRoutes \/>/)
})
