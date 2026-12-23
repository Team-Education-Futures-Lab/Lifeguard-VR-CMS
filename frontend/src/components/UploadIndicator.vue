<script setup>
// The uploads of this tab (specs/002 FR-006a, FR-006d, specs/023 research R5, specs/026 research R7): a
// small round button with the overall progress as a ring, and a window with a row for each upload, also
// the ones that succeeded. The button only shows or hides the window. It is always on /videos, and
// elsewhere while an upload did not succeed or the window is open. The window opens by itself when the
// user adds videos and when an upload fails, and closes by itself 5 seconds after every upload
// succeeded, unless the user used the button meanwhile. It is below the layer of a dialog, so it never
// covers "Video toevoegen".
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { statusText } from '../lib/uploadStatus'
import { useUploads } from '../stores/uploads'
import Icon from './Icon.vue'
import UploadRows from './UploadRows.vue'

const DONE_CLOSE_MS = 5000
// A little longer than the CSS animation, so it is removed even without an animationend event.
const DROP_MS = 900

const uploads = useUploads()
const route = useRoute()

const open = ref(false)
const visible = computed(() => route?.path === '/videos' || open.value || uploads.items.some((i) => i.state !== 'done'))

const panel = ref(null)
const circle = ref(null)

let closeTimer = null

/** Closes the window; a focus inside it goes to the round button. */
function close() {
  clearTimeout(closeTimer)
  const hadFocus = panel.value?.contains(document.activeElement)
  open.value = false
  if (hadFocus) circle.value?.focus()
}

// An upload that was waiting and starts by itself does not open it: the user may have closed it.
watch([() => uploads.addedByUserCount, () => uploads.failedCount], () => (open.value = true))
watch(() => uploads.items.length === 0, (empty) => empty && close(), { flush: 'sync' })

const allDone = computed(() => uploads.items.length > 0 && uploads.items.every((i) => i.state === 'done'))
watch(allDone, (done) => {
  clearTimeout(closeTimer)
  if (done) closeTimer = setTimeout(close, DONE_CLOSE_MS)
})

// Read out another state, not every percent.
const announcement = ref('')
watch(
  () => new Map(uploads.items.map((i) => [i.id, i.state])),
  (states, before) => {
    const changed = uploads.items.filter((i) => before.get(i.id) !== states.get(i.id))
    if (changed.length) announcement.value = changed.map((i) => `${i.name}: ${i.state === 'uploading' ? 'uploaden is bezig' : statusText(i)}`).join('. ')
  },
)

// A file drops into the button when an upload starts; not with reduced motion (FR-006d).
const dropping = ref(false)
const dropKey = ref(0)
let dropTimer = null
const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

watch(
  () => uploads.startedCount,
  () => {
    if (prefersReducedMotion()) return
    dropKey.value++
    dropping.value = true
    clearTimeout(dropTimer)
    dropTimer = setTimeout(() => (dropping.value = false), DROP_MS)
  },
)

onBeforeUnmount(() => {
  clearTimeout(closeTimer)
  clearTimeout(dropTimer)
})

function onClick() {
  clearTimeout(closeTimer)
  open.value = !open.value
}

const label = computed(() => {
  if (open.value) return 'Uploads verbergen'
  return uploads.hasActive ? `Uploads tonen (${summary.value})` : 'Uploads tonen'
})
const summary = computed(() => `Uploaden: ${uploads.running.length} bezig, ${uploads.waiting.length} wachtend`)
const ringPercent = computed(() => Math.round(uploads.overallProgress * 100))
const hasProblem = computed(() => uploads.items.some((i) => ['rejected', 'expired'].includes(i.state)))
</script>

<template>
  <p class="sr-only" role="status" data-test="upload-status">{{ announcement }}</p>
  <section v-if="visible" class="uploads" aria-label="Uploads" data-test="uploads">
    <div v-if="open" ref="panel" class="panel" data-test="panel">
      <div class="panel-head">
        <h2>Uploads</h2>
        <button type="button" class="btn btn-sm btn-ghost" title="Uploads verbergen" data-test="close-panel" @click="close">Sluiten</button>
      </div>
      <ul v-if="uploads.items.length" class="list"><UploadRows :items="uploads.items" /></ul>
      <p v-else class="empty muted small" data-test="uploads-empty">Nog geen uploads. Wat je in dit tabblad uploadt, zie je hier terug.</p>
    </div>
    <button
      ref="circle"
      class="circle"
      :class="{ problem: hasProblem }"
      :style="{ '--progress': ringPercent + '%' }"
      :aria-expanded="open"
      :aria-label="label"
      :title="label"
      data-test="circle"
      @click="onClick"
    >
      <span class="inner"><Icon name="upload" :size="18" /></span>
      <span v-if="dropping" :key="dropKey" class="drop" aria-hidden="true" data-test="drop" @animationend="dropping = false">
        <Icon name="film" :size="16" />
      </span>
    </button>
  </section>
</template>

<style scoped>
.uploads {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 40;
  display: grid;
  justify-items: end;
  gap: 10px;
}
.circle {
  position: relative;
  width: 48px;
  height: 48px;
  padding: 3px;
  border: 0;
  border-radius: 50%;
  cursor: pointer;
  box-shadow: var(--shadow-lg);
  background: conic-gradient(var(--brand) var(--progress), var(--line) 0);
}
.circle.problem { background: conic-gradient(var(--err) 100%, var(--err) 0); }
.inner {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: var(--surface);
  color: var(--brand-text);
}
.panel {
  display: grid;
  width: min(380px, calc(100vw - 32px));
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  box-shadow: var(--shadow-lg);
  overflow: hidden;
}
.panel-head { display: flex; align-items: center; gap: 10px; padding: 8px 8px 8px 14px; background: var(--surface-2); }
.panel-head h2 { font-size: 0.95rem; }
.panel-head .btn { margin-left: auto; }
.list { list-style: none; margin: 0; padding: 6px; display: grid; gap: 4px; max-height: 50vh; overflow-y: auto; }
.empty { padding: 14px; }
.drop {
  position: absolute;
  left: 50%;
  top: 50%;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  margin: -13px 0 0 -13px;
  border-radius: var(--r-sm);
  background: var(--brand);
  color: var(--brand-ink);
  box-shadow: var(--shadow);
  pointer-events: none;
  animation: drop-in 0.8s cubic-bezier(0.3, 0, 0.4, 1) forwards;
}
@keyframes drop-in {
  0% { transform: translateY(-90px) scale(1); opacity: 0; }
  20% { opacity: 1; }
  70% { transform: translateY(0) scale(0.9); opacity: 1; }
  100% { transform: translateY(0) scale(0.2); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .drop { display: none; }
}
</style>
