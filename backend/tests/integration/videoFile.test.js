import { rm } from 'node:fs/promises'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { sendStoredFile } from '../../src/lib/sendStoredFile.js'
import * as videoStorage from '../../src/lib/videoStorage.js'
import {
  agentWithSession,
  createAdmin,
  createOrganisationRow,
  createVideoRow,
  newAgent,
  resetDatabase,
  restrictVideo,
  softDeleteVideo,
} from '../helpers/testApp.js'

// GET /api/organisation/videos/:id/file: the video file for the player in the library and the
// video picker (specs/019 FR-020, FR-023, research R1). Same access rule as the thumbnail route;
// no access gives exactly the 404 of a video that does not exist.

let a
let b
let asA

beforeEach(async () => {
  await resetDatabase()
  a = await createOrganisationRow({ name: 'Zwembad A', loginCode: 'ZWEMBAD-A' })
  b = await createOrganisationRow({ name: 'Zwembad B', loginCode: 'ZWEMBAD-B' })
  asA = (await agentWithSession({ organisationId: a.id })).agent
})

const fileUrl = (id) => `/api/organisation/videos/${id}/file`
const MISSING = 999999

async function expectNotFoundLikeMissing(agent, url) {
  const response = await agent.get(url)
  const missing = await agent.get(fileUrl(MISSING))
  expect(response.status).toBe(404)
  expect(missing.status).toBe(404)
  expect(response.body).toEqual(missing.body)
  expect(response.body.error.code).toBe('not_found')
}

describe('GET /api/organisation/videos/:id/file', () => {
  it('sends an own video as video/mp4 with the private cache header', async () => {
    const video = await createVideoRow({ organisationId: a.id })
    const response = await asA.get(fileUrl(video.id)).buffer(true)
    expect(response.status).toBe(200)
    expect(response.headers['content-type']).toBe('video/mp4')
    expect(response.headers['cache-control']).toBe('private, max-age=0, must-revalidate')
    expect(Buffer.from(response.body).toString()).toBe('video')
  })

  it('answers a Range request with 206 and Content-Range (development branch)', async () => {
    const video = await createVideoRow({ organisationId: a.id })
    const response = await asA.get(fileUrl(video.id)).set('Range', 'bytes=0-1').buffer(true)
    expect(response.status).toBe(206)
    expect(response.headers['content-range']).toBe('bytes 0-1/5')
    expect(Buffer.from(response.body).toString()).toBe('vi')
  })

  it('sends a public video of another organisation', async () => {
    const video = await createVideoRow({ organisationId: b.id, visibility: 'public' })
    expect((await asA.get(fileUrl(video.id))).status).toBe(200)
  })

  it('sends a video shared selectively with the organisation, until the owner restricts it', async () => {
    const video = await createVideoRow({ organisationId: b.id, visibility: 'selective', accessOrganisationIds: [a.id] })
    expect((await asA.get(fileUrl(video.id))).status).toBe(200)
    await restrictVideo(video.id)
    await expectNotFoundLikeMissing(asA, fileUrl(video.id))
  })

  it('gives the 404 of a missing video for a video that is not shared', async () => {
    const video = await createVideoRow({ organisationId: b.id })
    await expectNotFoundLikeMissing(asA, fileUrl(video.id))
  })

  it('gives 404 for a soft deleted video, also to its owner', async () => {
    const video = await createVideoRow({ organisationId: a.id })
    await softDeleteVideo(video.id)
    await expectNotFoundLikeMissing(asA, fileUrl(video.id))
  })

  it('gives 404 for a public video of a deleted organisation', async () => {
    const gone = await createOrganisationRow({ name: 'Weg', loginCode: 'WEG', deletedAt: new Date() })
    const video = await createVideoRow({ organisationId: gone.id, visibility: 'public' })
    await expectNotFoundLikeMissing(asA, fileUrl(video.id))
  })

  it('gives 404 for an unknown or invalid id', async () => {
    for (const id of [MISSING, 'abc', '0']) {
      const response = await asA.get(fileUrl(id))
      expect(response.status, `id ${id}`).toBe(404)
      expect(response.body.error.code).toBe('not_found')
    }
  })

  it('gives 404 when the file is no longer on disk', async () => {
    const video = await createVideoRow({ organisationId: a.id })
    await rm(videoStorage.getPath(video.storageKey))
    await expectNotFoundLikeMissing(asA, fileUrl(video.id))
  })

  it('refuses requests without a session with 401', async () => {
    const video = await createVideoRow({ organisationId: a.id })
    const response = await newAgent().get(fileUrl(video.id))
    expect(response.status).toBe(401)
  })

  it('refuses the administrator like the thumbnail route does', async () => {
    const video = await createVideoRow({ organisationId: a.id })
    const administrator = await createAdmin()
    const admin = (await agentWithSession({ administratorId: administrator.id })).agent
    const thumbnail = await admin.get(`/api/organisation/videos/${video.id}/thumbnail`)
    const file = await admin.get(fileUrl(video.id))
    expect([401, 403]).toContain(file.status)
    expect(file.status).toBe(thumbnail.status)
    expect(file.body).toEqual(thumbnail.body)
  })

  it('never puts storageKey in a video of the library', async () => {
    await createVideoRow({ organisationId: a.id })
    const list = await asA.get('/api/organisation/videos')
    expect(JSON.stringify(list.body)).not.toMatch(/storageKey/i)
  })
})

describe('sendStoredFile behind nginx', () => {
  it('only sets X-Accel-Redirect to the internal location of the video and sends no body', async () => {
    const { storageKey } = videoStorage.newVideoKeys(a.id)
    const headers = {}
    const res = {
      set: vi.fn((name, value) => {
        headers[name] = value
      }),
      status: vi.fn(function status() {
        return this
      }),
      end: vi.fn(),
      sendFile: vi.fn(),
    }
    await sendStoredFile(res, storageKey, {
      contentType: 'video/mp4',
      cacheControl: 'private, max-age=0, must-revalidate',
      useAccelRedirect: true,
    })
    expect(headers['X-Accel-Redirect']).toBe(videoStorage.getInternalUrl(storageKey))
    expect(headers['Content-Type']).toBe('video/mp4')
    expect(res.end).toHaveBeenCalledWith()
    expect(res.sendFile).not.toHaveBeenCalled()
  })
})
