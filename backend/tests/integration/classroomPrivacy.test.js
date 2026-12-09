import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../src/db/knex.js'
import { limiterSizes, logging, resetForTests, store } from '../../src/modules/classroom/classroomService.js'
import { resetDatabase } from '../helpers/testApp.js'
import { classroomOrganisation, participantCookie, phone, quest, startSession, TEACHER_BASE } from '../helpers/classroom.js'

// Nothing of a participant is logged or kept (specs/017 FR-050..FR-052, research R20).

let a

beforeEach(async () => {
  resetForTests()
  await resetDatabase()
  a = await classroomOrganisation()
})

afterEach(() => {
  vi.restoreAllMocks()
  resetForTests()
})

describe('a whole lesson', () => {
  it('logs no codes, ids, keys or addresses, and stores nothing in the database', async () => {
    const lines = []
    const capture = (...args) => lines.push(args.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' '))
    // The service only logs outside tests; here it logs so the content can be checked.
    logging.enabled = true
    for (const method of ['log', 'info', 'warn', 'error']) vi.spyOn(console, method).mockImplementation(capture)

    const tables = new Set()
    const onQuery = (q) => {
      // Writes only: reading course and login tables is fine, storing anything of the lesson is not.
      for (const match of q.sql.matchAll(/(?:insert into|update|delete from)\s+`(\w+)`/gi)) tables.add(match[1])
    }
    db.on('query', onQuery)

    const session = await startSession(a)
    const p = phone()
    const joined = await p.join(session.code)
    const token = participantCookie(joined).split(';')[0].split('=')[1]
    await phone().join('000000')
    await a.teacher.post(`${TEACHER_BASE}/${session.id}/start`)
    await quest(a.linkCode).openQuestion(session.id, a.question.id)
    await p.vote(session.id, a.question.answerIds[0])
    await p.vote(session.id, a.question.answerIds[1])
    await quest(a.linkCode).answer(session.id, a.question.answerIds[0])
    await quest(a.linkCode).end(session.id)
    db.off('query', onQuery)

    const all = lines.join('\n')
    expect(all).toContain('class session started')
    expect(all).toContain('class session ended')
    for (const secret of [session.code, session.id, token, a.linkCode, '127.0.0.1', '::ffff']) {
      expect(all).not.toContain(secret)
    }

    // Nothing of the lesson is stored; only the CMS login of the teacher is kept up to date.
    expect([...tables].filter((t) => t !== 'Session')).toEqual([])

    expect(store.size()).toBe(0)
  })

  it('limiter windows are forgotten after the minute', async () => {
    const session = await startSession(a)
    await phone().join(session.code)
    expect(limiterSizes().joins).toBe(1)
    resetForTests()
    expect(Object.values(limiterSizes()).every((size) => size === 0)).toBe(true)
  })
})
