import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import request from 'supertest'
import { createApp } from '../../src/app.js'
import { config } from '../../src/config/env.js'
import { db } from '../../src/db/knex.js'
import { generateQuestLinkCode } from '../../src/lib/codes.js'
import { hashPassword } from '../../src/lib/password.js'
import * as videoStorage from '../../src/lib/videoStorage.js'
import { createSession } from '../../src/modules/auth/sessionRepository.js'
import { JPG_BYTES } from './images.js'

export const app = createApp()

/** Empties all tables (children first), the logos directory and the videos directory. */
export async function resetDatabase() {
  // A copy points to its original (Course.parentCourseId, specs/009): undo that first.
  await db('Course').whereNotNull('parentCourseId').update({ parentCourseId: null })
  // OrganisationCourse before CourseVersion: a reference points to its chosen version (specs/010).
  for (const table of ['Answer', 'CourseStep', 'OrganisationCourse', 'CourseVersion', 'CourseAccess', 'Course', 'VideoAccess', 'Video', 'AdminActionLog', 'OrganisationStyle', 'Session', 'Organisation', 'Administrator']) {
    await db(table).del()
  }
  await rm(config.LOGOS_DIR, { recursive: true, force: true })
  await rm(config.VIDEOS_DIR, { recursive: true, force: true })
}

/**
 * Inserts a verified video directly (without an upload), with a small JPEG thumbnail and a
 * placeholder video file on disk. `uploadedAt` can be set to control the order;
 * `accessOrganisationIds` writes VideoAccess rows (for visibility 'selective'); `videoMode` is '360' or
 * 'flat' (specs/012).
 */
export async function createVideoRow({
  organisationId,
  name = 'Testvideo',
  description = null,
  visibility = 'private',
  accessOrganisationIds = [],
  durationSeconds = 95,
  fileSizeBytes = 3221225472,
  uploadedAt = new Date(),
  deletedAt = null,
  videoMode = '360',
} = {}) {
  const keys = videoStorage.newVideoKeys(organisationId)
  for (const [key, bytes] of [[keys.storageKey, Buffer.from('video')], [keys.thumbnailStorageKey, JPG_BYTES]]) {
    const file = videoStorage.getPath(key)
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, bytes)
  }
  const [id] = await db('Video').insert({
    ownerOrganisationId: organisationId,
    name,
    description,
    ...keys,
    fileSizeBytes,
    durationSeconds,
    visibility,
    uploadedAt,
    deletedAt,
    videoMode,
  })
  if (accessOrganisationIds.length > 0) {
    await db('VideoAccess').insert(accessOrganisationIds.map((accessId) => ({ videoId: id, organisationId: accessId })))
  }
  return { id, name, ...keys }
}

/** Takes a video away from every other organisation (visibility 'private', no VideoAccess rows). */
export async function restrictVideo(videoId) {
  await db('VideoAccess').where({ videoId }).del()
  await db('Video').where({ id: videoId }).update({ visibility: 'private' })
}

/** Soft deletes a video, as its owner would (constitution V). */
export function softDeleteVideo(videoId) {
  return db('Video').where({ id: videoId }).update({ deletedAt: db.raw('UTC_TIMESTAMP()') })
}

/**
 * Inserts a course directly: Course, OrganisationCourse (owner) and its draft CourseVersion 1
 * (specs/004 research R1). `visibility` and `accessOrganisationIds` set who sees the course in
 * the course library (specs/009); `parentCourseId` marks a copy. Returns { courseId, versionId }.
 */
export async function createCourseRow({
  organisationId,
  name = 'Testcursus',
  description = 'Een cursus om mee te testen.',
  updatedAt = new Date(),
  deletedAt = null,
  visibility = 'private',
  accessOrganisationIds = [],
  parentCourseId = null,
} = {}) {
  const [courseId] = await db('Course').insert({ createdAt: updatedAt, updatedAt, deletedAt, visibility, parentCourseId })
  if (accessOrganisationIds.length > 0) {
    await db('CourseAccess').insert(accessOrganisationIds.map((accessId) => ({ courseId, organisationId: accessId })))
  }
  await db('OrganisationCourse').insert({ organisationId, courseId, isOwner: true, addedAt: updatedAt })
  const [versionId] = await db('CourseVersion').insert({ courseId, versionNumber: 1, name, description, publishedAt: null })
  return { courseId, versionId }
}

/**
 * Inserts a reference directly (specs/010 data-model.md): an OrganisationCourse row with
 * isOwner = false that points to the chosen version.
 */
export async function createReferenceRow({
  organisationId,
  courseId,
  courseVersionId,
  declinedCourseVersionId = null,
  addedAt = new Date('2026-11-25T10:00:00.000Z'),
}) {
  await db('OrganisationCourse').insert({ organisationId, courseId, isOwner: false, addedAt, courseVersionId, declinedCourseVersionId })
}

/**
 * Inserts a published version of a course directly (specs/006 data-model.md): a CourseVersion with
 * publishedAt (and optionally unpublishedAt). Steps are added with createStepRow. Returns its id.
 */
export async function createPublishedVersionRow({
  courseId,
  versionNumber,
  name = 'Testcursus',
  description = 'Een cursus om mee te testen.',
  publishedAt = new Date('2026-11-20T10:00:00.000Z'),
  unpublishedAt = null,
}) {
  const [id] = await db('CourseVersion').insert({ courseId, versionNumber, name, description, publishedAt, unpublishedAt })
  return id
}

/**
 * Inserts a step of a course version. A question step gets `answers` (default two, the first
 * correct). Returns { id, answerIds }.
 */
export async function createStepRow({
  versionId,
  stepType = 'video',
  videoId = null,
  questionText = stepType === 'question' ? 'Wat doe je eerst?' : null,
  feedback = null,
  isStart = false,
  positionX = 0,
  positionY = 0,
  answers = stepType === 'question'
    ? [{ answerText: 'Alarmeren', isCorrect: true }, { answerText: 'Springen', isCorrect: false }]
    : [],
} = {}) {
  const [id] = await db('CourseStep').insert({
    courseVersionId: versionId,
    stepType,
    videoId,
    questionText,
    feedback,
    isStart,
    positionX,
    positionY,
  })
  const answerIds = []
  for (const [sortOrder, answer] of answers.entries()) {
    const [answerId] = await db('Answer').insert({ courseStepId: id, sortOrder, ...answer })
    answerIds.push(answerId)
  }
  return { id, answerIds }
}

export async function createAdmin(username = 'beheer', password = 'admin-password-123') {
  const [id] = await db('Administrator').insert({ username, passwordHash: await hashPassword(password) })
  return { id, username, password }
}

export async function createOrganisationRow({
  name = 'Zwembad De Hoven',
  loginCode = 'ZWEMBAD-DE-HOVEN',
  password = 'organisation-password-1',
  questLinkCode = generateQuestLinkCode(),
  deletedAt = null,
} = {}) {
  const [id] = await db('Organisation').insert({
    name,
    loginCode,
    passwordHash: await hashPassword(password),
    questLinkCode,
    deletedAt,
  })
  return { id, name, loginCode, password, questLinkCode }
}

/** A Supertest agent that sends the CSRF header on every request. Cookies are kept between requests. */
export function newAgent() {
  return request.agent(app).set('X-Requested-With', 'cms')
}

/**
 * Creates a session directly (without a login route) and returns a client that sends its cookie.
 * `token` can be passed to setLastActivity.
 */
export async function agentWithSession({ administratorId, organisationId }) {
  const token = await createSession({ administratorId, organisationId })
  const agent = request.agent(app).set('X-Requested-With', 'cms').set('Cookie', `sid=${token}`)
  return { agent, token }
}

export function sessionRowByToken(token) {
  return db('Session')
    .where({ tokenHash: db.raw('SHA2(?, 256)', [token]) })
    .first()
}

/** Moves lastActivityAt of a session `minutesAgo` minutes into the past. */
export function setLastActivity(token, minutesAgo) {
  return db('Session')
    .where({ tokenHash: db.raw('SHA2(?, 256)', [token]) })
    .update({ lastActivityAt: db.raw('UTC_TIMESTAMP() - INTERVAL ? MINUTE', [minutesAgo]) })
}

/** The Set-Cookie header for `sid`, or undefined. */
export function sidCookie(response) {
  return (response.headers['set-cookie'] ?? []).find((cookie) => cookie.startsWith('sid='))
}
