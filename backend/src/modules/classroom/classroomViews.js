import { ANSWERED_VISIBLE_MS } from './classroomSession.js'

/**
 * What each role sees of a session (specs/017 research R12). One source, filtered on the server, so
 * nothing leaks through the network tab of a browser: the phones never see counts while voting is
 * open, and nobody ever sees who chose what (FR-012, FR-051).
 */

const iso = (ms) => (ms === null || ms === undefined ? null : new Date(ms).toISOString())

/** The Quest (contracts/quest-api-classroom.md, GET /class-sessions/:sessionId). */
export function questView(session, now = Date.now()) {
  const moment = session.currentMoment
  return {
    id: session.id,
    code: session.code,
    status: session.status,
    revision: session.revision,
    serverTime: iso(now),
    votingSeconds: session.votingSeconds,
    participantCount: session.activeParticipantCount(now),
    question: moment
      ? {
          momentIndex: moment.index,
          stepId: moment.stepId,
          phase: moment.phase,
          closesAt: iso(moment.closesAt),
          remainingMs: moment.phase === 'open' ? Math.max(0, moment.closesAt - now) : 0,
          votedCount: moment.votes.size,
          results: moment.phase === 'open' ? null : moment.results,
          playerAnswerId: moment.playerAnswerId,
        }
      : null,
  }
}

/** The school screen of the teacher (contracts/api.md, "Momentopname docent"). */
export function teacherView(session, now = Date.now(), summary = null) {
  const moment = session.currentMoment
  const active = session.activeParticipantCount(now)
  return {
    id: session.id,
    code: session.code,
    joinUrl: `/join/${session.code}`,
    courseName: session.courseName,
    status: session.status,
    revision: session.revision,
    serverTime: iso(now),
    votingSeconds: session.votingSeconds,
    participantCount: active,
    questConnected: session.questConnected(now),
    question: moment
      ? {
          momentIndex: moment.index,
          text: moment.question.text,
          feedback: moment.question.feedback,
          answers: moment.question.answers.map(({ id, letter, text, isCorrect }) => ({ id, letter, text, isCorrect })),
          phase: moment.phase,
          closesAt: iso(moment.closesAt),
          votedCount: moment.votes.size,
          eligibleCount: Math.max(active, moment.votes.size),
          results: moment.phase === 'open' ? null : moment.results,
          playerAnswerId: moment.playerAnswerId,
        }
      : null,
    summary,
  }
}

/** One line in the list of running sessions (contracts/api.md, GET /class-sessions). */
export function listItemView(session, now = Date.now()) {
  return {
    id: session.id,
    code: session.code,
    courseName: session.courseName,
    createdAt: iso(session.createdAt),
    status: session.status,
    participantCount: session.activeParticipantCount(now),
  }
}

/** A phone (contracts/api.md, "Momentopname meespeler"): only its own choice, no counts while open. */
export function participantView(session, token, now = Date.now()) {
  const moment = session.currentMoment
  const hidden = !moment || (moment.phase === 'answered' && now - moment.answeredAt >= ANSWERED_VISIBLE_MS)
  return {
    status: session.status,
    serverTime: iso(now),
    question: hidden
      ? null
      : {
          momentIndex: moment.index,
          phase: moment.phase,
          closesAt: iso(moment.closesAt),
          answers: moment.question.answers.map(({ id, letter, text }) => ({ id, letter, text })),
          myAnswerId: moment.votes.get(token) ?? null,
          results: moment.phase === 'open' || !moment.results ? null : moment.results.map(({ answerId, percent }) => ({ answerId, percent })),
          correctAnswerIds: moment.phase === 'answered' ? moment.question.answers.filter((a) => a.isCorrect).map((a) => a.id) : null,
          playerAnswerId: moment.phase === 'answered' ? moment.playerAnswerId : null,
          feedback: moment.phase === 'answered' ? moment.question.feedback : null,
        },
  }
}
