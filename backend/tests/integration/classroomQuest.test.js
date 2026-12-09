import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { config } from '../../src/config/env.js'
import { resetForTests, timing } from '../../src/modules/classroom/classroomService.js'
import { resetDatabase } from '../helpers/testApp.js'
import { classroomOrganisation, quest, startSession, TEACHER_BASE } from '../helpers/classroom.js'

// The classroom endpoints of the Quest API (specs/017 contracts/quest-api-classroom.md).

let a
let b

beforeEach(async () => {
  resetForTests()
  await resetDatabase()
  a = await classroomOrganisation()
  b = await classroomOrganisation({ name: 'Zwembad B', loginCode: 'ZWEMBAD-B' })
})

afterEach(() => resetForTests())

describe('POST /class-sessions', () => {
  it('starts a session in the lobby', async () => {
    const res = await quest(a.linkCode).start({ courseId: a.course.courseId, versionNumber: 1 })
    expect(res.status).toBe(201)
    expect(res.body.classSession).toMatchObject({ status: 'lobby', revision: 0, votingSeconds: 30, participantCount: 0, question: null })
    expect(res.body.classSession.code).toMatch(/^\d{6}$/)
    expect(res.body.classSession.id).toMatch(/^[A-Za-z0-9_-]{22}$/)
  })

  it('needs a valid link code', async () => {
    const res = await quest('ONBEKEND1').start({ courseId: a.course.courseId, versionNumber: 1 })
    expect(res.status).toBe(401)
    expect(res.body.error.code).toBe('relink_required')
  })

  it('refuses a course the Quest cannot see and a wrong body', async () => {
    expect((await quest(b.linkCode).start({ courseId: a.course.courseId, versionNumber: 1 })).status).toBe(404)
    const bad = await quest(a.linkCode).start({ courseId: 'x' })
    expect(bad.status).toBe(400)
    expect(bad.body.error.code).toBe('validation_failed')
  })

  it('allows a limited number of open sessions per organisation', async () => {
    for (let i = 0; i < config.CLASSROOM_MAX_OPEN_SESSIONS_PER_ORG; i++) await startSession(a)
    const res = await quest(a.linkCode).start({ courseId: a.course.courseId, versionNumber: 1 })
    expect(res.status).toBe(429)
    expect(res.body.error.code).toBe('too_many_class_sessions')
    // Another organisation has its own limit.
    expect((await quest(b.linkCode).start({ courseId: b.course.courseId, versionNumber: 1 })).status).toBe(201)
  })
})

describe('GET /class-sessions/:id', () => {
  it('answers at once without after', async () => {
    const session = await startSession(a)
    const res = await quest(a.linkCode).state(session.id)
    expect(res.status).toBe(200)
    expect(res.body.classSession).toMatchObject({ id: session.id, status: 'lobby' })
  })

  it('waits for a change with after and answers when the teacher starts', async () => {
    const session = await startSession(a)
    const poll = quest(a.linkCode).state(session.id, 0).then((res) => res)
    await new Promise((resolve) => setTimeout(resolve, 100))
    await a.teacher.post(`${TEACHER_BASE}/${session.id}/start`)
    const res = await poll
    expect(res.body.classSession).toMatchObject({ status: 'started', revision: 1 })
  })

  it('answers with the same revision after the long-poll time', async () => {
    timing.longPollMs = 200
    const session = await startSession(a)
    const started = Date.now()
    const res = await quest(a.linkCode).state(session.id, 0)
    expect(Date.now() - started).toBeGreaterThanOrEqual(150)
    expect(res.body.classSession.revision).toBe(0)
  })

  it('is 404 for another organisation or a wrong id, 410 for a gone session', async () => {
    const session = await startSession(a)
    expect((await quest(b.linkCode).state(session.id)).status).toBe(404)
    expect((await quest(a.linkCode).state('kort')).status).toBe(404)
    const gone = await quest(a.linkCode).state('A'.repeat(22))
    expect(gone.status).toBe(410)
    expect(gone.body.error.code).toBe('class_session_ended')
  })
})

describe('question moments', () => {
  it('opens a question only after the start and takes the answer of the player', async () => {
    const session = await startSession(a)
    const q = quest(a.linkCode)
    const early = await q.openQuestion(session.id, a.question.id)
    expect(early.status).toBe(409)
    expect(early.body.error.code).toBe('class_session_not_started')

    await a.teacher.post(`${TEACHER_BASE}/${session.id}/start`)
    const open = await q.openQuestion(session.id, a.question.id)
    expect(open.status).toBe(201)
    expect(open.body.classSession.question).toMatchObject({ momentIndex: 1, stepId: a.question.id, phase: 'open', results: null })

    expect((await q.openQuestion(session.id, 999999)).body.error.code).toBe('invalid_question')
    expect((await q.answer(session.id, 999999)).body.error.code).toBe('invalid_answer')

    const answered = await q.answer(session.id, a.question.answerIds[0])
    expect(answered.status).toBe(200)
    expect(answered.body.classSession.question).toMatchObject({ phase: 'answered', playerAnswerId: a.question.answerIds[0] })
    const again = await q.answer(session.id, a.question.answerIds[0])
    expect(again.status).toBe(409)
    expect(again.body.error.code).toBe('question_not_open')
  })
})
