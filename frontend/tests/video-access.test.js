import { describe, expect, it } from 'vitest'
import { countLosingReceivers } from '../src/lib/videoAccess'

const ALL = [4, 9, 12, 15] // four other active organisations
const value = (visibility, accessOrganisationIds = []) => ({ visibility, accessOrganisationIds })
const count = (receivers, current, next) => countLosingReceivers(receivers.map((id) => ({ id })), current, next, ALL)

// Only organisations that took the course over count (specs/026 FR-054).
describe('countLosingReceivers', () => {
  it('counts the receivers that lose access', () => {
    expect(count([4, 9], value('public'), value('private'))).toBe(2)
    expect(count([4, 9], value('public'), value('selective', [4]))).toBe(1)
    expect(count([9], value('selective', [4, 9]), value('selective', [4]))).toBe(1)
  })

  it('is zero when nobody took it over, or when the receivers keep or already lost access', () => {
    expect(count([], value('public'), value('private'))).toBe(0)
    expect(count([4], value('public'), value('selective', [4]))).toBe(0)
    expect(count([4], value('private'), value('public'))).toBe(0)
    expect(count([12], value('selective', [4]), value('private'))).toBe(0)
  })
})
