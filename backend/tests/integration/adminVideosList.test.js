import { beforeEach, describe, expect, it } from 'vitest'
import {
  agentWithSession,
  createAdmin,
  createCourseRow,
  createOrganisationRow,
  createStepRow,
  createVideoRow,
  resetDatabase,
  softDeleteVideo,
} from '../helpers/testApp.js'
import { db } from '../../src/db/knex.js'

// GET /api/admin/videos and GET /api/admin/videos/:id (specs/014 FR-002, FR-003, FR-020, FR-021).

let a
let b
let gone
let admin

beforeEach(async () => {
  await resetDatabase()
  a = await createOrganisationRow({ name: 'Zwembad A', loginCode: 'ZWEMBAD-A' })
  b = await createOrganisationRow({ name: 'Zwembad B', loginCode: 'ZWEMBAD-B' })
  gone = await createOrganisationRow({ name: 'Zwembad Weg', loginCode: 'ZWEMBAD-WEG', deletedAt: new Date() })
  const administrator = await createAdmin()
  admin = (await agentWithSession({ administratorId: administrator.id })).agent
})

const list = async () => (await admin.get('/api/admin/videos')).body

describe('active videos (FR-002, FR-003)', () => {
  it('lists every active video of every organisation, also of a deleted organisation, newest first', async () => {
    const old = await createVideoRow({ organisationId: a.id, name: 'Oud', uploadedAt: new Date('2026-10-01T10:00:00Z') })
    const mid = await createVideoRow({ organisationId: b.id, name: 'Midden', uploadedAt: new Date('2026-11-01T10:00:00Z'), videoMode: 'flat' })
    const fromGone = await createVideoRow({ organisationId: gone.id, name: 'Van weg', uploadedAt: new Date('2026-12-01T10:00:00Z') })
    const deleted = await createVideoRow({ organisationId: a.id, name: 'Verwijderd' })
    await softDeleteVideo(deleted.id)

    const body = await list()
    expect(body.videos.map((v) => v.id)).toEqual([fromGone.id, mid.id, old.id])
    expect(body.videos[0]).toMatchObject({ owner: { id: gone.id, name: 'Zwembad Weg', deleted: true }, deletedAt: null })
    expect(body.videos[1]).toMatchObject({
      name: 'Midden',
      videoMode: 'flat',
      durationSeconds: 95,
      fileSizeBytes: 3221225472,
      uploadedAt: '2026-11-01T10:00:00.000Z',
      thumbnailUrl: `/api/admin/videos/${mid.id}/thumbnail`,
      fileUrl: `/api/admin/videos/${mid.id}/file`,
      owner: { id: b.id, name: 'Zwembad B', deleted: false },
      visibility: 'private',
      accessOrganisations: [],
      courseCount: 0,
    })
  })

  it('shows availability and only active chosen organisations for every video', async () => {
    const video = await createVideoRow({ organisationId: a.id, visibility: 'selective', accessOrganisationIds: [b.id, gone.id] })
    const [row] = (await list()).videos
    expect(row).toMatchObject({ id: video.id, visibility: 'selective', accessOrganisations: [{ id: b.id, name: 'Zwembad B' }] })
  })

  it('shows the details of a video of a deleted organisation', async () => {
    const video = await createVideoRow({ organisationId: gone.id, description: 'Regel 1\nRegel 2' })
    const response = await admin.get(`/api/admin/videos/${video.id}`)
    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ id: video.id, description: 'Regel 1\nRegel 2', owner: { deleted: true }, courses: [] })
    expect((await admin.get(`/api/admin/videos/${video.id}/thumbnail`)).status).toBe(200)
  })
})

describe('deleted videos that are still on the server (FR-020, FR-021)', () => {
  it('lists deleted videos a course step still points to, last deleted first; not the others', async () => {
    const { courseId, versionId } = await createCourseRow({ organisationId: a.id, name: 'Cursus A' })
    const held1 = await createVideoRow({ organisationId: a.id, name: 'Vastgehouden 1' })
    const held2 = await createVideoRow({ organisationId: b.id, name: 'Vastgehouden 2' })
    const free = await createVideoRow({ organisationId: a.id, name: 'Los' })
    await createStepRow({ versionId, videoId: held1.id })
    await createStepRow({ versionId, videoId: held2.id })
    await db('Video').where({ id: held1.id }).update({ deletedAt: new Date('2026-12-01T10:00:00Z') })
    await db('Video').where({ id: held2.id }).update({ deletedAt: new Date('2026-12-02T10:00:00Z') })
    await softDeleteVideo(free.id)
    // A deleted course still holds its videos (specs/002 FR-020a).
    await db('Course').where({ id: courseId }).update({ deletedAt: new Date() })

    const body = await list()
    expect(body.videos).toEqual([])
    expect(body.deletedHeldVideos.map((v) => v.id)).toEqual([held2.id, held1.id])
    expect(body.deletedHeldVideos[1]).toMatchObject({ deletedAt: '2026-12-01T10:00:00.000Z', courseCount: 1 })

    expect((await admin.get(`/api/admin/videos/${held1.id}`)).status).toBe(200)
    expect((await admin.get(`/api/admin/videos/${free.id}`)).status).toBe(404)
    expect((await admin.get(`/api/admin/videos/${free.id}/thumbnail`)).status).toBe(404)
    expect((await admin.get('/api/admin/videos/999999')).status).toBe(404)
  })
})
