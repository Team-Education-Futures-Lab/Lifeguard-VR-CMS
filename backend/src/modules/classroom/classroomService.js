import { config } from '../../config/env.js'
import { generateParticipantToken, isValidSessionId, normalizeSessionCode } from '../../lib/codes.js'
import {
  classSessionEnded,
  classSessionNotFound,
  invalidAnswer,
  invalidQuestion,
  notFound,
  notJoined,
  tooManyAttempts,
  tooManyClassSessions,
  validationError,
} from '../../lib/errors.js'
import { createRateLimiter } from '../../lib/rateLimiter.js'
import { loadClassroomContent } from './classroomContent.js'
import * as store from './classroomStore.js'
import { listItemView, questView, teacherView } from './classroomViews.js'

/** How long a long-poll of the Quest waits for a change (research R3); tests make it shorter. */
export const timing = { longPollMs: 20 * 1000 }

const MINUTE = 60 * 1000
const limiters = {
  starts: createRateLimiter({ limit: config.CLASSROOM_STARTS_PER_HOUR_PER_ORG, windowMs: 60 * MINUTE }),
  joins: createRateLimiter({ limit: config.CLASSROOM_JOINS_PER_MINUTE_PER_IP, windowMs: MINUTE }),
  badCodes: createRateLimiter({ limit: config.CLASSROOM_BAD_CODES_PER_MINUTE_PER_IP, windowMs: MINUTE }),
  votes: createRateLimiter({ limit: config.CLASSROOM_VOTES_PER_MINUTE, windowMs: MINUTE }),
}

/** Events only, never codes, ids, keys or addresses (research R20). Off in tests unless a test turns it on. */
export const logging = { enabled: config.NODE_ENV !== 'test' }
function log(message, data) {
  if (logging.enabled) console.info(`[classroom] ${message}`, JSON.stringify(data))
}

const isPositiveInteger = (value) => Number.isInteger(value) && value > 0

store.setExpiryHandler((id) => endSession(id, 'expired'))

// --- the Quest (contracts/quest-api-classroom.md) ---------------------------------------------

export async function startSession(organisationId, body) {
  const courseId = body?.courseId
  const versionNumber = body?.versionNumber
  const fields = {}
  if (!isPositiveInteger(courseId)) fields.courseId = 'Geef het id van de cursus.'
  if (!isPositiveInteger(versionNumber)) fields.versionNumber = 'Geef het versienummer.'
  if (Object.keys(fields).length > 0) throw validationError(fields)

  if (store.countByOrganisation(organisationId) >= config.CLASSROOM_MAX_OPEN_SESSIONS_PER_ORG) throw tooManyClassSessions()
  const content = await loadClassroomContent(organisationId, courseId, versionNumber)
  if (!limiters.starts.hit(String(organisationId))) throw tooManyClassSessions()

  const session = store.create({ organisationId, content })
  log('class session started', { organisationId, questions: content.questions.size })
  return questView(session)
}

/** A session of this Quest: a wrong shape or another organisation is 404, a gone session 410. */
function questSession(organisationId, id) {
  if (!isValidSessionId(id)) throw notFound()
  const session = store.get(id)
  if (!session) throw classSessionEnded()
  if (session.organisationId !== organisationId) throw notFound()
  session.touchQuest()
  return session
}

/** Long-poll: waits up to 20 s for a revision above `after` (research R3); without `after` at once. */
export async function getForQuest(organisationId, id, after) {
  const session = questSession(organisationId, id)
  if (after !== null) {
    session.questWaiting += 1
    try {
      await store.waitForRevision(id, after, timing.longPollMs)
    } finally {
      session.questWaiting -= 1
    }
  }
  const current = store.get(id)
  if (!current) throw classSessionEnded()
  current.touchQuest()
  return questView(current)
}

export function openQuestion(organisationId, id, stepId) {
  const session = questSession(organisationId, id)
  if (!isPositiveInteger(stepId)) throw invalidQuestion()
  session.openQuestion(stepId)
  return questView(session)
}

export function playerAnswer(organisationId, id, answerId) {
  const session = questSession(organisationId, id)
  if (!isPositiveInteger(answerId)) throw invalidAnswer()
  session.playerAnswer(answerId)
  return questView(session)
}

export function endByQuest(organisationId, id) {
  questSession(organisationId, id)
  endSession(id, 'quest')
}

/** Ends a session for every reason (Quest, teacher, expired); afterwards nothing remains (FR-052). */
export function endSession(id, reason) {
  const result = store.end(id)
  if (!result) return null
  const { session, summary } = result
  log('class session ended', {
    organisationId: session.organisationId,
    reason,
    moments: session.moments.length,
    peakParticipants: session.peakParticipants,
  })
  return { session, summary }
}

// --- the teacher (contracts/api.md, /api/organisation/class-sessions) --------------------------

/** A session of this organisation; anything else (shape, gone, other organisation) is 404. */
export function teacherSession(organisationId, id) {
  const session = isValidSessionId(id) ? store.get(id) : undefined
  if (!session || session.organisationId !== organisationId) throw notFound()
  return session
}

export function listSessions(organisationId) {
  return store
    .listByOrganisation(organisationId)
    .sort((x, y) => y.createdAt - x.createdAt)
    .map((session) => listItemView(session))
}

export function getForTeacher(organisationId, id) {
  return teacherView(teacherSession(organisationId, id))
}

export function startLesson(organisationId, id) {
  const session = teacherSession(organisationId, id)
  session.start()
  return teacherView(session)
}

export function closeVoting(organisationId, id) {
  const session = teacherSession(organisationId, id)
  session.closeVoting('teacher')
  return teacherView(session)
}

export function setVotingSeconds(organisationId, id, seconds) {
  const session = teacherSession(organisationId, id)
  session.setVotingSeconds(seconds)
  return teacherView(session)
}

export function endByTeacher(organisationId, id) {
  teacherSession(organisationId, id)
  const { session, summary } = endSession(id, 'teacher')
  return teacherView(session, Date.now(), summary)
}

// --- the phones (contracts/api.md, /api/class) -------------------------------------------------

/**
 * Joins with the 6-digit code. The same message for an unknown, ended or wrongly typed code, so a
 * guess learns nothing (FR-024). A key that already belongs to this session is reused (FR-026).
 * Returns { sessionId, token }.
 */
export function join(rawCode, existingToken, address) {
  if (!limiters.joins.hit(address) || limiters.badCodes.isBlocked(address)) throw tooManyAttempts()
  const code = normalizeSessionCode(rawCode)
  const session = code ? store.getByCode(code) : undefined
  if (!session) {
    if (!limiters.badCodes.hit(address)) throw tooManyAttempts()
    throw classSessionNotFound()
  }
  const token = session.hasParticipant(existingToken) ? existingToken : generateParticipantToken()
  session.join(token)
  return { sessionId: session.id, token }
}

/** The session of a phone, or 410 when it is gone. */
export function participantSession(id) {
  const session = isValidSessionId(id) ? store.get(id) : undefined
  if (!session) throw classSessionEnded()
  return session
}

export function vote(id, token, answerId) {
  const session = participantSession(id)
  if (!session.hasParticipant(token)) throw notJoined()
  if (!limiters.votes.hit(token)) throw tooManyAttempts()
  if (!isPositiveInteger(answerId)) throw invalidAnswer()
  session.vote(token, answerId)
  return { answerId }
}

export { store }

/** For tests: forgets all sessions and limiter windows. */
export function resetForTests() {
  store.resetForTests()
  for (const limiter of Object.values(limiters)) limiter.reset()
  timing.longPollMs = 20 * 1000
  logging.enabled = config.NODE_ENV !== 'test'
}

/** For tests: the sizes of the limiter windows (FR-052). */
export function limiterSizes() {
  return Object.fromEntries(Object.entries(limiters).map(([name, limiter]) => [name, limiter.size()]))
}
