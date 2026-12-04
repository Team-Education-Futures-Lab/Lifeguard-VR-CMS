import { beforeEach, describe, expect, it } from 'vitest'
import { agentWithSession, createAdmin, createOrganisationRow, createVideoRow, newAgent, resetDatabase } from '../helpers/testApp.js'

// Only the administrator reaches /api/admin/videos (specs/014 FR-018, SC-006); the routes of
// organisations keep their own isolation (FR-019).

let a
let deletedOrg
let video
let admin
let organisation

beforeEach(async () => {
  await resetDatabase()
  a = await createOrganisationRow({ name: 'Zwembad A', loginCode: 'ZWEMBAD-A' })
  deletedOrg = await createOrganisationRow({ name: 'Zwembad Weg', loginCode: 'ZWEMBAD-WEG', deletedAt: new Date() })
  video = await createVideoRow({ organisationId: a.id, name: 'Van A' })
  await createVideoRow({ organisationId: deletedOrg.id, name: 'Van verwijderde organisatie', visibility: 'public' })
  const administrator = await createAdmin()
  admin = (await agentWithSession({ administratorId: administrator.id })).agent
  organisation = (await agentWithSession({ organisationId: a.id })).agent
})

const requests = () => [
  (agent) => agent.get('/api/admin/videos'),
  (agent) => agent.get(`/api/admin/videos/${video.id}`),
  (agent) => agent.patch(`/api/admin/videos/${video.id}`).send({ name: 'Gekaapt' }),
  (agent) => agent.delete(`/api/admin/videos/${video.id}`),
  (agent) => agent.get(`/api/admin/videos/${video.id}/thumbnail`),
]

describe('access to the admin video routes (FR-018)', () => {
  it('refuses requests without a session with 401', async () => {
    for (const send of requests()) {
      const response = await send(newAgent())
      expect(response.status).toBe(401)
      expect(response.body.error.code).toBe('not_authenticated')
    }
  })

  it('refuses an organisation with 403 and changes nothing', async () => {
    for (const send of requests()) {
      const response = await send(organisation)
      expect(response.status).toBe(403)
      expect(response.body.error.code).toBe('forbidden')
    }
    const own = await organisation.get(`/api/organisation/videos/${video.id}`)
    expect(own.body.name).toBe('Van A')
  })

  it('lets the administrator through', async () => {
    for (const send of requests().slice(0, 3)) {
      const response = await send(admin)
      expect([401, 403]).not.toContain(response.status)
    }
  })

  it('answers 404 for an id that is not a positive whole number', async () => {
    for (const raw of ['abc', '0', '-1', '1.5']) {
      expect((await admin.get(`/api/admin/videos/${raw}`)).status).toBe(404)
      expect((await admin.get(`/api/admin/videos/${raw}/thumbnail`)).status).toBe(404)
    }
  })
})

describe('organisation routes stay unchanged (FR-019)', () => {
  it('still shows an organisation only its own videos and nothing of deleted organisations', async () => {
    const response = await organisation.get('/api/organisation/videos')
    expect(response.status).toBe(200)
    expect(response.body.videos.map((v) => v.name)).toEqual(['Van A'])
  })
})
