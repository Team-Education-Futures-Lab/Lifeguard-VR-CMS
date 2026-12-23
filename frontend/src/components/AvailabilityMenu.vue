<script setup>
// The button with the availability of a course or a video, and its menu with the three settings, which
// look like the button itself (specs/020 US2, specs/023 contracts/ui.md § 5). Used in the course
// editor, the window "Video toevoegen" and on the video card. It only says what was picked.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { AVAILABILITY_STATUS, availabilityStatus } from '../lib/availability'
import AvailabilityBadge from './AvailabilityBadge.vue'
import Icon from './Icon.vue'
import QuickTooltip from './QuickTooltip.vue'

const props = defineProps({
  // 'private' | 'selective' | 'public'
  visibility: { type: String, required: true },
  // Only the icon; the name is then the tooltip.
  iconOnly: { type: Boolean, default: false },
  // The accessible name; without it "Beschikbaarheid: Privé".
  label: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  // Why it cannot be changed. The button stays reachable, so the reason can be read (specs/027 US5).
  lockedReason: { type: String, default: '' },
  // There are no other organisations to choose.
  selectiveDisabled: { type: Boolean, default: false },
})
// The chosen setting: 'private' | 'selective' | 'public'.
const emit = defineEmits(['pick'])

const NO_ORGANISATIONS = 'Er zijn nog geen andere organisaties.'
const LABELS = Object.values(AVAILABILITY_STATUS).map((s) => s.label)

const open = ref(false)
const root = ref(null)
const button = ref(null)
const list = ref(null)
const status = computed(() => availabilityStatus(props.visibility))
const text = computed(() => `Beschikbaarheid: ${status.value.label}`)
const reasonId = useId()
const isOff = (value) => value === 'selective' && props.selectiveDisabled

async function toggle() {
  if (props.lockedReason) return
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
  if (isOff(value)) return
  closeMenu()
  emit('pick', value)
}
function move(step) {
  const all = [...list.value.querySelectorAll('[role="menuitemradio"]')]
  all[(all.indexOf(document.activeElement) + step + all.length) % all.length].focus()
}
const closeOutside = (e) => root.value && !root.value.contains(e.target) && (open.value = false)
const onFocusOut = (e) => e.relatedTarget && closeOutside({ target: e.relatedTarget })
/** Escape closes the options only, not the menu or window around them (specs/021 research R6). */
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
  <div ref="root" class="availability-control" :class="{ 'icon-only': iconOnly }" data-test="availability-control" @keydown.esc="onEscape" @focusout="onFocusOut">
    <button
      ref="button"
      type="button"
      class="btn availability-button"
      data-test="availability-button"
      :style="{ backgroundColor: status.color, borderColor: status.color }"
      :aria-label="label || text"
      :aria-haspopup="lockedReason ? undefined : 'menu'"
      :aria-expanded="lockedReason ? undefined : open"
      :aria-disabled="lockedReason ? 'true' : undefined"
      :aria-describedby="lockedReason ? reasonId : undefined"
      :title="iconOnly && !lockedReason ? text : undefined"
      :disabled="disabled"
      @click="toggle"
    >
      <AvailabilityBadge v-if="iconOnly" class="badge" :visibility="visibility" icon-only decorative />
      <template v-else>
        <!-- Always as wide as the longest name, so another status never moves what is next to it. -->
        <span class="stack-labels">
          <AvailabilityBadge class="badge" :visibility="visibility" />
          <span v-for="l in LABELS" :key="l" class="stack-ghost" aria-hidden="true" :data-label="l"></span>
        </span>
        <Icon v-if="!lockedReason" class="arrow" name="down" :size="14" />
      </template>
    </button>
    <QuickTooltip v-if="lockedReason" :id="reasonId" :target="button" :text="lockedReason" />
    <div v-if="open" class="pop" data-test="availability-menu" @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)">
      <div ref="list" class="items" role="menu" aria-label="Beschikbaarheid">
        <button
          v-for="(s, value) in AVAILABILITY_STATUS"
          :key="value"
          type="button"
          class="btn availability-button item"
          role="menuitemradio"
          :aria-checked="visibility === value"
          :aria-disabled="isOff(value) ? 'true' : undefined"
          :title="isOff(value) ? NO_ORGANISATIONS : undefined"
          :data-test="`pick-${value}`"
          :style="{ backgroundColor: s.color, borderColor: s.color }"
          @click="pick(value)"
        >
          <AvailabilityBadge class="badge" :visibility="value" />
          <Icon v-if="visibility === value" name="check" :size="14" />
        </button>
      </div>
      <p v-if="selectiveDisabled" class="muted small none" data-test="no-other-organisations">{{ NO_ORGANISATIONS }}</p>
    </div>
  </div>
</template>

<style scoped>
.availability-control { position: relative; }
.availability-button { padding: 0 10px 0 8px; color: #fff; }
.availability-button:hover:not(:disabled, [aria-disabled]) { filter: brightness(1.18); }
.availability-button[aria-disabled] { cursor: not-allowed; }
.item[aria-disabled] { opacity: 0.5; }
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
.none { margin: 6px 2px 0; }
.icon-only > .availability-button { width: 34px; height: 34px; padding: 0; justify-content: center; }
.icon-only .pop { left: auto; right: 0; width: 170px; }
</style>
