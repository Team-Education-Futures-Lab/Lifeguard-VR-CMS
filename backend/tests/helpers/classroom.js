import request from 'supertest'
import { agentWithSession, app, createOrganisationRow, createVideoRow } from './testApp.js'
import { publishedCourse } from './quest.js'

// Helpers for the classroom tests (specs/017). The Quest uses its link code as Bearer; the phones
// use the cls_p cookie and the header X-Requested-With: class; the teacher a CMS session.

export const QUEST_BASE = '/api/quest/v1/class-sessions'
export const TEACHER_BASE = '/api/organisation/class-sessions'

/** An organisation with a published course (one question, answers A correct and B), a Quest and a teacher. */
export async function classroomOrganisation({ name = 'Zwembad A', loginCode = 'ZWEMBAD-A', questLinkCode } = {}) {
  const organisation = await createOrganisationRow({ name, loginCode, ...(questLinkCode ? { questLinkCode } : {}) })
  const video = await createVideoRow({ organisationId: organisation.id })
  const course = await publishedCourse({ organisationId: organisation.id, name: 'Redden', versions: [{ first: video.id }] })
  const question = course.routes[0].q
  const { agent: teacher, token: sessionToken } = await agentWithSession({ organisationId: organisation.id })
  return { organisation, course, question, teacher, sessionToken, linkCode: organisation.questLinkCode }
}

export function quest(linkCode) {
  const auth = (req) => req.set('Authorization', `Bearer ${linkCode}`)
  return {
    start: (body) => auth(request(app).post(QUEST_BASE)).send(body),
    state: (id, after) => auth(request(app).get(`${QUEST_BASE}/${id}${after === undefined ? '' : `?after=${after}`}`)),
    openQuestion: (id, stepId) => auth(request(app).post(`${QUEST_BASE}/${id}/questions`)).send({ stepId }),
    answer: (id, answerId) => auth(request(app).post(`${QUEST_BASE}/${id}/questions/current/player-answer`)).send({ answerId }),
    end: (id) => auth(request(app).delete(`${QUEST_BASE}/${id}`)),
  }
}

/** Starts a session for the course of `org` and returns its snapshot. */
export async function startSession(org) {
  const res = await quest(org.linkCode).start({ courseId: org.course.courseId, versionNumber: 1 })
  if (res.status !== 201) throw new Error(`start: ${res.status} ${JSON.stringify(res.body)}`)
  return res.body.classSession
}

/** A phone: a Supertest agent keeps the cls_p cookie between requests. */
export function phone() {
  const agent = request.agent(app).set('X-Requested-With', 'class')
  return {
    agent,
    join: (code) => agent.post('/api/class/join').send({ code }),
    vote: (sessionId, answerId) => agent.post(`/api/class/sessions/${sessionId}/votes`).send({ answerId }),
  }
}

/** Reads server-sent events from a running server; `events` fills up as they arrive. */
export function readEvents(port, path, headers = {}) {
  const events = []
  let buffer = ''
  let response
  const ready = new Promise((resolve, reject) => {
    import('node:http').then(({ default: http }) => {
      const req = http.get({ host: '127.0.0.1', port, path, headers }, (res) => {
        response = res
        res.setEncoding('utf8')
        res.on('data', (chunk) => {
          buffer += chunk
          let index
          while ((index = buffer.indexOf('\n\n')) >= 0) {
            const block = buffer.slice(0, index)
            buffer = buffer.slice(index + 2)
            const event = /^event: (.+)$/m.exec(block)?.[1]
            const data = /^data: (.+)$/m.exec(block)?.[1]
            if (event) events.push({ event, data: JSON.parse(data) })
          }
        })
        resolve(res)
      })
      req.on('error', reject)
      events.close = () => req.destroy()
    })
  })
  events.ready = ready
  events.headers = () => response?.headers
  return events
}

/** Waits until `predicate()` is true (polling every 20 ms), at most `timeoutMs`. */
export async function waitFor(predicate, timeoutMs = 3000) {
  const start = Date.now()
  while (!predicate()) {
    if (Date.now() - start > timeoutMs) throw new Error('waitFor: timed out')
    await new Promise((resolve) => setTimeout(resolve, 20))
  }
}

/** The cls_p cookie from a Set-Cookie header. */
export function participantCookie(res) {
  return (res.headers['set-cookie'] ?? []).find((c) => c.startsWith('cls_p='))
}
