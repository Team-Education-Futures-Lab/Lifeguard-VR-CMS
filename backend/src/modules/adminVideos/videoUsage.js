import { db } from '../../db/knex.js'
import { liveVersions } from '../courses/courseRepository.js'

// Which courses use a video (specs/014 FR-004, FR-007, FR-022, research R4 and R5). Derived on
// every request, never stored. A course counts as "using" a video when the video is in one of its
// used versions:
//   1. the draft (the version without publishedAt);
//   2. the live version, as courseRepository.liveVersions decides (the only definition of "live");
//   3. a version chosen by a reference of an organisation that is not deleted (specs/010).
// A video in any other version (old, unpublished, or of a deleted course) still holds its files
// on the server (specs/002 FR-020a), but does not count as "in use".
// A course is "published" for a video when the video is in a version on the Quests: the live
// version (2) or a version chosen by a reference (3). Only in the draft (1) means "concept".
// Always three queries, whatever the number of videos (SC-003).

/** Every (video, version, course) combination of video steps; one video when `videoId` is given. */
function videoStepVersions(trx, videoId) {
  const query = trx('CourseStep as s')
    .join('CourseVersion as cv', 'cv.id', 's.courseVersionId')
    .join('Course as c', 'c.id', 'cv.courseId')
    .whereNotNull('s.videoId')
    .distinct('s.videoId', 'cv.id as versionId', 'cv.courseId', 'cv.publishedAt', 'c.deletedAt as courseDeletedAt')
  if (videoId !== undefined) query.where('s.videoId', videoId)
  return query
}

/** Version ids chosen by references of organisations that are not deleted. */
async function referencedVersionIds(courseIds, trx) {
  if (courseIds.length === 0) return new Set()
  const rows = await trx('OrganisationCourse as oc')
    .join('Organisation as o', 'o.id', 'oc.organisationId')
    .whereIn('oc.courseId', courseIds)
    .where('oc.isOwner', false)
    .whereNotNull('oc.courseVersionId')
    .whereNull('o.deletedAt')
    .select('oc.courseVersionId')
  return new Set(rows.map((row) => row.courseVersionId))
}

/** Loads the rows and a predicate that tells whether a row is in a used version. */
async function loadUsage(trx, videoId) {
  const rows = await videoStepVersions(trx, videoId)
  const courseIds = [...new Set(rows.map((row) => row.courseId))]
  const activeCourseIds = [...new Set(rows.filter((row) => row.courseDeletedAt === null).map((row) => row.courseId))]
  const [live, referenced] = await Promise.all([liveVersions(activeCourseIds, trx), referencedVersionIds(courseIds, trx)])
  const isPublishedVersion = (row) => live.get(row.courseId)?.id === row.versionId || referenced.has(row.versionId)
  const isUsedVersion = (row) => row.publishedAt === null || isPublishedVersion(row)
  return { rows, isUsedVersion, isPublishedVersion }
}

function addTo(map, key, value) {
  if (!map.has(key)) map.set(key, new Set())
  map.get(key).add(value)
}

/**
 * For every video with a step: `inUse` (Map videoId → Set of courseIds) holds the courses that are
 * not deleted and have the video in a used version; `holding` (Map videoId → Set of courseIds)
 * holds every course with the video in any version, also deleted courses (FR-022); `published`
 * (Map videoId → Set of courseIds) is the part of `inUse` where the video is on the Quests.
 */
export async function usageByVideo(trx = db) {
  const { rows, isUsedVersion, isPublishedVersion } = await loadUsage(trx)
  const inUse = new Map()
  const holding = new Map()
  const published = new Map()
  for (const row of rows) {
    addTo(holding, row.videoId, row.courseId)
    if (row.courseDeletedAt !== null) continue
    if (isUsedVersion(row)) addTo(inUse, row.videoId, row.courseId)
    if (isPublishedVersion(row)) addTo(published, row.videoId, row.courseId)
  }
  return { inUse, holding, published }
}

/**
 * The courses of one video for the video window (research R5). With `includeAll` false (an
 * active video): only courses that are not deleted and use the video. With `includeAll` true (a
 * deleted video): every course that holds the video, labelled with `courseDeleted` and `usage`
 * ('current' or 'oldVersionOnly'). `published`: the video is on the Quests through this course.
 * Sorted by name, then id.
 */
export async function coursesForVideo(videoId, { includeAll = false } = {}, trx = db) {
  const { rows, isUsedVersion, isPublishedVersion } = await loadUsage(trx, videoId)
  const courses = new Map()
  for (const row of rows) {
    const course = courses.get(row.courseId) ?? {
      id: row.courseId,
      courseDeleted: row.courseDeletedAt !== null,
      current: false,
      published: false,
    }
    if (isUsedVersion(row)) course.current = true
    if (!course.courseDeleted && isPublishedVersion(row)) course.published = true
    courses.set(row.courseId, course)
  }
  const selected = [...courses.values()].filter((course) => includeAll || (!course.courseDeleted && course.current))
  if (selected.length === 0) return []

  const ids = selected.map((course) => course.id)
  const [names, owners] = await Promise.all([courseNames(ids, trx), courseOwners(ids, trx)])
  return selected
    .map((course) => ({
      id: course.id,
      name: names.get(course.id) ?? '',
      ownerName: owners.get(course.id)?.name ?? '',
      ownerDeleted: owners.get(course.id)?.deleted ?? false,
      courseDeleted: course.courseDeleted,
      usage: course.current ? 'current' : 'oldVersionOnly',
      published: course.published,
    }))
    .sort((x, y) => x.name.localeCompare(y.name, 'nl', { sensitivity: 'base' }) || x.id - y.id)
}

/**
 * Set of ids of the organisations that have the video in a course of their own (specs/026 research
 * R2): in the draft or the live version of a course that is not deleted, of an organisation that is
 * not deleted. Unlike "in use" above, a course that was taken over does not count (it keeps working
 * with the video); a copy does, because the copy is a course of that organisation.
 */
export async function organisationsUsingVideo(videoId, trx = db) {
  const rows = (await videoStepVersions(trx, videoId)).filter((row) => row.courseDeletedAt === null)
  const live = await liveVersions([...new Set(rows.map((row) => row.courseId))], trx)
  const used = rows.filter((row) => row.publishedAt === null || live.get(row.courseId)?.id === row.versionId)
  if (used.length === 0) return new Set()
  const owners = await trx('OrganisationCourse as oc')
    .join('Organisation as o', 'o.id', 'oc.organisationId')
    .whereIn('oc.courseId', used.map((row) => row.courseId))
    .where('oc.isOwner', true)
    .whereNull('o.deletedAt')
    .distinct('oc.organisationId')
  return new Set(owners.map((row) => row.organisationId))
}

/** The name of the draft of each course; without a draft, the name of its newest version. */
async function courseNames(courseIds, trx) {
  const rows = await trx('CourseVersion')
    .whereIn('courseId', courseIds)
    .orderBy([{ column: 'courseId' }, { column: 'versionNumber' }])
    .select('courseId', 'name', 'publishedAt')
  const names = new Map()
  for (const row of rows) {
    // Ordered by versionNumber: a later version overwrites, the draft always wins.
    const current = names.get(row.courseId)
    if (!current || !current.isDraft) names.set(row.courseId, { name: row.name, isDraft: row.publishedAt === null })
  }
  return new Map([...names].map(([courseId, value]) => [courseId, value.name]))
}

/** The owning organisation of each course. */
async function courseOwners(courseIds, trx) {
  const rows = await trx('OrganisationCourse as oc')
    .join('Organisation as o', 'o.id', 'oc.organisationId')
    .whereIn('oc.courseId', courseIds)
    .where('oc.isOwner', true)
    .select('oc.courseId', 'o.name', 'o.deletedAt')
  return new Map(rows.map((row) => [row.courseId, { name: row.name, deleted: row.deletedAt !== null }]))
}
