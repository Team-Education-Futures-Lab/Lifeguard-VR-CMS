import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ClassSession } from '../../src/modules/classroom/classroomSession.js'
import { participantView, questView, teacherView } from '../../src/modules/classroom/classroomViews.js'

// What each role sees (specs/017 research R12, FR-012, FR-021, FR-051).

const Q = 9002
let session

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-09T10:00:00.000Z'))
  session = new ClassSession({
    id: 'q1Zk8sV0bTn3pXy2aLm9Qw',
    code: '482913',
    organisationId: 12,
    content: {
      courseId: 345,
      versionNumber: 3,
      courseName: 'Verdrinkingsherkenning',
      questions: new Map([[Q, {
        stepId: Q,
        text: 'Wat doe je eerst?',
        feedback: 'Eerst alarmeren.',
        answers: [
          { id: 501, text: 'Alarm slaan', isCorrect: true, letter: 'A' },
          { id: 502, text: 'Springen', isCorrect: false, letter: 'B' },
        ],
      }]]),
    },
  })
  session.join('token-a')
  session.join('token-b')
  session.start()
  session.openQuestion(Q)
  session.vote('token-a', 502)
})

afterEach(() => {
  session.dispose()
  vi.useRealTimers()
})

describe('participantView', () => {
  it('while voting: only the own choice, no counts or correct answers', () => {
    const view = participantView(session, 'token-a')
    expect(view.question).toEqual({
      momentIndex: 1,
      phase: 'open',
      closesAt: '2026-12-09T10:00:30.000Z',
      answers: [{ id: 501, letter: 'A', text: 'Alarm slaan' }, { id: 502, letter: 'B', text: 'Springen' }],
      myAnswerId: 502,
      results: null,
      correctAnswerIds: null,
      playerAnswerId: null,
      feedback: null,
    })
    expect(participantView(session, 'token-b').question.myAnswerId).toBeNull()
    expect(JSON.stringify(participantView(session, 'token-b'))).not.toMatch(/token-a|votedCount|isCorrect/)
  })

  it('after closing: percentages only', () => {
    session.closeVoting('teacher')
    expect(participantView(session, 'token-a').question.results).toEqual([
      { answerId: 501, percent: 0 },
      { answerId: 502, percent: 100 },
    ])
  })

  it('after the choice of the player: correct answer, choice and feedback; after 10 s nothing', () => {
    session.closeVoting('teacher')
    session.playerAnswer(501)
    expect(participantView(session, 'token-a').question).toMatchObject({
      phase: 'answered',
      correctAnswerIds: [501],
      playerAnswerId: 501,
      feedback: 'Eerst alarmeren.',
    })
    vi.advanceTimersByTime(10000)
    expect(participantView(session, 'token-a').question).toBeNull()
  })

  it('without a moment there is no question', () => {
    const fresh = new ClassSession({ id: 'x'.repeat(22), code: '000001', organisationId: 1, content: { courseId: 1, versionNumber: 1, courseName: 'x', questions: new Map() } })
    expect(participantView(fresh, 'a')).toEqual({ status: 'lobby', serverTime: '2026-12-09T10:00:00.000Z', question: null })
  })
})

describe('teacherView', () => {
  it('shows counts but never who chose what', () => {
    const view = teacherView(session)
    expect(view).toMatchObject({
      code: '482913',
      joinUrl: '/join/482913',
      courseName: 'Verdrinkingsherkenning',
      status: 'started',
      participantCount: 2,
      questConnected: true,
      summary: null,
    })
    expect(view.question).toMatchObject({ phase: 'open', votedCount: 1, eligibleCount: 2, results: null })
    expect(JSON.stringify(view)).not.toMatch(/token-/)
  })
})

describe('questView', () => {
  it('has the remaining time and results only after closing', () => {
    vi.advanceTimersByTime(10000)
    expect(questView(session).question).toMatchObject({ phase: 'open', remainingMs: 20000, results: null, votedCount: 1 })
    session.closeVoting('teacher')
    expect(questView(session).question).toMatchObject({
      phase: 'closed',
      remainingMs: 0,
      results: [{ answerId: 501, count: 0, percent: 0 }, { answerId: 502, count: 1, percent: 100 }],
    })
  })
})
