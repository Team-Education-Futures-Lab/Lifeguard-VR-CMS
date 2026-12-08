import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/db/knex.js'
import { agentWithSession, createOrganisationRow, createReferenceRow, createVideoRow, resetDatabase } from '../helpers/testApp.js'
import { publishedCourse } from '../helpers/quest.js'
import { getReference, listReferences } from '../helpers/references.js'

// The logo of the owner on the card of a taken-over course (specs/015 FR-016 – FR-018, research R3).

let a
let b
let agentB
let course

beforeEach(async () => {
  await resetDatabase()
  a = await createOrganisationRow({ name: 'Zwembad A', loginCode: 'ZWEMBAD-A' })
  b = await createOrganisationRow({ name: 'Zwembad B', loginCode: 'ZWEMBAD-B' })
  agentB = (await agentWithSession({ organisationId: b.id })).agent
  const video = await createVideoRow({ organisationId: a.id, visibility: 'public' })
  course = await publishedCourse({ organisationId: a.id, name: 'Redden', visibility: 'public', versions: [{ first: video.id }] })
  await createReferenceRow({ organisationId: b.id, courseId: course.courseId, courseVersionId: course.versionIds[0] })
})

const owner = async () => (await listReferences(agentB)).references[0].owner

describe('owner.logoUrl', () => {
  it('is the logo of the owner', async () => {
    await db('OrganisationStyle').insert({ organisationId: a.id, logoImage: 'logo-a.png' })
    expect(await owner()).toEqual({ id: a.id, name: 'Zwembad A', logoUrl: '/media/logos/logo-a.png' })
    expect((await getReference(agentB, course.courseId)).body.owner.logoUrl).toBe('/media/logos/logo-a.png')
  })

  it('is null without a style, with only colours, and for a deleted owner', async () => {
    expect((await owner()).logoUrl).toBeNull()
    await db('OrganisationStyle').insert({ organisationId: a.id, primaryColour: '#112233' })
    expect((await owner()).logoUrl).toBeNull()
    await db('OrganisationStyle').where({ organisationId: a.id }).update({ logoImage: 'logo-a.png' })
    await db('Organisation').where({ id: a.id }).update({ deletedAt: new Date() })
    expect((await owner()).logoUrl).toBeNull()
  })

  it('needs no extra query', async () => {
    const count = async () => {
      let queries = 0
      const listener = () => queries++
      db.on('query', listener)
      await listReferences(agentB)
      db.removeListener('query', listener)
      return queries
    }
    const without = await count()
    await db('OrganisationStyle').insert({ organisationId: a.id, logoImage: 'logo-a.png' })
    expect(await count()).toBe(without)
  })
})
