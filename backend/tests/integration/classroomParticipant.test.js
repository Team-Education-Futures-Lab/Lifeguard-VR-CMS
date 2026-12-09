import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { config } from '../../src/config/env.js'
import { resetForTests } from '../../src/modules/classroom/classroomService.js'
import { app, resetDatabase } from '../helpers/testApp.js'
import { classroomOrganisation, participantCookie, phone, quest, startSession, TEACHER_BASE } from '../helpers/classroom.js'

// The phones of the participants (specs/017 contracts/api.md, /api/class).

let a
let session

beforeEach(async () => {
  resetForTests()
  await resetDatabase()
  a = await classroomOrganisation()
  session = await startSession(a)
})

afterEach(() => resetForTests())

const notFoundBody = {
  error: { code: 'class_session_not_found', message: 'Deze les bestaat niet of is afgelopen. Controleer de code.' },
}

describe('POST /api/class/join', () => {
  it('joins with the code and sets the participant cookie', async () => {
    const res = await phone().join(session.code)
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ sessionId: session.id })
    const cookie = participantCookie(res)
    expect(cookie).toMatch(/HttpOnly/i)
    expect(cookie).toMatch(/SameSite=Strict/i)
    expect(cookie).toMatch(/Path=\/api\/class/)
    expect(cookie).not.toMatch(/Max-Age|Expires/i)
  })

  it('accepts spaces in the code', async () => {
    const code = `${session.code.slice(0, 3)} ${session.code.slice(3)}`
    expect((await phone().join(code)).status).toBe(200)
  })

  it('joining again with the same cookie keeps one participant (FR-026)', async () => {
    const p = phone()
    await p.join(session.code)
    await p.join(session.code)
    const state = await quest(a.linkCode).state(session.id)
    expect(state.body.classSession.participantCount).toBe(1)
  })

  it('gives the same answer for an unknown, wrongly typed or ended code', async () => {
    const other = session.code === '000000' ? '000001' : '000000'
    for (const code of [other, 'abc', '']) {
      const res = await phone().join(code)
      expect(res.status).toBe(404)
      expect(res.body).toEqual(notFoundBody)
    }
    await quest(a.linkCode).end(session.id)
    const ended = await phone().join(session.code)
    expect(ended.status).toBe(404)
    expect(ended.body).toEqual(notFoundBody)
  })

  it('a full lesson refuses the next participant', async () => {
    for (let i = 0; i < config.CLASSROOM_MAX_PARTICIPANTS; i++) {
      expect((await phone().join(session.code)).status).toBe(200)
    }
    const res = await phone().join(session.code)
    expect(res.status).toBe(409)
    expect(res.body.error).toEqual({ code: 'class_session_full', message: 'Deze les is vol.' })
  })

  it('stops guessing after 20 wrong codes from one address', async () => {
    const wrong = session.code === '000000' ? '000001' : '000000'
    for (let i = 0; i < config.CLASSROOM_BAD_CODES_PER_MINUTE_PER_IP; i++) {
      expect((await phone().join(wrong)).status).toBe(404)
    }
    const blocked = await phone().join(wrong)
    expect(blocked.status).toBe(429)
    expect(blocked.body.error.code).toBe('too_many_attempts')
    // Also a correct code is refused from that address for the rest of the minute.
    expect((await phone().join(session.code)).status).toBe(429)
  })

  it('a whole class behind one school address can join', async () => {
    for (let i = 0; i < 100; i++) expect((await phone().join(session.code)).status).toBe(200)
  })

  it('refuses writes without the classroom header and large bodies', async () => {
    const res = await request(app).post('/api/class/join').send({ code: session.code })
    expect(res.status).toBe(403)
    const big = await phone().join('1'.repeat(3000))
    expect(big.status).toBe(413)
  })
})

describe('POST /api/class/sessions/:id/votes', () => {
  async function openQuestion() {
    await a.teacher.post(`${TEACHER_BASE}/${session.id}/start`)
    await quest(a.linkCode).openQuestion(session.id, a.question.id)
  }

  it('the first vote counts', async () => {
    const p = phone()
    await p.join(session.code)
    const closed = await p.vote(session.id, a.question.answerIds[0])
    expect(closed.status).toBe(409)
    expect(closed.body.error.code).toBe('question_not_open')

    await openQuestion()
    const first = await p.vote(session.id, a.question.answerIds[0])
    expect(first.status).toBe(201)
    expect(first.body).toEqual({ answerId: a.question.answerIds[0] })
    const second = await p.vote(session.id, a.question.answerIds[1])
    expect(second.status).toBe(409)
    expect(second.body.error.code).toBe('already_voted')

    const state = await quest(a.linkCode).state(session.id)
    expect(state.body.classSession.question.votedCount).toBe(1)
  })

  it('needs the cookie of a participant and an answer of the question', async () => {
    await openQuestion()
    const stranger = phone()
    const res = await stranger.vote(session.id, a.question.answerIds[0])
    expect(res.status).toBe(401)
    expect(res.body.error.code).toBe('not_joined')

    const p = phone()
    await p.join(session.code)
    expect((await p.vote(session.id, 999999)).body.error.code).toBe('invalid_answer')
    expect((await p.vote(session.id, 'A')).body.error.code).toBe('invalid_answer')
  })

  it('a gone session is 410', async () => {
    const p = phone()
    await p.join(session.code)
    await quest(a.linkCode).end(session.id)
    const res = await p.vote(session.id, a.question.answerIds[0])
    expect(res.status).toBe(410)
  })
})
