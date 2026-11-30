import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/db/knex.js'
import { agentWithSession, createOrganisationRow, createVideoRow, resetDatabase } from '../helpers/testApp.js'

// The type of a video in the API (specs/012 FR-004, FR-005, contracts/api.md).

let a
let b
let as

beforeEach(async () => {
  await resetDatabase()
  a = await createOrganisationRow({ name: 'Zwembad A', loginCode: 'ZWEMBAD-A' })
  b = await createOrganisationRow({ name: 'Zwembad B', loginCode: 'ZWEMBAD-B' })
  as = {
    a: (await agentWithSession({ organisationId: a.id })).agent,
    b: (await agentWithSession({ organisationId: b.id })).agent,
  }
})

describe('videoMode of a video', () => {
  it('is 360 for a video inserted without a type, as the migration does for existing videos (FR-005)', async () => {
    const [id] = await db('Video').insert({
      ownerOrganisationId: a.id,
      name: 'Bestaand',
      storageKey: 'videos/x/old.mp4',
      thumbnailStorageKey: null,
      fileSizeBytes: 1,
      durationSeconds: 1,
      visibility: 'private',
      uploadedAt: new Date(),
    })
    expect((await db('Video').where({ id }).first()).videoMode).toBe('360')
  })

  it('is in the list and in the details, also for a shared video of another organisation', async () => {
    const own = await createVideoRow({ organisationId: a.id, name: 'Eigen', videoMode: 'flat' })
    const shared = await createVideoRow({ organisationId: b.id, name: 'Gedeeld', visibility: 'public' })
    const list = (await as.a.get('/api/organisation/videos')).body.videos
    expect(list.find((v) => v.id === own.id).videoMode).toBe('flat')
    expect(list.find((v) => v.id === shared.id).videoMode).toBe('360')
    expect((await as.a.get(`/api/organisation/videos/${own.id}`)).body.videoMode).toBe('flat')
  })

  it('cannot be changed by editing the video (FR-004)', async () => {
    const video = await createVideoRow({ organisationId: a.id, videoMode: 'flat' })
    const response = await as.a.patch(`/api/organisation/videos/${video.id}`).send({ name: 'Nieuw', videoMode: '360' })
    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ name: 'Nieuw', videoMode: 'flat' })
    expect((await db('Video').where({ id: video.id }).first()).videoMode).toBe('flat')
  })
})
