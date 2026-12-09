import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { resetForTests, store } from '../../src/modules/classroom/classroomService.js'
import { app, resetDatabase } from '../helpers/testApp.js'
import {
  classroomOrganisation,
  participantCookie,
  phone,
  quest,
  readEvents,
  startSession,
  TEACHER_BASE,
  waitFor,
} from '../helpers/classroom.js'
import { createStepRow } from '../helpers/testApp.js'

// The end of a lesson and the overview (specs/017 US2, FR-016, FR-052).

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

async function playedLesson() {
  session = await startSession(a)
  const p = phone()
  const joined = await p.join(session.code)
  await a.teacher.post(`${TEACHER_BASE}/${session.id}/start`)
  const q = quest(a.linkCode)
  // Moment 1: the phone votes A (correct), the player chooses B.
  await q.openQuestion(session.id, a.question.id)
  await p.vote(session.id, a.question.answerIds[0])
  await q.answer(session.id, a.question.answerIds[1])
  // Moment 2: nobody votes, the player chooses A.
  await q.openQuestion(session.id, a.question.id)
  await q.answer(session.id, a.question.answerIds[0])
  // Moment 3: still open at the end.
  await q.openQuestion(session.id, a.question.id)
  return { p, cookie: participantCookie(joined).split(';')[0] }
}

const overview = [
  { momentIndex: 1, text: 'Wat doe je eerst?', hasCorrectAnswer: true, percentCorrect: 100, playerAnswerLetter: 'B', playerCorrect: false },
  { momentIndex: 2, text: 'Wat doe je eerst?', hasCorrectAnswer: true, percentCorrect: null, playerAnswerLetter: 'A', playerCorrect: true },
  { momentIndex: 3, text: 'Wat doe je eerst?', hasCorrectAnswer: true, percentCorrect: null, playerAnswerLetter: null, playerCorrect: null },
]

describe('end by the Quest', () => {
  it('sends the overview to the teacher, ended to the phones, then nothing remains', async () => {
    const { p, cookie } = await playedLesson()
    const teacher = listen(`${TEACHER_BASE}/${session.id}/events`, { Cookie: `sid=${a.sessionToken}` })
    const phoneEvents = listen(`/api/class/sessions/${session.id}/events`, { Cookie: cookie })
    await waitFor(() => teacher.length >= 1 && phoneEvents.length >= 1)

    const res = await quest(a.linkCode).end(session.id)
    expect(res.status).toBe(204)

    await waitFor(() => teacher.at(-1).event === 'ended' && phoneEvents.at(-1).event === 'ended')
    expect(teacher.at(-1).data.classSession.summary).toEqual(overview)
    expect(phoneEvents.at(-1).data).toEqual({ reason: 'ended' })

    expect((await quest(a.linkCode).end(session.id)).status).toBe(410)
    expect((await quest(a.linkCode).state(session.id)).body.error.code).toBe('class_session_ended')
    expect((await a.teacher.get(`${TEACHER_BASE}/${session.id}`)).status).toBe(404)
    expect((await phone().join(session.code)).body.error.code).toBe('class_session_not_found')
    expect((await p.vote(session.id, a.question.answerIds[0])).status).toBe(410)
    expect(store.get(session.id)).toBeUndefined()
    expect(store.size()).toBe(0)
  })
})

describe('end by the teacher', () => {
  it('gives the overview in the answer', async () => {
    await playedLesson()
    const res = await a.teacher.post(`${TEACHER_BASE}/${session.id}/end`)
    expect(res.status).toBe(200)
    expect(res.body.classSession.summary).toEqual(overview)
    expect((await quest(a.linkCode).state(session.id)).status).toBe(410)
    expect((await a.teacher.post(`${TEACHER_BASE}/${session.id}/end`)).status).toBe(404)
  })

  it('a question without a correct answer says so', async () => {
    const step = await createStepRow({
      versionId: a.course.versionIds[0],
      stepType: 'question',
      questionText: 'Wat vind jij?',
      answers: [{ answerText: 'Ja', isCorrect: false }, { answerText: 'Nee', isCorrect: false }],
    })
    session = await startSession(a)
    await a.teacher.post(`${TEACHER_BASE}/${session.id}/start`)
    await quest(a.linkCode).openQuestion(session.id, step.id)
    const res = await a.teacher.post(`${TEACHER_BASE}/${session.id}/end`)
    expect(res.body.classSession.summary).toEqual([
      { momentIndex: 1, text: 'Wat vind jij?', hasCorrectAnswer: false, percentCorrect: null, playerAnswerLetter: null, playerCorrect: null },
    ])
  })
})
