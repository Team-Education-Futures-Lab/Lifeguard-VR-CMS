<script setup>
// The button with who sees the course, in the bar and in the title menu (specs/020 US2, FR-013 – FR-019,
// specs/021 FR-018). It always
// shows the stored availability and opens a menu with the three settings, which look like the button
// itself, also before the course is published. An own copy is never shared (specs/011 FR-013): the button then only says why.
import { computed, nextTick, ref, onMounted, onBeforeUnmount } from 'vue'
import { useEditor } from './context'
import { AVAILABILITY_STATUS, availabilityStatus } from '../lib/availability'
import { COPY_NOT_SHARED } from '../lib/courseReference'
import AvailabilityBadge from '../components/AvailabilityBadge.vue'
import Icon from '../components/Icon.vue'

// The chosen setting: 'private' | 'selective' | 'public'.
const emit = defineEmits(['pick'])
const ed = useEditor()
const open = ref(false)
const root = ref(null)
const button = ref(null)
const list = ref(null)
const isCopy = computed(() => Boolean(ed.basedOn))
const visibility = computed(() => (isCopy.value ? 'private' : ed.availability.visibility))
const status = computed(() => availabilityStatus(visibility.value))
const LABELS = Object.values(AVAILABILITY_STATUS).map((s) => s.label)

const items = () => [...list.value.querySelectorAll('[role="menuitemradio"]')]
async function toggle() {
  if (isCopy.value) return
  open.value = !open.value
  if (!open.value) return
  await nextTick()
  list.value?.querySelector('[aria-checked="true"]')?.focus()
}
function closeMenu() {
  open.value = false
  button.value?.focus()
}
function pick(value) {
  closeMenu()
  emit('pick', value)
}
function move(step) {
  const all = items()
  all[(all.indexOf(document.activeElement) + step + all.length) % all.length].focus()
}
const closeOutside = (e) => root.value && !root.value.contains(e.target) && (open.value = false)
/** Escape closes the options only, not the title menu around them (specs/021 research R6). */
function onEscape(e) {
  if (!open.value) return
  e.preventDefault()
  e.stopPropagation()
  closeMenu()
}
onMounted(() => window.addEventListener('mousedown', closeOutside, true))
onBeforeUnmount(() => window.removeEventListener('mousedown', closeOutside, true))
</script>

<template>
  <div ref="root" class="availability-control" data-test="availability-control" @keydown.esc="onEscape">
    <button
      ref="button"
      class="btn availability-button"
      data-test="availability-button"
      :style="{ backgroundColor: status.color, borderColor: status.color }"
      :aria-label="`Beschikbaarheid: ${status.label}`"
      :aria-haspopup="isCopy ? undefined : 'menu'"
      :aria-expanded="isCopy ? undefined : open"
      :aria-disabled="isCopy ? 'true' : undefined"
      :title="isCopy ? COPY_NOT_SHARED : undefined"
      :disabled="ed.publishing"
      @click="toggle"
    >
      <!-- Always as wide as the longest name, so another status never moves the bar. -->
      <span class="stack-labels">
        <AvailabilityBadge class="badge" :visibility="visibility" />
        <span v-for="l in LABELS" :key="l" class="stack-ghost" aria-hidden="true" :data-label="l"></span>
      </span>
      <Icon v-if="!isCopy" class="arrow" name="down" :size="14" />
    </button>
    <div v-if="open" class="pop" data-test="availability-menu" @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)">
      <div ref="list" class="items" role="menu" aria-label="Beschikbaarheid">
        <button
          v-for="(s, value) in AVAILABILITY_STATUS"
          :key="value"
          class="btn availability-button item"
          role="menuitemradio"
          :aria-checked="visibility === value"
          :data-test="`pick-${value}`"
          :style="{ backgroundColor: s.color, borderColor: s.color }"
          @click="pick(value)"
        >
          <AvailabilityBadge class="badge" :visibility="value" />
          <Icon v-if="visibility === value" name="check" :size="14" />
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.availability-control { position: relative; }
.availability-button { padding: 0 10px 0 8px; color: #fff; }
.availability-button:hover:not(:disabled, [aria-disabled]) { filter: brightness(1.18); }
.availability-button[aria-disabled] { cursor: not-allowed; }
.stack-labels { justify-items: start; }
.badge { padding: 0; }
/* The room of the icon (22px) and its gap (6px). */
.stack-ghost { padding-left: 28px; }
/* The settings are right below the button and just as wide: its padding and border fall outside. */
.pop {
  position: absolute;
  top: calc(100% + 6px);
  left: -7px;
  right: -7px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r);
  box-shadow: var(--shadow-lg);
  padding: 6px;
  z-index: 40;
}
.items { display: grid; gap: 6px; }
.item { justify-content: space-between; }
</style>
