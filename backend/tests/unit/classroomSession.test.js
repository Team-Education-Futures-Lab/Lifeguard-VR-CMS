import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ClassSession } from '../../src/modules/classroom/classroomSession.js'

// The state machine of one classroom lesson, without I/O (specs/017 data-model.md, research R15).

const Q1 = 9002
const Q2 = 9005

function content() {
  return {
    courseId: 345,
    versionNumber: 3,
    courseName: 'Verdrinkingsherkenning',
    questions: new Map([
      [Q1, {
        stepId: Q1,
        text: 'Wat doe je eerst?',
        feedback: 'Eerst alarmeren.',
        answers: [
          { id: 501, text: 'Alarm slaan', isCorrect: true, letter: 'A' },
          { id: 502, text: 'Springen', isCorrect: false, letter: 'B' },
        ],
      }],
      [Q2, {
        stepId: Q2,
        text: 'En dan?',
        feedback: null,
        answers: [
          { id: 601, text: 'Kijken', isCorrect: false, letter: 'A' },
          { id: 602, text: 'Roepen', isCorrect: false, letter: 'B' },
          { id: 603, text: 'Gooien', isCorrect: false, letter: 'C' },
        ],
      }],
    ]),
  }
}

function newSession(options = {}) {
  return new ClassSession({ id: 'q1Zk8sV0bTn3pXy2aLm9Qw', code: '482913', organisationId: 12, content: content(), ...options })
}

function codeOf(fn) {
  try {
    fn()
  } catch (err) {
    return err.code
  }
  return null
}

let session

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-09T10:00:00.000Z'))
  session = newSession()
})

afterEach(() => {
  session.dispose()
  vi.useRealTimers()
})

describe('a new session', () => {
  it('waits in the lobby with a voting time of 30 seconds', () => {
    expect(session.status).toBe('lobby')
    expect(session.votingSeconds).toBe(30)
    expect(session.revision).toBe(0)
    expect(session.currentMoment).toBeNull()
  })

  it('starts once', () => {
    const onChange = vi.fn()
    session.onChange = onChange
    session.start()
    expect(session.status).toBe('started')
    expect(session.revision).toBe(1)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(codeOf(() => session.start())).toBe('class_session_already_started')
  })

  it('opens no question in the lobby', () => {
    expect(codeOf(() => session.openQuestion(Q1))).toBe('class_session_not_started')
  })
})

describe('participants', () => {
  it('joins up to the maximum', () => {
    const small = newSession({ maxParticipants: 2 })
    expect(small.join('a')).toBe(true)
    expect(small.join('a')).toBe(false)
    expect(small.join('b')).toBe(true)
    expect(codeOf(() => small.join('c'))).toBe('class_session_full')
    expect(small.participants.size).toBe(2)
    small.dispose()
  })

  it('counts a participant as active while a stream is open or until 30 s after the last request', () => {
    session.join('a')
    session.join('b')
    session.streamOpened('a')
    expect(session.activeParticipantCount()).toBe(2)
    vi.advanceTimersByTime(31000)
    expect(session.activeParticipantCount()).toBe(1)
    session.streamClosed('a')
    vi.advanceTimersByTime(31000)
    expect(session.activeParticipantCount()).toBe(0)
  })

  it('every change raises the revision', () => {
    session.join('a')
    expect(session.revision).toBe(1)
    session.start()
    expect(session.revision).toBe(2)
  })
})

describe('question moments (US1)', () => {
  beforeEach(() => {
    session.join('a')
    session.join('b')
    session.join('c')
    session.start()
  })

  it('opens a moment with the current voting time', () => {
    const moment = session.openQuestion(Q1)
    expect(moment).toMatchObject({ index: 1, stepId: Q1, phase: 'open' })
    expect(moment.closesAt - moment.openedAt).toBe(30000)
  })

  it('refuses a step that is not a question of the version', () => {
    expect(codeOf(() => session.openQuestion(1234))).toBe('invalid_question')
  })

  it('counts the first vote only', () => {
    session.openQuestion(Q1)
    session.vote('a', 501)
    expect(codeOf(() => session.vote('a', 502))).toBe('already_voted')
    expect(session.currentMoment.votes.get('a')).toBe(501)
    expect(codeOf(() => session.vote('b', 601))).toBe('invalid_answer')
    expect(codeOf(() => session.vote('nobody', 501))).toBe('not_joined')
  })

  it('closes on the timer with the results', () => {
    session.openQuestion(Q1)
    session.vote('a', 501)
    session.vote('b', 501)
    session.vote('c', 502)
    vi.advanceTimersByTime(30000)
    const moment = session.currentMoment
    expect(moment.phase).toBe('closed')
    expect(moment.closedBy).toBe('timer')
    expect(moment.results).toEqual([
      { answerId: 501, count: 2, percent: 67 },
      { answerId: 502, count: 1, percent: 33 },
    ])
    expect(moment.percentCorrect).toBe(67)
    expect(codeOf(() => session.vote('a', 501))).toBe('question_not_open')
  })

  it('closes when the teacher closes and refuses a second close', () => {
    session.openQuestion(Q1)
    session.closeVoting('teacher')
    expect(session.currentMoment.closedBy).toBe('teacher')
    expect(codeOf(() => session.closeVoting('teacher'))).toBe('question_not_open')
  })

  it('a new question closes the open one first', () => {
    session.openQuestion(Q1)
    session.openQuestion(Q2)
    expect(session.moments[0]).toMatchObject({ phase: 'closed', closedBy: 'next_question' })
    expect(session.currentMoment).toMatchObject({ index: 2, stepId: Q2, phase: 'open' })
  })

  it('the answer of the player closes an open moment first (FR-028)', () => {
    session.openQuestion(Q1)
    session.vote('a', 502)
    session.playerAnswer(501)
    expect(session.currentMoment).toMatchObject({ phase: 'answered', closedBy: 'player', playerAnswerId: 501 })
    expect(session.currentMoment.results).toEqual([
      { answerId: 501, count: 0, percent: 0 },
      { answerId: 502, count: 1, percent: 100 },
    ])
    expect(codeOf(() => session.playerAnswer(501))).toBe('question_not_open')
  })

  it('the answer of the player after closing', () => {
    session.openQuestion(Q1)
    session.closeVoting('teacher')
    expect(codeOf(() => session.playerAnswer(999))).toBe('invalid_answer')
    session.playerAnswer(502)
    expect(session.currentMoment).toMatchObject({ phase: 'answered', closedBy: 'teacher', playerAnswerId: 502 })
  })

  it('refuses the answer of the player without a moment', () => {
    expect(codeOf(() => session.playerAnswer(501))).toBe('question_not_open')
  })

  it('the same question twice gives two moments', () => {
    session.openQuestion(Q1)
    session.openQuestion(Q1)
    expect(session.moments.map((m) => m.index)).toEqual([1, 2])
  })

  it('without votes there are no results', () => {
    session.openQuestion(Q1)
    session.closeVoting('teacher')
    expect(session.currentMoment.results).toBeNull()
    expect(session.currentMoment.percentCorrect).toBeNull()
  })
})

describe('voting time (US3)', () => {
  it('accepts 15, 30, 45 and 60 and keeps an open moment as it is', () => {
    session.start()
    session.openQuestion(Q1)
    session.setVotingSeconds(15)
    expect(session.votingSeconds).toBe(15)
    expect(session.currentMoment.closesAt - session.currentMoment.openedAt).toBe(30000)
    session.openQuestion(Q2)
    expect(session.currentMoment.closesAt - session.currentMoment.openedAt).toBe(15000)
    for (const value of [20, 0, '30', null, 30.5]) {
      expect(codeOf(() => session.setVotingSeconds(value))).toBe('validation_failed')
    }
  })
})

describe('end (US2)', () => {
  it('closes an open moment and gives the summary in playing order', () => {
    session.join('a')
    session.start()
    session.openQuestion(Q1)
    session.vote('a', 501)
    session.playerAnswer(501)
    session.openQuestion(Q2)
    session.vote('a', 601)
    const summary = session.end('quest')
    expect(session.moments[1]).toMatchObject({ phase: 'closed', closedBy: 'session_end' })
    expect(summary).toEqual([
      { momentIndex: 1, text: 'Wat doe je eerst?', hasCorrectAnswer: true, percentCorrect: 100, playerAnswerLetter: 'A', playerCorrect: true },
      { momentIndex: 2, text: 'En dan?', hasCorrectAnswer: false, percentCorrect: null, playerAnswerLetter: null, playerCorrect: null },
    ])
    expect(session.ended).toBe(true)
    // No timer fires after the end.
    const revision = session.revision
    vi.advanceTimersByTime(120000)
    expect(session.revision).toBe(revision)
  })
})

describe('connection of the Quest (US5)', () => {
  it('is lost after 30 s without contact and back after contact', () => {
    expect(session.questConnected()).toBe(true)
    vi.advanceTimersByTime(31000)
    expect(session.questConnected()).toBe(false)
    session.touchQuest()
    expect(session.questConnected()).toBe(true)
  })

  it('a waiting long-poll counts as contact', () => {
    session.questWaiting += 1
    vi.advanceTimersByTime(60000)
    expect(session.questConnected()).toBe(true)
  })

  it('expires after 15 minutes without the Quest or 3 hours in total', () => {
    vi.advanceTimersByTime(14 * 60000)
    expect(session.isExpired()).toBe(false)
    vi.advanceTimersByTime(2 * 60000)
    expect(session.isExpired()).toBe(true)

    const long = newSession()
    for (let i = 0; i < 17; i++) {
      vi.advanceTimersByTime(10 * 60000)
      long.touchQuest()
    }
    vi.advanceTimersByTime(9 * 60000)
    long.touchQuest()
    // 179 minutes with regular contact.
    expect(long.isExpired()).toBe(false)
    vi.advanceTimersByTime(60000)
    long.touchQuest()
    expect(long.isExpired()).toBe(true)
    long.dispose()
  })

  it('an open moment closes on its timer without the Quest', () => {
    session.start()
    session.openQuestion(Q1)
    vi.advanceTimersByTime(60000)
    expect(session.currentMoment.phase).toBe('closed')
  })
})
