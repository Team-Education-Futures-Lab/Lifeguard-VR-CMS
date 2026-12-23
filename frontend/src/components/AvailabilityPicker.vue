<script>
import { AVAILABILITY_STATUS } from '../lib/availability'

// Who may see a video (specs/003 contracts/ui.md § Beschikbaarheid kiezen) or a course in the
// course library (specs/009 contracts/ui.md). Used in the upload dialog, the video window and
// the window of a course to choose organisations. Value: { visibility, accessOrganisationIds }.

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
  // Unique per picker, so labels and radio groups of several pickers do not mix.
  idPrefix: { type: String, required: true },
  // Only the organisations of "Selectief", for a value that already is selective (specs/020 FR-016).
  organisationsOnly: { type: Boolean, default: false },
  // 'video' (default), 'course', or 'adminVideo' (the administrator, specs/014): the names and hints differ.
  subject: { type: String, default: 'video', validator: (v) => ['video', 'course', 'adminVideo'].includes(v) },
})
const emit = defineEmits(['update:modelValue'])

// The hints per subject: a video (specs/003) or a course in the course library (specs/009 contracts/ui.md).
const HINTS = {
  video: {
    public: 'Alle organisaties kunnen deze video zien.',
    selective: 'Alleen de organisaties die je kiest.',
    private: 'Alleen jouw organisatie ziet deze video.',
  },
  // The administrator is not the owner, so "jouw organisatie" becomes "de eigenaar" (specs/014 research R10).
  adminVideo: {
    public: 'Alle organisaties kunnen deze video zien.',
    selective: 'Alleen de eigenaar en de organisaties die je kiest.',
    private: 'Alleen de eigenaar kan deze video zien.',
  },
  course: {
    public: 'Alle organisaties zien deze cursus in de cursusbibliotheek.',
    selective: 'Jouw eigen organisatie en de organisaties die je kiest. Jouw organisatie houdt altijd toegang.',
    private: 'Alleen jouw organisatie ziet deze cursus.',
  },
}
// The names of a video; a course has the names of its availability button (specs/020 FR-018).
const VIDEO_LABELS = { public: 'Algemeen beschikbaar', selective: 'Selectief beschikbaar', private: 'Alleen eigen organisatie' }
const labelOf = (visibility) => (props.subject === 'course' ? AVAILABILITY_STATUS[visibility].label : VIDEO_LABELS[visibility])
const noOrganisationMessage = computed(() =>
  props.organisationsOnly ? 'Kies minstens één organisatie.' : `Kies minstens één organisatie, of kies ‘${labelOf('private')}’.`,
)
const OPTIONS = computed(() => [
  { value: 'public', label: labelOf('public'), hint: HINTS[props.subject].public },
  { value: 'selective', label: labelOf('selective'), hint: HINTS[props.subject].selective },
  { value: 'private', label: labelOf('private'), hint: HINTS[props.subject].private },
])
const FILTER_FROM = 10

const filter = ref('')
const chosen = computed(() => new Set(props.modelValue.accessOrganisationIds ?? []))
const noOthers = computed(() => props.organisations.length === 0)
const shown = computed(() => {
  const query = filter.value.trim().toLowerCase()
  return query ? props.organisations.filter((o) => o.name.toLowerCase().includes(query)) : props.organisations
})

function setVisibility(visibility) {
  emit('update:modelValue', { ...props.modelValue, visibility })
}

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
    <legend class="label">{{ organisationsOnly ? 'Organisaties' : 'Beschikbaarheid' }}</legend>
    <p v-if="organisationsOnly" class="muted small hint">{{ noOthers ? 'Er zijn nog geen andere organisaties.' : HINTS[subject].selective }}</p>
    <template v-for="option in OPTIONS" :key="option.value">
    <label v-if="!organisationsOnly" class="option" :class="{ disabled: option.value === 'selective' && noOthers }">
      <input
        type="radio"
        :name="`${idPrefix}-visibility`"
        :value="option.value"
        :checked="modelValue.visibility === option.value"
        :disabled="option.value === 'selective' && noOthers"
        :data-test="`visibility-${option.value}`"
        @change="setVisibility(option.value)"
      />
      <span>
        <span class="option-label">{{ option.label }}</span>
        <span class="muted small">{{ option.value === 'selective' && noOthers ? 'Er zijn nog geen andere organisaties.' : option.hint }}</span>
      </span>
    </label>

    <!-- The organisations belong to this choice, so they are listed right below it. -->
    <div v-if="option.value === 'selective' && modelValue.visibility === 'selective'" class="organisations" :class="{ alone: organisationsOnly }">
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
      <p v-if="!isAvailabilityValid(modelValue) && !(organisationsOnly && noOthers)" class="problem" role="alert" data-test="no-organisation">{{ noOrganisationMessage }}</p>
    </div>
    </template>
  </fieldset>
</template>

<style scoped>
.availability { border: 0; padding: 0; margin: 0; display: grid; gap: 6px; min-width: 0; }
.label { font-size: 0.85rem; font-weight: 500; padding: 0; margin-bottom: 2px; }
.option { display: flex; gap: 8px; align-items: flex-start; cursor: pointer; }
.option > span { display: grid; }
.option.disabled { cursor: not-allowed; opacity: 0.6; }
.option input { margin-top: 3px; }
.option-label { font-size: 0.9rem; }
.organisations { display: grid; gap: 6px; margin-left: 24px; }
.organisations.alone { margin-left: 0; }
.hint { margin: 0 0 4px; }
.checks { display: grid; gap: 4px; max-height: 160px; overflow-y: auto; }
.check { display: flex; gap: 8px; align-items: center; font-size: 0.9rem; cursor: pointer; }
.problem { margin: 0; color: var(--err); font-weight: 500; font-size: 0.85rem; }
</style>
