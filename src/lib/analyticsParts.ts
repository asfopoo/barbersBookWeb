// The optional parts of the analytics library that this site uses. They are
// named here, in a file of their own, so the build can leave the rest of the
// library's optional parts out (it cannot when the whole set is fetched by
// name at run time).
import { AnalyticsExtensions } from "posthog-js/dist/extension-bundles";

// Clicks.
export const autocapture = AnalyticsExtensions.autocapture;
// Page views when the address changes without a reload.
export const historyAutocapture = AnalyticsExtensions.historyAutocapture;
