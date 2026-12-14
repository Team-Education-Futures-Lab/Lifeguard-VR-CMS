import { config } from '../../config/env.js'
import { db } from '../../db/knex.js'
import { notFound } from '../../lib/errors.js'
import * as videoStorage from '../../lib/videoStorage.js'
import { insertEntry } from '../actionLog/actionLogRepository.js'
import { applyVideoChanges } from '../videos/videoService.js'
import * as videoRepo from '../videos/videoRepository.js'
import * as repo from './adminVideoRepository.js'
import { coursesForVideo, usageByVideo } from './videoUsage.js'

// The administrator's video overview (specs/014 contracts/api.md). Changing and deleting use the
// same core as the owner (videoService.applyVideoChanges, research R2).

const toIso = (value) => (value === null || value === undefined ? null : new Date(value).toISOString())

/** The shape of a video for the administrator (contracts/api.md § Gemeenschappelijk). */
export function toAdminVideoDto(row, { accessOrganisations = [], courseCount = 0, publishedCourseCount = 0 } = {}) {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? null,
    videoMode: row.videoMode,
    durationSeconds: row.durationSeconds,
    fileSizeBytes: Number(row.fileSizeBytes),
    uploadedAt: toIso(row.uploadedAt),
    deletedAt: toIso(row.deletedAt),
    thumbnailUrl: `/api/admin/videos/${row.id}/thumbnail`,
    // The video file for the player (specs/019 contracts/api.md).
    fileUrl: `/api/admin/videos/${row.id}/file`,
    owner: { id: row.ownerOrganisationId, name: row.ownerName, deleted: row.ownerDeletedAt !== null },
    visibility: row.visibility,
    accessOrganisations: row.visibility === 'selective' ? accessOrganisations : [],
    courseCount,
    // Of those courses, how many have the video on the Quests; the rest only in a draft.
    publishedCourseCount,
  }
}

const sumSizes = (videos) => videos.reduce((sum, video) => sum + video.fileSizeBytes, 0)

/**
 * Storage of the server (FR-015 – FR-017, research R6): the volume, what the videos take, and the
 * same limits the upload uses. null when the volume cannot be read; the list still works then.
 */
export async function storageSummary(videos, deletedHeldVideos) {
  let usage
  try {
    usage = await videoStorage.diskUsage()
  } catch (err) {
    console.error('Reading the storage of the video volume failed:', err)
    return null
  }
  const fullThresholdBytes = config.VIDEO_MIN_FREE_SPACE_BYTES
  const lowThresholdBytes = config.VIDEO_MIN_FREE_SPACE_BYTES + config.VIDEO_MAX_SIZE_BYTES
  let status = 'ok'
  if (usage.freeBytes < fullThresholdBytes) status = 'full'
  else if (usage.freeBytes < lowThresholdBytes) status = 'low'
  return {
    ...usage,
    activeVideosBytes: sumSizes(videos),
    deletedHeldVideosBytes: sumSizes(deletedHeldVideos),
    lowThresholdBytes,
    fullThresholdBytes,
    status,
  }
}

/**
 * Every active video and every deleted video that is still on the server (FR-002, FR-020), with
 * how many courses use or hold each one, and the storage of the server (FR-015).
 */
export async function listAdminVideos() {
  const [active, deletedHeld, usage] = await Promise.all([repo.listActive(), repo.listDeletedHeld(), usageByVideo()])
  const access = await repo.accessOrganisationsByVideo([...active, ...deletedHeld].map((row) => row.id))
  const dto = (row, counts) =>
    toAdminVideoDto(row, {
      accessOrganisations: access.get(row.id) ?? [],
      courseCount: counts.get(row.id)?.size ?? 0,
      publishedCourseCount: usage.published.get(row.id)?.size ?? 0,
    })
  const videos = active.map((row) => dto(row, usage.inUse))
  const deletedHeldVideos = deletedHeld.map((row) => dto(row, usage.holding))
  return { videos, deletedHeldVideos, storage: await storageSummary(videos, deletedHeldVideos) }
}

/**
 * One video with its courses (FR-007, FR-022). A deleted video is only found while a course step
 * still holds it; once its files are cleaned up it no longer exists for the administrator.
 */
export async function getAdminVideoDetails(id, trx = db) {
  const row = await repo.findAny(id, trx)
  if (!row) throw notFound()
  const deleted = row.deletedAt !== null
  if (deleted && !(await repo.isHeld(id, trx))) throw notFound()
  const [courses, access] = await Promise.all([
    coursesForVideo(id, { includeAll: deleted }, trx),
    repo.accessOrganisationsByVideo([id], trx),
  ])
  const dto = toAdminVideoDto(row, {
    accessOrganisations: access.get(id) ?? [],
    courseCount: courses.length,
    publishedCourseCount: courses.filter((course) => course.published).length,
  })
  return { ...dto, courses }
}

/**
 * A video the administrator may see: it exists, and a deleted one only while a course step still
 * uses it (research R8); otherwise "not found". The thumbnail and the file route share this rule
 * (specs/019 FR-022).
 */
async function findViewable(id) {
  const row = await repo.findAny(id)
  if (!row) throw notFound()
  if (row.deletedAt !== null && !(await repo.isHeld(id))) throw notFound()
  return row
}

/** Thumbnail key of a video the administrator may see; anything else is "not found" (research R8). */
export async function getThumbnailKey(id) {
  const row = await findViewable(id)
  if (!row.thumbnailStorageKey) throw notFound()
  return row.thumbnailStorageKey
}

/** File key of a video the administrator may see, for the player (specs/019 FR-022). */
export async function getFileKey(id) {
  return (await findViewable(id)).storageKey
}

/** A video that is not deleted, locked for the rest of the transaction; otherwise "not found" (FR-012). */
async function findEditable(id, trx) {
  const row = await repo.findAny(id, trx, { forUpdate: true })
  if (!row || row.deletedAt !== null) throw notFound()
  return row
}

/**
 * Changes a video with exactly the owner's rules (FR-009, FR-009a); writes a videoUpdate log
 * entry with the owner when something really changed (FR-013). One transaction.
 */
export async function updateAdminVideo(id, body, administratorId) {
  return db.transaction(async (trx) => {
    const row = await findEditable(id, trx)
    const changes = await applyVideoChanges(trx, row, body)
    if (Object.keys(changes).length > 0) {
      await insertEntry(trx, {
        administratorId,
        organisationId: row.ownerOrganisationId,
        action: 'videoUpdate',
        details: { videoId: row.id, videoName: changes.name?.new ?? row.name, changes },
      })
    }
    return getAdminVideoDetails(id, trx)
  })
}

/**
 * Soft deletes a video like the owner does (FR-010, FR-011): courses keep it the same way, and the
 * cleanup job removes the files once no course step holds it. Writes a videoDelete log entry.
 */
export async function deleteAdminVideo(id, administratorId) {
  await db.transaction(async (trx) => {
    const row = await findEditable(id, trx)
    const courseCount = (await coursesForVideo(id, { includeAll: false }, trx)).length
    await videoRepo.softDelete(trx, id)
    await insertEntry(trx, {
      administratorId,
      organisationId: row.ownerOrganisationId,
      action: 'videoDelete',
      details: { videoId: row.id, videoName: row.name, courseCount },
    })
  })
}
