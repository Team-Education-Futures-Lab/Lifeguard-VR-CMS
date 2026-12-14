import { Router } from 'express'
import { notFound } from '../../lib/errors.js'
import { sendStoredFile, VIDEO_FILE } from '../../lib/sendStoredFile.js'
import { getOrganisationId } from '../../middleware/requireOrganisation.js'
import * as service from './courseService.js'

// Course routes (specs/004 contracts/api.md). Mounted under /api/organisation, after
// requireOrganisation; the organisation id always comes from getOrganisationId(req). Which
// courses an organisation may see is decided in one place: courseRepository.ownCoursesQuery.
export const courseRoutes = Router()

/** A positive integer id from the URL; anything else is "not found". */
function idParam(raw) {
  if (!/^[1-9]\d{0,9}$/.test(raw)) throw notFound()
  return Number(raw)
}
const courseId = (req) => idParam(req.params.id)

courseRoutes.get('/courses', async (req, res) => {
  res.json({ courses: await service.listCourses(getOrganisationId(req)) })
})

// Only name and description are read; the organisation always comes from the session.
courseRoutes.post('/courses', async (req, res) => {
  const { name, description } = req.body ?? {}
  res.status(201).json(await service.createCourse(getOrganisationId(req), { name, description }))
})

courseRoutes.get('/courses/:id', async (req, res) => {
  res.json(await service.getDraft(courseId(req), getOrganisationId(req)))
})

// Thumbnail of the video in a video step of an own course, also when that video is no longer in
// the library (FR-016a, research R5a). Access check only; nginx delivers the bytes via
// X-Accel-Redirect. The library's thumbnail route and its rule stay as they are. The video id is
// part of the URL, so replacing the video gives a new URL and the browser cache never shows the
// old thumbnail.
courseRoutes.get('/courses/:id/steps/:stepId/videos/:videoId/thumbnail', async (req, res) => {
  const key = await service.getStepVideoThumbnailKey(
    courseId(req),
    idParam(req.params.stepId),
    idParam(req.params.videoId),
    getOrganisationId(req),
  )
  await sendStoredFile(res, key, { contentType: 'image/jpeg', cacheControl: 'private, max-age=3600' })
})

// The video file of that step, for the player in the editor (specs/019 FR-021): the same rule as
// the thumbnail above. Access check only; nginx delivers the bytes and answers Range requests
// (constitution III, specs/019 research R1).
courseRoutes.get('/courses/:id/steps/:stepId/videos/:videoId/file', async (req, res) => {
  const key = await service.getStepVideoFileKey(
    courseId(req),
    idParam(req.params.stepId),
    idParam(req.params.videoId),
    getOrganisationId(req),
  )
  await sendStoredFile(res, key, VIDEO_FILE)
})

// The course image on the card of the course overview (specs/015 research R2): the live version,
// otherwise the draft. Access check only; nginx delivers the bytes via X-Accel-Redirect
// (constitution III). `v` only changes the URL when another video gives the image; it is ignored.
courseRoutes.get('/courses/:id/thumbnail', async (req, res) => {
  const key = await service.getCourseThumbnailKey(getOrganisationId(req), courseId(req))
  await sendStoredFile(res, key, { contentType: 'image/jpeg', cacheControl: 'private, max-age=3600' })
})

// Soft delete by the owner: the course leaves the list, its data stays (FR-006, research R7).
courseRoutes.delete('/courses/:id', async (req, res) => {
  await service.deleteCourse(courseId(req), getOrganisationId(req))
  res.status(204).end()
})

// "Opslaan als concept": the whole draft at once (research R3). Only these fields are read.
courseRoutes.put('/courses/:id', async (req, res) => {
  const { draftVersionNumber, name, description, steps } = req.body ?? {}
  res.json(await service.saveDraft(courseId(req), getOrganisationId(req), { draftVersionNumber, name, description, steps }))
})

// Publishes the saved draft (specs/006 contracts/api.md) with who sees it in the course library
// (specs/009 contracts/api.md). Only these fields are read; the body may be empty.
courseRoutes.post('/courses/:id/publish', async (req, res) => {
  const { visibility, accessOrganisationIds, acknowledgedVideoIds } = req.body ?? {}
  res.json(await service.publishCourse(courseId(req), getOrganisationId(req), { visibility, accessOrganisationIds, acknowledgedVideoIds }))
})

// "Beschikbaarheid wijzigen" of a live course, without publishing again (specs/009 FR-006).
courseRoutes.put('/courses/:id/availability', async (req, res) => {
  const { visibility, accessOrganisationIds, acknowledgedVideoIds } = req.body ?? {}
  res.json(await service.changeAvailability(courseId(req), getOrganisationId(req), { visibility, accessOrganisationIds, acknowledgedVideoIds }))
})

// Takes the live version off the Quests (specs/006 FR-016); no body is read.
courseRoutes.post('/courses/:id/unpublish', async (req, res) => {
  res.json(await service.unpublishCourse(courseId(req), getOrganisationId(req)))
})
