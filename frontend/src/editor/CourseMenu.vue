<script setup>
// The title of the course in the bar, with a menu for everything about the course that is not in its
// blocks (specs/021 US2, US3, contracts/ui.md § 3, § 4): title and description (saved by themselves),
// who sees it, the version on the headsets, and deleting. There are fields in it, so it is a
// non-modal dialog and not a menu for assistive technology (research R6).
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useEditor } from './context'
import { availabilityStatus } from '../lib/availability'
import { basedOnText } from '../lib/courseReference'
import { formatPublishedAt } from '../lib/publication'
import AvailabilityBadge from '../components/AvailabilityBadge.vue'
import DescriptionField from '../components/DescriptionField.vue'
import Icon from '../components/Icon.vue'
import AvailabilityButton from './AvailabilityButton.vue'

const emit = defineEmits(['pick', 'delete'])
const ed = useEditor()
const root = ref(null)
const trigger = ref(null)

const isEmpty = (value) => !value?.trim()
const title = computed(() => (isEmpty(ed.course.name) ? ed.savedDetails.name : ed.course.name))
// An own copy is never shared (specs/011 FR-013).
const visibility = computed(() => (ed.basedOn ? 'private' : ed.availability.visibility))
const availability = computed(() => `Beschikbaarheid: ${availabilityStatus(visibility.value).label}`)
const version = computed(() => {
  const live = ed.publication.publication
  return live ? `Versie ${live.versionNumber} · ${formatPublishedAt(live.publishedAt)}` : 'Niet gepubliceerd'
})
const nameError = computed(() => (isEmpty(ed.course.name) ? 'Vul een titel in.' : (ed.fieldErrors.name ?? '')))
const descriptionError = computed(() => (isEmpty(ed.course.description) ? 'Vul een beschrijving in.' : (ed.fieldErrors.description ?? '')))
const STATE_TEXT = { saving: 'Opslaan…', saved: 'Opgeslagen', failed: 'Niet opgeslagen. Probeer het opnieuw.' }
const stateText = computed(() => {
  // Typed back to what was saved: nothing is unsaved anymore.
  if (ed.detailsState === 'failed' && !ed.detailsDirty) return ''
  return STATE_TEXT[ed.detailsState] ?? ''
})

const focus = () => trigger.value?.focus()
function hide({ back = false } = {}) {
  ed.detailsOpen = false
  if (back) focus()
}
// Also opened and closed from outside: a refused title opens it, a window closes it.
watch(
  () => ed.detailsOpen,
  async (open) => {
    if (!open) {
      ed.restoreEmptyDetails()
      ed.flushDetails()
      return
    }
    await nextTick()
    root.value?.querySelector('#course-title')?.focus()
  },
)
/** The focus went to something outside: Tab past the end. */
function onFocusOut(e) {
  if (ed.detailsOpen && e.relatedTarget && !root.value.contains(e.relatedTarget)) hide()
}
const closeOutside = (e) => ed.detailsOpen && root.value && !root.value.contains(e.target) && hide()
onMounted(() => window.addEventListener('mousedown', closeOutside, true))
onBeforeUnmount(() => window.removeEventListener('mousedown', closeOutside, true))
defineExpose({ focus })
</script>

<template>
  <div ref="root" class="course-menu" @focusout="onFocusOut">
    <button
      ref="trigger"
      class="trigger"
      data-test="course-menu"
      aria-haspopup="dialog"
      :aria-expanded="ed.detailsOpen"
      :aria-label="`${title}, titel en beschrijving aanpassen. ${availability}`"
      :title="`${title}\n${availability}`"
      :disabled="ed.publishing"
      @click="ed.detailsOpen = !ed.detailsOpen"
    >
      <AvailabilityBadge :visibility="visibility" icon-only decorative />
      <span class="name truncate">{{ title }}</span>
      <!-- Always has its room, so pointing at the title moves nothing (FR-012). -->
      <span class="pencil"><Icon name="pencil" :size="15" /></span>
      <Icon name="down" :size="14" />
    </button>
    <div
      v-if="ed.detailsOpen"
      class="pop"
      role="dialog"
      aria-label="Cursusgegevens"
      data-test="course-menu-panel"
      @keydown.esc.stop.prevent="hide({ back: true })"
    >
      <div class="field-block" @focusout="ed.flushDetails()">
        <DescriptionField
          id="course-title"
          v-model="ed.course.name"
          label="Titel"
          subject="De titel"
          test-id="settings-name"
          :max="255"
          :optional="false"
          :multiline="false"
          :invalid="!!nameError"
          :error-id="nameError ? 'course-title-error' : ''"
        />
        <p v-if="nameError" id="course-title-error" class="hint err" data-test="settings-error">{{ nameError }}</p>
      </div>
      <div class="field-block" @focusout="ed.flushDetails()">
        <DescriptionField
          id="course-description"
          v-model="ed.course.description"
          test-id="settings-description"
          placeholder="Voor wie is deze cursus, welk niveau en hoe lang duurt hij?"
          :max="1000"
          :optional="false"
          :rows="6"
          :invalid="!!descriptionError"
          :error-id="descriptionError ? 'course-description-error' : ''"
        />
        <p v-if="descriptionError" id="course-description-error" class="hint err" data-test="settings-error">{{ descriptionError }}</p>
      </div>
      <p class="hint state" :class="{ err: ed.detailsState === 'failed' }" role="status" data-test="details-state">{{ stateText }}</p>
      <div class="about">
        <AvailabilityButton class="who" @pick="emit('pick', $event)" />
        <div class="facts">
          <p data-test="course-version">{{ version }}</p>
          <p v-if="ed.basedOn" data-test="course-menu-origin">{{ basedOnText(ed.basedOn) }}</p>
        </div>
        <button class="btn btn-danger-solid delete" data-test="delete-course" :disabled="ed.saving || ed.publishing" @click="emit('delete')">
          <Icon name="trash" />Cursus verwijderen
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* As wide as the title, at most the room of .title-slot. */
.course-menu { position: relative; min-width: 0; }
.trigger {
  display: flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  height: 36px;
  border: 0;
  background: transparent;
  padding: 0 6px 0 4px;
  border-radius: var(--r-sm);
  cursor: pointer;
  color: var(--muted);
}
.trigger:hover:not(:disabled),
.trigger[aria-expanded='true'] { background: var(--surface-2); }
.trigger:disabled { cursor: not-allowed; }
.trigger > * { flex-shrink: 0; }
.name { flex: 0 1 auto; min-width: 0; text-align: left; font-size: 1.05rem; font-weight: 600; color: var(--fg); }
.pencil { display: inline-flex; visibility: hidden; }
.trigger:hover:not(:disabled) .pencil,
.trigger:focus-visible .pencil { visibility: visible; }
.pop {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  width: 400px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r);
  box-shadow: var(--shadow-lg);
  padding: 16px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  z-index: 40;
}
.field-block { display: grid; gap: 4px; }
/* Always there, so saving moves nothing. */
.state { min-height: 1.5em; }
/* Two buttons of the same size below each other, and the version apart from them. */
.about { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 8px 32px; padding-top: 12px; border-top: 1px solid var(--line); }
.who :deep(.availability-button) { width: 100%; justify-content: space-between; }
.facts { grid-column: 2; grid-row: 1 / span 2; padding-top: 8px; min-width: 0; font-size: 0.85rem; color: var(--muted); overflow-wrap: anywhere; }
.delete { grid-column: 1; }
</style>
