<script setup>
// House style of the logged-in organisation (FR-023 – FR-025). Changes apply immediately (SC-006).
// Everything has a fixed place and an error takes the place of the explanation, so nothing moves
// (specs/026 research R9).
import { computed, ref, watch } from 'vue'
import { useAuth } from '../stores/auth'
import { useStyle } from '../stores/style'
import { toast } from '../lib/ui'
import OrgLogo from '../components/OrgLogo.vue'

const LOGO_MAX_BYTES = 2 * 1024 * 1024
const HEX = /^#[0-9a-fA-F]{6}$/

const auth = useAuth()
const store = useStyle()
const current = computed(() => store.style)

const primary = ref('')
const secondary = ref('')
const colourError = ref('')
const logoError = ref('')
const busy = ref(false)
const logoInput = ref(null)

function fillColours() {
  primary.value = current.value.primaryColour.value
  secondary.value = current.value.secondaryColour.value
}
// Only when the style is loaded: a change of the logo keeps colours that are not saved yet.
watch(current, (s, old) => s && !old && fillColours(), { immediate: true })

const coloursAreDefault = computed(() => {
  const { primaryColour, secondaryColour } = current.value
  return [[primaryColour, primary], [secondaryColour, secondary]].every(([saved, typed]) => saved.isDefault && typed.value.toUpperCase() === saved.value.toUpperCase())
})

async function run(action, errorRef) {
  errorRef.value = ''
  busy.value = true
  try {
    await action()
    return true
  } catch (e) {
    errorRef.value = Object.values(e.fields ?? {})[0] ?? e.message
    return false
  } finally {
    busy.value = false
  }
}

async function saveColours() {
  if (!HEX.test(primary.value) || !HEX.test(secondary.value)) {
    colourError.value = 'Gebruik een kleur in de vorm #RRGGBB.'
    return
  }
  // Only send colours that changed, so an untouched default stays a default.
  const changes = {}
  if (primary.value.toUpperCase() !== current.value.primaryColour.value) changes.primaryColour = primary.value
  if (secondary.value.toUpperCase() !== current.value.secondaryColour.value) changes.secondaryColour = secondary.value
  if (!(await run(() => store.saveColours(changes), colourError))) return
  fillColours()
  toast('Kleuren opgeslagen')
}

async function resetColours() {
  if (!(await run(() => store.saveColours({ primaryColour: null, secondaryColour: null }), colourError))) return
  fillColours()
  toast('Standaardkleuren hersteld')
}

async function onLogo(event) {
  const file = event.target.files[0]
  event.target.value = ''
  logoError.value = ''
  if (!file) return
  if (file.size > LOGO_MAX_BYTES) {
    logoError.value = 'Het logo mag maximaal 2 MB zijn.'
    return
  }
  if (await run(() => store.uploadLogo(file), logoError)) toast('Logo opgeslagen')
}

async function resetLogo() {
  if (await run(() => store.removeLogo(), logoError)) toast('NRZ-logo hersteld')
}
</script>

<template>
  <div class="page narrow">
    <div class="page-head"><h1>Huisstijl</h1></div>

    <section v-if="current" class="card">
      <h2>Kleuren</h2>
      <div class="text" data-test="colour-text">
        <p v-if="colourError" class="problem" role="alert">{{ colourError }}</p>
        <p v-else class="muted">Zonder eigen kleuren gebruikt het CMS de standaardkleuren.</p>
      </div>

      <div class="row">
        <div class="field">
          <label for="c-primary">Primaire kleur</label>
          <div class="color">
            <input id="c-primary" v-model="primary" type="color" aria-label="Primaire kleur kiezen" />
            <input id="c-primary-hex" v-model="primary" class="input" maxlength="7" aria-label="Primaire kleur als code" />
          </div>
        </div>
        <div class="field">
          <label for="c-secondary">Secundaire kleur</label>
          <div class="color">
            <input id="c-secondary" v-model="secondary" type="color" aria-label="Secundaire kleur kiezen" />
            <input id="c-secondary-hex" v-model="secondary" class="input" maxlength="7" aria-label="Secundaire kleur als code" />
          </div>
        </div>
      </div>
      <div class="buttons">
        <button class="btn btn-primary" :disabled="busy" @click="saveColours">Kleuren opslaan</button>
        <button class="btn" :disabled="busy || coloursAreDefault" data-test="reset-colours" @click="resetColours">Standaardkleuren gebruiken</button>
      </div>
    </section>

    <section v-if="current" class="card">
      <h2>Logo</h2>
      <div class="text" data-test="logo-text">
        <p v-if="logoError" class="problem" role="alert">{{ logoError }}</p>
        <p v-else class="muted">PNG, JPG of SVG, maximaal 2 MB.</p>
      </div>
      <div class="logo-row">
        <span class="logo-box"><OrgLogo :org="auth.organisation" :branding="{ logo: current.logo.url }" :size="48" /></span>
        <button class="btn btn-sm" :disabled="busy" @click="logoInput.click()">Uploaden</button>
        <button class="btn btn-sm reset-logo" :disabled="busy || current.logo.isDefault" data-test="reset-logo" @click="resetLogo">Terug naar NRZ-logo</button>
        <input id="logo-file" ref="logoInput" type="file" accept=".png,.jpg,.jpeg,.svg" hidden @change="onLogo" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.color { display: flex; gap: 8px; }
.color input[type='color'] { width: 42px; height: 38px; padding: 2px; border: 1px solid var(--line-strong); border-radius: var(--r-sm); background: var(--surface); cursor: pointer; }
/* One line for the explanation or the error; two on a narrow screen. */
.text { height: 1.5em; margin-top: -8px; }
.problem { color: var(--err); font-weight: 500; }
.buttons { display: flex; flex-wrap: wrap; gap: 8px; }
.logo-row { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
/* As wide as the widest logo, so the buttons stay where they are. */
.logo-box { width: 160px; height: 48px; }
.reset-logo { margin-left: auto; }
@media (max-width: 520px) {
  .row { grid-template-columns: 1fr; }
  .text { height: 3em; }
}
</style>
