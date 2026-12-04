import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/db/knex.js'
import {
  agentWithSession,
  createAdmin,
  createCourseRow,
  createOrganisationRow,
  createPublishedVersionRow,
  createReferenceRow,
  createStepRow,
  createVideoRow,
  resetDatabase,
  softDeleteVideo,
} from '../helpers/testApp.js'

// "In gebruik" (specs/014 FR-004, FR-007, FR-022, research R4 and R5): a course counts once when
// the video is in its draft, its live version, or a version chosen by a reference of an
// organisation that is not deleted.

let a
let b
let gone
let admin
let video

beforeEach(async () => {
  await resetDatabase()
  a = await createOrganisationRow({ name: 'Zwembad A', loginCode: 'ZWEMBAD-A' })
  b = await createOrganisationRow({ name: 'Zwembad B', loginCode: 'ZWEMBAD-B' })
  gone = await createOrganisationRow({ name: 'Zwembad Weg', loginCode: 'ZWEMBAD-WEG', deletedAt: new Date() })
  const administrator = await createAdmin()
  admin = (await agentWithSession({ administratorId: administrator.id })).agent
  video = await createVideoRow({ organisationId: a.id, name: 'Zwembad overzicht', visibility: 'public' })
})

const countOf = async (id = video.id) => (await admin.get('/api/admin/videos')).body.videos.find((v) => v.id === id).courseCount
const details = async (id = video.id) => (await admin.get(`/api/admin/videos/${id}`)).body

/** A course whose draft has no video, with published versions 2..n; `withVideo` lists which have the video. */
async function courseWithVersions({ organisationId = a.id, name, published, withVideo, unpublishLast = false }) {
  const { courseId, versionId: draftId } = await createCourseRow({ organisationId, name })
  const versions = {}
  for (const number of published) {
    const isLast = number === published[published.length - 1]
    versions[number] = await createPublishedVersionRow({
      courseId,
      versionNumber: number,
      name,
      unpublishedAt: unpublishLast && isLast ? new Date() : null,
    })
    if (withVideo.includes(number)) await createStepRow({ versionId: versions[number], videoId: video.id })
  }
  return { courseId, draftId, versions }
}

describe('counting courses (FR-004)', () => {
  it('counts the draft', async () => {
    const { versionId } = await createCourseRow({ organisationId: a.id })
    await createStepRow({ versionId, videoId: video.id })
    expect(await countOf()).toBe(1)
  })

  it('counts the live version, not an old or an unpublished one', async () => {
    await courseWithVersions({ name: 'Live', published: [2], withVideo: [2] })
    await courseWithVersions({ name: 'Oud', published: [2, 3], withVideo: [2] })
    await courseWithVersions({ name: 'Ingetrokken', published: [2], withVideo: [2], unpublishLast: true })
    expect(await countOf()).toBe(1)
  })

  it('counts an older version taken over by an active organisation, not by a deleted one', async () => {
    const old = await courseWithVersions({ name: 'Overgenomen', published: [2, 3], withVideo: [2] })
    await createReferenceRow({ organisationId: gone.id, courseId: old.courseId, courseVersionId: old.versions[2] })
    expect(await countOf()).toBe(0)
    await createReferenceRow({ organisationId: b.id, courseId: old.courseId, courseVersionId: old.versions[2] })
    expect(await countOf()).toBe(1)
  })

  it('does not count a deleted course', async () => {
    const { courseId, versionId } = await createCourseRow({ organisationId: a.id })
    await createStepRow({ versionId, videoId: video.id })
    await db('Course').where({ id: courseId }).update({ deletedAt: new Date() })
    expect(await countOf()).toBe(0)
  })

  it('counts a course once, also with the video in several steps and in draft and live version', async () => {
    const course = await courseWithVersions({ organisationId: b.id, name: 'Van B', published: [2], withVideo: [2] })
    await createStepRow({ versionId: course.draftId, videoId: video.id })
    await createStepRow({ versionId: course.draftId, videoId: video.id })
    const { versionId } = await createCourseRow({ organisationId: a.id, name: 'Van A' })
    await createStepRow({ versionId, videoId: video.id })
    expect(await countOf()).toBe(2)
  })
})

describe('published or concept (handmatige test 2026-12-04)', () => {
  it('counts a course as published when the video is on the Quests: live or taken over', async () => {
    const concept = await createCourseRow({ organisationId: a.id, name: 'Concept' })
    await createStepRow({ versionId: concept.versionId, videoId: video.id })
    await courseWithVersions({ name: 'Live', published: [2], withVideo: [2] })
    const taken = await courseWithVersions({ name: 'Overgenomen', published: [2, 3], withVideo: [2] })
    await createReferenceRow({ organisationId: b.id, courseId: taken.courseId, courseVersionId: taken.versions[2] })

    const listed = (await admin.get('/api/admin/videos')).body.videos.find((v) => v.id === video.id)
    expect(listed).toMatchObject({ courseCount: 3, publishedCourseCount: 2 })
    const body = await details()
    expect(body.publishedCourseCount).toBe(2)
    expect(Object.fromEntries(body.courses.map((c) => [c.name, c.published]))).toEqual({ Concept: false, Live: true, Overgenomen: true })
  })

  it('a course with the video in the draft and the live version is one published course', async () => {
    const course = await courseWithVersions({ name: 'Beide', published: [2], withVideo: [2] })
    await createStepRow({ versionId: course.draftId, videoId: video.id })
    const listed = (await admin.get('/api/admin/videos')).body.videos.find((v) => v.id === video.id)
    expect(listed).toMatchObject({ courseCount: 1, publishedCourseCount: 1 })
  })

  it('an unused video has 0 published courses', async () => {
    const listed = (await admin.get('/api/admin/videos')).body.videos.find((v) => v.id === video.id)
    expect(listed).toMatchObject({ courseCount: 0, publishedCourseCount: 0 })
  })
})

describe('the courses in the video window (FR-007, FR-022)', () => {
  it('lists the courses that use an active video, with the draft name and the owner, sorted by name', async () => {
    const zebra = await createCourseRow({ organisationId: b.id, name: 'Zebra' })
    await createStepRow({ versionId: zebra.versionId, videoId: video.id })
    const alpha = await createCourseRow({ organisationId: a.id, name: 'alpha' })
    await createStepRow({ versionId: alpha.versionId, videoId: video.id })
    await courseWithVersions({ name: 'Alleen oud', published: [2, 3], withVideo: [2] })
    const deleted = await createCourseRow({ organisationId: a.id, name: 'Weg' })
    await createStepRow({ versionId: deleted.versionId, videoId: video.id })
    await db('Course').where({ id: deleted.courseId }).update({ deletedAt: new Date() })

    const body = await details()
    expect(body.courseCount).toBe(2)
    expect(body.courses).toEqual([
      { id: alpha.courseId, name: 'alpha', ownerName: 'Zwembad A', ownerDeleted: false, courseDeleted: false, usage: 'current', published: false },
      { id: zebra.courseId, name: 'Zebra', ownerName: 'Zwembad B', ownerDeleted: false, courseDeleted: false, usage: 'current', published: false },
    ])
  })

  it('lists every course that holds a deleted video, with labels', async () => {
    const used = await createCourseRow({ organisationId: a.id, name: 'Gebruikt' })
    await createStepRow({ versionId: used.versionId, videoId: video.id })
    const oldOnly = await courseWithVersions({ name: 'Oude versie', published: [2, 3], withVideo: [2] })
    const deleted = await createCourseRow({ organisationId: gone.id, name: 'Verwijderd' })
    await createStepRow({ versionId: deleted.versionId, videoId: video.id })
    await db('Course').where({ id: deleted.courseId }).update({ deletedAt: new Date() })
    await softDeleteVideo(video.id)

    const body = await details()
    expect(body.deletedAt).not.toBeNull()
    expect(body.courseCount).toBe(3)
    expect(body.courses).toEqual([
      { id: used.courseId, name: 'Gebruikt', ownerName: 'Zwembad A', ownerDeleted: false, courseDeleted: false, usage: 'current', published: false },
      { id: oldOnly.courseId, name: 'Oude versie', ownerName: 'Zwembad A', ownerDeleted: false, courseDeleted: false, usage: 'oldVersionOnly', published: false },
      { id: deleted.courseId, name: 'Verwijderd', ownerName: 'Zwembad Weg', ownerDeleted: true, courseDeleted: true, usage: 'current', published: false },
    ])
    const listed = (await admin.get('/api/admin/videos')).body.deletedHeldVideos
    expect(listed).toEqual([expect.objectContaining({ id: video.id, courseCount: 3 })])
  })
})
