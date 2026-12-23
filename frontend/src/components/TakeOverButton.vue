<script setup>
// "Toevoegen aan mijn organisatie": one button that also shows that it is busy or that it worked
// (specs/024 contracts/ui.md § 2, research R2, R3). It stays the same element, as wide as its longest
// text and never `disabled`, so its place and the focus never change.
const LABELS = { idle: 'Toevoegen aan mijn organisatie', busy: 'Bezig met toevoegen…', done: 'Overgenomen' }

const props = defineProps({
  state: { type: String, required: true, validator: (v) => ['idle', 'busy', 'done'].includes(v) },
  // It worked just now: the short animation.
  celebrate: { type: Boolean, default: false },
})
const emit = defineEmits(['take-over'])
const onClick = () => props.state === 'idle' && emit('take-over')
</script>

<template>
  <button
    type="button"
    class="btn stack-labels take-over"
    :class="{ celebrate }"
    data-test="add-course"
    :data-state="state"
    :aria-disabled="state === 'idle' ? undefined : 'true'"
    :aria-busy="state === 'busy' ? 'true' : undefined"
    @click="onClick"
  >
    <span class="take-over-label">
      <svg v-if="state === 'done'" class="check" data-test="take-over-check" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path d="M3 8.5l3.2 3.2L13 5" pathLength="1" />
      </svg>{{ LABELS[state] }}</span>
    <span v-for="l in LABELS" :key="l" class="stack-ghost" aria-hidden="true" :data-label="l"></span>
  </button>
</template>

<style scoped>
.take-over-label { display: inline-flex; align-items: center; gap: 6px; }
.check { fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1; }
.take-over[aria-disabled] { cursor: default; }
.take-over[data-state='busy'] { background: var(--surface-2); color: var(--muted); }
.take-over[data-state='done'] { background: var(--ok); border-color: var(--ok); color: #fff; }

/* 600 ms in all, and nothing moves without this preference (FR-005, FR-007). */
@media (prefers-reduced-motion: no-preference) {
  .celebrate { animation: take-over-pop 0.4s ease-out; }
  .celebrate .check path { animation: take-over-check 0.4s ease-out 0.2s backwards; }
}
@keyframes take-over-pop {
  40% { transform: scale(1.05); box-shadow: 0 0 0 4px color-mix(in srgb, var(--ok) 30%, transparent); }
}
@keyframes take-over-check {
  from { stroke-dashoffset: 1; }
}
</style>
