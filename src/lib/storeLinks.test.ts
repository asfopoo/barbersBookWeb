import { describe, expect, test } from 'vitest'
import { APP_STORE_URL, PLAY_URL, appStoreLink, inviteLinks, playLink } from './storeLinks'

const referrerOf = (url: string) => new URL(url).searchParams.get('referrer')

describe('Google Play links', () => {
  test('carry the page, language and placement in the install referrer', () => {
    const url = playLink({ page: 'calculator', lang: 'es', placement: 'hero' })

    expect(url.startsWith(PLAY_URL)).toBe(true)
    expect(referrerOf(url)).toBe('utm_source=website&utm_medium=es&utm_campaign=calculator&utm_term=hero')
  })

  test('never look like an invite: the app reads a code only from utm_source=referral', () => {
    const referrer = referrerOf(playLink({ page: 'home', lang: 'en', placement: 'footer' })) ?? ''
    const params = new URLSearchParams(referrer)

    expect(params.get('utm_source')).toBe('website')
    expect(params.has('utm_content')).toBe(false)
  })
})

describe('App Store links', () => {
  test('carry no tag until the provider token is known, because Apple ignores a campaign without one', () => {
    expect(appStoreLink({ page: 'home', lang: 'en', placement: 'hero' }, '')).toBe(APP_STORE_URL)
  })

  test('carry the provider token and the page as the campaign', () => {
    const url = new URL(appStoreLink({ page: 'calculator', lang: 'es', placement: 'hero' }, '123456789'))

    expect(url.origin + url.pathname).toBe(APP_STORE_URL)
    expect(url.searchParams.get('pt')).toBe('123456789')
    expect(url.searchParams.get('ct')).toBe('web-calculator')
    expect(url.searchParams.get('mt')).toBe('8')
  })

  test('keep the campaign within the 40 characters Apple accepts', () => {
    const url = new URL(
      appStoreLink({ page: 'a-very-long-page-name-that-goes-on-and-on-and-on', lang: 'en', placement: 'x' }, '1'),
    )

    expect(url.searchParams.get('ct')!.length).toBeLessThanOrEqual(40)
  })
})

describe('invite page links', () => {
  test('keep the Play referrer the app reads the invite code from', () => {
    expect(referrerOf(inviteLinks('MARCUS7K4', '').play)).toBe(
      'utm_source=referral&utm_medium=invite&utm_content=MARCUS7K4',
    )
  })

  test('tag the App Store link as an invite once the provider token is known', () => {
    expect(inviteLinks('MARCUS7K4', '').appStore).toBe(APP_STORE_URL)
    expect(new URL(inviteLinks('MARCUS7K4', '42').appStore).searchParams.get('ct')).toBe('web-invite')
  })
})
