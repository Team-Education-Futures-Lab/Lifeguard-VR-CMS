<script setup>
// "Klassikale les": the running classroom lessons of the own organisation (specs/017 contracts/ui.md
// "/classroom — lijst"). One lesson opens its school screen at once.
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { listClassSessions } from '../api/classroom'
import { formatCode } from '../lib/classroom'

const router = useRouter()
const sessions = ref(null)
const error = ref('')
let timer

const startedAt = (iso) => new Date(iso).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })

async function load() {
  try {
    const list = await listClassSessions()
    error.value = ''
    if (list.length === 1) {
      clearInterval(timer)
      return router.replace(`/classroom/${list[0].id}`)
    }
    sessions.value = list
  } catch (e) {
    error.value = e.message
  }
}

onMounted(() => {
  load()
  // The list follows new lessons started on a headset (contracts/ui.md: every 5 s).
  timer = setInterval(load, 5000)
})
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <div class="page narrow">
    <div class="page-head"><h1>Klassikale les</h1></div>

    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <section v-if="sessions && sessions.length === 0" class="card" data-test="empty">
      <p>
        Er loopt nu geen klassikale les. Start een les op de bril: kies bij een cursus
        <strong>Klassikaal spelen</strong>.
      </p>
      <p><RouterLink to="/quest#casten">Hoe krijg ik het beeld van de bril op het scherm?</RouterLink></p>
    </section>

    <template v-else-if="sessions && sessions.length > 1">
      <p class="muted">Zie je meer lessen? Kies de les met de code die in de bril staat.</p>
      <ul class="sessions">
        <li v-for="s in sessions" :key="s.id" class="card session" data-test="session">
          <div>
            <h2>{{ s.courseName }}</h2>
            <p class="muted">Gestart om {{ startedAt(s.createdAt) }} · Code {{ formatCode(s.code) }} · {{ s.participantCount }} meespelers</p>
          </div>
          <RouterLink class="btn btn-primary" :to="`/classroom/${s.id}`">Openen</RouterLink>
        </li>
      </ul>
    </template>
  </div>
</template>

<style scoped>
.sessions { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.session { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.session h2 { margin: 0 0 4px; }
.session p { margin: 0; }
</style>
