import { describe, expect, it } from 'vitest'
import { createRateLimiter } from '../../src/lib/rateLimiter.js'

// Fixed windows of one minute, kept in memory (specs/017 research R10).

function clock(start = 0) {
  const c = { t: start, now: () => c.t }
  return c
}

describe('createRateLimiter', () => {
  it('allows hits up to the limit and refuses the next one', () => {
    const c = clock()
    const limiter = createRateLimiter({ limit: 3, windowMs: 60000, now: c.now })
    expect([limiter.hit('a'), limiter.hit('a'), limiter.hit('a')]).toEqual([true, true, true])
    expect(limiter.hit('a')).toBe(false)
    expect(limiter.isBlocked('a')).toBe(true)
    // Another key has its own count.
    expect(limiter.hit('b')).toBe(true)
    expect(limiter.isBlocked('b')).toBe(false)
  })

  it('starts again after the window', () => {
    const c = clock()
    const limiter = createRateLimiter({ limit: 1, windowMs: 60000, now: c.now })
    expect(limiter.hit('a')).toBe(true)
    expect(limiter.hit('a')).toBe(false)
    c.t = 60000
    expect(limiter.isBlocked('a')).toBe(false)
    expect(limiter.hit('a')).toBe(true)
  })

  it('forgets keys whose window is over', () => {
    const c = clock()
    const limiter = createRateLimiter({ limit: 5, windowMs: 60000, now: c.now })
    limiter.hit('a')
    limiter.hit('b')
    expect(limiter.size()).toBe(2)
    c.t = 61000
    limiter.hit('c')
    expect(limiter.size()).toBe(1)
    limiter.reset()
    expect(limiter.size()).toBe(0)
  })
})
