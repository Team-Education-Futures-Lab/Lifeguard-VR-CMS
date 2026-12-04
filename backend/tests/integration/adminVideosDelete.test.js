import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/db/knex.js'
import { runVideoFileCleanup } from '../../src/jobs/videoFileCleanup.js'
import {
  agentWithSession,
  createAdmin,
  createCourseRow,
  createOrganisationRow,
  createStepRow,
  createVideoRow,
  resetDatabase,
} from '../helpers/testApp.js'

// DELETE /api/admin/videos/:id (specs/014 FR-010 – FR-013): the same soft delete as the owner's
// (specs/002 FR-020), plus a log entry with the owner.

let a
let b
let administrator
let admin
let asA
let asB

beforeEach(async () => {
  await resetDatabase()
  a = await createOrganisationRow({ name: 'Zwembad A', loginCode: 'ZWEMBAD-A' })
  b = await createOrganisationRow({ name: 'Zwembad B', loginCode: 'ZWEMBAD-B' })
  administrator = await createAdmin()
  admin = (await agentWithSession({ administratorId: administrator.id })).agent
  asA = (await agentWithSession({ organisationId: a.id })).agent
  asB = (await agentWithSession({ organisationId: b.id })).agent
})

const remove = (id) => admin.delete(`/api/admin/videos/${id}`)
const logEntries = () => db('AdminActionLog').orderBy('id')
const parse = (details) => (typeof details === 'string' ? JSON.parse(details) : details)

describe('deleting a video', () => {
  it('soft deletes it: gone for the owner and every other organisation, row kept', async () => {
    const video = await createVideoRow({ organisationId: a.id, visibility: 'public' })
    expect((await remove(video.id)).status).toBe(204)
    expect((await asA.get('/api/organisation/videos')).body.videos).toEqual([])
    expect((await asB.get('/api/organisation/videos')).body.videos).toEqual([])
    expect((await db('Video').where({ id: video.id }).first()).deletedAt).not.toBeNull()
    const list = (await admin.get('/api/admin/videos')).body
    expect(list.videos).toEqual([])
    expect(list.deletedHeldVideos).toEqual([])
  })

  it('a video in a course stays on the server and shows under "Verwijderd, nog op de server"', async () => {
    const video = await createVideoRow({ organisationId: a.id })
    const { versionId } = await createCourseRow({ organisationId: a.id, name: 'Cursus' })
    await createStepRow({ versionId, videoId: video.id })
    expect((await remove(video.id)).status).toBe(204)
    const list = (await admin.get('/api/admin/videos')).body
    expect(list.deletedHeldVideos.map((v) => v.id)).toEqual([video.id])
    expect(await runVideoFileCleanup()).toBe(0)
  })

  it('an unused deleted video is cleaned up like an owner-deleted one', async () => {
    const video = await createVideoRow({ organisationId: a.id })
    await remove(video.id)
    expect(await runVideoFileCleanup()).toBe(2)
  })

  it('writes one videoDelete entry with the owner, and none for a second delete', async () => {
    const video = await createVideoRow({ organisationId: a.id, name: 'Weg ermee' })
    const { versionId } = await createCourseRow({ organisationId: a.id, name: 'Cursus' })
    await createStepRow({ versionId, videoId: video.id })
    await remove(video.id)
    const entries = await logEntries()
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({ administratorId: administrator.id, organisationId: a.id, action: 'videoDelete' })
    expect(parse(entries[0].details)).toEqual({ videoId: video.id, videoName: 'Weg ermee', courseCount: 1 })

    const again = await remove(video.id)
    expect(again.status).toBe(404)
    expect(again.body.error.code).toBe('not_found')
    expect(await logEntries()).toHaveLength(1)
  })

  it('answers 404 for an unknown video', async () => {
    expect((await remove(999999)).status).toBe(404)
  })
})
