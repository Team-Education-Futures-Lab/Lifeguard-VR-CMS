import { db } from '../../db/knex.js'

// Queries for the administrator's video overview (specs/014 data-model.md, research R3). Unlike
// videoRepository.visibleVideosQuery, these see every organisation, also deleted ones: only the
// administrator reaches them (requireAdmin). Organisations never go through this module.

const ADMIN_VIDEO_COLUMNS = [
  'v.id',
  'v.name',
  'v.description',
  'v.durationSeconds',
  'v.fileSizeBytes',
  'v.uploadedAt',
  'v.deletedAt',
  'v.visibility',
  'v.videoMode',
  'v.ownerOrganisationId',
  'v.thumbnailStorageKey',
  // Only for the file route (specs/019); toAdminVideoDto never puts it in a response.
  'v.storageKey',
  'o.name as ownerName',
  'o.deletedAt as ownerDeletedAt',
]

function videosWithOwner(trx = db) {
  return trx('Video as v').join('Organisation as o', 'o.id', 'v.ownerOrganisationId').select(ADMIN_VIDEO_COLUMNS)
}

/** Any video by id, deleted or not, of any organisation; undefined if it does not exist. */
export function findAny(id, trx = db, { forUpdate = false } = {}) {
  const query = videosWithOwner(trx).where('v.id', id)
  if (forUpdate) query.forUpdate('v')
  return query.first()
}

/**
 * Whether a course step still points to the video, in any version of any course (also deleted).
 * The same rule as removableVideos() in jobs/videoFileCleanup.js, the other way round: while this
 * is true, the files of a deleted video stay on the server (research R3).
 */
export async function isHeld(id, trx = db) {
  const row = await trx('CourseStep').where({ videoId: id }).first('id')
  return row !== undefined
}

/** Every video that is not deleted, of every organisation, newest first (FR-002). */
export function listActive(trx = db) {
  return videosWithOwner(trx)
    .whereNull('v.deletedAt')
    .orderBy([
      { column: 'v.uploadedAt', order: 'desc' },
      { column: 'v.id', order: 'desc' },
    ])
}

/** Deleted videos whose files are still on the server, last deleted first (FR-020, research R3). */
export function listDeletedHeld(trx = db) {
  return videosWithOwner(trx)
    .whereNotNull('v.deletedAt')
    .whereExists(function heldByStep() {
      this.select(db.raw('1')).from('CourseStep as s').whereRaw('s.videoId = v.id')
    })
    .orderBy([
      { column: 'v.deletedAt', order: 'desc' },
      { column: 'v.id', order: 'desc' },
    ])
}

/** Active chosen organisations of several videos in one query: Map videoId → [{ id, name }]. */
export async function accessOrganisationsByVideo(videoIds, trx = db) {
  const result = new Map()
  if (videoIds.length === 0) return result
  const rows = await trx('VideoAccess as a')
    .join('Organisation as o', 'o.id', 'a.organisationId')
    .whereIn('a.videoId', videoIds)
    .whereNull('o.deletedAt')
    .orderBy([{ column: 'o.name' }, { column: 'o.id' }])
    .select('a.videoId', 'o.id', 'o.name')
  for (const row of rows) {
    if (!result.has(row.videoId)) result.set(row.videoId, [])
    result.get(row.videoId).push({ id: row.id, name: row.name })
  }
  return result
}
