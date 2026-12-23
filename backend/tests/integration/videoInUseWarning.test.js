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

// 409 video_in_use_warning on PATCH of a video (specs/026 contracts/api.md, data-model.md): only when
// an organisation that loses access has the video in a course of its own. The owner and the
// administrator follow the same rule (FR-007), so every case runs for both.

let a
let b
let c
let admin
let asA
let asB

beforeEach(async () => {
  await resetDatabase()
  a = await createOrganisationRow({ name: 'Zwembad A', loginCode: 'ZWEMBAD-A' })
  b = await createOrganisationRow({ name: 'Zwembad B', loginCode: 'ZWEMBAD-B' })
  c = await createOrganisationRow({ name: 'Zwembad C', loginCode: 'ZWEMBAD-C' })
  const administrator = await createAdmin()
  admin = (await agentWithSession({ administratorId: administrator.id })).agent
  asA = (await agentWithSession({ organisationId: a.id })).agent
  asB = (await agentWithSession({ organisationId: b.id })).agent
})

const PRIVATE = { visibility: 'private' }
const selective = (...organisations) => ({ visibility: 'selective', accessOrganisationIds: organisations.map((o) => o.id) })

const publicVideo = (changes) => createVideoRow({ organisationId: a.id, name: 'Redden', visibility: 'public', ...changes })

/** A course of `organisation` with the video in its draft. */
async function inDraft(organisation, video, changes = {}) {
  const course = await createCourseRow({ organisationId: organisation.id, name: 'Geheime cursus', ...changes })
  await createStepRow({ versionId: course.versionId, videoId: video.id, isStart: true })
  return course
}

/** A course of `organisation` with the video in a published version only. */
async function inPublished(organisation, video, changes = {}) {
  const course = await createCourseRow({ organisationId: organisation.id, name: 'Geheime cursus' })
  const versionId = await createPublishedVersionRow({ courseId: course.courseId, versionNumber: 2, ...changes })
  await createStepRow({ versionId, videoId: video.id, isStart: true })
  return { ...course, publishedVersionId: versionId }
}

const stateOf = async (id) => ({
  ...(await db('Video').where({ id }).first('name', 'visibility')),
  access: (await db('VideoAccess').where({ videoId: id }).orderBy('organisationId')).map((r) => r.organisationId),
})

describe.each([
  ['the owner', (id, body) => asA.patch(`/api/organisation/videos/${id}`).send(body)],
  ['the administrator', (id, body) => admin.patch(`/api/admin/videos/${id}`).send(body)],
])('restricting a video as %s', (_who, patch) => {
  async function expectWarning(video, body, count = 1) {
    const before = await stateOf(video.id)
    const response = await patch(video.id, body)
    expect(response.status).toBe(409)
    // Exactly these fields: no name or id of an organisation or a course (FR-005).
    expect(response.body).toEqual({
      error: {
        code: 'video_in_use_warning',
        message:
          count === 1
            ? '1 organisatie gebruikt deze video in een cursus en kan hem daarna niet meer zien.'
            : `${count} organisaties gebruiken deze video in een cursus en kunnen hem daarna niet meer zien.`,
        organisationCount: count,
      },
    })
    expect(await stateOf(video.id)).toEqual(before)
    expect(await db('AdminActionLog')).toEqual([])
  }
  const expectSaved = async (video, body) => expect((await patch(video.id, body)).status).toBe(200)

  it('warns when the video is in the draft of another organisation', async () => {
    const video = await publicVideo()
    await inDraft(b, video)
    await expectWarning(video, PRIVATE)
    await expectWarning(video, selective(c))
    // Nothing of the same request is saved, also not the name.
    await expectWarning(video, { name: 'Nieuwe naam', ...PRIVATE })
  })

  it('warns when the video is in the live version of another organisation', async () => {
    const video = await publicVideo()
    await inPublished(b, video)
    await expectWarning(video, PRIVATE)
  })

  it('warns when the video is in a copy of a course that was taken over', async () => {
    const video = await publicVideo()
    const original = await inPublished(a, video)
    await inDraft(b, video, { parentCourseId: original.courseId })
    await expectWarning(video, PRIVATE)
  })

  it('warns when an organisation is taken off the list', async () => {
    const video = await publicVideo(selective(b, c))
    await inDraft(b, video)
    await expectWarning(video, selective(c))
    await expectWarning(video, PRIVATE)
  })

  it('counts each organisation once, and only those that use it and lose it', async () => {
    const video = await publicVideo()
    await inDraft(b, video)
    await inPublished(b, video)
    await expectWarning(video, PRIVATE, 1)
    await inDraft(c, video)
    await expectWarning(video, PRIVATE, 2)
    await expectWarning(video, selective(b), 1)
  })

  it('does not warn when the organisation keeps the video, or never had it', async () => {
    const video = await publicVideo()
    await inDraft(b, video)
    await expectSaved(video, selective(b))
    await expectSaved(video, selective(b, c))
    await expectSaved(video, { visibility: 'public' })
    const unseen = await publicVideo(selective(c))
    await inDraft(b, unseen)
    await expectSaved(unseen, PRIVATE)
  })

  it('does not warn for use that does not count', async () => {
    const own = await publicVideo()
    await inDraft(a, own)
    await expectSaved(own, PRIVATE)

    const deletedCourse = await publicVideo()
    await inDraft(b, deletedCourse, { deletedAt: new Date() })
    await expectSaved(deletedCourse, PRIVATE)

    const oldVersion = await publicVideo()
    const course = await inPublished(b, oldVersion)
    await createPublishedVersionRow({ courseId: course.courseId, versionNumber: 3 })
    await expectSaved(oldVersion, PRIVATE)

    const unpublished = await publicVideo()
    await inPublished(b, unpublished, { unpublishedAt: new Date() })
    await expectSaved(unpublished, PRIVATE)

    const takenOver = await publicVideo()
    const original = await inPublished(a, takenOver)
    await createReferenceRow({ organisationId: b.id, courseId: original.courseId, courseVersionId: original.publishedVersionId })
    await expectSaved(takenOver, PRIVATE)

    const byDeletedOrganisation = await publicVideo()
    const gone = await createOrganisationRow({ name: 'Weg', loginCode: 'WEG', deletedAt: new Date() })
    await inDraft(gone, byDeletedOrganisation)
    await expectSaved(byDeletedOrganisation, PRIVATE)
  })

  it('does not warn when only the texts change', async () => {
    const video = await publicVideo()
    await inDraft(b, video)
    await expectSaved(video, { name: 'Nieuw', description: 'Ook nieuw' })
  })

  it('saves after a confirmation, and asks again when more organisations use it by then', async () => {
    const video = await publicVideo()
    await inDraft(b, video)
    await inDraft(c, video)
    await expectWarning(video, { ...PRIVATE, acknowledgedOrganisationCount: 1 }, 2)
    await expectSaved(video, { name: 'Nieuw', ...PRIVATE, acknowledgedOrganisationCount: 2 })
    expect(await stateOf(video.id)).toEqual({ name: 'Nieuw', visibility: 'private', access: [] })
  })

  it('takes an invalid confirmation as none', async () => {
    const video = await publicVideo()
    await inDraft(b, video)
    for (const acknowledgedOrganisationCount of ['1', -1, 1.5, null, true]) {
      await expectWarning(video, { ...PRIVATE, acknowledgedOrganisationCount })
    }
  })

  it('checks the request first', async () => {
    const video = await publicVideo()
    await inDraft(b, video)
    expect((await patch(video.id, { acknowledgedOrganisationCount: 1 })).status).toBe(400)
    expect((await patch(video.id, { name: ' ', ...PRIVATE })).status).toBe(400)
    await softDeleteVideo(video.id)
    expect((await patch(video.id, PRIVATE)).status).toBe(404)
  })
})

it('another organisation is still refused with 403, without a count', async () => {
  const video = await publicVideo()
  await inDraft(c, video)
  const response = await asB.patch(`/api/organisation/videos/${video.id}`).send(PRIVATE)
  expect(response.status).toBe(403)
  expect(response.body.error.organisationCount).toBeUndefined()
})

it('nobody sees a video of a deleted organisation, so the administrator gets no warning', async () => {
  const gone = await createOrganisationRow({ name: 'Weg', loginCode: 'WEG', deletedAt: new Date() })
  const video = await publicVideo({ organisationId: gone.id })
  await inDraft(b, video)
  expect((await admin.patch(`/api/admin/videos/${video.id}`).send(PRIVATE)).status).toBe(200)
})
