import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/db/knex.js'
import { agentWithSession, createOrganisationRow, createReferenceRow, createVideoRow, resetDatabase } from '../helpers/testApp.js'
import { publishedCourse } from '../helpers/quest.js'

// Who took an own course over, for the card in "Mijn cursussen" (specs/016 FR-031, contracts/api.md).

let a
let agentA
let course

beforeEach(async () => {
  await resetDatabase()
  a = await createOrganisationRow({ name: 'Zwembad A', loginCode: 'ZWEMBAD-A' })
  agentA = (await agentWithSession({ organisationId: a.id })).agent
  const video = await createVideoRow({ organisationId: a.id, visibility: 'public' })
  course = await publishedCourse({ organisationId: a.id, name: 'Redden', visibility: 'public', versions: [{ first: video.id }] })
})

const own = async () => {
  const response = await agentA.get('/api/organisation/courses')
  expect(response.status).toBe(200)
  return response.body.courses.find((c) => c.id === course.courseId)
}
const takeOver = async (name, loginCode) => {
  const org = await createOrganisationRow({ name, loginCode })
  await createReferenceRow({ organisationId: org.id, courseId: course.courseId, courseVersionId: course.versionIds[0] })
  return org
}

describe('receivers in the course list', () => {
  it('is empty when nobody took the course over', async () => {
    expect(await own()).toMatchObject({ receiverCount: 0, receivers: [] })
  })

  it('lists one and two organisations, by name', async () => {
    const zeeland = await takeOver('Zwemclub Zeeland', 'ZEELAND')
    expect((await own()).receivers).toEqual([{ id: zeeland.id, name: 'Zwemclub Zeeland' }])
    const dolfijn = await takeOver('De Dolfijn', 'DOLFIJN')
    const row = await own()
    expect(row.receivers).toEqual([
      { id: dolfijn.id, name: 'De Dolfijn' },
      { id: zeeland.id, name: 'Zwemclub Zeeland' },
    ])
    expect(row.receiverCount).toBe(row.receivers.length)
  })

  it('leaves out a deleted organisation', async () => {
    const gone = await takeOver('Weg', 'WEG')
    await takeOver('Blijft', 'BLIJFT')
    await db('Organisation').where({ id: gone.id }).update({ deletedAt: new Date() })
    const row = await own()
    expect(row.receivers.map((r) => r.name)).toEqual(['Blijft'])
    expect(row.receiverCount).toBe(1)
  })
})
