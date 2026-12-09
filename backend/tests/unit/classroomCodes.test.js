import crypto from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  generateParticipantToken,
  generateSessionCode,
  generateSessionId,
  isValidSessionId,
  normalizeSessionCode,
} from '../../src/lib/codes.js'

// Session code, session id and participant key of a classroom lesson (specs/017 research R5, R7).

afterEach(() => vi.restoreAllMocks())

describe('generateSessionCode', () => {
  it('always gives 6 digits', () => {
    for (let i = 0; i < 200; i++) expect(generateSessionCode()).toMatch(/^\d{6}$/)
  })

  it('keeps leading zeros', () => {
    vi.spyOn(crypto, 'randomInt').mockReturnValue(42)
    expect(generateSessionCode()).toBe('000042')
  })
})

describe('generateSessionId and generateParticipantToken', () => {
  it('give random url-safe strings', () => {
    const id = generateSessionId()
    expect(id).toMatch(/^[A-Za-z0-9_-]{22}$/)
    expect(isValidSessionId(id)).toBe(true)
    expect(generateSessionId()).not.toBe(id)
    expect(generateParticipantToken()).toMatch(/^[A-Za-z0-9_-]{32}$/)
  })
})

describe('isValidSessionId', () => {
  it('refuses other shapes', () => {
    for (const value of ['', 'abc', 'a'.repeat(23), 'a'.repeat(21) + '!', undefined, 12]) {
      expect(isValidSessionId(value)).toBe(false)
    }
  })
})

describe('normalizeSessionCode', () => {
  it('removes spaces', () => {
    expect(normalizeSessionCode(' 482 913 ')).toBe('482913')
  })

  it('gives an empty string for anything else', () => {
    for (const value of ['48291', '4829134', 'abcdef', '', null, 482913]) {
      expect(normalizeSessionCode(value)).toBe('')
    }
  })
})
