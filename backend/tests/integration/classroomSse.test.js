import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { resetForTests } from '../../src/modules/classroom/classroomService.js'
import { app, resetDatabase } from '../helpers/testApp.js'
import { classroomOrganisation, participantCookie, phone, quest, readEvents, startSession, TEACHER_BASE, waitFor } from '../helpers/classroom.js'

// Live snapshots over server-sent events (specs/017 research R2, R11).

let server
let port
let a
let session
const open = []

beforeAll(async () => {
  server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  port = server.address().port
})

afterAll(() => new Promise((resolve) => server.close(resolve)))

beforeEach(async () => {
  resetForTests()
  await resetDatabase()
  a = await classroomOrganisation()
  session = await startSession(a)
})

afterEach(() => {
  for (const events of open.splice(0)) events.close()
  resetForTests()
})

function listen(path, headers) {
  const events = readEvents(port, path, headers)
  open.push(events)
  return events
}

const cookieHeader = (setCookie) => setCookie.split(';')[0]

describe('the stream of a phone', () => {
  it('sends the snapshot at once and every change after it', async () => {
    const p = phone()
    const joined = await p.join(session.code)
    const events = listen(`/api/class/sessions/${session.id}/events`, { Cookie: cookieHeader(participantCookie(joined)) })
    await events.ready
    expect(events.headers()['content-type']).toMatch(/text\/event-stream/)
    expect(events.headers()['x-accel-buffering']).toBe('no')
    await waitFor(() => events.length >= 1)
    expect(events[0]).toEqual({ event: 'state', data: { state: expect.objectContaining({ status: 'lobby', question: null }) } })

    await a.teacher.post(`${TEACHER_BASE}/${session.id}/start`)
    await quest(a.linkCode).openQuestion(session.id, a.question.id)
    await waitFor(() => events.at(-1)?.data.state?.question?.phase === 'open', 2000)
    expect(events.at(-1).data.state.question.myAnswerId).toBeNull()
  })

  it('merges many changes into few broadcasts', async () => {
    await a.teacher.post(`${TEACHER_BASE}/${session.id}/start`)
    await quest(a.linkCode).openQuestion(session.id, a.question.id)
    const phones = []
    for (let i = 0; i < 10; i++) {
      const p = phone()
      await p.join(session.code)
      phones.push(p)
    }
    const teacher = listen(`${TEACHER_BASE}/${session.id}/events`, { Cookie: `sid=${a.sessionToken}` })
    await waitFor(() => teacher.length >= 1)
    // Wait until any broadcast of the joins is out, then vote all at once.
    await new Promise((resolve) => setTimeout(resolve, 300))
    const before = teacher.length
    await Promise.all(phones.map((p) => p.vote(session.id, a.question.answerIds[0])))
    await waitFor(() => teacher.at(-1).data.classSession.question.votedCount === 10, 2000)
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(teacher.length - before).toBeLessThanOrEqual(3)
  })

  it('without the cookie: ended with not_joined', async () => {
    const events = listen(`/api/class/sessions/${session.id}/events`)
    await waitFor(() => events.length >= 1)
    expect(events[0]).toEqual({ event: 'ended', data: { reason: 'not_joined' } })
  })

  it('a gone session: ended', async () => {
    const events = listen(`/api/class/sessions/${'A'.repeat(22)}/events`)
    await waitFor(() => events.length >= 1)
    expect(events[0]).toEqual({ event: 'ended', data: { reason: 'ended' } })
  })
})

describe('the stream of the teacher', () => {
  it('sends snapshots of the own session and ended for another', async () => {
    const events = listen(`${TEACHER_BASE}/${session.id}/events`, { Cookie: `sid=${a.sessionToken}` })
    await waitFor(() => events.length >= 1)
    expect(events[0].data.classSession).toMatchObject({ id: session.id, status: 'lobby' })
    await phone().join(session.code)
    await waitFor(() => events.at(-1).data.classSession.participantCount === 1, 2000)

    const b = await classroomOrganisation({ name: 'Zwembad B', loginCode: 'ZWEMBAD-B' })
    const other = listen(`${TEACHER_BASE}/${session.id}/events`, { Cookie: `sid=${b.sessionToken}` })
    await waitFor(() => other.length >= 1)
    expect(other[0]).toEqual({ event: 'ended', data: { classSession: null } })
  })
})
