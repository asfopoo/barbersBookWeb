import { expect, test } from 'vitest'
import { crashFrom, watchForCrashes } from './crashes'

test('an uncaught error and a promise nobody caught both give the error to report', () => {
  const error = new Error('render broke')
  expect(crashFrom({ error })).toBe(error)
  expect(crashFrom({ reason: error })).toBe(error)
  expect(crashFrom({ reason: 'plain words' })).toEqual(new Error('plain words'))
  expect(crashFrom({ message: 'x is not defined' })).toEqual(new Error('x is not defined'))
})

test('noise that says nothing is left out', () => {
  expect(crashFrom({ message: 'Script error.' })).toBeNull()
  expect(crashFrom({ message: 'ResizeObserver loop completed with undelivered notifications.' })).toBeNull()
  expect(crashFrom({})).toBeNull()
})

test('watches the page, reports each crash once, and stops after a few', () => {
  const page = new EventTarget()
  const seen: Error[] = []
  const stop = watchForCrashes(page, (e) => seen.push(e))
  const boom = new Error('boom')
  page.dispatchEvent(Object.assign(new Event('error'), { error: boom }))
  page.dispatchEvent(Object.assign(new Event('error'), { error: boom }))
  page.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: new Error('later') }))
  expect(seen.map((e) => e.message)).toEqual(['boom', 'later'])
  for (let n = 0; n < 20; n++) page.dispatchEvent(Object.assign(new Event('error'), { error: new Error(`flood ${n}`) }))
  expect(seen.length).toBe(5)
  stop()
  page.dispatchEvent(Object.assign(new Event('error'), { error: new Error('after stop') }))
  expect(seen.length).toBe(5)
})

test('a reporter that fails does not make things worse', () => {
  const page = new EventTarget()
  watchForCrashes(page, () => {
    throw new Error('reporter down')
  })
  expect(() => page.dispatchEvent(Object.assign(new Event('error'), { error: new Error('boom') }))).not.toThrow()
})
