import { Router } from 'express'
import { config } from '../../config/env.js'
import { AppError, tooManyAttempts } from '../../lib/errors.js'
import { openStream } from '../../lib/sse.js'
import { notFoundHandler } from '../../middleware/errorHandler.js'
import * as service from './classroomService.js'
import { participantView } from './classroomViews.js'

// The phones of the participants (specs/017 contracts/api.md), mounted on /api/class before the
// CMS session: no login, no account, no personal data (FR-020, FR-050). A participant is only a
// random key in the first-party cookie cls_p, shared by all tabs of one browser (research R5).
export const participantRoutes = Router()

export const PARTICIPANT_COOKIE = 'cls_p'
const MAX_STREAMS_PER_PARTICIPANT = 5
const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

const cookieOptions = () => ({
  httpOnly: true,
  secure: config.COOKIE_SECURE,
  sameSite: 'strict',
  path: '/api/class',
})

/** Own CSRF rule for the phone page: together with SameSite=Strict it blocks cross-site posts. */
export function participantCsrf(req, _res, next) {
  if (WRITE_METHODS.has(req.method) && req.get('X-Requested-With') !== 'class') {
    return next(new AppError(403, 'csrf_header_missing', 'Dit verzoek is geweigerd.'))
  }
  next()
}

const tokenOf = (req) => req.cookies?.[PARTICIPANT_COOKIE]

participantRoutes.post('/join', (req, res) => {
  const { sessionId, token } = service.join(req.body?.code, tokenOf(req), req.ip)
  res.cookie(PARTICIPANT_COOKIE, token, cookieOptions())
  res.json({ sessionId })
})

// Live snapshots for one phone (research R2). Without a valid key: one `ended` event with the reason.
participantRoutes.get('/sessions/:sessionId/events', (req, res) => {
  const token = tokenOf(req)
  let session
  try {
    session = service.participantSession(req.params.sessionId)
  } catch {
    session = undefined
  }
  if (session?.hasParticipant(token) && session.participants.get(token).openStreams >= MAX_STREAMS_PER_PARTICIPANT) {
    throw tooManyAttempts()
  }

  let unsubscribe = () => {}
  const stream = openStream(req, res, {
    onClose: () => {
      unsubscribe()
      session?.streamClosed(token)
    },
  })
  if (!session) {
    stream.send('ended', { reason: 'ended' })
    return stream.close()
  }
  if (!session.hasParticipant(token)) {
    session = undefined
    stream.send('ended', { reason: 'not_joined' })
    return stream.close()
  }

  session.streamOpened(token)
  stream.send('state', { state: participantView(session, token) })
  unsubscribe = service.store.subscribe(session.id, {
    onState: (current) => stream.send('state', { state: participantView(current, token) }),
    onEnded: () => {
      stream.send('ended', { reason: 'ended' })
      stream.close()
    },
  })
})

participantRoutes.post('/sessions/:sessionId/votes', (req, res) => {
  res.status(201).json(service.vote(req.params.sessionId, tokenOf(req), req.body?.answerId))
})

participantRoutes.use(notFoundHandler)
