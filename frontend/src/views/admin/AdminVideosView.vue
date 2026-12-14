<script setup>
// Video overview of the administrator (specs/014 contracts/ui.md): every video of every
// organisation in one list, with how many courses use it. Search, filters and sorting work on the
// loaded list (FR-005); the video window opens on top, so the list keeps its state (FR-007).
import { computed, onMounted, reactive, ref } from 'vue'
import { deleteAdminVideo, listAdminVideos } from '../../api/adminVideos'
import {
  DEFAULT_STATE,
  SORT_OPTIONS,
  USAGE_OPTIONS,
  VIDEO_MODE_OPTIONS,
  adminLibraryView,
  availabilityText,
  deleteConfirmationText,
  hasFilters,
  ownerOptions,
  usageText,
} from '../../lib/adminVideoFilters'
import { formatDate, formatDurationHms, formatSize } from '../../lib/format'
import { confirmDialog, toast } from '../../lib/ui'
import AdminVideoDialog from '../../components/AdminVideoDialog.vue'
import PlayButton from '../../components/PlayButton.vue'
import StorageSummary from '../../components/StorageSummary.vue'
import VideoModePill from '../../components/VideoModePill.vue'

const data = ref({ videos: [], deletedHeldVideos: [], storage: null })
const loaded = ref(false)
const loadError = ref('')
const openVideoId = ref(null)
// 'view' or 'edit': "Wijzigen" on a card opens the window straight in the edit form.
const openMode = ref('view')
const state = reactive({ ...DEFAULT_STATE })

const shown = computed(() => adminLibraryView(data.value, state))
const owners = computed(() => ownerOptions([...data.value.videos, ...data.value.deletedHeldVideos]))
const total = computed(() => data.value.videos.length + data.value.deletedHeldVideos.length)
const countText = computed(() => (shown.value.length === 1 ? '1 video' : `${shown.value.length} video's`))

async function load() {
  try {
    data.value = await listAdminVideos()
    loadError.value = ''
  } catch (err) {
    if (err.status !== 401) loadError.value = "De video's konden niet worden geladen. Probeer het later opnieuw."
  } finally {
    loaded.value = true
  }
}

function openVideo(video, mode = 'view') {
  openMode.value = mode
  openVideoId.value = video.id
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
    toast(err.status === 404 ? 'Deze video is niet meer beschikbaar.' : err.message)
  }
  await load()
}

function clearFilters() {
  Object.assign(state, { ...DEFAULT_STATE, sort: state.sort })
}

onMounted(load)
</script>

<template>
  <div class="page">
    <div class="page-head"><h1>Video's</h1></div>

    <StorageSummary v-if="loaded && !loadError" :storage="data.storage" />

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

    <ul v-if="shown.length" class="rows">
      <li v-for="video in shown" :key="video.id" class="row" data-test="video">
        <button type="button" class="open" :aria-label="`${video.name} openen`" @click="openVideo(video)">
          <img class="th" :src="video.thumbnailUrl" :alt="video.name" loading="lazy" />
          <span class="body">
            <span class="name">{{ video.name }}</span>
            <span v-if="video.description" class="description" data-test="description">{{ video.description }}</span>
            <span class="labels">
              <VideoModePill :mode="video.videoMode" />
              <span class="owner" data-test="owner">{{ video.owner.name }}</span>
              <span v-if="video.owner.deleted" class="tag" data-test="owner-deleted">Organisatie verwijderd</span>
              <span v-if="video.deletedAt" class="tag tag-deleted" data-test="deleted">Verwijderd</span>
            </span>
            <span class="meta">
              {{ formatDurationHms(video.durationSeconds) }} · {{ formatSize(video.fileSizeBytes) }} · Geüpload op
              {{ formatDate(video.uploadedAt) }}<template v-if="video.deletedAt"> · Verwijderd op {{ formatDate(video.deletedAt) }}</template>
            </span>
            <span class="meta">
              <span data-test="availability">{{ availabilityText(video) }}</span> ·
              <span :class="{ unused: video.courseCount === 0 }" data-test="usage">{{
                usageText(video.courseCount, video.deletedAt ? null : video.publishedCourseCount)
              }}</span>
            </span>
          </span>
        </button>
        <!-- Over the thumbnail, next to (not inside) the row's button (specs/019 research R8). -->
        <span class="play-spot"><PlayButton :video="video" size="small" admin /></span>
        <div v-if="!video.deletedAt" class="row-actions">
          <button type="button" class="btn btn-sm" :aria-label="`${video.name} wijzigen`" data-test="row-edit" @click="openVideo(video, 'edit')">
            Wijzigen
          </button>
          <button type="button" class="btn btn-sm btn-danger" :aria-label="`${video.name} verwijderen`" data-test="row-delete" @click="removeVideo(video)">
            Verwijderen
          </button>
        </div>
      </li>
    </ul>

    <div v-else-if="total && hasFilters(state)" class="empty" data-test="no-results">
      <p>Geen video's gevonden</p>
      <button class="btn" data-test="clear-filters" @click="clearFilters">Filters wissen</button>
    </div>

    <p v-else-if="loaded && !loadError" class="muted">Er staan nog geen video's op de server.</p>

    <AdminVideoDialog v-if="openVideoId !== null" :video-id="openVideoId" :initial-mode="openMode" @close="openVideoId = null" @changed="load" />
  </div>
</template>

<style scoped>
.error { padding: 8px 14px; border-radius: var(--r); background: var(--err-soft); color: var(--err); }
.toolbar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.search { flex: 1 1 260px; }
.select { width: auto; }
.switch { display: inline-flex; align-items: center; gap: 6px; font-size: 0.9rem; cursor: pointer; }
.count { margin: 0; font-size: 0.85rem; }
.rows { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.row { position: relative; display: flex; align-items: center; border: 1px solid var(--line); border-radius: var(--r); background: var(--surface); }
/* The area of .th inside .open (padding 10px, 160 × 80 px), for the play button. */
.play-spot { position: absolute; left: 11px; top: 11px; width: 160px; aspect-ratio: 2 / 1; pointer-events: none; }
.play-spot :deep(.play-button) { pointer-events: auto; }
.row-actions { display: flex; flex-direction: column; gap: 6px; padding: 10px 12px 10px 0; }
@media (max-width: 600px) {
  .row { flex-wrap: wrap; }
  .row-actions { flex-direction: row; padding: 0 10px 10px; }
}
.open {
  flex: 1;
  min-width: 0;
  display: grid;
  grid-template-columns: 160px 1fr;
  gap: 14px;
  padding: 10px;
  border: 0;
  background: none;
  text-align: left;
  cursor: pointer;
  color: inherit;
  font: inherit;
}
.open:hover .name { text-decoration: underline; }
.th { width: 160px; aspect-ratio: 2 / 1; object-fit: cover; border-radius: var(--r); background: var(--surface-2); }
.body { display: grid; gap: 3px; min-width: 0; align-content: start; }
.name { font-weight: 500; overflow-wrap: anywhere; }
/* One line in the list; the full description is in the window. */
.description { font-size: 0.82rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.labels { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: 0.85rem; }
.owner { font-weight: 500; }
.tag-deleted { color: var(--err); }
.meta { font-size: 0.82rem; color: var(--muted); }
.unused { color: var(--muted); font-style: italic; }
.empty { display: grid; justify-items: start; gap: 12px; color: var(--muted); }
.muted { color: var(--muted); }
</style>
