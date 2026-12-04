import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/db/knex.js'
import {
  agentWithSession,
  createAdmin,
  createOrganisationRow,
  createVideoRow,
  resetDatabase,
  softDeleteVideo,
} from '../helpers/testApp.js'

// PATCH /api/admin/videos/:id (specs/014 FR-009, FR-009a, FR-012 – FR-014): the same rules and
// messages as PATCH /api/organisation/videos/:id (specs/003), plus a log entry.

let a
let b
let c
let gone
let administrator
let admin
let asA
let asB

beforeEach(async () => {
  await resetDatabase()
  a = await createOrganisationRow({ name: 'Zwembad A', loginCode: 'ZWEMBAD-A' })
  b = await createOrganisationRow({ name: 'Zwembad B', loginCode: 'ZWEMBAD-B' })
  c = await createOrganisationRow({ name: 'Zwembad C', loginCode: 'ZWEMBAD-C' })
  gone = await createOrganisationRow({ name: 'Zwembad Weg', loginCode: 'ZWEMBAD-WEG', deletedAt: new Date() })
  administrator = await createAdmin()
  admin = (await agentWithSession({ administratorId: administrator.id })).agent
  asA = (await agentWithSession({ organisationId: a.id })).agent
  asB = (await agentWithSession({ organisationId: b.id })).agent
})

const patch = (id, body) => admin.patch(`/api/admin/videos/${id}`).send(body)
const ownerPatch = (id, body) => asA.patch(`/api/organisation/videos/${id}`).send(body)
const logEntries = () => db('AdminActionLog').orderBy('id')
const accessOf = async (id) => (await db('VideoAccess').where({ videoId: id }).orderBy('organisationId')).map((r) => r.organisationId)
const sees = async (agent, id) => (await agent.get('/api/organisation/videos')).body.videos.some((v) => v.id === id)

describe('the same rules as the owner (FR-009, FR-009a, SC-004)', () => {
  it('refuses exactly what the owner is refused, with the same messages', async () => {
    const forAdmin = await createVideoRow({ organisationId: a.id })
    const forOwner = await createVideoRow({ organisationId: a.id })
    const cases = [
      {},
      { name: '  ' },
      { name: 'x'.repeat(256) },
      { description: 'a'.repeat(1001) },
      { visibility: 'onzin' },
      { visibility: 'selective' },
      { visibility: 'selective', accessOrganisationIds: [] },
      { visibility: 'selective', accessOrganisationIds: [a.id] },
      { visibility: 'selective', accessOrganisationIds: [gone.id] },
      { visibility: 'selective', accessOrganisationIds: [999999] },
    ]
    for (const body of cases) {
      const byAdmin = await patch(forAdmin.id, body)
      const byOwner = await ownerPatch(forOwner.id, body)
      expect(byOwner.status, JSON.stringify(body)).toBe(400)
      expect(byAdmin.status, JSON.stringify(body)).toBe(400)
      expect(byAdmin.body.error, JSON.stringify(body)).toEqual(byOwner.body.error)
    }
    expect(await logEntries()).toEqual([])
  })

  it('changes name and description like the owner; other organisations see it', async () => {
    const video = await createVideoRow({ organisationId: a.id, name: 'Oud', visibility: 'public' })
    const response = await patch(video.id, { name: '  Nieuw  ', description: 'Regel 1\r\nRegel 2' })
    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ id: video.id, name: 'Nieuw', description: 'Regel 1\nRegel 2', owner: { id: a.id }, courses: [] })
    expect((await asB.get(`/api/organisation/videos/${video.id}`)).body.name).toBe('Nieuw')
    expect((await patch(video.id, { description: '   ' })).body.description).toBeNull()
  })

  it('restricts availability: an organisation loses access at once', async () => {
    const video = await createVideoRow({ organisationId: a.id, visibility: 'public' })
    expect(await sees(asB, video.id)).toBe(true)
    const response = await patch(video.id, { visibility: 'selective', accessOrganisationIds: [c.id] })
    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ visibility: 'selective', accessOrganisations: [{ id: c.id, name: 'Zwembad C' }] })
    expect(await sees(asB, video.id)).toBe(false)
    expect((await asB.get(`/api/organisation/videos/${video.id}/thumbnail`)).status).toBe(404)
    expect(await sees(asA, video.id)).toBe(true)
  })

  it('leaving selective empties the chosen organisations', async () => {
    const video = await createVideoRow({ organisationId: a.id, visibility: 'selective', accessOrganisationIds: [b.id, c.id] })
    expect((await patch(video.id, { visibility: 'public' })).body.accessOrganisations).toEqual([])
    expect(await accessOf(video.id)).toEqual([])
  })

  it('works for a video of a deleted organisation', async () => {
    const video = await createVideoRow({ organisationId: gone.id, name: 'Van weg' })
    const response = await patch(video.id, { name: 'Nieuwe naam', visibility: 'selective', accessOrganisationIds: [a.id] })
    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ name: 'Nieuwe naam', owner: { id: gone.id, deleted: true } })
  })
})

describe('what the administrator cannot do (FR-012, FR-014)', () => {
  it('answers 404 for a deleted or unknown video', async () => {
    const video = await createVideoRow({ organisationId: a.id })
    await softDeleteVideo(video.id)
    const response = await patch(video.id, { name: 'X' })
    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('not_found')
    expect((await patch(999999, { name: 'X' })).status).toBe(404)
  })

  it('never changes owner, type or deletion from the request', async () => {
    const video = await createVideoRow({ organisationId: a.id })
    await patch(video.id, { name: 'Nieuw', ownerOrganisationId: b.id, videoMode: 'flat', deletedAt: '2026-01-01' })
    expect(await db('Video').where({ id: video.id }).first()).toMatchObject({ name: 'Nieuw', ownerOrganisationId: a.id, videoMode: '360', deletedAt: null })
  })
})

describe('log entries (FR-013)', () => {
  it('writes one videoUpdate entry with the owner and only the fields that changed', async () => {
    const video = await createVideoRow({ organisationId: a.id, name: 'Oud', description: 'Zelfde', visibility: 'public' })
    await patch(video.id, { name: 'Nieuw', description: 'Zelfde', visibility: 'selective', accessOrganisationIds: [c.id, b.id] })
    const [entry] = await logEntries()
    expect(entry).toMatchObject({ administratorId: administrator.id, organisationId: a.id, action: 'videoUpdate' })
    const details = typeof entry.details === 'string' ? JSON.parse(entry.details) : entry.details
    expect(details).toEqual({
      videoId: video.id,
      videoName: 'Nieuw',
      changes: {
        name: { old: 'Oud', new: 'Nieuw' },
        visibility: { old: 'public', new: 'selective' },
        accessOrganisations: { old: [], new: ['Zwembad B', 'Zwembad C'] },
      },
    })
  })

  it('writes nothing when nothing really changes', async () => {
    const video = await createVideoRow({ organisationId: a.id, name: 'Zelfde', visibility: 'private' })
    expect((await patch(video.id, { name: ' Zelfde ', visibility: 'private' })).status).toBe(200)
    expect(await logEntries()).toEqual([])
  })
})
