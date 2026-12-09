// The school screen of a classroom lesson (specs/017 contracts/api.md).
import { api } from './client'

const BASE = '/api/organisation/class-sessions'

export async function listClassSessions() {
  return (await api(BASE)).classSessions
}

export async function getClassSession(id) {
  return (await api(`${BASE}/${encodeURIComponent(id)}`)).classSession
}

export async function startLesson(id) {
  return (await api(`${BASE}/${encodeURIComponent(id)}/start`, { method: 'POST' })).classSession
}

export async function closeVoting(id) {
  return (await api(`${BASE}/${encodeURIComponent(id)}/close-voting`, { method: 'POST' })).classSession
}

export async function setVotingDuration(id, seconds) {
  return (await api(`${BASE}/${encodeURIComponent(id)}/voting-duration`, { method: 'PUT', body: { seconds } })).classSession
}

export async function endLesson(id) {
  return (await api(`${BASE}/${encodeURIComponent(id)}/end`, { method: 'POST' })).classSession
}

/**
 * Live snapshots over server-sent events (research R2). The browser reconnects by itself after an
 * error; `ended` closes the stream for good. Returns { close }.
 */
export function openClassSessionEvents(id, { onState, onEnded, onError, onOpen }) {
  const source = new EventSource(`${BASE}/${encodeURIComponent(id)}/events`)
  source.addEventListener('state', (event) => onState?.(JSON.parse(event.data).classSession, Date.now()))
  source.addEventListener('ended', (event) => {
    source.close()
    onEnded?.(JSON.parse(event.data).classSession)
  })
  source.onerror = () => onError?.()
  source.onopen = () => onOpen?.()
  return { close: () => source.close() }
}
