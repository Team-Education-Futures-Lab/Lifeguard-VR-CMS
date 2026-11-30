import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/db/knex.js'
import { MIXED_VIDEO_MODES_MESSAGE } from '../../src/lib/videoMode.js'
import { questGet } from '../helpers/quest.js'
import { publish, saveRoute } from '../helpers/sharing.js'
import {
  agentWithSession,
  createCourseRow,
  createOrganisationRow,
  createVideoRow,
  resetDatabase,
  restrictVideo,
  softDeleteVideo,
} from '../helpers/testApp.js'

// A course is all 360° or all flat (specs/012 FR-006 – FR-010, research R5, R6).

let a
let b
let agent
let course
let v360
let v360b
let flat
let flatB

beforeEach(async () => {
  await resetDatabase()
  a = await createOrganisationRow({ name: 'Zwembad A', loginCode: 'ZWEMBAD-A' })
  b = await createOrganisationRow({ name: 'Zwembad B', loginCode: 'ZWEMBAD-B' })
  agent = (await agentWithSession({ organisationId: a.id })).agent
  v360 = await createVideoRow({ organisationId: a.id, name: '360 een' })
  v360b = await createVideoRow({ organisationId: a.id, name: '360 twee' })
  flat = await createVideoRow({ organisationId: a.id, name: 'Plat een', videoMode: 'flat' })
  flatB = await createVideoRow({ organisationId: b.id, name: 'Plat van B', videoMode: 'flat', visibility: 'public' })
  course = await createCourseRow({ organisationId: a.id })
})

const url = () => `/api/organisation/courses/${course.courseId}`
const current = async () => (await agent.get(url())).body

/** PUT of a route with `first` and `second` without expecting success. */
async function tryRoute(first, second) {
  const doc = await current()
  const q = doc.steps.find((s) => s.stepType === 'question')
  const [s1, s2] = doc.steps.filter((s) => s.stepType === 'video')
  return agent.put(url()).send({
    draftVersionNumber: doc.draftVersionNumber,
    name: 'Cursus',
    description: 'D',
    steps: [
      {
        key: 'q', ...(q ? { id: q.id } : {}), stepType: 'question', isStart: true, positionX: 0, positionY: 0, questionText: 'Wat?', feedback: null,
        answers: [
          { ...(q ? { id: q.answers[0].id } : {}), answerText: 'A', isCorrect: true, nextStepKey: 'v1' },
          { ...(q ? { id: q.answers[1].id } : {}), answerText: 'B', isCorrect: false, nextStepKey: 'v2' },
        ],
      },
      { key: 'v1', ...(s1 ? { id: s1.id } : {}), stepType: 'video', isStart: false, positionX: 0, positionY: 200, videoId: first, nextStepKey: null },
      { key: 'v2', ...(s2 ? { id: s2.id } : {}), stepType: 'video', isStart: false, positionX: 200, positionY: 200, videoId: second, nextStepKey: null },
    ],
  })
}

describe('the type of the draft (FR-006, FR-012)', () => {
  it('is null without videos, and follows the videos in it', async () => {
    expect((await current()).videoMode).toBeNull()
    const doc = await saveRoute(agent, course.courseId, { first: flat.id })
    expect(doc.videoMode).toBe('flat')
    expect(doc.steps.filter((s) => s.video).map((s) => s.video.videoMode)).toEqual(['flat', 'flat'])
    expect((await saveRoute(agent, course.courseId, { first: v360.id, second: v360b.id })).videoMode).toBe('360')
  })

  it('is in the course list, with the type of the live version', async () => {
    await saveRoute(agent, course.courseId, { first: v360.id })
    expect((await publish(agent, course.courseId)).status).toBe(200)
    await saveRoute(agent, course.courseId, { first: flat.id })
    const [listed] = (await agent.get('/api/organisation/courses')).body.courses
    expect(listed).toMatchObject({ videoMode: 'flat', liveVideoMode: '360' })
  })
})

describe('saving a mixed draft (FR-008)', () => {
  it('is refused with 400 and the plain-language message, and nothing changes', async () => {
    const before = await saveRoute(agent, course.courseId, { first: v360.id })
    const response = await tryRoute(v360.id, flat.id)
    expect(response.status).toBe(400)
    expect(response.body.error).toMatchObject({ code: 'validation_failed', fields: { steps: MIXED_VIDEO_MODES_MESSAGE } })
    const after = await current()
    expect(after.steps.filter((s) => s.video).map((s) => s.videoId)).toEqual(before.steps.filter((s) => s.video).map((s) => s.videoId))
    expect(after.updatedAt).toBe(before.updatedAt)
  })

  it('also counts a shared video of another organisation (US6)', async () => {
    expect((await tryRoute(flat.id, flatB.id)).status).toBe(200)
    expect((await tryRoute(v360.id, flatB.id)).status).toBe(400)
  })

  it('also counts a video that was soft deleted or restricted after it was chosen (decision 2)', async () => {
    const shared360 = await createVideoRow({ organisationId: b.id, name: '360 van B', visibility: 'public' })
    await saveRoute(agent, course.courseId, { first: shared360.id })
    await restrictVideo(shared360.id)
    await softDeleteVideo(v360.id)
    const doc = await current()
    const q = doc.steps.find((s) => s.stepType === 'question')
    const [s1, s2] = doc.steps.filter((s) => s.stepType === 'video')
    // Step 1 keeps the restricted 360° video, step 2 gets a flat one: mixed.
    const response = await agent.put(url()).send({
      draftVersionNumber: doc.draftVersionNumber,
      name: 'Cursus',
      description: 'D',
      steps: [
        { key: 'q', id: q.id, stepType: 'question', isStart: true, positionX: 0, positionY: 0, questionText: 'Wat?', feedback: null,
          answers: [
            { id: q.answers[0].id, answerText: 'A', isCorrect: true, nextStepKey: 'v1' },
            { id: q.answers[1].id, answerText: 'B', isCorrect: false, nextStepKey: 'v2' },
          ] },
        { key: 'v1', id: s1.id, stepType: 'video', isStart: false, positionX: 0, positionY: 200, videoId: shared360.id, nextStepKey: null },
        { key: 'v2', id: s2.id, stepType: 'video', isStart: false, positionX: 200, positionY: 200, videoId: flat.id, nextStepKey: null },
      ],
    })
    expect(response.status).toBe(400)
    expect(response.body.error.fields.steps).toBe(MIXED_VIDEO_MODES_MESSAGE)
  })

  it('allows any type again once the last video is gone', async () => {
    await saveRoute(agent, course.courseId, { first: v360.id })
    expect((await tryRoute(null, null)).status).toBe(200)
    expect((await current()).videoMode).toBeNull()
    expect((await tryRoute(flat.id, flat.id)).status).toBe(200)
    expect((await current()).videoMode).toBe('flat')
  })
})

describe('publishing a mixed course (FR-009)', () => {
  it('is refused by the completeness check with mixedVideoModes, also when the draft got mixed outside the API', async () => {
    await saveRoute(agent, course.courseId, { first: v360.id })
    const flatStep = (await current()).steps.filter((s) => s.stepType === 'video')[1]
    await db('CourseStep').where({ id: flatStep.id }).update({ videoId: flat.id })
    const response = await publish(agent, course.courseId)
    expect(response.status).toBe(422)
    expect(response.body.error.code).toBe('course_incomplete')
    expect(response.body.error.issues).toContainEqual({ code: 'mixedVideoModes', message: MIXED_VIDEO_MODES_MESSAGE })
    expect(await db('CourseVersion').where({ courseId: course.courseId }).whereNotNull('publishedAt').count({ n: '*' }).first()).toEqual({ n: 0 })
  })

  it('publishes a course with only flat videos', async () => {
    await saveRoute(agent, course.courseId, { first: flat.id, second: flatB.id })
    const response = await publish(agent, course.courseId)
    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ videoMode: 'flat', liveVideoMode: 'flat' })
  })
})

describe('switching type in a new version (FR-010)', () => {
  it('lets a published 360° course become flat; the old version keeps its type', async () => {
    await saveRoute(agent, course.courseId, { first: v360.id })
    expect((await publish(agent, course.courseId)).status).toBe(200)
    expect((await questGet('/courses', a.questLinkCode)).body.courses[0].videoMode).toBe('360')

    // Only flat videos in the draft: allowed, but the Quests keep 360 until it is published.
    await saveRoute(agent, course.courseId, { first: flat.id })
    expect((await questGet('/courses', a.questLinkCode)).body.courses[0].videoMode).toBe('360')

    expect((await publish(agent, course.courseId)).status).toBe(200)
    const listed = (await questGet('/courses', a.questLinkCode)).body.courses[0]
    expect(listed).toMatchObject({ versionNumber: 2, videoMode: 'flat' })

    // Version 1 still has its 360° video and nothing else.
    const [version1] = await db('CourseVersion').where({ courseId: course.courseId, versionNumber: 1 })
    const videoIds = (await db('CourseStep').where({ courseVersionId: version1.id }).whereNotNull('videoId')).map((s) => s.videoId)
    expect(new Set(videoIds)).toEqual(new Set([v360.id]))
  })
})
