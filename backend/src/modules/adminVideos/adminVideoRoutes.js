import { Router } from 'express'
import { notFound } from '../../lib/errors.js'
import { sendStoredFile, VIDEO_FILE } from '../../lib/sendStoredFile.js'
import * as service from './adminVideoService.js'

// Video overview of the administrator (specs/014 contracts/api.md, research R1). Mounted under
// /api/admin/videos, after requireAdmin. Organisations never reach these routes; their own video
// routes (videoRoutes.js) are unchanged (FR-019).
export const adminVideoRoutes = Router()

/** A positive integer id from the URL; anything else is "not found". */
function videoId(req) {
  const raw = req.params.id
  if (!/^[1-9]\d{0,9}$/.test(raw)) throw notFound()
  return Number(raw)
}

adminVideoRoutes.get('/', async (_req, res) => {
  res.json(await service.listAdminVideos())
})

adminVideoRoutes.get('/:id', async (req, res) => {
  res.json(await service.getAdminVideoDetails(videoId(req)))
})

// Only the fields an owner may change are read (FR-014); owner, type and deletion never come from the request.
adminVideoRoutes.patch('/:id', async (req, res) => {
  const id = videoId(req)
  const { name, description, visibility, accessOrganisationIds } = req.body ?? {}
  res.json(await service.updateAdminVideo(id, { name, description, visibility, accessOrganisationIds }, req.auth.administratorId))
})

adminVideoRoutes.delete('/:id', async (req, res) => {
  await service.deleteAdminVideo(videoId(req), req.auth.administratorId)
  res.status(204).end()
})

// Access check only; nginx delivers the bytes via X-Accel-Redirect (constitution III, research R8).
adminVideoRoutes.get('/:id/thumbnail', async (req, res) => {
  const key = await service.getThumbnailKey(videoId(req))
  await sendStoredFile(res, key, { contentType: 'image/jpeg', cacheControl: 'private, max-age=3600' })
})

// The video file for the player, with the rule of the thumbnail (specs/019 FR-022). Access check
// only; nginx delivers the bytes and answers Range requests (constitution III).
adminVideoRoutes.get('/:id/file', async (req, res) => {
  const key = await service.getFileKey(videoId(req))
  await sendStoredFile(res, key, VIDEO_FILE)
})
