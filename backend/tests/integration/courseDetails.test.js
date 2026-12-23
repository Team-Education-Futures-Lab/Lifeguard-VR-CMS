import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/db/knex.js'
import { agentWithSession, createCourseRow, createOrganisationRow, createVideoRow, newAgent, resetDatabase } from '../helpers/testApp.js'

// PUT /courses/:id/details: only the title and description of the draft (specs/021 contracts/api.md).

let a
let b
let course
let video

beforeEach(async () => {
  await resetDatabase()
  const orgA = await createOrganisationRow({ name: 'Zwembad A', loginCode: 'ZWEMBAD-A' })
  const orgB = await createOrganisationRow({ name: 'Zwembad B', loginCode: 'ZWEMBAD-B' })
  a = (await agentWithSession({ organisationId: orgA.id })).agent
  b = (await agentWithSession({ organisationId: orgB.id })).agent
  video = await createVideoRow({ organisationId: orgA.id })
  course = await createCourseRow({ organisationId: orgA.id })
})

const url = () => `/api/organisation/courses/${course.courseId}`
const put = (body, agent = a) => agent.put(`${url()}/details`).send({ draftVersionNumber: 1, name: 'Titel', description: 'Tekst', ...body })
const save = (draftVersionNumber = 1) =>
  a.put(url()).send({
    draftVersionNumber,
    name: 'Cursus',
    description: 'D',
    steps: [{ key: 'v', stepType: 'video', isStart: true, positionX: 0, positionY: 0, videoId: video.id, nextStepKey: null }],
  })
const publish = () => a.post(`${url()}/publish`)
const snapshot = async () => ({
  versions: await db('CourseVersion').where({ courseId: course.courseId }).orderBy('id'),
  steps: await db('CourseStep').orderBy('id'),
  course: await db('Course').where({ id: course.courseId }).first(),
})

describe('saving the title and description', () => {
  it('stores them trimmed and returns the draft document', async () => {
    await save()
    const before = await snapshot()
    const response = await put({ name: '  Nieuwe titel ', description: ' Nieuwe\r\ntekst ' })
    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ id: course.courseId, name: 'Nieuwe titel', description: 'Nieuwe\ntekst', draftVersionNumber: 1, status: 'draft' })
    expect(response.body.steps).toHaveLength(1)
    const after = await snapshot()
    expect(after.steps).toEqual(before.steps)
    expect(after.course.visibility).toBe(before.course.visibility)
  })

  it('ignores other fields, such as steps', async () => {
    await save()
    const { steps } = await snapshot()
    expect((await put({ steps: [], visibility: 'public' })).status).toBe(200)
    const after = await snapshot()
    expect(after.steps).toEqual(steps)
    expect(after.course.visibility).toBe('private')
  })

  it('updates the date of the last change', async () => {
    await db('Course').where({ id: course.courseId }).update({ updatedAt: '2026-01-01 10:00:00' })
    const response = await put()
    expect(new Date(response.body.updatedAt).getFullYear()).toBeGreaterThanOrEqual(2026)
    expect(response.body.updatedAt).not.toBe('2026-01-01T10:00:00.000Z')
  })

  it('makes a live course "changed", and "published" again with the old text; the live version stays', async () => {
    await save()
    expect((await publish()).status).toBe(200)
    const live = (await snapshot()).versions[0]
    expect((await put({ draftVersionNumber: 2, name: 'Anders', description: 'D' })).body.status).toBe('published_changed')
    expect((await snapshot()).versions[0]).toEqual(live)
    expect((await put({ draftVersionNumber: 2, name: 'Cursus', description: 'D' })).body.status).toBe('published')
  })
})

describe('refusing', () => {
  it.each([
    ['an empty title', { name: '  ' }, 'name'],
    ['a title that is too long', { name: 'a'.repeat(256) }, 'name'],
    ['an empty description', { description: '' }, 'description'],
    ['a description that is too long', { description: 'a'.repeat(1001) }, 'description'],
    ['a missing draft number', { draftVersionNumber: undefined }, 'draftVersionNumber'],
    ['a wrong draft number', { draftVersionNumber: 'x' }, 'draftVersionNumber'],
  ])('%s gives 400 and changes nothing', async (_label, body, field) => {
    const before = await snapshot()
    const response = await put(body)
    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('validation_failed')
    expect(Object.keys(response.body.error.fields)).toEqual([field])
    expect(await snapshot()).toEqual(before)
  })

  it('accepts exactly 255 and 1000 characters', async () => {
    expect((await put({ name: 'a'.repeat(255), description: 'b'.repeat(1000) })).status).toBe(200)
  })

  it('gives 409 when the draft was published meanwhile', async () => {
    await save()
    await publish()
    const before = await snapshot()
    const response = await put()
    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('draft_replaced')
    expect(await snapshot()).toEqual(before)
  })

  it('gives 404 for another organisation and for a deleted course, 401 without a session', async () => {
    const before = await snapshot()
    expect((await put({}, b)).status).toBe(404)
    expect((await put({}, newAgent())).status).toBe(401)
    expect(await snapshot()).toEqual(before)
    await a.delete(url())
    expect((await put()).status).toBe(404)
  })
})
