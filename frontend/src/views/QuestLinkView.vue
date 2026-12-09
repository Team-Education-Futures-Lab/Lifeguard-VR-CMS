<script setup>
// "Quest koppelen": the quest link code of the own organisation, with a way to make a new one
// (specs/007 FR-017, FR-018). Texts from contracts/organisation-api.md. With an explanation and the
// code as a QR code (specs/013, contracts/ui.md).
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { getQuestLink, renewQuestLink } from '../api/questLink'
import CastingHelp from '../components/CastingHelp.vue'
import QuestLinkQr from '../components/QuestLinkQr.vue'
import { confirmDialog, toast } from '../lib/ui'

const code = ref('')
const loadError = ref('')
const renewError = ref('')
const busy = ref(false)
const copied = ref(false)
let copiedTimer

onMounted(async () => {
  try {
    code.value = await getQuestLink()
  } catch (e) {
    loadError.value = e.message
  }
})
onBeforeUnmount(() => clearTimeout(copiedTimer))

async function copy() {
  try {
    await navigator.clipboard.writeText(code.value)
    copied.value = true
    clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => (copied.value = false), 2000)
  } catch {
    // Copying is a convenience; the code stays visible to type over.
  }
}

async function renew() {
  const ok = await confirmDialog({
    title: 'Nieuwe koppelcode maken?',
    body: 'De oude code werkt daarna niet meer. Alle Quests van jullie organisatie moeten opnieuw gekoppeld worden met de nieuwe code.',
    confirmLabel: 'Nieuwe code maken',
    danger: true,
  })
  if (!ok) return
  renewError.value = ''
  busy.value = true
  try {
    code.value = await renewQuestLink()
    copied.value = false
    toast('Er is een nieuwe koppelcode gemaakt.')
  } catch {
    renewError.value = 'Het maken van een nieuwe code is niet gelukt. Probeer het opnieuw.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="page narrow">
    <div class="page-head"><h1>Quest koppelen</h1></div>

    

    <section class="card">
      <p class="muted">Dit is niet de code waarmee je inlogt in het CMS.</p>

      <p v-if="loadError" class="error" role="alert">{{ loadError }}</p>
      <div v-else-if="code" class="code-block">
        <div class="code-row">
          <span class="code" aria-label="Koppelcode">{{ code }}</span>
          <button class="btn btn-sm" @click="copy">{{ copied ? 'Gekopieerd' : 'Kopiëren' }}</button>
        </div>
        <QuestLinkQr :code="code" />
      </div>

      <p v-if="renewError" class="error" role="alert">{{ renewError }}</p>
      <div>
        <button class="btn btn-sm btn-ghost" :disabled="busy || !code" @click="renew">Nieuwe koppelcode maken</button>
      </div>
    </section>
    <section class="card explanation">
      <h2>Wat is koppelen?</h2>
      <p>
        Als je een Quest koppelt, hoort de bril daarna bij jullie organisatie. De bril kan dan jullie cursussen
        downloaden.
      </p>
      <h2>Zo koppel je een Quest</h2>
      <ol>
        <li>Zet de bril op en open de app LifeGuard VR.</li>
        <li>Kies <strong>QR-code scannen</strong> en houd de bril voor dit scherm, tot de QR-code goed in beeld is.</li>
        <li>Of typ de koppelcode hieronder in op de bril.</li>
      </ol>
      <p>Scannen kan alleen op een Quest 3 of Quest 3S. De code intypen werkt altijd, ook op een Quest 2.</p>
    </section>
    <!-- Showing the view of the Quest on the school screen (specs/017 FR-040). -->
    <CastingHelp />
  </div>
</template>

<style scoped>
/* Code and QR code side by side; on a narrow window the QR code moves below the code. */
.code-block { display: flex; align-items: center; gap: 24px; flex-wrap: wrap; }
.code-row { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.explanation ol { margin: 0 0 12px; padding-left: 1.4em; }
.explanation li + li { margin-top: 4px; }
.code {
  font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
  font-size: 2rem;
  font-weight: 600;
  letter-spacing: 0.2em;
  padding: 8px 16px;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-sm);
  background: var(--surface);
  user-select: all;
}
</style>
