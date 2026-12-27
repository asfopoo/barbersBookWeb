import { describe, expect, test } from 'vitest'
import { ROUTES } from './seo'

// What a search result shows for a page: its title on one line, its
// description under it. Past these lengths a search engine cuts the text off
// mid-sentence, and Bing Webmaster Tools reports the page as an error
// ("Meta Description too long or too short": 25 to 160 characters).
const TITLE_MAX = 70
const DESCRIPTION_MIN = 25
const DESCRIPTION_MAX = 160

const listed = ROUTES.filter((route) => route.indexable)

describe('what a search result shows for a page', () => {
  test('there are pages to check', () => {
    expect(listed.length).toBeGreaterThan(100)
  })

  test('no title is long enough to be cut off', () => {
    const long = listed.filter((route) => route.title.length > TITLE_MAX).map((route) => `${route.title.length} ${route.path}`)

    expect(long).toEqual([])
  })

  test('no description is long enough to be cut off', () => {
    const long = listed
      .filter((route) => route.description.length > DESCRIPTION_MAX)
      .map((route) => `${route.description.length} ${route.path}`)

    expect(long).toEqual([])
  })

  test('no description is too short to say anything', () => {
    const short = listed.filter((route) => route.description.length < DESCRIPTION_MIN).map((route) => route.path)

    expect(short).toEqual([])
  })

  test('a description ends as a whole sentence', () => {
    const open = listed.filter((route) => !/[.?!]$/.test(route.description)).map((route) => route.path)

    expect(open).toEqual([])
  })
})
