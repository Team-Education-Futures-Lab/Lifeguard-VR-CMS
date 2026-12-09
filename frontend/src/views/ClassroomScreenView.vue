<script setup>
// The school screen of a classroom lesson (specs/017 contracts/ui.md "/classroom/:sessionId"):
// on the digital board, live over server-sent events. Shows counts, never who chose what (FR-051).
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { api } from '../api/client'
import { closeVoting, endLesson, openClassSessionEvents, setVotingDuration, startLesson } from '../api/classroom'
import AnswerShape from '../components/AnswerShape.vue'
import QrCode from '../components/QrCode.vue'
import { ANSWER_STYLES, formatCode, formatTimer, remainingSeconds } from '../lib/classroom'
import { confirmDialog } from '../lib/ui'

const props = defineProps({ sessionId: { type: String, required: true } })

const VOTING_SECONDS = [15, 30, 45, 60]

const session = ref(null)
const receivedAt = ref(0)
// 'loading' | 'live' | 'summary' (ended with an overview) | 'gone' (opened after the end)
const mode = ref('loading')
const summary = ref([])
const error = ref('')
const busy = ref(false)
const now = ref(Date.now())
let events
let tick
let keepAlive

const host = window.location.host
const joinUrl = computed(() => (session.value ? `${window.location.origin}/join/${session.value.code}` : ''))
const question = computed(() => session.value?.question ?? null)
const remaining = computed(() =>
  question.value?.phase === 'open' ? remainingSeconds(question.value.closesAt, session.value.serverTime, receivedAt.value, now.value) : 0,
)
const allVoted = computed(() => question.value && question.value.eligibleCount > 0 && question.value.votedCount >= question.value.eligibleCount)
const showResults = computed(() => question.value && question.value.phase !== 'open')

function resultOf(answerId) {
  return question.value?.results?.find((r) => r.answerId === answerId) ?? { count: 0, percent: 0 }
}

const votes = (count) => (count === 1 ? '1 stem' : `${count} stemmen`)

function connect() {
  events = openClassSessionEvents(props.sessionId, {
    onState: (state, at) => {
      session.value = state
      receivedAt.value = at
      mode.value = 'live'
    },
    onEnded: (state) => {
      events = null
      if (state?.summary) {
        session.value = state
        summary.value = state.summary
        mode.value = 'summary'
      } else {
        mode.value = 'gone'
      }
    },
  })
}

onMounted(() => {
  connect()
  tick = setInterval(() => (now.value = Date.now()), 250)
  // The CMS session ends after an hour without requests; a lesson can last longer (research R9).
  keepAlive = setInterval(() => api('/api/auth/me').catch(() => {}), 5 * 60 * 1000)
})

onUnmounted(() => {
  events?.close()
  clearInterval(tick)
  clearInterval(keepAlive)
})

async function run(action) {
  error.value = ''
  busy.value = true
  try {
    const state = await action()
    if (state) {
      session.value = state
      receivedAt.value = Date.now()
    }
  } catch (e) {
    // Another click or the timer closed it first: the next snapshot shows the result (FR-012).
    if (e.code !== 'question_not_open') error.value = e.message
  } finally {
    busy.value = false
  }
}

const start = () => run(() => startLesson(props.sessionId))
const close = () => run(() => closeVoting(props.sessionId))
const chooseSeconds = (seconds) => run(() => setVotingDuration(props.sessionId, seconds))

async function end() {
  const ok = await confirmDialog({
    title: 'Les beëindigen',
    body: 'Wil je de les beëindigen? Meespelers kunnen daarna niet meer stemmen.',
    confirmLabel: 'Les beëindigen',
    danger: true,
  })
  if (!ok) return
  error.value = ''
  try {
    const state = await endLesson(props.sessionId)
    events?.close()
    events = null
    session.value = state
    summary.value = state.summary ?? []
    mode.value = 'summary'
  } catch (e) {
    if (e.status === 404) mode.value = 'gone'
    else error.value = e.message
  }
}

function fullscreen() {
  const el = document.documentElement
  if (document.fullscreenElement) document.exitFullscreen?.()
  else el.requestFullscreen?.()
}

function classCorrect(row) {
  if (!row.hasCorrectAnswer) return 'geen goed antwoord'
  return row.percentCorrect === null ? '–' : `${row.percentCorrect}%`
}

function playerChoice(row) {
  if (!row.playerAnswerLetter) return '–'
  return `${row.playerAnswerLetter} · ${row.playerCorrect ? 'goed' : 'fout'}`
}
</script>

<template>
  <div class="classroom">
    <p v-if="mode === 'loading'" class="muted">Laden…</p>

    <section v-else-if="mode === 'gone'" class="card" data-test="gone">
      <p>Deze les is afgelopen.</p>
      <p><RouterLink to="/classroom">Naar Klassikale les</RouterLink></p>
    </section>

    <section v-else-if="mode === 'summary'" class="summary" data-test="summary">
      <h1>Overzicht van de les</h1>
      <p class="course">{{ session?.courseName }}</p>
      <table v-if="summary.length > 0">
        <thead>
          <tr><th>Vraag</th><th>Klas goed</th><th>Speler</th></tr>
        </thead>
        <tbody>
          <tr v-for="row in summary" :key="row.momentIndex" data-test="summary-row">
            <td>{{ row.text }}</td>
            <td>{{ classCorrect(row) }}</td>
            <td>{{ playerChoice(row) }}</td>
          </tr>
        </tbody>
      </table>
      <p v-else class="muted">Er zijn geen vragen gespeeld.</p>
      <p class="muted">Dit overzicht wordt niet bewaard. Als je deze pagina sluit, is het weg.</p>
    </section>

    <template v-else>
      <header class="bar">
        <h1 class="course">{{ session.courseName }}</h1>
        <div class="voting" role="group" aria-label="Stemtijd">
          <span>Stemtijd:</span>
          <button
            v-for="s in VOTING_SECONDS"
            :key="s"
            class="btn btn-sm"
            :class="{ 'btn-primary': session.votingSeconds === s }"
            :aria-pressed="session.votingSeconds === s ? 'true' : 'false'"
            :disabled="busy"
            data-test="voting-seconds"
            @click="chooseSeconds(s)"
          >{{ s }}</button>
          <span>sec</span>
        </div>
        <button class="btn btn-sm" @click="fullscreen">Schermvullend</button>
        <button class="btn btn-sm btn-danger" data-test="end" @click="end">Les beëindigen</button>
      </header>

      <p v-if="!session.questConnected" class="offline" role="status" data-test="offline">
        De bril heeft geen verbinding. De les gaat verder zodra de bril weer verbonden is.
      </p>
      <p v-if="error" class="error" role="alert">{{ error }}</p>

      <!-- Waiting room -->
      <section v-if="session.status === 'lobby'" class="lobby" data-test="lobby">
        <!-- Scanning is the main way in; typing the code is only the fallback. -->
        <QrCode class="big-qr" :text="joinUrl" label="QR-code om mee te doen" :module-px="10" />
        <div class="join-info">
          <p class="scan" data-test="scan">Scan de QR-code met je telefoon om mee te doen</p>
          <p class="fallback" data-test="fallback">
            Lukt scannen niet? Ga naar <strong>{{ host }}/join</strong> en typ de code
            <strong class="code" data-test="code">{{ formatCode(session.code) }}</strong>
          </p>
          <p class="count"><strong>{{ session.participantCount }}</strong> meespelers doen mee</p>
          <button class="btn btn-primary btn-start" :disabled="busy" data-test="start" @click="start">Les starten</button>
          <p class="muted">De cursus in de bril begint als je op Les starten drukt.</p>
        </div>
      </section>

      <template v-else>
        <aside class="corner">
          <QrCode :text="joinUrl" label="QR-code om mee te doen" :module-px="4" />
          <span class="corner-code">{{ formatCode(session.code) }}</span>
        </aside>

        <section v-if="!question" class="watch" data-test="watch">
          <p class="watch-text">Kijk mee op het scherm.</p>
          <p class="count"><strong>{{ session.participantCount }}</strong> meespelers doen mee</p>
        </section>

        <section v-else class="question" :data-phase="question.phase" data-test="question">
          <h2 class="question-text">{{ question.text }}</h2>

          <ul class="answers" :class="`answers-${question.answers.length}`">
            <li
              v-for="a in question.answers"
              :key="a.id"
              class="answer"
              :style="{ background: ANSWER_STYLES[a.letter].background, color: ANSWER_STYLES[a.letter].color }"
              data-test="answer"
            >
              <span class="letter"><AnswerShape :letter="a.letter" :size="32" /> {{ a.letter }}</span>
              <span class="answer-text">{{ a.text }}</span>
              <template v-if="showResults">
                <span v-if="question.results" class="result" data-test="result">{{ resultOf(a.id).percent }}% · {{ votes(resultOf(a.id).count) }}</span>
                <span v-if="question.results" class="meter"><span :style="{ width: `${resultOf(a.id).percent}%` }" /></span>
                <span v-if="question.phase === 'answered' && a.isCorrect" class="tag" data-test="correct">✓ Goed</span>
                <span v-if="question.phase === 'answered' && question.playerAnswerId === a.id" class="tag" data-test="player-choice">Gekozen door de speler</span>
              </template>
            </li>
          </ul>

          <div v-if="question.phase === 'open'" class="status">
            <span class="timer" data-test="timer">{{ formatTimer(remaining) }}</span>
            <span v-if="allVoted" data-test="voted">Iedereen heeft gestemd</span>
            <span v-else data-test="voted"><strong>{{ question.votedCount }} van {{ question.eligibleCount }}</strong> hebben gestemd</span>
            <span class="muted">De speler wacht tot de stemming sluit.</span>
            <button class="btn btn-primary" :disabled="busy" data-test="close" @click="close">Stemmen sluiten</button>
          </div>
          <div v-else class="status">
            <span v-if="!question.results" data-test="no-votes">Niemand heeft gestemd.</span>
            <span v-if="question.phase === 'closed'">De speler kiest nu een antwoord in de bril.</span>
          </div>
          <p v-if="question.phase === 'answered' && question.feedback" class="feedback" data-test="feedback">{{ question.feedback }}</p>
        </section>
      </template>
    </template>
  </div>
</template>

<style scoped>
.classroom { padding: 16px 24px; min-height: 100%; position: relative; }
.bar { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.bar .course { flex: 1; margin: 0; font-size: 1.6rem; }
.voting { display: flex; align-items: center; gap: 4px; }
.offline { background: #FFF4CC; color: #5C4400; border: 1px solid #E9A800; padding: 10px 14px; border-radius: var(--r); font-weight: 600; }

.lobby { display: flex; align-items: center; justify-content: center; gap: 48px; flex-wrap: wrap; margin-top: 24px; }
.big-qr { width: 50vh; min-width: 260px; height: auto; }
.join-info { max-width: 640px; font-size: 1.5rem; }
.scan { font-size: 44px; font-weight: 700; line-height: 1.2; margin: 0 0 16px; }
.fallback { font-size: 1.3rem; color: var(--muted); }
.code { font-size: 1.8rem; font-weight: 700; letter-spacing: 0.08em; white-space: nowrap; color: var(--ink, inherit); font-variant-numeric: tabular-nums; }
.count { font-size: 1.5rem; }
.btn-start { height: 64px; padding: 0 40px; font-size: 1.5rem; margin: 16px 0 8px; }

.corner { position: absolute; right: 24px; bottom: 16px; display: flex; flex-direction: column; align-items: center; gap: 4px; }
.corner :deep(svg) { width: 120px; height: auto; }
.corner-code { font-size: 1.6rem; font-weight: 700; }

.watch { text-align: center; margin-top: 15vh; }
.watch-text { font-size: 48px; font-weight: 600; }

.question-text { font-size: 44px; line-height: 1.2; margin: 24px 0; }
.answers { list-style: none; margin: 0; padding: 0; display: grid; gap: 16px; grid-template-columns: 1fr 1fr; }
.answers-2 { grid-template-columns: 1fr 1fr; }
.answer { border-radius: 12px; padding: 20px 24px; display: grid; gap: 8px; font-size: 32px; min-height: 120px; }
.letter { display: inline-flex; align-items: center; gap: 10px; font-weight: 700; }
.answer-text { font-weight: 600; }
.result { font-size: 28px; font-weight: 700; }
.meter { display: block; height: 12px; background: rgb(255 255 255 / 35%); border-radius: 6px; overflow: hidden; }
.meter span { display: block; height: 100%; background: currentColor; }
.tag { display: inline-block; background: rgb(0 0 0 / 30%); color: #fff; padding: 4px 10px; border-radius: 6px; font-size: 22px; justify-self: start; }
.status { display: flex; align-items: center; gap: 24px; flex-wrap: wrap; margin-top: 24px; font-size: 28px; }
.timer { font-size: 56px; font-weight: 700; font-variant-numeric: tabular-nums; }
.feedback { margin-top: 20px; padding: 16px 20px; border: 2px solid var(--line-strong); border-radius: var(--r); font-size: 28px; max-width: 70%; }

.summary h1 { font-size: 2rem; }
.summary table { width: 100%; border-collapse: collapse; font-size: 1.3rem; margin: 16px 0; }
.summary th, .summary td { text-align: left; padding: 10px 12px; border-bottom: 1px solid var(--line); }
</style>
