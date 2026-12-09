<script setup>
// Tab "Ontdekken" of the course library (specs/016 US3, contracts/ui.md): the live versions of the
// courses other organisations share (specs/009), as cards (specs/015), with "Al overgenomen" and
// "Bekijken" for a course the organisation already has (FR-013, research R5). The course window
// opens on top, so the list keeps its state (specs/009 FR-019).
import { computed, ref } from 'vue'
import { getLibraryCourse } from '../api/courseLibrary'
import { formatPublishedAt } from '../lib/publication'
import { fromLibraryCourse } from '../lib/courseCard'
import { libraryView } from '../lib/courseLibrary'
import { toast } from '../lib/ui'
import { useCourseReferences } from '../stores/courseReferences'
import CourseCard from '../components/CourseCard.vue'
import CourseLibraryDetailsDialog from '../components/CourseLibraryDetailsDialog.vue'
import Icon from '../components/Icon.vue'
import LibraryToolbar from './LibraryToolbar.vue'

const NOT_AVAILABLE = 'Deze cursus is niet meer beschikbaar.'

const props = defineProps({
  // Only courses of other organisations (research R3).
  courses: { type: Array, required: true },
  loadState: { type: String, required: true }, // loading | ready | error
  filters: { type: Object, required: true },
})
const emit = defineEmits(['update:filters', 'retry', 'reload', 'gone'])
const references = useCourseReferences()
const openCourse = ref(null) // the course in the course window, or null when it is closed

// What the organisation took over now: the store of references is the one source (research R5).
const takenOverIds = computed(() => new Set(references.references.map((r) => r.courseId)))
const shown = computed(() => libraryView(props.courses, { ...props.filters, ownerId: props.filters.owner?.id ?? null }))
const cards = computed(() => shown.value.map((course) => ({ course, card: fromLibraryCourse(course), takenOver: takenOverIds.value.has(course.id) })))

const setOwner = (owner) => emit('update:filters', { ...props.filters, owner })
function setOwnerFromWindow(owner) {
  openCourse.value = null
  setOwner({ id: owner.id, name: owner.name })
}
function clearFilters() {
  emit('update:filters', { ...props.filters, query: '', videoMode: 'all', owner: null })
}

// The window shows the course as it is now. A course that was unpublished or deleted meanwhile
// leaves the loaded list with a message (specs/009 US5, research R11); there is no polling.
async function open(course) {
  try {
    const details = await getLibraryCourse(course.id)
    openCourse.value = { ...details, takenOver: takenOverIds.value.has(course.id) }
  } catch (err) {
    if (err.status === 404) {
      toast(NOT_AVAILABLE)
      emit('gone', course.id)
    } else if (err.status !== 401) toast(err.message)
  }
}

// After "Toevoegen aan mijn organisatie" (specs/010 US1): the store already has the reference.
function markAdded(courseId) {
  if (openCourse.value?.id === courseId) openCourse.value = { ...openCourse.value, takenOver: true }
}
function unavailable() {
  openCourse.value = null
  toast(NOT_AVAILABLE)
  emit('reload')
}
</script>

<template>
  <p v-if="loadState === 'loading'" class="muted">Cursussen laden…</p>
  <div v-else-if="loadState === 'error'" class="empty-state">
    <p>De cursusbibliotheek kon niet worden geladen. Probeer het later opnieuw.</p>
    <button class="btn" @click="emit('retry')">Opnieuw</button>
  </div>
  <div v-else-if="!courses.length" class="empty-state" data-test="empty-discover-list">
    <p>Er zijn nog geen cursussen die andere organisaties delen.</p>
  </div>
  <template v-else>
    <LibraryToolbar
      :model-value="filters"
      :shown="shown.length"
      :total="courses.length"
      placeholder="Zoek op naam, beschrijving of organisatie"
      with-sort
      @update:model-value="emit('update:filters', $event)"
    />
    <ul v-if="cards.length" class="card-list">
      <li v-for="{ course, card, takenOver } in cards" :key="course.id" class="row" data-test="library-course">
        <CourseCard :card="card" owner-filter @open="open(course)" @filter-owner="setOwner">
          <template #status>
            <span class="publication-detail">Op de Quest: versie {{ course.versionNumber }} · {{ formatPublishedAt(course.publishedAt) }}</span>
            <!-- "Bekijken" is in the course window only. -->
            <span v-if="takenOver" class="taken-over-label" data-test="already-taken-over"><Icon name="check" :size="13" />Al overgenomen</span>
          </template>
        </CourseCard>
      </li>
    </ul>
    <div v-else class="empty-state" data-test="no-results">
      <p>Geen cursussen gevonden</p>
      <button class="btn" data-test="clear-filters" @click="clearFilters">Zoekterm en filters wissen</button>
    </div>
  </template>

  <CourseLibraryDetailsDialog
    v-if="openCourse"
    :course="openCourse"
    @close="openCourse = null"
    @filter-owner="setOwnerFromWindow"
    @added="markAdded"
    @unavailable="unavailable"
  />
</template>

<style scoped>
.publication-detail { font-size: 0.85rem; }
.taken-over-label { display: inline-flex; gap: 4px; align-items: center; font-size: 0.8rem; font-weight: 600; color: var(--ok); }
</style>
