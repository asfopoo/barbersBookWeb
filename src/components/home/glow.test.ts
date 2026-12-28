/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// The colour glows behind the home page used filter: blur() on discs up to
// 800px wide. iOS Safari recomputes such a blur on the main thread every time
// anything on top of it repaints, and the pole stripes repaint on every frame,
// so the top of the page drew less than one frame a second on a phone. The
// glows are now radial gradients (.glow in index.css). These tests keep a
// blur filter from coming back.

// Vitest hands back an empty string for a stylesheet import, so read the file.
const css = readFileSync(new URL('../../index.css', import.meta.url), 'utf8')

const sources = import.meta.glob<string>('./*.tsx', { query: '?raw', import: 'default', eager: true })

function rule(selector: string): string {
  const start = css.indexOf(`\n${selector} {`)
  expect(start, `${selector} is in index.css`).toBeGreaterThan(-1)
  return css.slice(start, css.indexOf('}', start))
}

describe('home page glows', () => {
  it('finds the home page components', () => {
    expect(Object.keys(sources)).toEqual(expect.arrayContaining(['./Hero.tsx', './Story.tsx', './Pricing.tsx', './FinalCTA.tsx']))
  })

  it('has no blur utility on any home page component', () => {
    const withBlur = Object.entries(sources)
      .filter(([, source]) => /(^|[\s"'`:])blur-/.test(source))
      .map(([file]) => file)
    expect(withBlur).toEqual([])
  })

  it('draws the drifting glows without a blur filter', () => {
    expect(rule('.aurora')).not.toMatch(/filter\s*:/)
  })

  it('draws a glow as a gradient, with no filter', () => {
    expect(rule('.glow::before')).toMatch(/radial-gradient\(/)
    expect(rule('.glow::before')).not.toMatch(/filter\s*:/)
    expect(rule('.glow')).not.toMatch(/filter\s*:/)
  })
})
