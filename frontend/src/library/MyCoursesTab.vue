<script setup>
// Tab "Mijn cursussen" of the course library (specs/016 US1, contracts/ui.md): the own courses and
// own copies, as on the former page "Cursussen" (specs/004, 006, 009, 015), with search, filters
// and who took a course over (FR-031). The list comes from the page; deleting is done here. The
// availability, name and description are changed on the card (specs/024 US2, US5).
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { listOtherOrganisations } from '../api/videos'
import { confirmAndDeleteCourse } from '../lib/courseDelete'
import { fromOwnCourse } from '../lib/courseCard'
import { filterCourses } from '../lib/courseLibrary'
import { useAuth } from '../stores/auth'
import { useStyle } from '../stores/style'
import CourseAvailability from '../components/CourseAvailability.vue'
import CourseCard from '../components/CourseCard.vue'
import Icon from '../components/Icon.vue'
import PublicationStatus from '../components/PublicationStatus.vue'
import LibraryToolbar from './LibraryToolbar.vue'

const props = defineProps({
  courses: { type: Array, required: true },
  loadState: { type: String, required: true }, // loading | ready | error
  filters: { type: Object, required: true },
  // (id, changes) => Promise; the page does it, so it goes on when this tab closes.
  saveDetails: { type: Function, required: true },
})
// 'visibility': the availability of a course changed. 'gone': a colleague deleted the course.
const emit = defineEmits(['update:filters', 'visibility', 'gone', 'removed', 'retry', 'new-course'])
const auth = useAuth()
const style = useStyle()

// Last edited first (specs/004 contracts/ui.md), then filtered (FR-015 – FR-017).
const sorted = computed(() => [...props.courses].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt) || b.id - a.id))
// A card whose text is open stays, also when it no longer matches.
const editing = reactive(new Set())
const shown = computed(() => {
  const matches = new Set(filterCourses(sorted.value, props.filters, { searchOwner: false }))
  return sorted.value.filter((c) => matches.has(c) || editing.has(c.id))
})
const rows = computed(() =>
  shown.value.map((c) => ({
    c,
    card: fromOwnCourse(c, { logoUrl: style.logoUrl, organisationName: auth.organisation?.name }),
    receivers: c.receivers ?? [],
  })),
)

const receiversLabel = (receivers) =>
  `Overgenomen door ${receivers.length} ${receivers.length === 1 ? 'organisatie' : 'organisaties'}`
const receiversNames = (receivers) => `Overgenomen door: ${receivers.map((r) => r.name).join(', ')}`

function clearFilters() {
  emit('update:filters', { ...props.filters, query: '', videoMode: 'all', status: 'all' })
}

// Once for all cards. Not known (yet): then "Selectief" can be chosen and the card finds out.
const organisations = ref(null)
onMounted(async () => {
  organisations.value = await listOtherOrganisations().catch(() => null)
})

/** The card disappears, so the focus goes to the next one, or else the one before it. */
const list = ref(null)
const indexOf = (id) => rows.value.findIndex((r) => r.c.id === id)
async function focusNear(index) {
  await nextTick()
  // The user is already somewhere else.
  if (document.activeElement && document.activeElement !== document.body) return
  const links = list.value?.querySelectorAll('.cc-open') ?? []
  links[Math.min(index, links.length - 1)]?.focus()
}
function gone(id) {
  const index = indexOf(id)
  emit('gone', id)
  focusNear(index)
}
async function save(id, changes) {
  const index = indexOf(id)
  try {
    await props.saveDetails(id, changes)
  } catch (error) {
    // The page took the course out of the list.
    if (error.status === 404) {
      editing.delete(id)
      focusNear(index)
    }
    throw error
  }
}

// The same confirmation as in the editor (specs/018 FR-015, lib/courseDelete.js).
async function remove(c) {
  if (await confirmAndDeleteCourse(c)) emit('removed', c.id)
}
</script>

<template>
  <p v-if="loadState === 'loading'" class="muted">Cursussen laden…</p>
  <div v-else-if="loadState === 'error'" class="empty-state">
    <p>De cursussen konden niet worden geladen.</p>
    <button class="btn" @click="emit('retry')">Opnieuw</button>
  </div>
  <div v-else-if="!courses.length" class="empty-state" data-test="empty-mine">
    <p>Er zijn nog geen eigen cursussen.</p>
    <div class="empty-actions">
      <button class="btn btn-primary" data-test="empty-new-course" @click="emit('new-course')"><Icon name="plus" :size="15" />Nieuwe cursus</button>
      <RouterLink class="btn" :to="{ path: '/course-library', query: { tab: 'discover' } }" data-test="empty-discover">Ontdek cursussen</RouterLink>
    </div>
  </div>
  <template v-else>
    <LibraryToolbar
      :model-value="filters"
      :shown="shown.length"
      :total="courses.length"
      with-status
      @update:model-value="emit('update:filters', $event)"
    />
    <ul v-if="rows.length" ref="list" class="card-list">
      <li v-for="r in rows" :key="r.c.id" class="row">
        <CourseCard :card="r.card" :to="'/courses/' + r.c.id" :save="(changes) => save(r.c.id, changes)" @editing="$event ? editing.add(r.c.id) : editing.delete(r.c.id)">
          <!-- Who sees the course, also before it is published (specs/024 FR-011). -->
          <template #availability>
            <CourseAvailability
              :course="r.c"
              :selective-disabled="organisations?.length === 0"
              @changed="emit('visibility', r.c.id, $event)"
              @gone="gone(r.c.id)"
            />
          </template>
          <template #status>
            <PublicationStatus :status="r.c.status" />
            <!-- Who took the course over; only the owner sees this (specs/016 FR-031). -->
            <span
              v-if="r.receivers.length"
              class="receivers"
              data-test="course-receivers"
              :title="receiversNames(r.receivers)"
              :aria-label="receiversNames(r.receivers)"
            >{{ receiversLabel(r.receivers) }}</span>
          </template>
          <template #actions>
            <button class="icon-btn" title="Verwijderen" :aria-label="`${r.c.name} verwijderen`" @click="remove(r.c)"><Icon name="trash" :size="16" /></button>
          </template>
        </CourseCard>
      </li>
    </ul>
    <div v-else class="empty-state" data-test="no-results">
      <p>Geen cursussen gevonden</p>
      <button class="btn" data-test="clear-filters" @click="clearFilters">Zoekterm en filters wissen</button>
    </div>
  </template>
</template>

<style scoped>
.receivers { padding-left: 18px; font-size: 0.8rem; color: var(--muted); }
</style>
