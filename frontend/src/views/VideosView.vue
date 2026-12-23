<script setup>
// Central video library (specs/002 and specs/003 contracts/ui.md): own videos and videos of other
// organisations that are available to this one, in one list. Search, filter and sort work on that
// list in the browser (FR-025a). Videos are changed on their card, and added with the drop zone
// (specs/023). A change is put in the list itself, so the page stays as it is (research R8).
import { computed, nextTick, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import { deleteVideo, listOtherOrganisations, listVideos, updateVideo } from '../api/videos'
import { confirmDialog, toast } from '../lib/ui'
import { DEFAULT_SORT, libraryView, OWNERSHIP_OPTIONS, SORT_OPTIONS, VIDEO_MODE_OPTIONS } from '../lib/videoLibrary'
import { useUploads } from '../stores/uploads'
import DropZone from '../components/DropZone.vue'
import ResumeNotice from '../components/ResumeNotice.vue'
import VideoCard from '../components/VideoCard.vue'

const uploads = useUploads()
const videos = ref([])
const loaded = ref(false)
const loadError = ref('')
const organisations = ref(null) // the other organisations, null when they could not be loaded

const query = ref('')
const ownership = ref('all')
// 360° or flat (specs/012 FR-011).
const videoMode = ref('all')
const sort = ref(DEFAULT_SORT)
// Organisation chosen by clicking its pill: { id, name }, or null (FR-025b).
const ownerFilter = ref(null)
const view = computed(() =>
  libraryView(videos.value, {
    query: query.value,
    ownership: ownership.value,
    ownerId: ownerFilter.value?.id ?? null,
    videoMode: videoMode.value,
    sort: sort.value,
  }),
)
// While a card is being changed, every card stays where it is; new videos come last.
const editing = reactive(new Set())
const order = shallowRef(null)
const ids = (list) => list.map((v) => v.id)
watch(() => editing.size > 0, (busy) => (order.value = busy ? ids(view.value) : null), { flush: 'sync' })
watch(sort, () => order.value && (order.value = ids(view.value)))
const shown = computed(() => {
  if (!order.value) return view.value
  const byId = new Map(videos.value.map((v) => [v.id, v]))
  const visible = new Set([...ids(view.value), ...editing])
  return [...new Set([...order.value, ...visible])].filter((id) => visible.has(id) && byId.has(id)).map((id) => byId.get(id))
})
// The browser loses the focus of a card that moves to another place. Only then: opening a text also
// changes the list, and its field has the focus already.
watch(shown, async () => {
  const focused = document.activeElement
  await nextTick()
  if (focused?.isConnected && (document.activeElement ?? document.body) === document.body) focused.focus()
})
const filtering = computed(
  () => query.value.trim() !== '' || ownership.value !== 'all' || ownerFilter.value !== null || videoMode.value !== 'all',
)

function filterOnOwner(owner) {
  ownerFilter.value = { id: owner.id, name: owner.name }
}

// Counts every change of the list by this page. A list that was asked before a change is old.
let revision = 0
let lastRequest = 0
async function load() {
  const request = ++lastRequest
  try {
    let list
    let asked
    do {
      asked = revision
      list = await listVideos()
      if (request !== lastRequest) return
    } while (asked !== revision)
    videos.value = list
    loadError.value = ''
  } catch (err) {
    if (request === lastRequest && err.status !== 401) loadError.value = "De video's konden niet worden geladen. Probeer het later opnieuw."
  } finally {
    loaded.value = true
  }
}

onMounted(() => {
  load()
  listOtherOrganisations()
    .then((list) => (organisations.value = list))
    .catch(() => {})
  uploads
    .ensureSettings()
    .then(() => uploads.loadInterrupted())
    .catch(() => {})
})
// Reload once an upload has been added to the library; there is no polling.
watch(() => uploads.addedCount, load)

function clearFilters() {
  query.value = ''
  ownership.value = 'all'
  ownerFilter.value = null
  videoMode.value = 'all'
}

function change(id, changes) {
  revision++
  videos.value = videos.value.map((v) => (v.id === id ? { ...v, ...changes } : v))
}

/** Saves one field. Only that field is taken from the answer: another change may be on its way. */
async function save(video, changes) {
  try {
    const saved = await updateVideo(video.id, changes)
    const [field] = Object.keys(changes)
    change(video.id, { [field]: saved[field] })
    return saved
  } catch (err) {
    if (err.status === 404) gone(video)
    throw err
  }
}

const cards = new Map()
const setCard = (id, card) => (card ? cards.set(id, card) : cards.delete(id))
const dropZone = ref(null)

/** Takes a video out of the list. Its focus goes to the next card, or else the one before it. */
async function takeOut(id) {
  if (!videos.value.some((v) => v.id === id)) return
  const before = ids(shown.value)
  const at = before.indexOf(id)
  revision++
  editing.delete(id)
  videos.value = videos.value.filter((v) => v.id !== id)
  await nextTick()
  if (document.activeElement && document.activeElement !== document.body) return
  ;(cards.get(before[at + 1]) ?? cards.get(before[at - 1]) ?? dropZone.value)?.focus()
}

function gone(video) {
  if (!videos.value.some((v) => v.id === video.id)) return
  toast('Deze video is niet meer beschikbaar.')
  takeOut(video.id)
}

async function remove(video) {
  const ok = await confirmDialog({
    title: 'Video verwijderen?',
    body: `“${video.name}” verdwijnt uit de videobibliotheek.`,
    confirmLabel: 'Verwijderen',
    danger: true,
  })
  if (!ok) return
  try {
    await deleteVideo(video.id)
    toast('Video verwijderd')
  } catch (err) {
    if (err.status !== 404) {
      toast(err.message)
      return
    }
  }
  takeOut(video.id)
}
</script>

<template>
  <div class="page page-wide">
    <div class="page-head">
      <h1>Videobibliotheek</h1>
    </div>

    <ResumeNotice />

    <div class="columns">
      <!-- Before the videos, so the keyboard gets there first (FR-045). -->
      <DropZone ref="dropZone" class="drop" />
      <div class="library">
        <p v-if="loadError" class="error">{{ loadError }}</p>

        <div v-if="videos.length" class="toolbar" data-test="toolbar">
          <input
            v-model="query"
            class="input search"
            type="search"
            placeholder="Zoeken op naam, beschrijving of organisatie"
            aria-label="Zoeken op naam, beschrijving of organisatie"
            data-test="search"
          />
          <button
            v-if="ownerFilter"
            type="button"
            class="chip"
            :aria-label="`Filter op ${ownerFilter.name} wissen`"
            data-test="owner-filter"
            @click="ownerFilter = null"
          >
            Organisatie: {{ ownerFilter.name }} <span class="chip-x" aria-hidden="true">✕</span>
          </button>
          <div class="seg" role="group" aria-label="Welke video's">
            <button
              v-for="option in OWNERSHIP_OPTIONS"
              :key="option.key"
              type="button"
              :class="{ on: ownership === option.key }"
              :aria-pressed="ownership === option.key"
              :data-test="`ownership-${option.key}`"
              @click="ownership = option.key"
            >
              {{ option.label }}
            </button>
          </div>
          <select v-model="videoMode" class="select mode" aria-label="Soort video" data-test="video-mode-filter">
            <option v-for="option in VIDEO_MODE_OPTIONS" :key="option.key" :value="option.key">{{ option.label }}</option>
          </select>
          <select v-model="sort" class="select sort" aria-label="Sorteren" data-test="sort">
            <option v-for="option in SORT_OPTIONS" :key="option.key" :value="option.key">{{ option.label }}</option>
          </select>
        </div>

        <ul v-if="shown.length" class="grid">
          <VideoCard
            v-for="video in shown"
            :key="video.id"
            :ref="(card) => setCard(video.id, card)"
            :video="video"
            :organisations="organisations"
            :description-max-length="uploads.settings?.descriptionMaxLength ?? 1000"
            :save="(changes) => save(video, changes)"
            @changed="change(video.id, $event)"
            @editing="$event ? editing.add(video.id) : editing.delete(video.id)"
            @delete="remove(video)"
            @gone="gone(video)"
            @filter-owner="filterOnOwner"
          />
        </ul>

        <div v-else-if="videos.length && filtering" class="empty" data-test="no-results">
          <p>Geen video's gevonden</p>
          <button class="btn" @click="clearFilters">Zoekterm en filter wissen</button>
        </div>

        <div v-else-if="loaded && !loadError && !videos.length" class="empty">
          <p>Er staan nog geen video's in de bibliotheek. Sleep je eerste video naar het sleepvlak, of kies een bestand.</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.error {
  padding: 8px 14px;
  border-radius: var(--r);
  background: var(--err-soft);
  color: var(--err);
}
.columns { display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: 20px 24px; align-items: start; }
/* The drop zone grows into the empty space right of the page, so the videos keep their place.
   It starts next to the first cards and ends above the upload circle. */
.drop {
  --room: max(0px, (100vw - 1180px) / 2 - 16px);
  grid-area: 1 / 2;
  position: sticky;
  top: 16px;
  width: min(260px + var(--room), 440px);
  margin-top: 107px;
  margin-left: clamp(0px, var(--room) - 180px, 64px);
  min-height: clamp(320px, 100vh - 345px, 560px);
}
.library { grid-area: 1 / 1; display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; min-width: 0; }
@media (max-width: 999px) {
  .columns { grid-template-columns: minmax(0, 1fr); }
  .drop, .library { grid-area: auto; }
  .drop { position: static; width: auto; margin: 0; min-height: 0; }
}
.toolbar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.search { flex: 1 1 260px; }
/* On a phone the three choices do not fit on one line. */
@media (max-width: 480px) {
  .seg button { white-space: normal; padding: 5px 8px; }
}
.sort { width: auto; }
.mode { width: auto; }
.grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 20px 16px;
}
.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border: 1px solid var(--pill-other-border);
  border-radius: 999px;
  background: var(--pill-other-bg);
  color: var(--pill-other-fg);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}
.chip:hover { background: var(--pill-other-bg-hover); }
.chip-x { font-size: 0.8rem; }
.empty { display: grid; justify-items: start; gap: 12px; color: var(--muted); }
</style>
