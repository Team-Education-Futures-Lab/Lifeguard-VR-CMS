import { config } from '../../config/env.js'
import {
  alreadyVoted,
  classSessionAlreadyStarted,
  classSessionFull,
  classSessionNotStarted,
  invalidAnswer,
  invalidQuestion,
  notJoined,
  questionNotOpen,
  validationError,
} from '../../lib/errors.js'
import { computeResults, percentCorrect } from './classroomResults.js'

export const VOTING_SECONDS = [15, 30, 45, 60]
const DEFAULT_VOTING_SECONDS = 30
// A participant or the Quest without contact for this long no longer counts as present (FR-015).
export const PRESENCE_MS = 30 * 1000
// The phones go back to "Kijk mee…" this long after the player chose (contracts/api.md).
export const ANSWERED_VISIBLE_MS = 10 * 1000

/**
 * One classroom lesson, only in memory (specs/017 data-model.md, research R1, R15). No I/O: the
 * store calls `onChange` after every change to send new snapshots. Times are milliseconds since the
 * epoch (Date.now()), so tests can use fake timers.
 */
export class ClassSession {
  constructor({
    id,
    code,
    organisationId,
    content,
    maxParticipants = config.CLASSROOM_MAX_PARTICIPANTS,
    questIdleMs = config.CLASSROOM_QUEST_IDLE_MINUTES * 60 * 1000,
    maxAgeMs = config.CLASSROOM_MAX_HOURS * 60 * 60 * 1000,
  }) {
    this.id = id
    this.code = code
    this.organisationId = organisationId
    this.courseId = content.courseId
    this.versionNumber = content.versionNumber
    this.courseName = content.courseName
    this.questions = content.questions
    this.status = 'lobby'
    this.votingSeconds = DEFAULT_VOTING_SECONDS
    this.createdAt = Date.now()
    this.startedAt = null
    this.lastQuestContactAt = this.createdAt
    this.questWaiting = 0
    this.revision = 0
    this.participants = new Map()
    this.moments = []
    this.peakParticipants = 0
    this.ended = false
    this.onChange = null
    this.maxParticipants = maxParticipants
    this.questIdleMs = questIdleMs
    this.maxAgeMs = maxAgeMs
    this.closeTimer = null
    this.answeredTimer = null
  }

  /** Every change: a new revision and new snapshots for everyone (research R3, R11). */
  bump() {
    this.revision += 1
    this.onChange?.(this)
  }

  get currentMoment() {
    return this.moments.at(-1) ?? null
  }

  start() {
    if (this.status !== 'lobby') throw classSessionAlreadyStarted()
    this.status = 'started'
    this.startedAt = Date.now()
    this.bump()
  }

  // --- participants -------------------------------------------------------------------------

  /** True for a new participant, false when the key already joined; throws when full (FR-024). */
  join(token) {
    const existing = this.participants.get(token)
    if (existing) {
      existing.lastSeenAt = Date.now()
      return false
    }
    if (this.participants.size >= this.maxParticipants) throw classSessionFull()
    this.participants.set(token, { joinedAt: Date.now(), lastSeenAt: Date.now(), openStreams: 0 })
    this.peakParticipants = Math.max(this.peakParticipants, this.participants.size)
    this.bump()
    return true
  }

  hasParticipant(token) {
    return typeof token === 'string' && this.participants.has(token)
  }

  touchParticipant(token) {
    const participant = this.participants.get(token)
    if (participant) participant.lastSeenAt = Date.now()
  }

  streamOpened(token) {
    const participant = this.participants.get(token)
    if (!participant) return
    participant.openStreams += 1
    participant.lastSeenAt = Date.now()
  }

  streamClosed(token) {
    const participant = this.participants.get(token)
    if (!participant) return
    participant.openStreams = Math.max(0, participant.openStreams - 1)
    participant.lastSeenAt = Date.now()
  }

  /** Participants with an open stream or a request in the last 30 s: the "y" in "x van y". */
  activeParticipantCount(now = Date.now()) {
    let count = 0
    for (const participant of this.participants.values()) {
      if (participant.openStreams > 0 || now - participant.lastSeenAt < PRESENCE_MS) count += 1
    }
    return count
  }

  // --- the Quest ------------------------------------------------------------------------------

  touchQuest() {
    this.lastQuestContactAt = Date.now()
  }

  /** False after 30 s without a request of the Quest, unless a long-poll is waiting (FR-015). */
  questConnected(now = Date.now()) {
    return this.questWaiting > 0 || now - this.lastQuestContactAt < PRESENCE_MS
  }

  /** 15 minutes without the Quest or 3 hours after the start (FR-004c, FR-004d). */
  isExpired(now = Date.now()) {
    const idle = this.questWaiting === 0 && now - this.lastQuestContactAt >= this.questIdleMs
    return idle || now - this.createdAt >= this.maxAgeMs
  }

  // --- question moments -----------------------------------------------------------------------

  openQuestion(stepId) {
    if (this.status !== 'started') throw classSessionNotStarted()
    const question = this.questions.get(stepId)
    if (!question || question.answers.length === 0) throw invalidQuestion()
    if (this.currentMoment?.phase === 'open') this.#close('next_question', false)
    clearTimeout(this.answeredTimer)

    const openedAt = Date.now()
    const moment = {
      index: this.moments.length + 1,
      stepId,
      question,
      phase: 'open',
      openedAt,
      closesAt: openedAt + this.votingSeconds * 1000,
      closedAt: null,
      closedBy: null,
      votes: new Map(),
      results: null,
      percentCorrect: null,
      playerAnswerId: null,
      answeredAt: null,
    }
    this.moments.push(moment)
    this.closeTimer = setTimeout(() => this.#close('timer'), moment.closesAt - openedAt)
    this.closeTimer.unref?.()
    this.bump()
    return moment
  }

  /** The first choice of a participant counts; a second one is refused (FR-023). */
  vote(token, answerId) {
    const participant = this.participants.get(token)
    if (!participant) throw notJoined()
    participant.lastSeenAt = Date.now()
    const moment = this.currentMoment
    if (!moment || moment.phase !== 'open') throw questionNotOpen()
    if (!moment.question.answers.some((answer) => answer.id === answerId)) throw invalidAnswer()
    if (moment.votes.has(token)) throw alreadyVoted()
    moment.votes.set(token, answerId)
    this.bump()
  }

  /** "Stemmen sluiten" by the teacher (FR-012); only while a moment is open. */
  closeVoting(by) {
    if (this.currentMoment?.phase !== 'open') throw questionNotOpen()
    this.#close(by)
  }

  /**
   * The answer the player chose (FR-033). Normally after closing; arriving while the moment is
   * still open (clock difference) it closes the moment first, so the lesson never gets stuck (FR-028).
   */
  playerAnswer(answerId) {
    const moment = this.currentMoment
    if (!moment || moment.phase === 'answered') throw questionNotOpen()
    if (!moment.question.answers.some((answer) => answer.id === answerId)) throw invalidAnswer()
    if (moment.phase === 'open') this.#close('player', false)
    moment.phase = 'answered'
    moment.playerAnswerId = answerId
    moment.answeredAt = Date.now()
    // The phones return to "Kijk mee…" after a while; that needs a new snapshot.
    this.answeredTimer = setTimeout(() => this.bump(), ANSWERED_VISIBLE_MS)
    this.answeredTimer.unref?.()
    this.bump()
  }

  setVotingSeconds(seconds) {
    if (!VOTING_SECONDS.includes(seconds)) {
      throw validationError({ seconds: 'Kies 15, 30, 45 of 60 seconden.' })
    }
    this.votingSeconds = seconds
    this.bump()
  }

  #close(by, notify = true) {
    const moment = this.currentMoment
    clearTimeout(this.closeTimer)
    this.closeTimer = null
    moment.phase = 'closed'
    moment.closedAt = Date.now()
    moment.closedBy = by
    moment.results = computeResults(moment.question.answers, moment.votes)
    moment.percentCorrect = percentCorrect(moment.question.answers, moment.votes)
    if (notify) this.bump()
  }

  // --- end ------------------------------------------------------------------------------------

  /** Closes an open moment and returns the summary per moment in playing order (FR-016). */
  end() {
    if (this.currentMoment?.phase === 'open') this.#close('session_end', false)
    this.ended = true
    this.dispose()
    return this.summary()
  }

  summary() {
    return this.moments.map((moment) => {
      const answers = moment.question.answers
      const chosen = answers.find((answer) => answer.id === moment.playerAnswerId) ?? null
      return {
        momentIndex: moment.index,
        text: moment.question.text,
        hasCorrectAnswer: answers.some((answer) => answer.isCorrect),
        percentCorrect: moment.percentCorrect,
        playerAnswerLetter: chosen?.letter ?? null,
        playerCorrect: chosen ? chosen.isCorrect : null,
      }
    })
  }

  dispose() {
    clearTimeout(this.closeTimer)
    clearTimeout(this.answeredTimer)
    this.closeTimer = null
    this.answeredTimer = null
  }
}
