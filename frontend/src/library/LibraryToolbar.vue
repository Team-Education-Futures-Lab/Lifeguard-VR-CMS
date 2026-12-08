<script setup>
// Search and filters of one tab of the course library (specs/016 FR-015 – FR-019, contracts/ui.md
// § Werkbalk). The tab decides which parts are shown; the values live in the tab (and the store).
import { computed } from 'vue'
import { SORT_OPTIONS, STATUS_OPTIONS, VIDEO_MODE_OPTIONS, isFiltering } from '../lib/courseLibrary'

const props = defineProps({
  // { query, videoMode, status?, owner?, sort? }
  modelValue: { type: Object, required: true },
  shown: { type: Number, required: true },
  total: { type: Number, required: true },
  placeholder: { type: String, default: 'Zoek op naam of beschrijving' },
  withStatus: { type: Boolean, default: false },
  withSort: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue'])

const set = (value) => emit('update:modelValue', { ...props.modelValue, ...value })
const filtering = computed(() =>
  isFiltering({
    query: props.modelValue.query,
    videoMode: props.modelValue.videoMode,
    status: props.modelValue.status ?? 'all',
    ownerId: props.modelValue.owner?.id ?? null,
  }),
)
const countText = computed(() => `${props.shown} van ${props.total} ${props.total === 1 ? 'cursus' : 'cursussen'}`)
</script>

<template>
  <div class="toolbar" data-test="toolbar">
    <input
      :value="modelValue.query"
      class="input search"
      type="search"
      :placeholder="placeholder"
      :aria-label="placeholder"
      data-test="search"
      @input="set({ query: $event.target.value })"
    />
    <button
      v-if="modelValue.owner"
      type="button"
      class="chip"
      :aria-label="`Filter op ${modelValue.owner.name} wissen`"
      data-test="owner-filter"
      @click="set({ owner: null })"
    >
      Organisatie: {{ modelValue.owner.name }} <span class="chip-x" aria-hidden="true">✕</span>
    </button>
    <select
      :value="modelValue.videoMode"
      class="select narrow"
      aria-label="Soort video"
      data-test="video-mode-filter"
      @change="set({ videoMode: $event.target.value })"
    >
      <option v-for="option in VIDEO_MODE_OPTIONS" :key="option.key" :value="option.key">{{ option.label }}</option>
    </select>
    <select
      v-if="withStatus"
      :value="modelValue.status"
      class="select narrow"
      aria-label="Status"
      data-test="status-filter"
      @change="set({ status: $event.target.value })"
    >
      <option v-for="option in STATUS_OPTIONS" :key="option.key" :value="option.key">{{ option.label }}</option>
    </select>
    <select
      v-if="withSort"
      :value="modelValue.sort"
      class="select narrow"
      aria-label="Sorteren"
      data-test="sort"
      @change="set({ sort: $event.target.value })"
    >
      <option v-for="option in SORT_OPTIONS" :key="option.key" :value="option.key">{{ option.label }}</option>
    </select>
  </div>
  <p class="result-count muted" aria-live="polite" data-test="result-count-live">
    <span v-if="filtering" data-test="result-count">{{ countText }}</span>
  </p>
</template>

<style scoped>
.toolbar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 4px; }
.search { flex: 1 1 260px; min-width: 0; }
.narrow { width: auto; max-width: 100%; }
.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border: 1px solid var(--pill-other-border);
  border-radius: 999px;
  background: var(--pill-other-bg);
  color: var(--pill-other-fg);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}
.chip:hover { background: var(--pill-other-bg-hover); }
.chip-x { font-size: 0.8rem; }
.result-count { min-height: 1.2em; margin: 4px 0 8px; font-size: 0.85rem; }
</style>
