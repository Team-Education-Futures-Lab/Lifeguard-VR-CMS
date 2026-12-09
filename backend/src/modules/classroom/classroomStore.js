import { generateSessionCode, generateSessionId } from '../../lib/codes.js'
import { ClassSession } from './classroomSession.js'

// All classroom lessons, only in the memory of this process (specs/017 research R1). An ended
// session is removed at once; a restart of the API removes all of them.

const BROADCAST_INTERVAL_MS = 250
const SWEEP_INTERVAL_MS = 10 * 1000

const byId = new Map()
const byCode = new Map()
// Per session: subscribers { onState(session), onEnded(summary) }, long-poll waiters and broadcast state.
const subscribers = new Map()
const waiters = new Map()
const broadcasts = new Map()
let sweepTimer = null
let onExpired = null

export function create({ organisationId, content }) {
  let code
  do code = generateSessionCode()
  while (byCode.has(code))
  const session = new ClassSession({ id: generateSessionId(), code, organisationId, content })
  session.onChange = changed
  byId.set(session.id, session)
  byCode.set(code, session.id)
  subscribers.set(session.id, new Set())
  waiters.set(session.id, new Set())
  broadcasts.set(session.id, { lastAt: 0, timer: null, queued: false, lastActive: 0, lastConnected: true })
  startSweep()
  return session
}

export function get(id) {
  return byId.get(id)
}

export function getByCode(code) {
  const id = byCode.get(code)
  return id ? byId.get(id) : undefined
}

export function listByOrganisation(organisationId) {
  return [...byId.values()].filter((session) => session.organisationId === organisationId)
}

export function countByOrganisation(organisationId) {
  return listByOrganisation(organisationId).length
}

/** Snapshots go to the subscribers; long-poll waiters are woken at once (research R3). */
function changed(session) {
  for (const wake of waiters.get(session.id) ?? []) wake()
  scheduleBroadcast(session)
}

/** At most one broadcast per 250 ms per session; changes in between are merged (research R11). */
function scheduleBroadcast(session) {
  const state = broadcasts.get(session.id)
  if (!state || state.queued) return
  state.queued = true
  const wait = Math.max(0, state.lastAt + BROADCAST_INTERVAL_MS - Date.now())
  state.timer = setTimeout(() => {
    state.queued = false
    state.timer = null
    state.lastAt = Date.now()
    const current = byId.get(session.id)
    if (!current) return
    for (const subscriber of subscribers.get(session.id) ?? []) subscriber.onState(current)
  }, wait)
  state.timer.unref?.()
}

export function subscribe(id, subscriber) {
  const set = subscribers.get(id)
  if (!set) return () => {}
  set.add(subscriber)
  return () => set.delete(subscriber)
}

/**
 * Resolves when the revision is higher than `after`, the session ends, or after `timeoutMs`
 * (long-polling of the Quest, research R3).
 */
export function waitForRevision(id, after, timeoutMs) {
  const session = byId.get(id)
  if (!session || session.revision > after) return Promise.resolve()
  return new Promise((resolve) => {
    const set = waiters.get(id)
    const timer = setTimeout(done, timeoutMs)
    function done() {
      clearTimeout(timer)
      set?.delete(done)
      resolve()
    }
    set.add(done)
  })
}

/** Ends a session: the last snapshot with the summary, then nothing of it remains (FR-016, FR-052). */
export function end(id) {
  const session = byId.get(id)
  if (!session) return null
  const summary = session.end()
  byId.delete(id)
  byCode.delete(session.code)
  const state = broadcasts.get(id)
  if (state?.timer) clearTimeout(state.timer)
  broadcasts.delete(id)
  for (const wake of waiters.get(id) ?? []) wake()
  waiters.delete(id)
  const set = subscribers.get(id) ?? new Set()
  subscribers.delete(id)
  for (const subscriber of set) subscriber.onEnded(session, summary)
  if (byId.size === 0) stopSweep()
  return { session, summary }
}

/** Registers what ends an expired session (the service, so it can log and notify). */
export function setExpiryHandler(handler) {
  onExpired = handler
}

/**
 * Every 10 s: ends expired sessions (FR-004c/d) and sends a new snapshot when the Quest connection
 * or the number of present participants changed (FR-015, "x van y").
 */
export function sweep(now = Date.now()) {
  for (const session of [...byId.values()]) {
    if (session.isExpired(now)) {
      if (onExpired) onExpired(session.id)
      else end(session.id)
      continue
    }
    const state = broadcasts.get(session.id)
    const active = session.activeParticipantCount(now)
    const connected = session.questConnected(now)
    if (state && (state.lastActive !== active || state.lastConnected !== connected)) {
      state.lastActive = active
      state.lastConnected = connected
      session.bump()
    }
  }
}

function startSweep() {
  if (sweepTimer) return
  sweepTimer = setInterval(() => sweep(), SWEEP_INTERVAL_MS)
  sweepTimer.unref?.()
}

function stopSweep() {
  clearInterval(sweepTimer)
  sweepTimer = null
}

export function size() {
  return byId.size
}

/** For tests: forgets everything without notifying anyone. */
export function resetForTests() {
  for (const session of byId.values()) session.dispose()
  for (const state of broadcasts.values()) clearTimeout(state.timer)
  for (const set of waiters.values()) for (const wake of set) wake()
  byId.clear()
  byCode.clear()
  subscribers.clear()
  waiters.clear()
  broadcasts.clear()
  stopSweep()
}
