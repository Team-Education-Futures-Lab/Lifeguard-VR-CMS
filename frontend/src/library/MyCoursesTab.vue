<script setup>
// Tab "Mijn cursussen" of the course library (specs/016 US1, contracts/ui.md): the own courses and
// own copies, as on the former page "Cursussen" (specs/004, 006, 009, 015), with search, filters
// and who took a course over (FR-031). The list comes from the page; deleting is done here.
import { computed } from 'vue'
import { deleteCourse } from '../api/courses'
import { timeAgo } from '../lib/util'
import { confirmDialog, toast } from '../lib/ui'
import { AVAILABILITY_LABEL } from '../lib/publication'
import { receiversSentence } from '../lib/courseReference'
import { fromOwnCourse } from '../lib/courseCard'
import { filterCourses } from '../lib/courseLibrary'
import { useAuth } from '../stores/auth'
import { useStyle } from '../stores/style'
import CourseCard from '../components/CourseCard.vue'
import Icon from '../components/Icon.vue'
import PublicationStatus from '../components/PublicationStatus.vue'
import LibraryToolbar from './LibraryToolbar.vue'

const props = defineProps({
  courses: { type: Array, required: true },
  loadState: { type: String, required: true }, // loading | ready | error
  filters: { type: Object, required: true },
})
const emit = defineEmits(['update:filters', 'removed', 'retry', 'new-course'])
const auth = useAuth()
const style = useStyle()

// Last edited first (specs/004 contracts/ui.md), then filtered (FR-015 – FR-017).
const sorted = computed(() => [...props.courses].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt) || b.id - a.id))
const shown = computed(() => filterCourses(sorted.value, props.filters, { searchOwner: false }))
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

async function remove(c) {
  const ok = await confirmDialog({
    title: 'Cursus verwijderen?',
    // A published course also goes off the VR headsets (specs/006 FR-021).
    // A shared course also leaves the course library (specs/009 FR-025).
    body:
      (c.status && c.status !== 'draft'
        ? `“${c.name}” wordt verwijderd. Deze cursus is gepubliceerd. Na verwijderen is hij niet meer te downloaden op de VR-brillen.`
        : `“${c.name}” wordt verwijderd.`) +
      (c.visibility && c.visibility !== 'private' ? ' Andere organisaties zien hem dan ook niet meer in de cursusbibliotheek.' : '') +
      // Organisations that took it over keep their version (specs/010 FR-019).
      (c.receiverCount ? ` ${receiversSentence(c.receiverCount)}` : ''),
    confirmLabel: 'Verwijderen',
    danger: true,
  })
  if (!ok) return
  try {
    await deleteCourse(c.id)
    emit('removed', c.id)
    toast('Cursus verwijderd')
  } catch (error) {
    toast(error.message)
  }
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
    <ul v-if="rows.length" class="card-list">
      <li v-for="r in rows" :key="r.c.id" class="row">
        <CourseCard :card="r.card" :to="'/courses/' + r.c.id">
          <template #status>
            <PublicationStatus
              compact
              :status="r.c.status"
              :publication="r.c.publication ?? null"
              :video-mode="r.c.videoMode ?? null"
              :live-video-mode="r.c.liveVideoMode ?? null"
            />
          </template>
          <template #meta>
            <span class="meta-item">bewerkt {{ timeAgo(Date.parse(r.c.updatedAt)) }}</span>
            <!-- Who sees a published course in the course library (specs/009 contracts/ui.md). -->
            <span v-if="r.c.status && r.c.status !== 'draft' && r.c.visibility" class="meta-item line" data-test="course-availability">{{
              AVAILABILITY_LABEL[r.c.visibility]
            }}</span>
            <!-- Who took the course over; only the owner sees this (specs/016 FR-031). -->
            <span
              v-if="r.receivers.length"
              class="meta-item line"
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
/* "2 video’s · 1 vraag · bewerkt …", availability and receivers on their own line: the separator is not part of the texts. */
.meta-item::before { content: '·'; margin-right: 6px; }
.meta-item.line { flex-basis: 100%; }
.meta-item.line::before { content: none; }
</style>
