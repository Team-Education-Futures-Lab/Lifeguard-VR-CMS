import { describe, expect, it } from 'vitest'
import { inkFor } from '../src/lib/util'

// Text colour on a house-style colour: whichever of the two inks has the higher WCAG contrast
// (specs/015 FR-021, research R11).

function luminance(hex) {
  const n = hex.replace('#', '')
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  const [r, g, b] = [0, 2, 4].map((i) => lin(parseInt(n.slice(i, i + 2), 16) / 255))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

describe('inkFor', () => {
  it.each([
    ['#0E4194', '#ffffff'],
    ['#009FE3', '#111418'],
    ['#ffffff', '#111418'],
    ['#000000', '#ffffff'],
  ])('%s gets %s', (background, ink) => {
    expect(inkFor(background)).toBe(ink)
  })

  it('always picks the ink with the higher contrast', () => {
    for (const background of ['#0E4194', '#009FE3', '#E30613', '#6AAC12', '#F9DC00', '#D2E7EB', '#2C4A6E', '#9AA9BC', '#777777']) {
      const other = inkFor(background) === '#ffffff' ? '#111418' : '#ffffff'
      expect(contrast(background, inkFor(background))).toBeGreaterThanOrEqual(contrast(background, other))
    }
  })

  it('gives NRZ light blue readable text (at least 4.5:1)', () => {
    expect(contrast('#009FE3', inkFor('#009FE3'))).toBeGreaterThanOrEqual(4.5)
  })
})
