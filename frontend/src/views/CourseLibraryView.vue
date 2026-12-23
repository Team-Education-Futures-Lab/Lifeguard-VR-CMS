<script setup>
// The course library (specs/016 contracts/ui.md § Pagina Cursusbibliotheek): one page with the tabs
// "Mijn cursussen", "Overgenomen" and "Ontdekken" (research R1). It loads the three lists at once,
// so every tab shows its number (R3); the tab is in the link (R2) and the tab and filters are kept
// for the session (R6). The tabs themselves are in src/library/.
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import { createCourse, getCourse, listCourses, publishCourse, saveCourseDetails } from '../api/courses'
import { listLibraryCourses } from '../api/courseLibrary'
import { noticeCountLabel } from '../lib/courseReference'
import { toast } from '../lib/ui'
import { useAuth } from '../stores/auth'
import { useCourseReferences } from '../stores/courseReferences'
import { DEFAULT_TAB, TABS, useCourseLibraryView } from '../stores/courseLibraryView'
import DescriptionField from '../components/DescriptionField.vue'
import Icon from '../components/Icon.vue'
import Modal from '../components/Modal.vue'
import MyCoursesTab from '../library/MyCoursesTab.vue'
import TakenOverTab from '../library/TakenOverTab.vue'
import DiscoverTab from '../library/DiscoverTab.vue'

const TAB_LABEL = { mine: 'Mijn cursussen', 'taken-over': 'Overgenomen cursussen', discover: 'Publieke cursussen' }

const route = useRoute()
const router = useRouter()
const auth = useAuth()
const references = useCourseReferences()
const memory = useCourseLibraryView()
memory.load(auth.organisation?.id ?? null)

// ---- the three lists (research R3) ----
const own = ref([])
const ownState = ref('loading')
const referencesState = ref('loading')
const shared = ref([])
const sharedState = ref('loading')

async function loadOwn() {
  ownState.value = 'loading'
  try {
    own.value = await listCourses()
    ownState.value = 'ready'
  } catch (err) {
    ownState.value = err.status === 401 ? 'loading' : 'error'
  }
}
async function loadReferences() {
  referencesState.value = 'loading'
  // The store keeps its list on an error; it says so by not setting `loaded`.
  await references.load()
  referencesState.value = references.loaded ? 'ready' : 'error'
}
// Own shared courses stay in "Mijn cursussen" only (specs/016 FR-008).
const fetchShared = async () => (await listLibraryCourses()).filter((course) => !course.owner.isOwn)
let loadingShared = Promise.resolve()
function loadShared() {
  sharedState.value = 'loading'
  loadingShared = fetchShared().then(
    (courses) => {
      shared.value = courses
      sharedState.value = 'ready'
    },
    (err) => (sharedState.value = err.status === 401 ? 'loading' : 'error'),
  )
  return loadingShared
}
/**
 * Loads the public courses again while the list stays on the screen: a copy was made or deleted, so
 * `hasCopy` changed (specs/027 FR-019, research R3). When it fails, the list stays as it was.
 */
let refreshes = 0
async function refreshShared() {
  const mine = ++refreshes
  await loadingShared
  if (sharedState.value !== 'ready') return
  try {
    const courses = await fetchShared()
    if (mine === refreshes) shared.value = courses
  } catch {
    // Opening a course asks the server again.
  }
}
/** The window of a course heard from the server whether there is a copy; the card says the same. */
function detailsLoaded({ id, hasCopy }) {
  shared.value = shared.value.map((c) => (c.id === id ? { ...c, hasCopy } : c))
}
onMounted(() => Promise.all([loadOwn(), loadReferences(), loadShared()]))

const counts = computed(() => ({
  mine: ownState.value === 'ready' ? own.value.length : null,
  'taken-over': referencesState.value === 'ready' ? references.references.length : null,
  discover: sharedState.value === 'ready' ? shared.value.length : null,
}))
// The name a screen reader hears: label, number and the notices of taken-over courses (FR-021, FR-027).
const tabName = (tab) => {
  const count = counts.value[tab]
  let name = count === null ? TAB_LABEL[tab] : `${TAB_LABEL[tab]}, ${count} ${count === 1 ? 'cursus' : 'cursussen'}`
  if (tab === 'taken-over' && references.noticeCount > 0) name += `, ${noticeCountLabel(references.noticeCount)}`
  return name
}

// ---- the tab in the link (research R2, R6) ----
const tab = computed(() => (TABS.includes(route.query.tab) ? route.query.tab : null) ?? memory.lastTab ?? DEFAULT_TAB)
watch(
  () => route.query.tab,
  (value) => {
    if (TABS.includes(value)) memory.setTab(value)
    else router.replace({ query: { ...route.query, tab: memory.lastTab ?? DEFAULT_TAB } })
  },
  { immediate: true },
)
function choose(next) {
  if (next === tab.value) return
  const { open: _drop, ...query } = route.query
  router.push({ query: { ...query, tab: next } })
}

// Keyboard of a tab list (WAI-ARIA tabs, research R10): arrows wrap, Home and End.
const tabButtons = ref({})
function onTabKey(event) {
  const i = TABS.indexOf(tab.value)
  const target = {
    ArrowRight: TABS[(i + 1) % TABS.length],
    ArrowLeft: TABS[(i + TABS.length - 1) % TABS.length],
    Home: TABS[0],
    End: TABS[TABS.length - 1],
  }[event.key]
  if (!target) return
  event.preventDefault()
  choose(target)
  nextTick(() => tabButtons.value[target]?.focus())
}

const filters = computed(() => memory.filters)
const setFilters = (which, value) => memory.setFilters(which, value)

// ---- changes from the tabs ----
function removed(id) {
  const isCopy = Boolean(own.value.find((c) => c.id === id)?.basedOn)
  own.value = own.value.filter((c) => c.id !== id)
  if (isCopy) refreshShared()
}
/** Only the availability changes: the course keeps its place in the list (specs/024 FR-017). */
function visibilityChanged(id, visibility) {
  own.value = own.value.map((c) => (c.id === id ? { ...c, visibility } : c))
}
function ownGone(id) {
  if (!own.value.some((c) => c.id === id)) return
  removed(id)
  toast('Deze cursus is niet meer beschikbaar.')
}
/**
 * Saves the name or description of an own course (specs/024 US5). The API takes both, so the other
 * one comes from the server at that moment; per course one at a time, so neither is lost. The new
 * text goes live at once, but only when nothing else was waiting to be published: unfinished changes
 * from the editor never go live from here (FR-030).
 */
const saves = new Map() // id → the last save
function saveDetails(id, changes) {
  const save = async () => {
    try {
      const { draftVersionNumber, name, description, status: before } = await getCourse(id)
      const saved = await saveCourseDetails(id, { draftVersionNumber, name, description, ...changes })
      let { status } = saved
      if (before === 'published' && status === 'published_changed') {
        try {
          status = (await publishCourse(id)).status
        } catch (error) {
          if (error.status !== 401) toast(`“${saved.name}” is bewaard, maar nog niet gepubliceerd. Open de cursus om hem te publiceren.`)
        }
      }
      own.value = own.value.map((c) => (c.id === id ? { ...c, name: saved.name, description: saved.description, status } : c))
    } catch (error) {
      if (error.status === 404) ownGone(id)
      throw error
    }
  }
  const run = (saves.get(id) ?? Promise.resolve()).then(save, save)
  saves.set(id, run)
  const done = () => saves.get(id) === run && saves.delete(id)
  run.then(done, done)
  return run
}
// The editor must not open with the old text, so a running save ends first (at most a few seconds).
const LEAVE_MS = 5000
onBeforeRouteLeave(async () => {
  if (document.activeElement?.closest('.inline-text')) document.activeElement.blur()
  await new Promise((resolve) => setTimeout(resolve))
  if (saves.size) await Promise.race([Promise.allSettled(saves.values()), new Promise((resolve) => setTimeout(resolve, LEAVE_MS))])
})
function gone(id) {
  shared.value = shared.value.filter((c) => c.id !== id)
}

// ---- "Nieuwe cursus" (specs/004 FR-026) ----
const NAME_MAX = 255
const DESCRIPTION_MAX = 1000
const showNew = ref(false)
const draft = ref({ name: '', description: '' })
const tried = ref(false)
const serverErrors = ref({})
const nameField = ref(null)
const message = computed(() => {
  if (!tried.value) return ''
  if (!draft.value.name.trim() || !draft.value.description.trim()) return 'Vul een naam en een beschrijving in.'
  return serverErrors.value.name ?? serverErrors.value.description ?? serverErrors.value.general ?? ''
})
function openNew() {
  draft.value = { name: '', description: '' }
  tried.value = false
  serverErrors.value = {}
  showNew.value = true
  nextTick(() => nameField.value?.$el.querySelector('input')?.focus())
}
async function create() {
  tried.value = true
  serverErrors.value = {}
  if (!draft.value.name.trim() || !draft.value.description.trim()) return
  try {
    const c = await createCourse({ name: draft.value.name.trim(), description: draft.value.description.trim() })
    showNew.value = false
    router.push('/courses/' + c.id)
  } catch (error) {
    serverErrors.value = error.fields && Object.keys(error.fields).length ? error.fields : { general: error.message }
  }
}
</script>

<template>
  <div class="page page-wide">
    <div class="page-head">
      <h1>Cursusbibliotheek</h1>
      <button class="btn btn-primary" data-test="new-course" @click="openNew"><Icon name="plus" :size="15" />Nieuwe cursus</button>
    </div>

    <div class="tabs" role="tablist" aria-label="Cursussen" @keydown="onTabKey">
      <button
        v-for="t in TABS"
        :id="`tab-${t}`"
        :key="t"
        :ref="(el) => (tabButtons[t] = el)"
        type="button"
        role="tab"
        class="tab"
        :class="{ on: tab === t }"
        :aria-selected="tab === t ? 'true' : 'false'"
        aria-controls="library-panel"
        :aria-label="tabName(t)"
        :tabindex="tab === t ? 0 : -1"
        :data-test="`tab-${t}`"
        @click="choose(t)"
      >
        <span class="tab-label">{{ TAB_LABEL[t] }}</span>
        <span v-if="counts[t] !== null" class="tab-count" data-test="tab-count">{{ counts[t] }}</span>
        <span
          v-if="t === 'taken-over' && references.noticeCount > 0"
          class="tab-notice"
          data-test="tab-notice-count"
          :title="noticeCountLabel(references.noticeCount)"
        >{{ references.noticeCount }}</span>
      </button>
    </div>

    <div id="library-panel" role="tabpanel" class="panel" :aria-labelledby="`tab-${tab}`" tabindex="-1">
      <MyCoursesTab
        v-if="tab === 'mine'"
        :courses="own"
        :load-state="ownState"
        :filters="filters.mine"
        :save-details="saveDetails"
        @update:filters="setFilters('mine', $event)"
        @visibility="visibilityChanged"
        @gone="ownGone"
        @removed="removed"
        @retry="loadOwn"
        @new-course="openNew"
      />
      <TakenOverTab
        v-else-if="tab === 'taken-over'"
        :references="references.references"
        :load-state="referencesState"
        :filters="filters['taken-over']"
        @update:filters="setFilters('taken-over', $event)"
        @retry="loadReferences"
        @stale="loadReferences(); refreshShared()"
      />
      <DiscoverTab
        v-else
        :courses="shared"
        :load-state="sharedState"
        :filters="filters.discover"
        @update:filters="setFilters('discover', $event)"
        @retry="loadShared"
        @reload="loadShared"
        @refresh="refreshShared"
        @details="detailsLoaded"
        @gone="gone"
      />
    </div>

    <Modal v-if="showNew" title="Nieuwe cursus" @close="showNew = false">
      <form id="new-course" class="form" @submit.prevent="create">
        <DescriptionField
          id="nc-name"
          ref="nameField"
          v-model="draft.name"
          label="Naam"
          subject="De naam"
          test-id="course-name"
          :max="NAME_MAX"
          :optional="false"
          :multiline="false"
          :invalid="tried && (!draft.name.trim() || !!serverErrors.name)"
        />
        <DescriptionField
          id="nc-desc"
          v-model="draft.description"
          test-id="course-description"
          :max="DESCRIPTION_MAX"
          :optional="false"
          :invalid="tried && (!draft.description.trim() || !!serverErrors.description)"
        />
        <p v-if="message" class="hint err" data-test="create-error">{{ message }}</p>
      </form>
      <template #foot>
        <button class="btn btn-ghost" @click="showNew = false">Annuleren</button>
        <button class="btn btn-primary" type="submit" form="new-course">Aanmaken</button>
      </template>
    </Modal>
  </div>
</template>

<style scoped>
.form { display: grid; gap: 16px; }
.tabs {
  display: flex;
  gap: 4px;
  margin: 4px 0 16px;
  border-bottom: 1px solid var(--line);
  overflow-x: auto;
  scrollbar-width: thin;
}
.tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  padding: 10px 14px 9px;
  border: 0;
  border-bottom: 3px solid transparent;
  background: none;
  color: var(--muted);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}
.tab:hover { color: var(--fg); }
.tab.on { color: var(--brand-text); border-bottom-color: var(--brand); }
.tab:focus-visible { outline: 2px solid var(--brand); outline-offset: -2px; border-radius: var(--r-sm); }
.tab-count {
  min-width: 22px;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--surface-2);
  color: var(--muted);
  font-size: 0.78rem;
  text-align: center;
}
.tab.on .tab-count { background: var(--brand-soft); color: var(--brand-text); }
.tab-notice {
  display: inline-grid;
  place-items: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--brand-2);
  color: var(--brand-2-ink);
  font-size: 0.72rem;
  font-weight: 700;
}
.panel:focus { outline: none; }
@media (max-width: 480px) {
  .tab { padding: 10px 8px 9px; gap: 6px; font-size: 0.9rem; }
}
</style>
