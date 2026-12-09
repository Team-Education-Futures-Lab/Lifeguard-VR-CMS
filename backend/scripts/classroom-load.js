#!/usr/bin/env node
// Load test for classroom lessons (specs/017 SC-002, SC-003, quickstart "Belasting"). No dependencies.
//
//   NODE_TLS_REJECT_UNAUTHORIZED=0 node backend/scripts/classroom-load.js \
//     --base https://localhost --link-code <code> --course <id> --version <n> \
//     --org-cookie "sid=<value>" --sessions 10 --participants 40
//
// Per lesson: a pretend Quest starts it, the teacher starts it (needs the sid cookie of a logged-in
// organisation), the participants join and read their event stream, three questions are opened and
// everybody votes. Measures the p95 from "question open" until every phone received it, and from
// "close" until the Quest sees the result. Exit code 1 when a p95 is 2 s or more, or on errors.
// Codes, ids and cookies are never printed.

function args() {
  const out = {}
  const list = process.argv.slice(2)
  for (let i = 0; i < list.length; i += 2) out[list[i].replace(/^--/, '')] = list[i + 1]
  return out
}

const opts = args()
for (const key of ['link-code', 'course', 'version', 'org-cookie']) {
  if (!opts[key]) {
    console.log('Gebruik: node backend/scripts/classroom-load.js --base https://localhost --link-code <code> --course <id> --version <n> --org-cookie "sid=..." [--sessions 10] [--participants 40]')
    process.exit(1)
  }
}

const base = (opts.base ?? 'https://localhost').replace(/\/$/, '')
const sessions = Number(opts.sessions ?? 10)
const participants = Number(opts.participants ?? 40)
const QUESTIONS = 3
const errors = []
const openLatencies = []
const resultLatencies = []

const questHeaders = { Authorization: `Bearer ${opts['link-code']}`, 'Content-Type': 'application/json' }
const teacherHeaders = { Cookie: opts['org-cookie'], 'X-Requested-With': 'cms', 'Content-Type': 'application/json' }

async function json(res, what) {
  if (!res.ok) throw new Error(`${what}: ${res.status}`)
  return res.status === 204 ? null : res.json()
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** Reads an event stream; calls onEvent(name, data) per message. Returns an AbortController. */
function stream(path, headers, onEvent) {
  const controller = new AbortController()
  ;(async () => {
    const res = await fetch(`${base}${path}`, { headers, signal: controller.signal })
    const decoder = new TextDecoder()
    let buffer = ''
    for await (const chunk of res.body) {
      buffer += decoder.decode(chunk, { stream: true })
      let index
      while ((index = buffer.indexOf('\n\n')) >= 0) {
        const block = buffer.slice(0, index)
        buffer = buffer.slice(index + 2)
        const event = /^event: (.+)$/m.exec(block)?.[1]
        const data = /^data: (.+)$/m.exec(block)?.[1]
        if (event) onEvent(event, JSON.parse(data))
      }
    }
  })().catch((err) => {
    if (err.name !== 'AbortError') errors.push(`stream: ${err.message}`)
  })
  return controller
}

class Phone {
  constructor() {
    this.cookie = null
    this.seen = new Map()
  }

  async join(code) {
    const res = await fetch(`${base}/api/class/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'class' },
      body: JSON.stringify({ code }),
    })
    const body = await json(res, 'join')
    this.cookie = res.headers.get('set-cookie').split(';')[0]
    this.sessionId = body.sessionId
    this.controller = stream(`/api/class/sessions/${this.sessionId}/events`, { Cookie: this.cookie }, (event, data) => {
      const q = data.state?.question
      if (event === 'state' && q?.phase === 'open' && !this.seen.has(q.momentIndex)) {
        this.seen.set(q.momentIndex, Date.now())
        this.vote(q.answers[Math.floor(Math.random() * q.answers.length)].id)
      }
    })
  }

  async vote(answerId) {
    const res = await fetch(`${base}/api/class/sessions/${this.sessionId}/votes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'class', Cookie: this.cookie },
      body: JSON.stringify({ answerId }),
    })
    if (res.status !== 201) errors.push(`vote: ${res.status}`)
  }
}

async function lesson(questions) {
  const { classSession } = await json(
    await fetch(`${base}/api/quest/v1/class-sessions`, {
      method: 'POST',
      headers: questHeaders,
      body: JSON.stringify({ courseId: Number(opts.course), versionNumber: Number(opts.version) }),
    }),
    'start',
  )
  const id = classSession.id
  const phones = Array.from({ length: participants }, () => new Phone())
  for (const p of phones) await p.join(classSession.code)
  await json(await fetch(`${base}/api/organisation/class-sessions/${id}/start`, { method: 'POST', headers: teacherHeaders }), 'teacher start')

  for (let i = 0; i < QUESTIONS; i++) {
    const step = questions[i % questions.length]
    const opened = Date.now()
    const { classSession: open } = await json(
      await fetch(`${base}/api/quest/v1/class-sessions/${id}/questions`, { method: 'POST', headers: questHeaders, body: JSON.stringify({ stepId: step.id }) }),
      'open question',
    )
    const moment = open.question.momentIndex
    const deadline = Date.now() + 10000
    while (phones.some((p) => !p.seen.has(moment)) && Date.now() < deadline) await sleep(20)
    for (const p of phones) {
      if (p.seen.has(moment)) openLatencies.push(p.seen.get(moment) - opened)
      else errors.push('a phone never saw the question')
    }
    await sleep(1000)
    const closing = Date.now()
    await json(await fetch(`${base}/api/organisation/class-sessions/${id}/close-voting`, { method: 'POST', headers: teacherHeaders }), 'close')
    const { classSession: closed } = await json(await fetch(`${base}/api/quest/v1/class-sessions/${id}`, { headers: questHeaders }), 'quest state')
    if (!closed.question.results) errors.push('no results for the Quest')
    resultLatencies.push(Date.now() - closing)
    await json(
      await fetch(`${base}/api/quest/v1/class-sessions/${id}/questions/current/player-answer`, {
        method: 'POST',
        headers: questHeaders,
        body: JSON.stringify({ answerId: step.answers[0].id }),
      }),
      'player answer',
    )
  }
  await json(await fetch(`${base}/api/quest/v1/class-sessions/${id}`, { method: 'DELETE', headers: questHeaders }), 'end')
  for (const p of phones) p.controller.abort()
}

function p95(list) {
  if (list.length === 0) return 0
  const sorted = [...list].sort((x, y) => x - y)
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]
}

const course = await json(await fetch(`${base}/api/quest/v1/courses/${opts.course}`, { headers: questHeaders }), 'course')
const questions = course.steps.filter((step) => step.type === 'question' && step.answers.length > 0)
if (questions.length === 0) {
  console.log('Deze cursus heeft geen vragen.')
  process.exit(1)
}

const started = Date.now()
await Promise.all(Array.from({ length: sessions }, () => lesson(questions).catch((err) => errors.push(err.message))))
const summary = {
  sessions,
  participants,
  seconds: Math.round((Date.now() - started) / 1000),
  p95QuestionToPhoneMs: p95(openLatencies),
  p95CloseToQuestMs: p95(resultLatencies),
  errors: errors.length,
}
console.log(JSON.stringify(summary, null, 2))
if (errors.length > 0) console.log([...new Set(errors)].slice(0, 10).join('\n'))
process.exit(summary.p95QuestionToPhoneMs >= 2000 || summary.p95CloseToQuestMs >= 2000 || errors.length > 0 ? 1 : 0)
