<script setup>
// Tab "Overgenomen" of the course library (specs/016 US1, contracts/ui.md): the courses taken over
// from other organisations, as on the former page "Cursussen" (specs/010, 011, 015), with search and
// filters. `?open=<courseId>` opens the window of that course ("Bekijken", research R5).
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { formatPublishedAt } from '../lib/publication'
import { newVersionLabel, withdrawnText } from '../lib/courseReference'
import { fromReference } from '../lib/courseCard'
import { filterCourses } from '../lib/courseLibrary'
import CourseCard from '../components/CourseCard.vue'
import Icon from '../components/Icon.vue'
import TakenOverCourseDialog from '../components/TakenOverCourseDialog.vue'
import LibraryToolbar from './LibraryToolbar.vue'

const props = defineProps({
  references: { type: Array, required: true },
  loadState: { type: String, required: true }, // loading | ready | error
  filters: { type: Object, required: true },
})
const emit = defineEmits(['update:filters', 'retry', 'reload'])
const route = useRoute()
const router = useRouter()
const openReference = ref(null)

// By name (specs/010 contracts/ui.md), then filtered (FR-015, FR-016, FR-018).
const sorted = computed(() =>
  [...props.references].sort((a, b) => a.name.localeCompare(b.name, 'nl', { sensitivity: 'base' }) || a.courseId - b.courseId),
)
const shown = computed(() => filterCourses(sorted.value, { ...props.filters, ownerId: props.filters.owner?.id ?? null }))
const cards = computed(() => shown.value.map((r) => ({ r, card: fromReference(r) })))

const setOwner = (owner) => emit('update:filters', { ...props.filters, owner })
function clearFilters() {
  emit('update:filters', { ...props.filters, query: '', videoMode: 'all', owner: null })
}

/** After "Aanpassen" the editor opens with the own copy (specs/011 FR-007). */
function openCopy(courseId) {
  openReference.value = null
  router.push('/courses/' + courseId)
}

// "Bekijken" from Ontdekken: open the window of that course once the list is there.
watch(
  () => [route.query.open, props.loadState],
  ([open, state]) => {
    if (open === undefined || state !== 'ready') return
    const reference = props.references.find((r) => String(r.courseId) === String(open))
    if (reference) openReference.value = reference
    const { open: _drop, ...query } = route.query
    router.replace({ query })
  },
  { immediate: true },
)
</script>

<template>
  <p v-if="loadState === 'loading'" class="muted">Cursussen laden…</p>
  <div v-else-if="loadState === 'error'" class="empty-state">
    <p>De overgenomen cursussen konden niet worden geladen.</p>
    <button class="btn" @click="emit('retry')">Opnieuw</button>
  </div>
  <div v-else-if="!references.length" class="empty-state" data-test="empty-taken-over">
    <p>Je hebt nog geen cursussen van andere organisaties overgenomen.</p>
    <div class="empty-actions">
      <RouterLink class="btn" :to="{ path: '/course-library', query: { tab: 'discover' } }" data-test="empty-discover">Ontdek cursussen</RouterLink>
    </div>
  </div>
  <template v-else>
    <LibraryToolbar
      :model-value="filters"
      :shown="shown.length"
      :total="references.length"
      placeholder="Zoek op naam, beschrijving of organisatie"
      @update:model-value="emit('update:filters', $event)"
    />
    <ul v-if="cards.length" class="card-list" data-test="taken-over-section">
      <li v-for="{ r, card } in cards" :key="r.courseId" class="row" data-test="taken-over-row">
        <CourseCard :card="card" owner-filter @open="openReference = r" @filter-owner="setOwner">
          <template #status>
            <span class="publication-detail">Op de Quest: versie {{ r.version.versionNumber }} · {{ formatPublishedAt(r.version.publishedAt) }}</span>
            <span v-if="withdrawnText(r)" class="withdrawn" data-test="withdrawn"><Icon name="info" :size="13" />{{ withdrawnText(r) }}</span>
            <span v-else-if="r.notice" class="notice-line" data-test="new-version-notice"><Icon name="info" :size="13" />{{ newVersionLabel(r) }}</span>
            <span v-else-if="r.newVersion" class="newer" data-test="newer-version">{{ newVersionLabel(r) }}</span>
          </template>
        </CourseCard>
      </li>
    </ul>
    <div v-else class="empty-state" data-test="no-results">
      <p>Geen cursussen gevonden</p>
      <button class="btn" data-test="clear-filters" @click="clearFilters">Zoekterm en filters wissen</button>
    </div>
  </template>

  <TakenOverCourseDialog
    v-if="openReference"
    :reference="openReference"
    @close="openReference = null"
    @removed="openReference = null"
    @copied="openCopy"
    @stale="openReference = null; emit('reload')"
  />
</template>

<style scoped>
.publication-detail { font-size: 0.85rem; }
.withdrawn, .newer { display: inline-flex; gap: 4px; align-items: center; font-size: 0.8rem; color: var(--muted); }
.notice-line { display: inline-flex; gap: 4px; align-items: center; font-size: 0.8rem; font-weight: 600; color: var(--brand-text); }
</style>
