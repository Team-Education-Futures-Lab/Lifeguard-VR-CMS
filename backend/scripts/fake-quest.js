#!/usr/bin/env node
// A pretend Quest for trying out a classroom lesson without a headset (specs/017 research R16,
// quickstart.md). No dependencies: Node 22 fetch and the keyboard.
//
//   node backend/scripts/fake-quest.js --base https://localhost --link-code <code>              (lists the courses)
//   node backend/scripts/fake-quest.js --base https://localhost --link-code <code> --course 12  (newest version)
//   node backend/scripts/fake-quest.js ... --course 12 --version 1 --video-seconds 5           (that version, longer videos)
//
// It plays the course as the headset would: after "Les starten" from the start step, a video step
// "plays" for a few seconds, a question is opened for the class, and after voting closes the player
// chooses with a/b/c/d. The route follows the chosen answer; at the end of the route the lesson ends.
// Locally nginx uses a self-signed certificate; then set NODE_TLS_REJECT_UNAUTHORIZED=0.
// Keys: a/b/c/d = the player chooses that answer, p = 40 s without contact (FR-015),
// e = end the lesson now, Ctrl+C = stop without ending. The link code is never printed.

import readline from 'node:readline'

function args() {
  const out = {}
  const list = process.argv.slice(2)
  for (let i = 0; i < list.length; i += 2) out[list[i].replace(/^--/, '')] = list[i + 1]
  return out
}

const opts = args()
if (!opts['link-code']) {
  console.log('Gebruik: node backend/scripts/fake-quest.js --base https://localhost --link-code <koppelcode> [--course <id>] [--version <nummer>] [--video-seconds 3]')
  console.log('Lokaal (zelfondertekend certificaat): zet NODE_TLS_REJECT_UNAUTHORIZED=0.')
  process.exit(1)
}

const base = `${(opts.base ?? 'https://localhost').replace(/\/$/, '')}/api/quest/v1`
const headers = { Authorization: `Bearer ${opts['link-code']}`, 'Content-Type': 'application/json' }
const videoMs = Number(opts['video-seconds'] ?? 3) * 1000
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function call(method, path, body) {
  const res = await fetch(`${base}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined })
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) {
    const err = new Error(`${method} ${path.replace(/class-sessions\/[^/]+/, 'class-sessions/…')}: ${res.status} ${data?.error?.code ?? ''}`)
    err.status = res.status
    throw err
  }
  return data
}

if (!opts.course) {
  // Without --course: show what this Quest can play, so the id can be copied.
  const { courses } = await call('GET', '/courses')
  if (courses.length === 0) console.log('Deze organisatie heeft geen gepubliceerde cursussen.')
  for (const c of courses) console.log(`--course ${c.id}   ${c.name} (versie ${c.versionNumber})`)
  process.exit(0)
}

const course = await call('GET', `/courses/${Number(opts.course)}`)
const versionNumber = Number(opts.version ?? course.versionNumber)
const steps = new Map(course.steps.map((step) => [step.id, step]))

let session = null
let paused = false
let finished = false
// Resolves with the answer id when the player presses a-d during a question.
let waitingForChoice = null

function show(s) {
  const q = s.question
  const line = q
    ? `vraag ${q.momentIndex} (${q.phase}) · ${q.votedCount} gestemd${q.results ? ` · ${q.results.map((r) => `${r.percent}%`).join(' / ')}` : ''}`
    : 'geen vraag'
  console.log(`[rev ${s.revision}] ${s.status} · ${s.participantCount} meespelers · ${line}`)
}

/** Long-poll until `done(session)` is true; shows every change (research R3). */
async function waitUntil(done) {
  while (!finished) {
    if (paused) {
      await sleep(500)
      continue
    }
    if (done(session)) return
    try {
      const { classSession } = await call('GET', `/class-sessions/${session.id}?after=${session.revision}`)
      if (classSession.revision !== session.revision) show(classSession)
      session = classSession
    } catch (err) {
      if (err.status === 410) {
        console.log('De les is afgelopen (beëindigd door de docent of verlopen). De bril speelt alleen verder.')
        process.exit(0)
      }
      console.log(err.message)
      await sleep(2000)
    }
  }
}

async function endLesson(reason) {
  if (finished) return
  finished = true
  try {
    await call('DELETE', `/class-sessions/${session.id}`)
  } catch (err) {
    if (err.status !== 410) console.log(err.message)
  }
  console.log(`${reason} Les beëindigd: het schoolscherm toont het overzicht.`)
  process.exit(0)
}

/** Plays the route from the start step, like the headset. */
async function play() {
  let step = steps.get(course.startStepId)
  while (step && !finished) {
    if (step.type === 'question') {
      console.log(`\nVraag: ${step.questionText}`)
      session = (await call('POST', `/class-sessions/${session.id}/questions`, { stepId: step.id })).classSession
      show(session)
      console.log('De klas stemt; de bril wacht tot de stemming sluit…')
      await waitUntil((s) => s.question?.phase !== 'open')
      step.answers.forEach((answer, i) => console.log(`  ${'abcd'[i]}) ${answer.text}${answer.isCorrect ? ' (goed)' : ''}`))
      console.log('Kies het antwoord van de speler (a-d).')
      const answerId = await new Promise((resolve) => (waitingForChoice = { step, resolve }))
      session = (await call('POST', `/class-sessions/${session.id}/questions/current/player-answer`, { answerId })).classSession
      show(session)
      step = steps.get(step.answers.find((a) => a.id === answerId).nextStepId)
    } else {
      console.log(`\nVideo (onderdeel ${step.id}) speelt ${videoMs / 1000} s…`)
      await sleep(videoMs)
      step = steps.get(step.nextStepId)
    }
  }
  await endLesson('Einde van de cursus.')
}

function onKey(key) {
  if (['a', 'b', 'c', 'd'].includes(key)) {
    if (!waitingForChoice) return console.log('Er wacht nu geen vraag op een keuze van de speler.')
    const answer = waitingForChoice.step.answers['abcd'.indexOf(key)]
    if (!answer) return console.log('Dat antwoord bestaat niet.')
    const { resolve } = waitingForChoice
    waitingForChoice = null
    resolve(answer.id)
  } else if (key === 'p') {
    console.log('40 s geen contact…')
    paused = true
    setTimeout(() => {
      paused = false
      console.log('Weer verbonden.')
    }, 40000)
  } else if (key === 'e') {
    endLesson('Gestopt.')
  }
}

readline.emitKeypressEvents(process.stdin)
if (process.stdin.isTTY) process.stdin.setRawMode(true)
process.stdin.on('keypress', (_str, key) => {
  if (!key) return
  if (key.ctrl && key.name === 'c') process.exit(0)
  onKey(key.name)
})

session = (await call('POST', '/class-sessions', { courseId: course.id, versionNumber })).classSession
console.log(`Les gestart: ${course.name}. Code voor de telefoons: ${session.code.slice(0, 3)} ${session.code.slice(3)}`)
console.log('Toetsen: a-d = antwoord van de speler, p = 40 s geen contact, e = les beëindigen, Ctrl+C = stoppen')
show(session)
console.log('Wacht tot de docent op "Les starten" drukt…')
await waitUntil((s) => s.status === 'started')
await play()
