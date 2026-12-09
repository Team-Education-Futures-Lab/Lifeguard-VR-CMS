import { describe, expect, it } from 'vitest'
import { computeResults, percentCorrect } from '../../src/modules/classroom/classroomResults.js'

// Results of a question moment (specs/017 FR-013, FR-029, research R12).

const answers = (correct = [1]) => [1, 2, 3].map((id) => ({ id, isCorrect: correct.includes(id) }))
const votes = (...answerIds) => new Map(answerIds.map((answerId, i) => [`p${i}`, answerId]))

describe('computeResults', () => {
  it('adds up to 100 with the largest remainder', () => {
    expect(computeResults(answers(), votes(1, 2, 3))).toEqual([
      { answerId: 1, count: 1, percent: 34 },
      { answerId: 2, count: 1, percent: 33 },
      { answerId: 3, count: 1, percent: 33 },
    ])
    const r = computeResults(answers().slice(0, 2), votes(...Array(15).fill(1), ...Array(6).fill(2)))
    expect(r.map((row) => row.percent)).toEqual([71, 29])
  })

  it('lists every answer, also without votes, in order', () => {
    expect(computeResults(answers(), votes(2, 2))).toEqual([
      { answerId: 1, count: 0, percent: 0 },
      { answerId: 2, count: 2, percent: 100 },
      { answerId: 3, count: 0, percent: 0 },
    ])
  })

  it('is null without votes', () => {
    expect(computeResults(answers(), new Map())).toBeNull()
  })
})

describe('percentCorrect', () => {
  it('counts votes on any correct answer', () => {
    expect(percentCorrect(answers([1, 3]), votes(1, 2, 3, 3))).toBe(75)
    expect(percentCorrect(answers([1]), votes(2, 2, 1))).toBe(33)
  })

  it('is null when nobody voted or no answer is correct', () => {
    expect(percentCorrect(answers([1]), new Map())).toBeNull()
    expect(percentCorrect(answers([]), votes(1))).toBeNull()
  })
})
