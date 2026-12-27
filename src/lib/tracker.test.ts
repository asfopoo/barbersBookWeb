import { expect, test } from 'vitest'
import { createTracker, type TrackerClient } from './tracker'

type Captured = { event: string; props?: Record<string, unknown>; at?: Date }

// A stand-in for the analytics library that arrives when the test says so.
function fakeLibrary() {
  const captured: Captured[] = []
  const client: TrackerClient = {
    capture: (event, props, options) => captured.push({ event, props, at: options?.timestamp }),
  }
  let loads = 0
  let arrive: (client: TrackerClient) => void = () => {}
  let fail: (error: Error) => void = () => {}
  const load = () => {
    loads += 1
    return new Promise<TrackerClient>((resolve, reject) => {
      arrive = resolve
      fail = reject
    })
  }
  return { captured, client, load, loads: () => loads, arrive: () => arrive(client), fail: () => fail(new Error('offline')) }
}

test('events tracked before the library arrives are delivered in order, with the time they happened', async () => {
  const lib = fakeLibrary()
  let now = 1000
  const tracker = createTracker(lib.load, () => now)

  tracker.track('first', { placement: 'hero' })
  now = 2000
  tracker.track('second')
  expect(lib.captured).toEqual([])

  lib.arrive()
  await tracker.start()

  expect(lib.captured).toEqual([
    { event: 'first', props: { placement: 'hero' }, at: new Date(1000) },
    { event: 'second', props: undefined, at: new Date(2000) },
  ])
})

test('an event does not wait for the page to go quiet: it starts the load itself', () => {
  const lib = fakeLibrary()
  const tracker = createTracker(lib.load)

  tracker.track('store_clicked')

  expect(lib.loads()).toBe(1)
})

test('events after the library arrived go straight through', async () => {
  const lib = fakeLibrary()
  const tracker = createTracker(lib.load)
  const started = tracker.start()
  lib.arrive()
  await started

  tracker.track('later', { a: 1 })

  expect(lib.captured).toEqual([{ event: 'later', props: { a: 1 }, at: undefined }])
})

test('the library is loaded once however often it is asked for', async () => {
  const lib = fakeLibrary()
  const tracker = createTracker(lib.load)

  void tracker.start()
  void tracker.start()
  tracker.track('a')
  lib.arrive()
  await tracker.start()

  expect(lib.loads()).toBe(1)
})

test('when the library cannot be loaded, waiting events are dropped and later ones are ignored', async () => {
  const lib = fakeLibrary()
  const tracker = createTracker(lib.load)

  tracker.track('lost')
  lib.fail()
  await tracker.start()
  tracker.track('also lost')

  expect(lib.captured).toEqual([])
  expect(lib.loads()).toBe(1)
})

// The library can arrive after the visitor has moved on to another page.
function browserAt(path: string) {
  const browser = { path }
  const where = () => ({ $current_url: `https://site.test${browser.path}`, $pathname: browser.path })
  return { browser, where }
}

test('an event tracked before the library arrives keeps the page it happened on', async () => {
  const lib = fakeLibrary()
  const { browser, where } = browserAt('/')
  const tracker = createTracker(lib.load, () => 1000, where)

  tracker.track('marketing_store_clicked', { store: 'android' })
  browser.path = '/premium-protect'
  lib.arrive()
  await tracker.start()

  expect(lib.captured).toEqual([
    {
      event: 'marketing_store_clicked',
      props: { $current_url: 'https://site.test/', $pathname: '/', store: 'android' },
      at: new Date(1000),
    },
  ])
})

test('a page left before the library arrives is still counted, and the page it arrives on is left to the library', async () => {
  const lib = fakeLibrary()
  const { browser, where } = browserAt('/')
  let now = 1000
  const tracker = createTracker(lib.load, () => now, where)

  tracker.page()
  now = 2000
  browser.path = '/premium-protect'
  tracker.page()
  const started = tracker.start()
  lib.arrive()
  await started

  expect(lib.captured).toEqual([
    { event: '$pageview', props: { $current_url: 'https://site.test/', $pathname: '/' }, at: new Date(1000) },
  ])
})

test('a visitor who stays on the page they landed on is counted once, by the library', async () => {
  const lib = fakeLibrary()
  const tracker = createTracker(lib.load, () => 1000, browserAt('/').where)

  tracker.page()
  const started = tracker.start()
  lib.arrive()
  await started

  expect(lib.captured).toEqual([])
})

test('once the library has arrived, page views are its own job', async () => {
  const lib = fakeLibrary()
  const { browser, where } = browserAt('/')
  const tracker = createTracker(lib.load, () => 1000, where)
  const started = tracker.start()
  lib.arrive()
  await started

  browser.path = '/faq'
  tracker.page()

  expect(lib.captured).toEqual([])
})

test('noting a page does not fetch the library by itself', () => {
  const lib = fakeLibrary()
  const tracker = createTracker(lib.load, () => 1000, browserAt('/').where)

  tracker.page()

  expect(lib.loads()).toBe(0)
})

// A crash is held like any other event until the library is there to take it.
function fakeLibraryWithCrashes() {
  const lib = fakeLibrary()
  const crashes: { error: unknown; props?: Record<string, unknown> }[] = []
  lib.client.captureException = (error, props) => void crashes.push({ error, props })
  return { ...lib, crashes }
}

test('a crash before the library arrives is delivered when it does, with the page it happened on', async () => {
  const lib = fakeLibraryWithCrashes()
  let path = '/tax-calculator/texas'
  const tracker = createTracker(lib.load, () => 1000, () => ({ $current_url: `https://site.test${path}`, $pathname: path }))
  const boom = new Error('boom')

  tracker.crash(boom)
  path = '/faq'
  expect(lib.loads()).toBe(1)
  expect(lib.crashes).toEqual([])

  lib.arrive()
  await tracker.start()
  expect(lib.crashes).toEqual([
    { error: boom, props: { $current_url: 'https://site.test/tax-calculator/texas', $pathname: '/tax-calculator/texas' } },
  ])
})

test('a crash after the library arrived goes straight to it', async () => {
  const lib = fakeLibraryWithCrashes()
  const tracker = createTracker(lib.load)
  const started = tracker.start()
  lib.arrive()
  await started

  const boom = new Error('later')
  tracker.crash(boom)
  expect(lib.crashes).toEqual([{ error: boom, props: undefined }])
})

test('a crash is dropped when the library could not be fetched, and never throws', async () => {
  const lib = fakeLibraryWithCrashes()
  const tracker = createTracker(lib.load)
  tracker.crash(new Error('early'))
  lib.fail()
  await tracker.start()
  expect(() => tracker.crash(new Error('late'))).not.toThrow()
  expect(lib.crashes).toEqual([])
})

test('a library that takes no crash reports is left alone', async () => {
  const lib = fakeLibrary()
  const tracker = createTracker(lib.load)
  tracker.crash(new Error('early'))
  lib.arrive()
  await tracker.start()
  expect(() => tracker.crash(new Error('late'))).not.toThrow()
  expect(lib.captured).toEqual([])
})
