import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { resetForTests, store } from '../../src/modules/classroom/classroomService.js'
import { app, resetDatabase } from '../helpers/testApp.js'
import { classroomOrganisation, phone, quest, readEvents, startSession, TEACHER_BASE, waitFor } from '../helpers/classroom.js'

// A lost connection (specs/017 US5, FR-004c, FR-015): the sweep of the store. Instead of waiting,
// the tests move the last contact of the Quest or a phone into the past.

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

function teacherEvents() {
  const events = readEvents(port, `${TEACHER_BASE}/${session.id}/events`, { Cookie: `sid=${a.sessionToken}` })
  open.push(events)
  return events
}

describe('the connection of the Quest', () => {
  it('is reported lost after 30 s and back after contact', async () => {
    const events = teacherEvents()
    await waitFor(() => events.length >= 1)
    expect(events[0].data.classSession.questConnected).toBe(true)

    store.get(session.id).lastQuestContactAt -= 31000
    store.sweep()
    await waitFor(() => events.at(-1).data.classSession.questConnected === false)

    await quest(a.linkCode).state(session.id)
    store.sweep()
    await waitFor(() => events.at(-1).data.classSession.questConnected === true)
  })

  it('a lesson ends by itself after 15 minutes without the Quest', async () => {
    const events = teacherEvents()
    await waitFor(() => events.length >= 1)
    store.get(session.id).lastQuestContactAt -= 15 * 60 * 1000
    store.sweep()
    await waitFor(() => events.at(-1).event === 'ended')
    expect(events.at(-1).data.classSession.summary).toEqual([])
    expect((await quest(a.linkCode).state(session.id)).status).toBe(410)
    expect((await a.teacher.get(`${TEACHER_BASE}/${session.id}`)).status).toBe(404)
  })

  it('a lesson ends after 3 hours, also with contact', async () => {
    store.get(session.id).createdAt -= 3 * 60 * 60 * 1000
    store.sweep()
    expect(store.get(session.id)).toBeUndefined()
  })
})

describe('participants without contact', () => {
  it('no longer count in x van y, but their vote stays', async () => {
    const p1 = phone()
    const p2 = phone()
    await p1.join(session.code)
    await p2.join(session.code)
    await a.teacher.post(`${TEACHER_BASE}/${session.id}/start`)
    await quest(a.linkCode).openQuestion(session.id, a.question.id)
    await p1.vote(session.id, a.question.answerIds[0])

    for (const participant of store.get(session.id).participants.values()) participant.lastSeenAt -= 31000
    store.sweep()
    const res = await a.teacher.get(`${TEACHER_BASE}/${session.id}`)
    expect(res.body.classSession.participantCount).toBe(0)
    expect(res.body.classSession.question).toMatchObject({ votedCount: 1, eligibleCount: 1 })
  })
})
