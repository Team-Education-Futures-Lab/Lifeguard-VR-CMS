import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/db/knex.js'
import {
  agentWithSession,
  createCourseRow,
  createOrganisationRow,
  createReferenceRow,
  createStepRow,
  createVideoRow,
  newAgent,
  resetDatabase,
  restrictVideo,
  softDeleteVideo,
} from '../helpers/testApp.js'
import { publishedCourse } from '../helpers/quest.js'
import { copyReference } from '../helpers/references.js'

// GET /api/organisation/courses/:id/steps/:stepId/videos/:videoId/file: the video of a video step
// in the draft of an own course, for the player in the editor (specs/019 FR-021, FR-023). Same rule
// as the thumbnail of that step; anything else is the 404 of a video that does not exist.

let a
let b
let asA
let video
let course
let step

beforeEach(async () => {
  await resetDatabase()
  a = await createOrganisationRow({ name: 'Zwembad A', loginCode: 'ZWEMBAD-A' })
  b = await createOrganisationRow({ name: 'Zwembad B', loginCode: 'ZWEMBAD-B' })
  asA = (await agentWithSession({ organisationId: a.id })).agent
  video = await createVideoRow({ organisationId: b.id, name: 'Strand', visibility: 'selective', accessOrganisationIds: [a.id] })
  course = await createCourseRow({ organisationId: a.id })
  step = await createStepRow({ versionId: course.versionId, videoId: video.id, isStart: true })
})

const fileUrl = (courseId = course.courseId, stepId = step.id, videoId = video.id) =>
  `/api/organisation/courses/${courseId}/steps/${stepId}/videos/${videoId}/file`
const missingUrl = () => '/api/organisation/videos/999999/file'

async function expectNotFoundLikeMissing(agent, url) {
  const response = await agent.get(url)
  const missing = await agent.get(missingUrl())
  expect(response.status, url).toBe(404)
  expect(response.body).toEqual(missing.body)
}

describe('GET …/courses/:id/steps/:stepId/videos/:videoId/file', () => {
  it('sends the video of a video step in the draft of an own course', async () => {
    const response = await asA.get(fileUrl()).buffer(true)
    expect(response.status).toBe(200)
    expect(response.headers['content-type']).toBe('video/mp4')
    expect(response.headers['cache-control']).toBe('private, max-age=0, must-revalidate')
    expect(Buffer.from(response.body).toString()).toBe('video')
  })

  it('keeps sending it after the owner restricted or soft deleted it', async () => {
    await restrictVideo(video.id)
    expect((await asA.get(fileUrl())).status).toBe(200)
    await softDeleteVideo(video.id)
    expect((await asA.get(fileUrl())).status).toBe(200)
  })

  it('sends a video an own copy got from its original, also when it is no longer shared', async () => {
    const x = await createVideoRow({ organisationId: b.id, name: 'Alleen in de cursus', visibility: 'private' })
    const y = await createVideoRow({ organisationId: b.id, name: 'Openbaar', visibility: 'public' })
    const original = await publishedCourse({ organisationId: b.id, name: 'Redden', visibility: 'public', versions: [{ first: x.id, second: y.id }] })
    await createReferenceRow({ organisationId: a.id, courseId: original.courseId, courseVersionId: original.versionIds[0] })
    const copyId = (await copyReference(asA, original.courseId)).body.courseId
    const doc = (await asA.get(`/api/organisation/courses/${copyId}`)).body
    const copied = doc.steps.find((s) => s.videoId === x.id)
    expect(copied.video.fileUrl).toBe(fileUrl(copyId, copied.id, x.id))
    const response = await asA.get(copied.video.fileUrl)
    expect(response.status).toBe(200)
    expect(response.headers['content-type']).toBe('video/mp4')
  })

  it('gives the 404 of a missing video for a wrong step, video, step type or course', async () => {
    const question = await createStepRow({ versionId: course.versionId, stepType: 'question' })
    const other = await createVideoRow({ organisationId: a.id })
    const ofB = await createCourseRow({ organisationId: b.id })
    const stepOfB = await createStepRow({ versionId: ofB.versionId, videoId: video.id })
    for (const url of [
      fileUrl(course.courseId, 999999),
      fileUrl(course.courseId, step.id, other.id),
      fileUrl(course.courseId, question.id),
      fileUrl(ofB.courseId, stepOfB.id),
      fileUrl(course.courseId, 'abc'),
    ]) {
      await expectNotFoundLikeMissing(asA, url)
    }
  })

  it('gives 404 once the course is deleted', async () => {
    await db('Course').where({ id: course.courseId }).update({ deletedAt: new Date() })
    await expectNotFoundLikeMissing(asA, fileUrl())
  })

  it('gives 404 for a video that is only in a published version, not in the draft', async () => {
    const published = await publishedCourse({ organisationId: a.id, versions: [{ first: video.id }] })
    const publishedStep = await db('CourseStep').where({ courseVersionId: published.versionIds[0], videoId: video.id }).first()
    await expectNotFoundLikeMissing(asA, fileUrl(published.courseId, publishedStep.id))
  })

  it('refuses requests without a session with 401', async () => {
    expect((await newAgent().get(fileUrl())).status).toBe(401)
  })
})
