<script setup>
// "Quest koppelen": the quest link code of the own organisation, with a way to make a new one
// (specs/007 FR-017, FR-018), as a QR code and as text, with the explanation next to it (specs/013,
// specs/025 contracts/ui.md § 2).
import { onMounted, ref } from 'vue'
import { getQuestLink, renewQuestLink } from '../api/questLink'
import CastingHelp from '../components/CastingHelp.vue'
import QuestLinkQr from '../components/QuestLinkQr.vue'
import { confirmDialog, toast } from '../lib/ui'

const code = ref('')
const loadError = ref('')
const renewError = ref('')
const busy = ref(false)

onMounted(async () => {
  try {
    code.value = await getQuestLink()
  } catch (e) {
    loadError.value = e.message
  }
})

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
    toast('Er is een nieuwe koppelcode gemaakt.')
  } catch {
    renewError.value = 'Het maken van een nieuwe code is niet gelukt. Probeer het opnieuw.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="page quest-link">
    <div class="page-head"><h1>Quest koppelen</h1></div>

    <div class="columns">
      <section class="card" data-test="quest-code">
        <p v-if="loadError" class="error" role="alert">{{ loadError }}</p>
        <template v-else>
          <!-- While loading, the same space as the codes, so #casten stays in view (specs/025 research R3). -->
          <div v-if="!code" class="codes" data-test="quest-code-loading" aria-hidden="true">
            <div class="qr-space"></div>
            <span class="code code-space">&nbsp;</span>
          </div>
          <div v-else class="codes">
            <QuestLinkQr :code="code" />
            <span class="code" aria-label="Koppelcode">{{ code }}</span>
          </div>
          <p class="muted small">Met deze code log je niet in op deze website.</p>
        </template>

        <p v-if="renewError" class="error" role="alert">{{ renewError }}</p>
        <div>
          <button class="btn btn-sm btn-ghost" :disabled="busy || !code" @click="renew">Nieuwe koppelcode maken</button>
        </div>
      </section>

      <section class="card explanation" data-test="quest-explanation">
        <h2>Wat is koppelen?</h2>
        <p>
          Als je een Quest koppelt, hoort de bril daarna bij jullie organisatie. De bril kan dan jullie cursussen
          downloaden.
        </p>
        <h2>Zo koppel je een Quest</h2>
        <ol>
          <li>
            Open op de bril de app LifeGuard VR, kies <strong>QR-code scannen</strong> en houd de bril voor dit scherm,
            tot de QR-code goed in beeld is.
          </li>
          <li>Lukt scannen niet? Typ dan de koppelcode in op de bril.</li>
        </ol>
        <p>Scannen kan alleen op een Quest 3 of Quest 3S. De code intypen werkt altijd, ook op een Quest 2.</p>
      </section>
    </div>
    <!-- Showing the view of the Quest on the school screen (specs/017 FR-040). -->
    <CastingHelp />
  </div>
</template>

<style scoped>
/* The QR code (348 px, about 8 cm), the code and the explanation fit on a laptop without scrolling
   (specs/025 FR-003, research R1). */
.quest-link { padding-top: 20px; }
.columns { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; align-items: start; }
@media (min-width: 1024px) {
  .columns { grid-template-columns: 398px minmax(0, 1fr); }
}
.codes { display: grid; grid-template-columns: minmax(0, 348px); gap: 14px; }
.qr-space { aspect-ratio: 1; }
.code-space { visibility: hidden; }
.explanation ol { margin: 0 0 12px; padding-left: 1.4em; }
.explanation li + li { margin-top: 4px; }
.code {
  font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
  font-size: 2rem;
  font-weight: 600;
  letter-spacing: 0.2em;
  padding: 8px 16px;
  text-align: center;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-sm);
  background: var(--surface);
  user-select: all;
}
@media (max-width: 420px) {
  .code { font-size: 1.5rem; }
}
</style>
