import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { resetForTests } from '../../src/modules/classroom/classroomService.js'
import { resetDatabase } from '../helpers/testApp.js'
import { classroomOrganisation, quest, startSession, TEACHER_BASE } from '../helpers/classroom.js'

// One organisation never reaches the lesson of another (specs/017 FR-010).

let a
let b
let session

beforeEach(async () => {
  resetForTests()
  await resetDatabase()
  a = await classroomOrganisation()
  b = await classroomOrganisation({ name: 'Zwembad B', loginCode: 'ZWEMBAD-B' })
  session = await startSession(a)
})

afterEach(() => resetForTests())

describe('another organisation', () => {
  it('cannot use the lesson with its own link code', async () => {
    const q = quest(b.linkCode)
    expect((await q.state(session.id)).status).toBe(404)
    expect((await q.openQuestion(session.id, a.question.id)).status).toBe(404)
    expect((await q.answer(session.id, a.question.answerIds[0])).status).toBe(404)
    expect((await q.end(session.id)).status).toBe(404)
  })

  it('cannot see or control the lesson with its own CMS session', async () => {
    const base = `${TEACHER_BASE}/${session.id}`
    expect((await b.teacher.get(TEACHER_BASE)).body.classSessions).toEqual([])
    expect((await b.teacher.get(base)).status).toBe(404)
    expect((await b.teacher.post(`${base}/start`)).status).toBe(404)
    expect((await b.teacher.post(`${base}/close-voting`)).status).toBe(404)
    expect((await b.teacher.put(`${base}/voting-duration`).send({ seconds: 15 })).status).toBe(404)
    expect((await b.teacher.post(`${base}/end`)).status).toBe(404)
  })

  it('leaves the lesson untouched', async () => {
    await b.teacher.post(`${TEACHER_BASE}/${session.id}/end`)
    await quest(b.linkCode).end(session.id)
    const res = await a.teacher.get(`${TEACHER_BASE}/${session.id}`)
    expect(res.status).toBe(200)
    expect(res.body.classSession.status).toBe('lobby')
  })
})
