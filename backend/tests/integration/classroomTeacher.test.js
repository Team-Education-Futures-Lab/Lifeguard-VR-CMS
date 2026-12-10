import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { resetForTests } from '../../src/modules/classroom/classroomService.js'
import { app, resetDatabase } from '../helpers/testApp.js'
import { classroomOrganisation, phone, quest, startSession, TEACHER_BASE } from '../helpers/classroom.js'

// The school screen of the teacher (specs/017 contracts/api.md, /api/organisation/class-sessions).

let a
let b

beforeEach(async () => {
  resetForTests()
  await resetDatabase()
  a = await classroomOrganisation()
  b = await classroomOrganisation({ name: 'Zwembad B', loginCode: 'ZWEMBAD-B' })
})

afterEach(() => resetForTests())

describe('the list of running sessions', () => {
  it('shows only the own sessions (FR-010)', async () => {
    const session = await startSession(a)
    await startSession(b)
    const res = await a.teacher.get(TEACHER_BASE)
    expect(res.status).toBe(200)
    expect(res.body.classSessions).toHaveLength(1)
    expect(res.body.classSessions[0]).toMatchObject({ id: session.id, code: session.code, courseName: 'Redden', status: 'lobby', participantCount: 0 })
  })

  it('needs a login', async () => {
    expect((await request(app).get(TEACHER_BASE)).status).toBe(401)
  })
})

describe('one session', () => {
  it('gives the snapshot of the teacher, 404 for another organisation', async () => {
    const session = await startSession(a)
    const res = await a.teacher.get(`${TEACHER_BASE}/${session.id}`)
    expect(res.status).toBe(200)
    expect(res.body.classSession).toMatchObject({
      id: session.id,
      joinUrl: `/join/${session.code}`,
      courseName: 'Redden',
      status: 'lobby',
      questConnected: true,
      question: null,
      summary: null,
    })
    expect((await b.teacher.get(`${TEACHER_BASE}/${session.id}`)).status).toBe(404)
    expect((await a.teacher.get(`${TEACHER_BASE}/onbekend`)).status).toBe(404)
  })

  it('starts the lesson once', async () => {
    const session = await startSession(a)
    expect((await b.teacher.post(`${TEACHER_BASE}/${session.id}/start`)).status).toBe(404)
    const res = await a.teacher.post(`${TEACHER_BASE}/${session.id}/start`)
    expect(res.status).toBe(200)
    expect(res.body.classSession.status).toBe('started')
    const again = await a.teacher.post(`${TEACHER_BASE}/${session.id}/start`)
    expect(again.status).toBe(409)
    expect(again.body.error.code).toBe('class_session_already_started')
  })

  // The CMS sends {} with every POST without content (frontend api client): LiteSpeed in front of
  // the live CMS turns an empty HTTP/2 POST into a request our nginx refuses with a 400.
  it('accepts {} as the body of start, close-voting and end', async () => {
    const session = await startSession(a)
    const post = (action) => a.teacher.post(`${TEACHER_BASE}/${session.id}/${action}`).set('Content-Type', 'application/json').send('{}')
    expect((await post('start')).body.classSession.status).toBe('started')
    await quest(a.linkCode).openQuestion(session.id, a.question.id)
    expect((await post('close-voting')).body.classSession.question.phase).toBe('closed')
    expect((await post('end')).status).toBe(200)
  })

  it('closes the voting with the results', async () => {
    const session = await startSession(a)
    const p = phone()
    await p.join(session.code)
    await a.teacher.post(`${TEACHER_BASE}/${session.id}/start`)
    const none = await a.teacher.post(`${TEACHER_BASE}/${session.id}/close-voting`)
    expect(none.status).toBe(409)
    expect(none.body.error.code).toBe('question_not_open')

    await quest(a.linkCode).openQuestion(session.id, a.question.id)
    await p.vote(session.id, a.question.answerIds[1])
    const open = await a.teacher.get(`${TEACHER_BASE}/${session.id}`)
    expect(open.body.classSession.question).toMatchObject({ phase: 'open', votedCount: 1, eligibleCount: 1, results: null })
    expect(open.body.classSession.question.answers.map((x) => x.letter)).toEqual(['A', 'B'])

    const res = await a.teacher.post(`${TEACHER_BASE}/${session.id}/close-voting`)
    expect(res.status).toBe(200)
    expect(res.body.classSession.question.phase).toBe('closed')
    expect(res.body.classSession.question.results).toEqual([
      { answerId: a.question.answerIds[0], count: 0, percent: 0 },
      { answerId: a.question.answerIds[1], count: 1, percent: 100 },
    ])
    const fromQuest = await quest(a.linkCode).state(session.id)
    expect(fromQuest.body.classSession.question.results).toEqual(res.body.classSession.question.results)
  })

  it('needs the CSRF header for writes', async () => {
    const session = await startSession(a)
    const res = await request(app).post(`${TEACHER_BASE}/${session.id}/start`).set('Cookie', `sid=${a.sessionToken}`)
    expect(res.status).toBe(403)
  })
})

describe('voting time (US3)', () => {
  it('accepts 15, 30, 45 and 60 for the next question', async () => {
    const session = await startSession(a)
    await a.teacher.post(`${TEACHER_BASE}/${session.id}/start`)
    await quest(a.linkCode).openQuestion(session.id, a.question.id)
    const res = await a.teacher.put(`${TEACHER_BASE}/${session.id}/voting-duration`).send({ seconds: 15 })
    expect(res.status).toBe(200)
    expect(res.body.classSession.votingSeconds).toBe(15)
    // The open moment keeps its 30 s; the next one uses 15 s.
    const current = res.body.classSession.question
    expect(Date.parse(current.closesAt) - Date.parse(res.body.classSession.serverTime)).toBeGreaterThan(20000)
    const next = await quest(a.linkCode).openQuestion(session.id, a.question.id)
    expect(next.body.classSession.question.remainingMs).toBeLessThanOrEqual(15000)
    expect(next.body.classSession.question.remainingMs).toBeGreaterThan(14000)

    for (const body of [{ seconds: 20 }, { seconds: '30' }, {}]) {
      const bad = await a.teacher.put(`${TEACHER_BASE}/${session.id}/voting-duration`).send(body)
      expect(bad.status).toBe(400)
      expect(bad.body.error.code).toBe('validation_failed')
    }
  })

  it('two closes at the same time: one wins', async () => {
    const session = await startSession(a)
    await a.teacher.post(`${TEACHER_BASE}/${session.id}/start`)
    await quest(a.linkCode).openQuestion(session.id, a.question.id)
    const results = await Promise.all([
      a.teacher.post(`${TEACHER_BASE}/${session.id}/close-voting`),
      a.teacher.post(`${TEACHER_BASE}/${session.id}/close-voting`),
    ])
    expect(results.map((r) => r.status).sort()).toEqual([200, 409])
  })
})
