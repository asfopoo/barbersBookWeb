import { matchPath } from 'react-router-dom'

// Pages that exist only in the browser: the build writes no file for them, so
// vercel.json sends each to a page shell (see scripts/prerender.mjs). An
// address that is neither one of these nor a prerendered page does not exist,
// and gets the not-found page with a real 404. App.tsx takes its paths from
// here; routes.test.ts holds vercel.json to the same list.
export const CLIENT_ROUTE_PATHS = {
  invite: '/r/:code',
  inviteEs: '/es/r/:code',
  affiliate: '/a/:token',
  stripeReturn: '/stripe-return',
  stripeRefresh: '/stripe-refresh',
  idCheckReturn: '/id-check-return',
  holidayOffer: '/holiday-offer',
  admin: '/admin/*',
} as const

export const CLIENT_ROUTES: string[] = Object.values(CLIENT_ROUTE_PATHS)

const matches = (patterns: string[], pathname: string) =>
  patterns.some((path) => matchPath({ path, caseSensitive: true }, pathname) !== null)

export const isClientRoute = (pathname: string) => matches(CLIENT_ROUTES, pathname)

// Browser-only pages that set their own title and language once they know
// what to show. The rest borrow the home page's.
const OWN_TITLE: string[] = [
  CLIENT_ROUTE_PATHS.invite,
  CLIENT_ROUTE_PATHS.inviteEs,
  CLIENT_ROUTE_PATHS.affiliate,
  CLIENT_ROUTE_PATHS.idCheckReturn,
  CLIENT_ROUTE_PATHS.holidayOffer,
]

export const setsOwnTitle = (pathname: string) => matches(OWN_TITLE, pathname)
