import { createTracker } from "./tracker";

const KEY = import.meta.env.VITE_POSTHOG_KEY as string | undefined;
const HOST = import.meta.env.VITE_POSTHOG_HOST as string | undefined;

const isLocalHost = (): boolean => {
  const h = window.location.hostname;
  return h === "localhost" || h === "127.0.0.1" || h === "::1" || h.endsWith(".local");
};

// Admin pages and affiliate stats pages (/a/<token>) stay out of analytics:
// pageviews would record the secret token in the URL.
const isPrivateRoute = (): boolean => {
  const p = window.location.pathname;
  return p.startsWith("/admin") || p.startsWith("/a/");
};

// The library is about a fifth of the page's script, and nothing on the page
// needs it to draw. It is fetched on its own once the page is on screen;
// events from before it arrives wait in the tracker.
const tracker = createTracker(load, Date.now, () => ({
  $current_url: window.location.href,
  $pathname: window.location.pathname,
}));

// The slim build of the library carries none of its optional parts (session
// replay, surveys, feature flags, the toolbar, heatmaps and so on). This site
// uses three: clicks, page views when the address changes without a reload,
// and crash reports.
async function load() {
  const [{ default: posthog }, { autocapture, historyAutocapture, exceptions }] = await Promise.all([
    import("posthog-js/dist/module.slim"),
    import("./analyticsParts"),
  ]);
  posthog.init(KEY!, {
    api_host: HOST,
    capture_pageview: "history_change",
    disable_session_recording: true,
    persistence: "localStorage+cookie",
    __extensionClasses: { autocapture, historyAutocapture, exceptions },
  });
  return posthog;
}

let enabled = false;

// Runs `fn` once the browser has drawn the page.
const afterFirstPaint = (fn: () => void): void => {
  requestAnimationFrame(() => setTimeout(fn, 0));
};

export function initAnalytics(): void {
  if (enabled || !KEY || !HOST || isLocalHost() || isPrivateRoute()) return;
  enabled = true;
  afterFirstPaint(() => void tracker.start());
}

export function track(event: string, props?: Record<string, unknown>): void {
  if (!enabled) return;
  tracker.track(event, props);
}

// Called on every page the visitor opens, so a page they leave before the
// library has arrived is still counted.
export function pageSeen(): void {
  if (!enabled) return;
  tracker.page();
}

// An error nobody caught (lib/crashes.ts), sent to the same place as the page
// views. Off wherever analytics is off.
export function reportCrash(error: Error): void {
  if (!enabled) return;
  tracker.crash(error);
}
