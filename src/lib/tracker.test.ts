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
