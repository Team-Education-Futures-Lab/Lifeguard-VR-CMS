import { beforeEach, describe, expect, it } from 'vitest'
import {
  agentWithSession,
  createAdmin,
  createCourseRow,
  createOrganisationRow,
  createStepRow,
  createVideoRow,
  newAgent,
  resetDatabase,
  softDeleteVideo,
} from '../helpers/testApp.js'

// GET /api/admin/videos/:id/file: the video for the player in the administrator's overview
// (specs/019 FR-022, FR-023). Same rule as GET /api/admin/videos/:id/thumbnail.

let a
let admin
let organisation

beforeEach(async () => {
  await resetDatabase()
  a = await createOrganisationRow({ name: 'Zwembad A', loginCode: 'ZWEMBAD-A' })
  const administrator = await createAdmin()
  admin = (await agentWithSession({ administratorId: administrator.id })).agent
  organisation = (await agentWithSession({ organisationId: a.id })).agent
})

const fileUrl = (id) => `/api/admin/videos/${id}/file`

async function expectNotFoundLikeMissing(url) {
  const response = await admin.get(url)
  const missing = await admin.get(fileUrl(999999))
  expect(response.status).toBe(404)
  expect(response.body).toEqual(missing.body)
  expect(response.body.error.code).toBe('not_found')
}

describe('GET /api/admin/videos/:id/file', () => {
  it('sends a video of an organisation as video/mp4', async () => {
    const video = await createVideoRow({ organisationId: a.id })
    const response = await admin.get(fileUrl(video.id)).buffer(true)
    expect(response.status).toBe(200)
    expect(response.headers['content-type']).toBe('video/mp4')
    expect(response.headers['cache-control']).toBe('private, max-age=0, must-revalidate')
    expect(Buffer.from(response.body).toString()).toBe('video')
  })

  it('sends a soft deleted video while a course step still uses it', async () => {
    const video = await createVideoRow({ organisationId: a.id })
    const course = await createCourseRow({ organisationId: a.id })
    await createStepRow({ versionId: course.versionId, videoId: video.id })
    await softDeleteVideo(video.id)
    expect((await admin.get(fileUrl(video.id))).status).toBe(200)
  })

  it('gives 404 for a soft deleted video that no course step uses', async () => {
    const video = await createVideoRow({ organisationId: a.id })
    await softDeleteVideo(video.id)
    await expectNotFoundLikeMissing(fileUrl(video.id))
  })

  it('sends a video of a deleted organisation', async () => {
    const gone = await createOrganisationRow({ name: 'Weg', loginCode: 'WEG', deletedAt: new Date() })
    const video = await createVideoRow({ organisationId: gone.id })
    expect((await admin.get(fileUrl(video.id))).status).toBe(200)
  })

  it('gives 404 for an unknown or invalid id', async () => {
    for (const id of [999999, 'abc', '0']) {
      expect((await admin.get(fileUrl(id))).status, `id ${id}`).toBe(404)
    }
  })

  it('refuses an organisation like the thumbnail route does', async () => {
    const video = await createVideoRow({ organisationId: a.id })
    const thumbnail = await organisation.get(`/api/admin/videos/${video.id}/thumbnail`)
    const file = await organisation.get(fileUrl(video.id))
    expect(file.status).toBe(403)
    expect(file.status).toBe(thumbnail.status)
    expect(file.body).toEqual(thumbnail.body)
  })

  it('refuses requests without a session with 401', async () => {
    const video = await createVideoRow({ organisationId: a.id })
    expect((await newAgent().get(fileUrl(video.id))).status).toBe(401)
  })
})
