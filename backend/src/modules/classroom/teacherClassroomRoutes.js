import { Router } from 'express'
import { notFoundHandler } from '../../middleware/errorHandler.js'
import { getOrganisationId } from '../../middleware/requireOrganisation.js'
import { isValidSessionId } from '../../lib/codes.js'
import { openStream } from '../../lib/sse.js'
import * as service from './classroomService.js'
import { teacherView } from './classroomViews.js'

// The school screen of the teacher (specs/017 contracts/api.md), mounted on
// /api/organisation/class-sessions behind the CMS session (requireOrganisation). The organisation
// always comes from the session, never from the request (FR-010).
export const teacherClassroomRoutes = Router()

teacherClassroomRoutes.get('/', (req, res) => {
  res.json({ classSessions: service.listSessions(getOrganisationId(req)) })
})

teacherClassroomRoutes.get('/:sessionId', (req, res) => {
  res.json({ classSession: service.getForTeacher(getOrganisationId(req), req.params.sessionId) })
})

// Live snapshots (research R2). A session that is gone (or of another organisation) gives one
// `ended` event without data, so the page can say "Deze les is afgelopen."
teacherClassroomRoutes.get('/:sessionId/events', (req, res) => {
  const organisationId = getOrganisationId(req)
  const id = req.params.sessionId
  const session = isValidSessionId(id) ? service.store.get(id) : undefined
  let unsubscribe = () => {}
  const stream = openStream(req, res, { onClose: () => unsubscribe() })
  if (!session || session.organisationId !== organisationId) {
    stream.send('ended', { classSession: null })
    return stream.close()
  }
  stream.send('state', { classSession: teacherView(session) })
  unsubscribe = service.store.subscribe(id, {
    onState: (current) => stream.send('state', { classSession: teacherView(current) }),
    onEnded: (ended, summary) => {
      stream.send('ended', { classSession: teacherView(ended, Date.now(), summary) })
      stream.close()
    },
  })
})

teacherClassroomRoutes.post('/:sessionId/start', (req, res) => {
  res.json({ classSession: service.startLesson(getOrganisationId(req), req.params.sessionId) })
})

teacherClassroomRoutes.post('/:sessionId/close-voting', (req, res) => {
  res.json({ classSession: service.closeVoting(getOrganisationId(req), req.params.sessionId) })
})

teacherClassroomRoutes.put('/:sessionId/voting-duration', (req, res) => {
  res.json({ classSession: service.setVotingSeconds(getOrganisationId(req), req.params.sessionId, req.body?.seconds) })
})

teacherClassroomRoutes.post('/:sessionId/end', (req, res) => {
  res.json({ classSession: service.endByTeacher(getOrganisationId(req), req.params.sessionId) })
})

teacherClassroomRoutes.use(notFoundHandler)
