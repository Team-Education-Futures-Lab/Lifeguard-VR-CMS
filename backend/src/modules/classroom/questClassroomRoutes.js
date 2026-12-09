import { Router } from 'express'
import { getQuestOrganisationId } from '../../middleware/requireQuest.js'
import { notFoundHandler } from '../../middleware/errorHandler.js'
import * as service from './classroomService.js'

// Classroom lessons for the Quest (specs/017 contracts/quest-api-classroom.md), mounted on
// /api/quest/v1/class-sessions behind requireQuest: the link code as Bearer, no cookies, no CSRF.
// A proposal until the Quest app confirms it; then it moves into specs/007 quest-api.md (T068).
export const questClassroomRoutes = Router()

/** `after` as a non-negative whole number, otherwise null (answer at once). */
function afterParam(raw) {
  return typeof raw === 'string' && /^\d{1,9}$/.test(raw) ? Number(raw) : null
}

questClassroomRoutes.post('/', async (req, res) => {
  res.status(201).json({ classSession: await service.startSession(getQuestOrganisationId(req), req.body) })
})

questClassroomRoutes.get('/:sessionId', async (req, res) => {
  const view = await service.getForQuest(getQuestOrganisationId(req), req.params.sessionId, afterParam(req.query.after))
  res.json({ classSession: view })
})

questClassroomRoutes.post('/:sessionId/questions', (req, res) => {
  res.status(201).json({ classSession: service.openQuestion(getQuestOrganisationId(req), req.params.sessionId, req.body?.stepId) })
})

questClassroomRoutes.post('/:sessionId/questions/current/player-answer', (req, res) => {
  res.json({ classSession: service.playerAnswer(getQuestOrganisationId(req), req.params.sessionId, req.body?.answerId) })
})

questClassroomRoutes.delete('/:sessionId', (req, res) => {
  service.endByQuest(getQuestOrganisationId(req), req.params.sessionId)
  res.status(204).end()
})

questClassroomRoutes.use(notFoundHandler)
