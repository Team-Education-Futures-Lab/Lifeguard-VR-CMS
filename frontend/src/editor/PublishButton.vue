<script setup>
// The publication of a course as one button in the bar (specs/021 US1, contracts/ui.md § 2): the
// status small above the action, in the colour of the state (lib/publication.js). "off" publishes;
// "outdated" updates, with an arrow of its own for the menu; "current" only opens the menu. The menu
// has "Van bril halen" and nothing else.
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useEditor } from './context'
import { PUBLISH_STATES, publishState } from '../lib/publication'
import Icon from '../components/Icon.vue'

const emit = defineEmits(['publish', 'unpublish'])
const ed = useEditor()
const open = ref(false)
const root = ref(null)
const main = ref(null)
const list = ref(null)

const BUSY = 'Bezig…'
const STATES = Object.values(PUBLISH_STATES)
const STATUS_LABELS = STATES.map((s) => s.status)
const ACTION_LABELS = [...STATES.map((s) => s.action), BUSY]

const state = computed(() => publishState({ status: ed.publication.status, dirty: ed.contentDirty }))
const action = computed(() => (ed.publishing ? BUSY : state.value.action))
const name = computed(() => `${state.value.status}: ${ed.publishing ? BUSY : `${state.value.action} op de VR-brillen`}`)
const disabled = computed(() => ed.publishing || ed.saving)
const menuNaming = computed(() => ({ 'data-test': 'publish-menu', 'aria-haspopup': 'menu', 'aria-expanded': open.value }))
/** The main button is one element in every state, so it keeps the focus when the state changes. */
const mainOpensMenu = computed(() => state.value.state === 'current')
const mainNaming = computed(() => (mainOpensMenu.value ? menuNaming.value : { 'data-test': 'publish' }))

const menuButton = () => root.value?.querySelector('[data-test="publish-menu"]')
async function show() {
  open.value = true
  await nextTick()
  list.value?.querySelector('[role="menuitem"]')?.focus()
}
function hide({ focus = false } = {}) {
  open.value = false
  if (focus) menuButton()?.focus()
}
const toggle = () => (open.value ? hide() : show())
function onMain() {
  if (mainOpensMenu.value) return toggle()
  hide()
  emit('publish')
}
function onMainKey(e) {
  if (!mainOpensMenu.value || e.key !== 'ArrowDown') return
  e.preventDefault()
  show()
}
function unpublish() {
  hide({ focus: true })
  emit('unpublish')
}
const closeOutside = (e) => root.value && !root.value.contains(e.target) && hide()
onMounted(() => window.addEventListener('mousedown', closeOutside, true))
onBeforeUnmount(() => window.removeEventListener('mousedown', closeOutside, true))

/** After publishing the button was off for a moment and lost the focus: take it back. */
async function focusIfLost() {
  await nextTick()
  if (!document.activeElement || document.activeElement === document.body) main.value?.focus()
}
defineExpose({ focusIfLost })
</script>

<template>
  <div
    ref="root"
    class="publish-control"
    data-test="publish-control"
    :data-state="state.state"
    :style="{ backgroundColor: state.background, color: state.color }"
  >
    <button ref="main" class="part primary-part" v-bind="mainNaming" :aria-label="name" :disabled="disabled" @click="onMain" @keydown="onMainKey">
      <Icon name="headset" :size="20" />
      <!-- Always as wide as the longest texts, so another state or "Bezig…" never moves the bar. -->
      <span class="texts">
        <span class="stack-labels status-text">
          <span>{{ state.status }}</span>
          <span v-for="l in STATUS_LABELS" :key="l" class="stack-ghost" aria-hidden="true" :data-label="l"></span>
        </span>
        <span class="stack-labels action-text">
          <span>{{ action }}</span>
          <span v-for="l in ACTION_LABELS" :key="l" class="stack-ghost" aria-hidden="true" :data-label="l"></span>
        </span>
      </span>
      <!-- The room of the arrow is always there; in "outdated" it is a button of its own. -->
      <span v-if="state.state !== 'outdated'" class="arrow" :class="{ line: mainOpensMenu }"><Icon v-if="mainOpensMenu" name="down" :size="14" /></span>
    </button>
    <button
      v-if="state.state === 'outdated'"
      class="part arrow line"
      v-bind="menuNaming"
      title="Meer opties voor publiceren"
      aria-label="Meer opties voor publiceren"
      :disabled="disabled"
      @click="toggle"
      @keydown.down.prevent="show"
    ><Icon name="down" :size="14" /></button>
    <div
      v-if="open"
      ref="list"
      class="pop"
      role="menu"
      aria-label="Publiceren"
      data-test="publish-menu-list"
      @keydown.esc.stop.prevent="hide({ focus: true })"
      @keydown.tab="hide()"
    >
      <button class="item" role="menuitem" data-test="unpublish" @click="unpublish">Van bril halen</button>
    </div>
  </div>
</template>

<style scoped>
.publish-control { position: relative; display: flex; height: 40px; border-radius: var(--r-sm); flex-shrink: 0; }
.part {
  border: 0;
  padding: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  border-radius: var(--r-sm);
}
.part:hover:not(:disabled) { background: color-mix(in srgb, currentColor 14%, transparent); }
.part:disabled { cursor: not-allowed; opacity: 0.8; }
/* On every state colour, and also between the two halves. */
.part:focus-visible { outline: 2px solid var(--fg); outline-offset: 2px; z-index: 1; position: relative; }
.primary-part { display: flex; align-items: center; flex: 1; min-width: 0; padding-left: 8px; text-align: left; }
/* Margins instead of a gap: the arrow is inside this button or next to it, and the width is the same. */
.texts { display: grid; line-height: 1.15; margin: 0 auto 0 6px; }
.texts .stack-labels { justify-items: start; white-space: nowrap; }
.status-text { font-size: 0.7rem; }
.action-text { font-size: 0.92rem; font-weight: 600; }
.arrow { display: grid; place-items: center; width: 26px; height: 100%; position: relative; flex-shrink: 0; }
.line::before { content: ''; position: absolute; left: 0; top: 8px; bottom: 8px; width: 1px; background: currentColor; opacity: 0.45; }
.pop {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  min-width: 100%;
  background: var(--surface);
  color: var(--fg);
  border: 1px solid var(--line);
  border-radius: var(--r);
  box-shadow: var(--shadow-lg);
  padding: 6px;
  z-index: 40;
}
.item {
  width: 100%;
  text-align: left;
  border: 0;
  background: transparent;
  padding: 7px 10px;
  border-radius: 5px;
  cursor: pointer;
  font-weight: 500;
  white-space: nowrap;
}
.item:hover,
.item:focus-visible { background: var(--surface-2); }
</style>
