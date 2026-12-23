<script>
// Which organisations see a video or a course with "Selectief" (specs/003, specs/009, specs/023
// contracts/ui.md). The setting itself is chosen in AvailabilityMenu. Used in the window "Video
// toevoegen" and in AvailabilityDialog. Value: { visibility, accessOrganisationIds }.

/** 'selective' needs at least one organisation (FR-004). */
export function isAvailabilityValid(value) {
  return value?.visibility !== 'selective' || (value.accessOrganisationIds ?? []).length > 0
}
</script>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  modelValue: { type: Object, required: true },
  organisations: { type: Array, default: () => [] },
  // 'video' (default), 'course', or 'adminVideo' (the administrator, specs/014): the hints differ.
  subject: { type: String, default: 'video', validator: (v) => ['video', 'course', 'adminVideo'].includes(v) },
})
const emit = defineEmits(['update:modelValue'])

const HINTS = {
  video: 'De organisaties die je kiest. Jouw eigen organisatie houdt altijd toegang.',
  // The administrator is not the owner, so "jouw organisatie" becomes "de eigenaar" (specs/014 research R10).
  adminVideo: 'Alleen de eigenaar en de organisaties die je kiest.',
  course: 'Jouw eigen organisatie en de organisaties die je kiest. Jouw organisatie houdt altijd toegang.',
}
const FILTER_FROM = 10

const filter = ref('')
const chosen = computed(() => new Set(props.modelValue.accessOrganisationIds ?? []))
const noOthers = computed(() => props.organisations.length === 0)
const shown = computed(() => {
  const query = filter.value.trim().toLowerCase()
  return query ? props.organisations.filter((o) => o.name.toLowerCase().includes(query)) : props.organisations
})

function toggle(id, on) {
  const ids = new Set(chosen.value)
  if (on) ids.add(id)
  else ids.delete(id)
  // Keep the order of the list, so the value does not depend on the order of clicking.
  const ordered = props.organisations.map((o) => o.id).filter((orgId) => ids.has(orgId))
  emit('update:modelValue', { ...props.modelValue, accessOrganisationIds: ordered })
}
</script>

<template>
  <fieldset class="availability" data-test="availability">
    <legend class="label">Organisaties</legend>
    <p class="muted small hint">{{ noOthers ? 'Er zijn nog geen andere organisaties.' : HINTS[subject] }}</p>
    <input
      v-if="organisations.length > FILTER_FROM"
      v-model="filter"
      class="input"
      type="search"
      placeholder="Zoek een organisatie"
      aria-label="Zoek een organisatie"
    />
    <div class="checks">
      <label v-for="organisation in shown" :key="organisation.id" class="check">
        <input
          type="checkbox"
          :checked="chosen.has(organisation.id)"
          :data-test="`organisation-${organisation.id}`"
          @change="toggle(organisation.id, $event.target.checked)"
        />
        {{ organisation.name }}
      </label>
    </div>
    <p v-if="!isAvailabilityValid(modelValue) && !noOthers" class="problem" role="alert" data-test="no-organisation">Kies minstens één organisatie.</p>
  </fieldset>
</template>

<style scoped>
.availability { border: 0; padding: 0; margin: 0; display: grid; gap: 6px; min-width: 0; }
.label { font-size: 0.85rem; font-weight: 500; padding: 0; margin-bottom: 2px; }
.hint { margin: 0 0 4px; }
.checks { display: grid; gap: 4px; max-height: 160px; overflow-y: auto; }
.check { display: flex; gap: 8px; align-items: center; font-size: 0.9rem; cursor: pointer; }
.problem { margin: 0; color: var(--err); font-weight: 500; font-size: 0.85rem; }
</style>
