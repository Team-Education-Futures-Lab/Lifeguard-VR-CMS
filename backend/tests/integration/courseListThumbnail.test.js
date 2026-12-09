import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/db/knex.js'
import {
  agentWithSession,
  createCourseRow,
  createOrganisationRow,
  createStepRow,
  createVideoRow,
  resetDatabase,
  softDeleteVideo,
} from '../helpers/testApp.js'
import { publishedCourse, route } from '../helpers/quest.js'
import { getCourseThumbnailKey } from '../../src/modules/courses/courseService.js'

// The image of an own course on its card (specs/015 FR-012 – FR-015, research R1, R2): the rule of
// the Quest (specs/008) on the live version, otherwise on the draft.

let b
let other
let agentB
let first
let second

beforeEach(async () => {
  await resetDatabase()
  b = await createOrganisationRow({ name: 'Zwembad B', loginCode: 'ZWEMBAD-B' })
  other = await createOrganisationRow({ name: 'Zwembad C', loginCode: 'ZWEMBAD-C' })
  agentB = (await agentWithSession({ organisationId: b.id })).agent
  first = await createVideoRow({ organisationId: b.id, name: 'Eerste' })
  second = await createVideoRow({ organisationId: b.id, name: 'Tweede' })
})

const listed = async (courseId) => (await agentB.get('/api/organisation/courses')).body.courses.find((c) => c.id === courseId)
const urlFor = (courseId, videoId) => `/api/organisation/courses/${courseId}/thumbnail?v=${videoId}`
const keyOf = async (videoId) => (await db('Video').where({ id: videoId }).first('thumbnailStorageKey')).thumbnailStorageKey

describe('thumbnailUrl in GET /courses', () => {
  it('uses the draft when the course was never published', async () => {
    const course = await createCourseRow({ organisationId: b.id, name: 'Concept' })
    await route(course.versionId, { first: first.id, second: second.id })
    expect((await listed(course.courseId)).thumbnailUrl).toBe(urlFor(course.courseId, first.id))
    expect(await getCourseThumbnailKey(b.id, course.courseId)).toBe(await keyOf(first.id))
  })

  it('uses the live version, also when the draft starts with another video (Clarifications)', async () => {
    const course = await publishedCourse({ organisationId: b.id, name: 'Live', versions: [{ first: first.id }] })
    await route(course.draftVersionId, { first: second.id })
    expect((await listed(course.courseId)).thumbnailUrl).toBe(urlFor(course.courseId, first.id))
    expect(await getCourseThumbnailKey(b.id, course.courseId)).toBe(await keyOf(first.id))
  })

  it('uses the draft again when the course is unpublished', async () => {
    const course = await publishedCourse({ organisationId: b.id, name: 'Ingetrokken', versions: [{ first: first.id, unpublishedAt: new Date() }] })
    await route(course.draftVersionId, { first: second.id })
    expect((await listed(course.courseId)).thumbnailUrl).toBe(urlFor(course.courseId, second.id))
  })

  it('is null without a video on the route', async () => {
    const course = await createCourseRow({ organisationId: b.id, name: 'Alleen vragen' })
    await createStepRow({ versionId: course.versionId, stepType: 'question', isStart: true })
    expect((await listed(course.courseId)).thumbnailUrl).toBeNull()
    await expect(getCourseThumbnailKey(b.id, course.courseId)).rejects.toMatchObject({ status: 404 })
    expect((await agentB.get(`/api/organisation/courses/${course.courseId}/thumbnail`)).status).toBe(404)
  })

  it('keeps the image of a soft-deleted video that the live version still holds', async () => {
    const course = await publishedCourse({ organisationId: b.id, name: 'Verwijderd', versions: [{ first: first.id }] })
    await softDeleteVideo(first.id)
    expect((await listed(course.courseId)).thumbnailUrl).toBe(urlFor(course.courseId, first.id))
  })
})

describe('GET /courses/:id/thumbnail', () => {
  it('serves the image as a private JPEG', async () => {
    const course = await publishedCourse({ organisationId: b.id, name: 'Live', versions: [{ first: first.id }] })
    const response = await agentB.get(urlFor(course.courseId, first.id))
    expect(response.status).toBe(200)
    expect(response.headers['content-type']).toContain('image/jpeg')
    expect(response.headers['cache-control']).toBe('private, max-age=3600')
  })

  it('gives 404 for a course of another organisation and for a deleted course', async () => {
    const foreign = await publishedCourse({ organisationId: other.id, name: 'Van C', versions: [{ first: first.id }] })
    const deleted = await publishedCourse({ organisationId: b.id, name: 'Weg', versions: [{ first: first.id }], deletedAt: new Date() })
    for (const id of [foreign.courseId, deleted.courseId, 999999]) {
      expect((await agentB.get(`/api/organisation/courses/${id}/thumbnail`)).status).toBe(404)
    }
  })
})

describe('number of queries', () => {
  it('does not grow with the number of courses', async () => {
    const count = async () => {
      let queries = 0
      const listener = () => queries++
      db.on('query', listener)
      await agentB.get('/api/organisation/courses')
      db.removeListener('query', listener)
      return queries
    }
    await publishedCourse({ organisationId: b.id, name: 'Een', versions: [{ first: first.id }] })
    const one = await count()
    for (let i = 0; i < 19; i++) await publishedCourse({ organisationId: b.id, name: `Cursus ${i}`, versions: [{ first: second.id }] })
    expect(await count()).toBe(one)
  })
})
