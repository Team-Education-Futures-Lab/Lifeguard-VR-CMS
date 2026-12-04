import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { config } from '../../src/config/env.js'
import * as videoStorage from '../../src/lib/videoStorage.js'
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

// The storage block of GET /api/admin/videos (specs/014 FR-015 – FR-017, research R6).

let admin
let a

beforeEach(async () => {
  await resetDatabase()
  a = await createOrganisationRow({ name: 'Zwembad A', loginCode: 'ZWEMBAD-A' })
  admin = (await agentWithSession({ administratorId: (await createAdmin()).id })).agent
})

afterEach(() => vi.restoreAllMocks())

const FULL = config.VIDEO_MIN_FREE_SPACE_BYTES
const LOW = config.VIDEO_MIN_FREE_SPACE_BYTES + config.VIDEO_MAX_SIZE_BYTES
const TOTAL = 500 * 1024 ** 3

const withFree = (freeBytes) =>
  vi.spyOn(videoStorage, 'diskUsage').mockResolvedValue({ totalBytes: TOTAL, usedBytes: TOTAL - freeBytes, freeBytes })
const storage = async () => (await admin.get('/api/admin/videos')).body.storage

describe('storage', () => {
  it('gives the volume, the limits from the configuration and "ok" with enough room', async () => {
    withFree(LOW)
    expect(await storage()).toMatchObject({
      totalBytes: TOTAL,
      usedBytes: TOTAL - LOW,
      freeBytes: LOW,
      lowThresholdBytes: LOW,
      fullThresholdBytes: FULL,
      status: 'ok',
    })
  })

  it('is "low" under the upload limit plus one maximum video, and "full" under the limit', async () => {
    withFree(LOW - 1)
    expect((await storage()).status).toBe('low')
    withFree(FULL)
    expect((await storage()).status).toBe('low')
    withFree(FULL - 1)
    expect((await storage()).status).toBe('full')
  })

  it('adds up the active videos and the deleted ones still on the server', async () => {
    withFree(LOW)
    await createVideoRow({ organisationId: a.id, fileSizeBytes: 1000 })
    await createVideoRow({ organisationId: a.id, fileSizeBytes: 2000 })
    const held = await createVideoRow({ organisationId: a.id, fileSizeBytes: 500 })
    const { versionId } = await createCourseRow({ organisationId: a.id })
    await createStepRow({ versionId, videoId: held.id })
    await softDeleteVideo(held.id)
    const cleaned = await createVideoRow({ organisationId: a.id, fileSizeBytes: 9999 })
    await softDeleteVideo(cleaned.id)
    expect(await storage()).toMatchObject({ activeVideosBytes: 3000, deletedHeldVideosBytes: 500 })
  })

  it('is null when the volume cannot be read, and the list still works', async () => {
    vi.spyOn(videoStorage, 'diskUsage').mockRejectedValue(new Error('statfs failed'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await createVideoRow({ organisationId: a.id })
    const response = await admin.get('/api/admin/videos')
    expect(response.status).toBe(200)
    expect(response.body.storage).toBeNull()
    expect(response.body.videos).toHaveLength(1)
    expect(response.body.deletedHeldVideos).toEqual([])
  })
})
