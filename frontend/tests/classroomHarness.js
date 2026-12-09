import { vi } from 'vitest'

/** A fake EventSource: tests push `state` and `ended` events with emit(). */
export class FakeEventSource {
  static instances = []

  constructor(url) {
    this.url = url
    this.listeners = {}
    this.closed = false
    this.onerror = null
    this.onopen = null
    FakeEventSource.instances.push(this)
  }

  addEventListener(type, fn) {
    if (!this.listeners[type]) this.listeners[type] = []
    this.listeners[type].push(fn)
  }

  emit(type, data) {
    for (const fn of this.listeners[type] ?? []) fn({ data: JSON.stringify(data) })
  }

  fail() {
    this.onerror?.()
  }

  open() {
    this.onopen?.()
  }

  close() {
    this.closed = true
  }

  static last() {
    return FakeEventSource.instances.at(-1)
  }
}

export function installEventSource() {
  FakeEventSource.instances = []
  vi.stubGlobal('EventSource', FakeEventSource)
}

const NOW = '2026-12-09T10:00:00.000Z'

/** A snapshot of the teacher (specs/017 contracts/api.md) with overrides. */
export function teacherState(overrides = {}) {
  return {
    id: 'q1Zk8sV0bTn3pXy2aLm9Qw',
    code: '482913',
    joinUrl: '/join/482913',
    courseName: 'Verdrinkingsherkenning',
    status: 'started',
    revision: 3,
    serverTime: NOW,
    votingSeconds: 30,
    participantCount: 2,
    questConnected: true,
    question: null,
    summary: null,
    ...overrides,
  }
}

export function teacherQuestion(overrides = {}) {
  return {
    momentIndex: 1,
    text: 'Wat doe je eerst?',
    feedback: 'Eerst alarmeren.',
    answers: [
      { id: 501, letter: 'A', text: 'Alarm slaan', isCorrect: true },
      { id: 502, letter: 'B', text: 'Springen', isCorrect: false },
    ],
    phase: 'open',
    closesAt: '2026-12-09T10:00:24.000Z',
    votedCount: 1,
    eligibleCount: 2,
    results: null,
    playerAnswerId: null,
    ...overrides,
  }
}

/** A snapshot of a phone (specs/017 contracts/api.md "Momentopname meespeler"). */
export function participantState(question = null, status = 'started') {
  return { status, serverTime: NOW, question }
}

export function participantQuestion(overrides = {}) {
  return {
    momentIndex: 1,
    phase: 'open',
    closesAt: '2026-12-09T10:00:24.000Z',
    answers: [
      { id: 501, letter: 'A', text: 'Alarm slaan' },
      { id: 502, letter: 'B', text: 'Springen' },
    ],
    myAnswerId: null,
    results: null,
    correctAnswerIds: null,
    playerAnswerId: null,
    feedback: null,
    ...overrides,
  }
}
