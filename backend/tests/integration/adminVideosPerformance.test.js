import { performance } from 'node:perf_hooks'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/db/knex.js'
import { agentWithSession, createAdmin, createOrganisationRow, resetDatabase } from '../helpers/testApp.js'

// Speed of the administrator's video overview (specs/014 SC-003, research R4). Data is inserted
// in bulk, without files: the list never touches the disk.

let organisations
let admin
let keyCounter = 0

beforeEach(async () => {
  await resetDatabase()
  organisations = []
  for (let i = 0; i < 5; i++) {
    organisations.push(await createOrganisationRow({ name: `Zwembad ${i}`, loginCode: `ZWEMBAD-${i}` }))
  }
  const administrator = await createAdmin()
  admin = (await agentWithSession({ administratorId: administrator.id })).agent
})

/** `videos` videos spread over the organisations and `courses` courses with a draft and a published version of 5 video steps each. */
async function bulk({ videos, courses }) {
  const now = new Date('2026-11-20T10:00:00.000Z')
  const rows = Array.from({ length: videos }, (_, i) => ({
    ownerOrganisationId: organisations[i % organisations.length].id,
    name: `Video ${i}`,
    storageKey: `videos/0/00000000-0000-0000-0000-${String(keyCounter++).padStart(12, '0')}.mp4`,
    thumbnailStorageKey: null,
    fileSizeBytes: 1000000,
    durationSeconds: 60,
    visibility: 'public',
    videoMode: '360',
    uploadedAt: now,
  }))
  await db.batchInsert('Video', rows, 500)
  const videoIds = (await db('Video').select('id')).map((row) => row.id)

  const courseIds = []
  for (let i = 0; i < courses; i++) {
    const [id] = await db('Course').insert({ createdAt: now, updatedAt: now })
    courseIds.push(id)
  }
  await db('OrganisationCourse').insert(
    courseIds.map((courseId, i) => ({ organisationId: organisations[i % organisations.length].id, courseId, isOwner: true, addedAt: now })),
  )
  await db('CourseVersion').insert(
    courseIds.flatMap((courseId, i) => [
      { courseId, versionNumber: 1, name: `Cursus ${i}`, description: 'Snel', publishedAt: now },
      { courseId, versionNumber: 2, name: `Cursus ${i}`, description: 'Snel', publishedAt: null },
    ]),
  )
  const versions = await db('CourseVersion').whereIn('courseId', courseIds).select('id')
  const steps = versions.flatMap((version, v) =>
    [0, 1, 2, 3, 4].map((s) => ({
      courseVersionId: version.id,
      isStart: s === 0,
      stepType: 'video',
      videoId: videoIds[(v * 5 + s) % videoIds.length],
      positionX: 0,
      positionY: 0,
    })),
  )
  await db.batchInsert('CourseStep', steps, 500)
}

/** Number of SQL queries one request to the overview takes. */
async function countQueries() {
  let count = 0
  const listener = () => count++
  db.on('query', listener)
  try {
    const response = await admin.get('/api/admin/videos')
    expect(response.status).toBe(200)
  } finally {
    db.off('query', listener)
  }
  return count
}

describe('admin video overview speed (SC-003)', () => {
  it('lists 500 videos with 200 courses within 1 second', async () => {
    await bulk({ videos: 500, courses: 200 })
    const start = performance.now()
    const response = await admin.get('/api/admin/videos')
    const ms = performance.now() - start
    expect(response.status).toBe(200)
    expect(response.body.videos).toHaveLength(500)
    expect(response.body.videos.some((v) => v.courseCount > 0)).toBe(true)
    expect(ms).toBeLessThan(1000)
  })

  it('takes as many queries for 50 videos as for 500', async () => {
    await bulk({ videos: 50, courses: 20 })
    const few = await countQueries()
    await bulk({ videos: 450, courses: 180 })
    const many = await countQueries()
    expect(many).toBe(few)
  })
})
