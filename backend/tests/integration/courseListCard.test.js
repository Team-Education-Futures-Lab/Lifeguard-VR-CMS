import { beforeEach, describe, expect, it } from 'vitest'
import { agentWithSession, createCourseRow, createOrganisationRow, createReferenceRow, createVideoRow, resetDatabase } from '../helpers/testApp.js'
import { publishedCourse } from '../helpers/quest.js'
import { listReferences, publishNextVersion } from '../helpers/references.js'

// What the course card needs from the lists (specs/015 contracts/api.md, research R4): the
// description of an own course, and the step counts of the chosen version of a taken-over course.

let a
let b
let agentB
let video

beforeEach(async () => {
  await resetDatabase()
  a = await createOrganisationRow({ name: 'Zwembad A', loginCode: 'ZWEMBAD-A' })
  b = await createOrganisationRow({ name: 'Zwembad B', loginCode: 'ZWEMBAD-B' })
  agentB = (await agentWithSession({ organisationId: b.id })).agent
  video = await createVideoRow({ organisationId: a.id, visibility: 'public' })
})

describe('GET /courses (specs/015)', () => {
  it('gives the description of the draft', async () => {
    await createCourseRow({ organisationId: b.id, name: 'Eigen', description: 'Waar de cursus over gaat.' })
    const response = await agentB.get('/api/organisation/courses')
    expect(response.status).toBe(200)
    expect(response.body.courses[0]).toMatchObject({ name: 'Eigen', description: 'Waar de cursus over gaat.' })
  })
})

describe('GET /course-references (specs/015)', () => {
  it('gives the video and question steps of the chosen version', async () => {
    const course = await publishedCourse({ organisationId: a.id, name: 'Redden', visibility: 'public', versions: [{ first: video.id }] })
    await createReferenceRow({ organisationId: b.id, courseId: course.courseId, courseVersionId: course.versionIds[0] })
    // A newer version does not change the counts of the chosen one.
    await publishNextVersion(course.courseId, { first: video.id, name: 'Redden 2' })

    const { references } = await listReferences(agentB)
    expect(references[0].version).toMatchObject({ versionNumber: 1, stepCount: 3, videoCount: 1, videoStepCount: 2, questionStepCount: 1 })
  })
})
