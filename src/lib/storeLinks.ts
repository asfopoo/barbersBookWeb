// Every link to the App Store or Google Play is built here, so each one says
// which page sent the visitor. Without that, an install from the site looks
// the same as any other in the stores' reports.

export const APP_STORE_URL = 'https://apps.apple.com/us/app/barbers-book/id6740193881'
export const PLAY_URL = 'https://play.google.com/store/apps/details?id=com.thebarbersbook.app'

// Apple counts a campaign only when the link also carries the account's
// provider token. Both this number and the address below are what the
// campaign link generator shows (App Store Connect, the app, Analytics,
// Acquisition, Campaigns, the plus button).
export const APPLE_PROVIDER_TOKEN = '119042337'
const APP_STORE_CAMPAIGN_URL = 'https://apps.apple.com/app/apple-store/id6740193881'

export type Campaign = {
  // the kind of page, in a few words: home, calculator, premium-protect...
  page: string
  lang: 'en' | 'es'
  // where on the page the link sits: hero, footer, pricing...
  placement: string
}

// The generator accepts up to 30 characters for a campaign.
const appleCampaign = (page: string) => `web-${page}`.slice(0, 30)

function appStoreTagged(campaign: string, providerToken: string): string {
  if (!providerToken) return APP_STORE_URL
  const params = new URLSearchParams({ pt: providerToken, ct: campaign, mt: '8' })
  return `${APP_STORE_CAMPAIGN_URL}?${params}`
}

// Apple's report shows the page only. A campaign appears there once at least
// 5 Apple accounts have installed from it, so it is not split further.
export function appStoreLink({ page }: Campaign, providerToken = APPLE_PROVIDER_TOKEN): string {
  return appStoreTagged(appleCampaign(page), providerToken)
}

const playTagged = (referrer: string) => `${PLAY_URL}&referrer=${encodeURIComponent(referrer)}`

// Google hands the referrer to its own reports and to the app after the
// install. The source is never "referral": the app reads an invite code from
// a referral referrer (barbersBook lib/referral/inviteCode.ts).
export function playLink({ page, lang, placement }: Campaign): string {
  return playTagged(`utm_source=website&utm_medium=${lang}&utm_campaign=${page}&utm_term=${placement}`)
}

// The invite page (/r/CODE). The Play referrer is what carries the code into
// the app after an install, so its three parts must stay as they are.
export function inviteLinks(code: string, providerToken = APPLE_PROVIDER_TOKEN) {
  return {
    appStore: appStoreTagged(appleCampaign('invite'), providerToken),
    play: playTagged(`utm_source=referral&utm_medium=invite&utm_content=${code}`),
  }
}
