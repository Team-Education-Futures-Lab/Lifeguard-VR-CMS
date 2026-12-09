import { describe, expect, it } from 'vitest'
import { ANSWER_STYLES, formatCode, formatTimer, remainingSeconds } from '../src/lib/classroom'

// Helpers of the classroom screens (specs/017 contracts/ui.md, research R14).

describe('ANSWER_STYLES', () => {
  it('has a colour and a shape per letter', () => {
    expect(ANSWER_STYLES.A).toMatchObject({ background: '#D62828', shape: 'triangle' })
    expect(ANSWER_STYLES.B).toMatchObject({ background: '#1D4ED8', shape: 'diamond' })
    expect(ANSWER_STYLES.C).toMatchObject({ background: '#E9A800', shape: 'circle', color: '#1F1F1F' })
    expect(ANSWER_STYLES.D).toMatchObject({ background: '#15803D', shape: 'square' })
  })
})

describe('formatCode', () => {
  it('puts a space in the middle', () => {
    expect(formatCode('482913')).toBe('482 913')
    expect(formatCode('')).toBe('')
  })
})

describe('remainingSeconds', () => {
  it('counts by the clock of the server', () => {
    const received = Date.parse('2026-12-09T10:00:00.000Z')
    // The device runs 5 s behind the server.
    const serverTime = '2026-12-09T10:00:05.000Z'
    expect(remainingSeconds('2026-12-09T10:00:35.000Z', serverTime, received, received)).toBe(30)
    expect(remainingSeconds('2026-12-09T10:00:35.000Z', serverTime, received, received + 6000)).toBe(24)
    expect(remainingSeconds('2026-12-09T10:00:35.000Z', serverTime, received, received + 60000)).toBe(0)
    expect(remainingSeconds(null, serverTime, received)).toBe(0)
  })
})

describe('formatTimer', () => {
  it('shows minutes and seconds', () => {
    expect(formatTimer(24)).toBe('0:24')
    expect(formatTimer(60)).toBe('1:00')
    expect(formatTimer(-3)).toBe('0:00')
  })
})
