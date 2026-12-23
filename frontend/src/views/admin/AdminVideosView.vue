<script setup>
// Video overview of the administrator (specs/014 contracts/ui.md): every video of every
// organisation in one list, with how many courses use it. Videos are changed on their card, exactly as
// in the video library (specs/026 FR-053). Search, filters and sorting work on the loaded list
// (FR-005); the video window opens on top, so the list keeps its state (FR-007).
import { computed, onMounted, reactive, ref } from 'vue'
import { deleteAdminVideo, getAdminVideo, listActiveOrganisations, listAdminVideos, updateAdminVideo } from '../../api/adminVideos'
import {
  DEFAULT_STATE,
  SORT_OPTIONS,
  USAGE_OPTIONS,
  VIDEO_MODE_OPTIONS,
  adminLibraryView,
  deleteConfirmationText,
  hasFilters,
  ownerOptions,
  usageText,
} from '../../lib/adminVideoFilters'
import { formatDate } from '../../lib/format'
import { confirmDialog, toast } from '../../lib/ui'
import { useVideoCards } from '../../lib/videoCards'
import AdminVideoDialog from '../../components/AdminVideoDialog.vue'
import StorageSummary from '../../components/StorageSummary.vue'
import VideoCard from '../../components/VideoCard.vue'

const state = reactive({ ...DEFAULT_STATE })
const deletedHeldVideos = ref([])
const storage = ref(null)
const organisations = ref(null) // the active organisations, null when they could not be loaded
const openVideoId = ref(null)

const { videos, loaded, loadError, shown, load, change, save, setCard, setEditing, takeOut, gone } = useVideoCards({
  async list() {
    const data = await listAdminVideos()
    deletedHeldVideos.value = data.deletedHeldVideos
    storage.value = data.storage
    return data.videos
  },
  update: updateAdminVideo,
  view: (list) => adminLibraryView({ videos: list, deletedHeldVideos: deletedHeldVideos.value }, state),
  sort: () => state.sort,
})
const all = computed(() => [...videos.value, ...deletedHeldVideos.value])
const owners = computed(() => ownerOptions(all.value))
const total = computed(() => all.value.length)
const countText = computed(() => (shown.value.length === 1 ? '1 video' : `${shown.value.length} video's`))

/** The organisations that "Selectief" can give a video: all but its owner (FR-009a). */
const others = (list, video) => list.filter((o) => o.id !== video.owner.id)
async function loadChoices(id) {
  const [video, list] = await Promise.all([getAdminVideo(id), listActiveOrganisations()])
  return [video, others(list, video)]
}

/** "Verwijderen" on a card: the same confirmation as in the window (FR-010). */
async function removeVideo(video) {
  const ok = await confirmDialog({
    title: 'Video verwijderen?',
    body: deleteConfirmationText(video),
    confirmLabel: 'Verwijderen',
    danger: true,
  })
  if (!ok) return
  try {
    await deleteAdminVideo(video.id)
    toast('Video verwijderd')
  } catch (err) {
    if (err.status !== 404) return toast(err.message)
    toast('Deze video is niet meer beschikbaar.')
  }
  await takeOut(video.id)
  // It may still be on the server, and the storage changed.
  await load()
}

function clearFilters() {
  Object.assign(state, { ...DEFAULT_STATE, sort: state.sort })
}

onMounted(() => {
  load()
  listActiveOrganisations()
    .then((list) => (organisations.value = list))
    .catch(() => {})
})
</script>

<template>
  <div class="page page-wide">
    <div class="page-head"><h1>Video's</h1></div>

    <StorageSummary v-if="loaded && !loadError" :storage="storage" />

    <p v-if="loadError" class="error" role="alert">{{ loadError }}</p>

    <div v-if="total" class="toolbar" data-test="toolbar">
      <input
        v-model="state.query"
        class="input search"
        type="search"
        placeholder="Zoek op naam, beschrijving of organisatie"
        aria-label="Zoek op naam, beschrijving of organisatie"
        data-test="search"
      />
      <select v-model="state.ownerId" class="select" aria-label="Eigenaar" data-test="owner-filter">
        <option :value="null">Alle organisaties</option>
        <option v-for="owner in owners" :key="owner.id" :value="owner.id">{{ owner.label }}</option>
      </select>
      <select v-model="state.videoMode" class="select" aria-label="Soort video" data-test="video-mode-filter">
        <option v-for="option in VIDEO_MODE_OPTIONS" :key="option.key" :value="option.key">
          {{ option.key === 'all' ? 'Alle soorten' : option.label }}
        </option>
      </select>
      <select v-model="state.usage" class="select" aria-label="Gebruik" :disabled="state.deletedHeld" data-test="usage-filter">
        <option v-for="option in USAGE_OPTIONS" :key="option.key" :value="option.key">
          {{ option.key === 'all' ? 'Alle video\'s' : option.label }}
        </option>
      </select>
      <select v-model="state.sort" class="select" aria-label="Sorteren" data-test="sort">
        <option v-for="option in SORT_OPTIONS" :key="option.key" :value="option.key">{{ option.label }}</option>
      </select>
      <label class="switch">
        <input v-model="state.deletedHeld" type="checkbox" data-test="deleted-held" />
        Verwijderd, nog op de server
      </label>
    </div>

    <p v-if="total" class="count muted" data-test="count">{{ countText }}</p>

    <ul v-if="shown.length" class="grid">
      <VideoCard
        v-for="video in shown"
        :key="video.id"
        :ref="(card) => setCard(video.id, card)"
        :video="video"
        :organisations="organisations && others(organisations, video)"
        :editable="!video.deletedAt"
        subject="adminVideo"
        icon-only-availability
        :load-choices="loadChoices"
        :save="(changes) => save(video, changes)"
        @changed="change(video.id, $event)"
        @editing="setEditing(video.id, $event)"
        @delete="removeVideo(video)"
        @gone="gone(video)"
        @filter-owner="state.ownerId = $event.id"
      >
        <template #details>
          <span class="meta" :data-test="video.deletedAt ? 'deleted' : 'uploaded'">
            {{ video.deletedAt ? `Verwijderd op ${formatDate(video.deletedAt)}` : `Geüpload op ${formatDate(video.uploadedAt)}` }}
          </span>
          <span class="meta">
            <span :class="{ unused: video.courseCount === 0 }" data-test="usage">{{
              usageText(video.courseCount, video.deletedAt ? null : video.publishedCourseCount)
            }}</span><template v-if="video.owner.deleted"> · <span data-test="owner-deleted">Organisatie verwijderd</span></template>
          </span>
        </template>
        <template #actions>
          <button type="button" class="btn btn-sm" :aria-label="`Bekijken: ${video.name}`" data-test="view-video" @click="openVideoId = video.id">
            Bekijken
          </button>
        </template>
      </VideoCard>
    </ul>

    <div v-else-if="total && hasFilters(state)" class="empty" data-test="no-results">
      <p>Geen video's gevonden</p>
      <button class="btn" data-test="clear-filters" @click="clearFilters">Filters wissen</button>
    </div>

    <p v-else-if="loaded && !loadError" class="muted">Er staan nog geen video's op de server.</p>

    <AdminVideoDialog v-if="openVideoId !== null" :video-id="openVideoId" @close="openVideoId = null" @changed="load" />
  </div>
</template>

<style scoped>
.error { padding: 8px 14px; border-radius: var(--r); background: var(--err-soft); color: var(--err); }
.toolbar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.search { flex: 1 1 260px; }
/* A long name of an organisation never makes the page wider. */
.page { grid-template-columns: minmax(0, 1fr); }
.select { width: auto; max-width: 100%; }
.switch { display: inline-flex; align-items: center; gap: 6px; font-size: 0.9rem; cursor: pointer; }
.count { margin: 0; font-size: 0.85rem; }
.grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 20px 16px;
}
.meta { font-size: 0.82rem; color: var(--muted); }
.unused { font-style: italic; }
.empty { display: grid; justify-items: start; gap: 12px; color: var(--muted); }
.muted { color: var(--muted); }
</style>
