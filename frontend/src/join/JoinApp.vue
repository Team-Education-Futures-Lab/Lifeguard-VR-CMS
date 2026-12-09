<script setup>
// The phone page of a classroom lesson (specs/017 contracts/ui.md "/join"): no account, no app,
// no personal data. The participant is only a random key in an HttpOnly cookie (research R5).
import { computed, onMounted, onUnmounted, ref } from 'vue'
import AnswerButtons from './AnswerButtons.vue'
import CodeEntry from './CodeEntry.vue'
import ResultView from './ResultView.vue'
import { formatTimer, remainingSeconds } from '../lib/classroom'

const HEADERS = { 'Content-Type': 'application/json', 'X-Requested-With': 'class' }

// 'code' | 'joining' | 'live' | 'full' | 'ended'
const view = ref('code')
const codeError = ref('')
const initialCode = ref('')
const sessionId = ref(null)
const state = ref(null)
const receivedAt = ref(0)
const offline = ref(false)
// The answer this phone sent and the server confirmed with 201, per moment.
const confirmed = ref({})
const sending = ref(false)
const now = ref(Date.now())
let source
let tick

const question = computed(() => state.value?.question ?? null)
const myAnswerId = computed(() => {
  const q = question.value
  if (!q) return null
  return q.myAnswerId ?? confirmed.value[q.momentIndex] ?? null
})
const remaining = computed(() =>
  question.value?.phase === 'open' ? remainingSeconds(question.value.closesAt, state.value.serverTime, receivedAt.value, now.value) : 0,
)

function codeFromPath() {
  const match = /^\/join\/(\d{3}\s?\d{3})\/?$/.exec(window.location.pathname)
  return match ? match[1].replace(/\s/g, '') : ''
}

async function join(code) {
  view.value = 'joining'
  codeError.value = ''
  try {
    const res = await fetch('/api/class/join', { method: 'POST', headers: HEADERS, body: JSON.stringify({ code }), credentials: 'same-origin' })
    const data = await res.json().catch(() => null)
    if (res.ok) {
      sessionId.value = data.sessionId
      // Keep the code out of the address bar, so a reload does not join a new lesson by accident.
      window.history.replaceState(null, '', `/join/${code}`)
      connect()
      return
    }
    if (data?.error?.code === 'class_session_full') {
      view.value = 'full'
      return
    }
    codeError.value = data?.error?.message ?? 'Er ging iets mis. Probeer het opnieuw.'
  } catch {
    codeError.value = 'Geen verbinding. Probeer het opnieuw.'
  }
  initialCode.value = code
  view.value = 'code'
}

function connect() {
  source = new EventSource(`/api/class/sessions/${encodeURIComponent(sessionId.value)}/events`)
  source.addEventListener('state', (event) => {
    state.value = JSON.parse(event.data).state
    receivedAt.value = Date.now()
    offline.value = false
    view.value = 'live'
  })
  source.addEventListener('ended', (event) => {
    source.close()
    const reason = JSON.parse(event.data).reason
    if (reason === 'not_joined') {
      // The cookie is gone (other browser, cleared): join again with the code.
      initialCode.value = codeFromPath()
      view.value = 'code'
    } else {
      view.value = 'ended'
    }
  })
  // The browser reconnects by itself (research R2); until then a bar says so.
  source.onerror = () => (offline.value = true)
  source.onopen = () => (offline.value = false)
}

async function vote(answerId) {
  const q = question.value
  if (!q || q.phase !== 'open' || myAnswerId.value || sending.value) return
  sending.value = true
  try {
    const res = await fetch(`/api/class/sessions/${encodeURIComponent(sessionId.value)}/votes`, {
      method: 'POST',
      headers: HEADERS,
      body: JSON.stringify({ answerId }),
      credentials: 'same-origin',
    })
    // Only a 201 counts as received; on 409 already_voted the next snapshot shows the earlier vote.
    if (res.status === 201) confirmed.value = { ...confirmed.value, [q.momentIndex]: answerId }
    else if (res.status === 410) view.value = 'ended'
  } catch {
    offline.value = true
  } finally {
    sending.value = false
  }
}

onMounted(() => {
  tick = setInterval(() => (now.value = Date.now()), 250)
  const code = codeFromPath()
  if (code) join(code)
})

onUnmounted(() => {
  source?.close()
  clearInterval(tick)
})
</script>

<template>
  <div class="join">
    <header class="head">LifeGuard VR</header>
    <p v-if="offline && view === 'live'" class="offline" role="status" data-test="offline">Verbinding maken…</p>

    <main class="main">
      <CodeEntry v-if="view === 'code'" :error="codeError" :initial="initialCode" @submit="join" />

      <p v-else-if="view === 'joining'" class="center" data-test="joining">Verbinding maken…</p>

      <p v-else-if="view === 'full'" class="center" data-test="full">Deze les is vol.</p>

      <p v-else-if="view === 'ended'" class="center" data-test="ended">De les is afgelopen. Bedankt voor het meedoen!</p>

      <template v-else-if="state">
        <div v-if="state.status === 'lobby'" class="center" data-test="lobby">
          <p class="big">Je doet mee!</p>
          <p>Wacht tot de les begint…</p>
        </div>

        <p v-else-if="!question" class="center big" data-test="watch">Kijk mee…</p>

        <template v-else-if="question.phase === 'open'">
          <p class="timer" data-test="timer">{{ formatTimer(remaining) }}</p>
          <AnswerButtons :answers="question.answers" :chosen="myAnswerId" :disabled="sending" @choose="vote" />
          <p v-if="myAnswerId" class="received" data-test="received">Je stem is ontvangen</p>
        </template>

        <ResultView v-else :question="question" :my-answer-id="myAnswerId" />
      </template>
    </main>

    <footer class="foot">Meedoen is anoniem. We bewaren niets van jou.</footer>
  </div>
</template>
