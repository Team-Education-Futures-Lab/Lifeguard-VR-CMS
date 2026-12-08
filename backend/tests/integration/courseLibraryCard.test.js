import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/db/knex.js'
import { agentWithSession, createOrganisationRow, createVideoRow, resetDatabase } from '../helpers/testApp.js'
import { publishedCourse } from '../helpers/quest.js'
import { library } from '../helpers/sharing.js'

// The card of a shared course in "Ontdekken": logo of the owner and the counts of the live version
// (specs/016 contracts/api.md, research R4).

let a
let b
let agentB
let video

beforeEach(async () => {
  await resetDatabase()
  a = await createOrganisationRow({ name: 'Zwembad A', loginCode: 'ZWEMBAD-A' })
  b = await createOrganisationRow({ name: 'Zwembad B', loginCode: 'ZWEMBAD-B' })
  agentB = (await agentWithSession({ organisationId: b.id })).agent
  video = await createVideoRow({ organisationId: a.id, visibility: 'public' })
})

const share = (name = 'Redden', versions = [{ first: video.id }]) =>
  publishedCourse({ organisationId: a.id, name, visibility: 'public', versions })

describe('owner.logoUrl', () => {
  it('is the logo of the owner, in the list and in the window', async () => {
    const course = await share()
    await db('OrganisationStyle').insert({ organisationId: a.id, logoImage: 'logo-a.png' })
    const [row] = await library(agentB)
    expect(row.owner).toEqual({ id: a.id, name: 'Zwembad A', isOwn: false, logoUrl: '/media/logos/logo-a.png' })
    expect((await agentB.get(`/api/organisation/course-library/${course.courseId}`)).body.owner.logoUrl).toBe('/media/logos/logo-a.png')
  })

  it('is null without a logo, with only colours, and after the logo was removed', async () => {
    await share()
    expect((await library(agentB))[0].owner.logoUrl).toBeNull()
    await db('OrganisationStyle').insert({ organisationId: a.id, primaryColour: '#112233' })
    expect((await library(agentB))[0].owner.logoUrl).toBeNull()
    await db('OrganisationStyle').where({ organisationId: a.id }).update({ logoImage: 'logo-a.png' })
    expect((await library(agentB))[0].owner.logoUrl).toBe('/media/logos/logo-a.png')
    await db('OrganisationStyle').where({ organisationId: a.id }).update({ logoImage: null })
    expect((await library(agentB))[0].owner.logoUrl).toBeNull()
  })
})

describe('videoStepCount and questionStepCount', () => {
  it('count the steps of the live version, not of the draft', async () => {
    const course = await share()
    // The draft gets an extra question; the live version stays two videos and one question.
    await db('CourseStep').insert({ courseVersionId: course.draftVersionId, stepType: 'question', isStart: false, questionText: 'Nieuw?', positionX: 0, positionY: 0 })
    const [row] = await library(agentB)
    expect(row).toMatchObject({ videoStepCount: 2, questionStepCount: 1, stepCount: 3 })
  })
})

describe('number of queries', () => {
  it('is the same for 1 and 20 courses', async () => {
    const count = async () => {
      let queries = 0
      const listener = () => queries++
      db.on('query', listener)
      await library(agentB)
      db.removeListener('query', listener)
      return queries
    }
    await db('OrganisationStyle').insert({ organisationId: a.id, logoImage: 'logo-a.png' })
    await share('Een')
    const one = await count()
    for (let i = 0; i < 19; i++) await share(`Cursus ${i}`)
    expect((await library(agentB)).length).toBe(20)
    expect(await count()).toBe(one)
  })
})
