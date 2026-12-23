<script setup>
// Tab "Ontdekken" of the course library (specs/016 US3, contracts/ui.md): the live versions of the
// courses other organisations share (specs/009), as cards (specs/015), with "Al overgenomen" for a
// course the organisation already has, or a label when it only has an own copy (specs/027 US3). A course that was taken over opens the same window as in "Overgenomen", without a
// step in between (FR-013, specs/024 FR-007). The course window
// opens on top, so the list keeps its state (specs/009 FR-019).
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getLibraryCourse } from '../api/courseLibrary'
import { fromLibraryCourse } from '../lib/courseCard'
import { libraryView } from '../lib/courseLibrary'
import { HAS_COPY_LABEL } from '../lib/courseReference'
import { takeOver } from '../lib/takeOver'
import { toast } from '../lib/ui'
import { useCourseReferences } from '../stores/courseReferences'
import CourseCard from '../components/CourseCard.vue'
import CourseLibraryDetailsDialog from '../components/CourseLibraryDetailsDialog.vue'
import Icon from '../components/Icon.vue'
import TakenOverCourseDialog from '../components/TakenOverCourseDialog.vue'
import LibraryToolbar from './LibraryToolbar.vue'

const NOT_AVAILABLE = 'Deze cursus is niet meer beschikbaar.'

const props = defineProps({
  // Only courses of other organisations (research R3).
  courses: { type: Array, required: true },
  loadState: { type: String, required: true }, // loading | ready | error
  filters: { type: Object, required: true },
})
// refresh: load the list again, while it stays on the screen; details: the course as the server knows it now.
const emit = defineEmits(['update:filters', 'retry', 'reload', 'refresh', 'details', 'gone'])
const router = useRouter()
const references = useCourseReferences()
const openCourse = ref(null) // the course in the course window, or null when it is closed
const openReference = ref(null) // the same for a course that was taken over before
const takingOver = ref(new Set()) // the ids of the courses that are being taken over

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
  openReference.value = references.references.find((r) => r.courseId === course.id) ?? null
  if (openReference.value) return
  try {
    const details = await getLibraryCourse(course.id)
    emit('details', details)
    openCourse.value = { ...details }
  } catch (err) {
    if (err.status === 404) {
      toast(NOT_AVAILABLE)
      emit('gone', course.id)
    } else if (err.status !== 401) toast(err.message)
  }
}

/**
 * Taking the course of the window over (specs/024 US1, research R1). It goes on when that window
 * closes; a failure is then a message with the name, because no window shows it (FR-006).
 */
async function onTakeOver() {
  const course = openCourse.value
  takingOver.value.add(course.id)
  const result = await takeOver(course.id)
  takingOver.value.delete(course.id)
  // Another object is another window, also for the same course.
  if (result.outcome === 'unavailable') {
    if (openCourse.value?.id === course.id) openCourse.value = null
    toast(NOT_AVAILABLE)
    emit('reload')
  } else if (result.message && openCourse.value !== course) toast(`“${course.name}”: ${result.message}`)
  return result
}
/** After "Aanpassen" the editor opens with the own copy (specs/011 FR-007). */
function openCopy(courseId) {
  openReference.value = null
  router.push('/courses/' + courseId)
}
onBeforeUnmount(() => (openCourse.value = null))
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
            <span v-if="takenOver" class="taken-over-label" data-test="already-taken-over"><Icon name="check" :size="13" />Al overgenomen</span>
            <span v-else-if="course.hasCopy" class="has-copy-label" data-test="has-copy-label"><Icon name="copy" :size="14" />{{ HAS_COPY_LABEL }}</span>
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
    :key="openCourse.id"
    :course="{ ...openCourse, takenOver: takenOverIds.has(openCourse.id) }"
    :take-over="onTakeOver"
    :busy="takingOver.has(openCourse.id)"
    @close="openCourse = null"
    @filter-owner="setOwnerFromWindow"
  />
  <TakenOverCourseDialog
    v-if="openReference"
    :reference="openReference"
    @close="openReference = null"
    @removed="openReference = null"
    @copied="openCopy"
    @stale="openReference = null; references.load(); emit('refresh')"
  />
</template>

<style scoped>
.taken-over-label { display: inline-flex; gap: 4px; align-items: center; font-size: 0.8rem; font-weight: 600; color: var(--ok); }
.has-copy-label {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--todo);
  color: #fff;
  font-size: 0.8rem;
  font-weight: 600;
  white-space: nowrap;
}
</style>
