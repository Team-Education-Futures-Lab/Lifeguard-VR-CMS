<script setup>
// Picks a video from the library: the organisation's own videos and the videos available to it,
// exactly as in the video library (specs/004 FR-014). The chosen video's details come from the
// editor's stepVideos map, so a video that is no longer available still shows (FR-016).
// A search field filters on name, description and owner, the same search as the library, and
// long names wrap instead of being cut off (FR-014b).
// A course is never mixed (specs/012 FR-007): videos of the other type are listed last, switched
// off, with only their type label ("360°" or "Plat"); the reason is the tooltip (handmatige test
// 2026-11-30: no extra text). The step a video is chosen for does not count for the type.
import { ref, computed, onMounted } from 'vue'
import { listVideos } from '../api/videos'
import { filterVideos } from '../lib/videoLibrary'
import { videoOrigin } from '../lib/origin'
import { formatDuration } from '../lib/util'
import VideoModePill from '../components/VideoModePill.vue'
import OriginIcon from '../components/OriginIcon.vue'
import PlayButton from '../components/PlayButton.vue'
import { useEditor } from './context'

const props = defineProps({ node: Object, idBase: { type: String, default: 'vp' } })
const ed = useEditor()
const picking = ref(!props.node.videoId)
const videos = ref([])
const loadState = ref('loading') // loading | ready | error
const current = computed(() => (props.node.videoId ? ed.stepVideos[props.node.videoId] : null))
const query = ref('')
const shown = computed(() => filterVideos(videos.value, { query: query.value }))
// The type of the course without this step: null (or 'mixed') means every video fits.
const courseMode = computed(() => ed.videoModeFor(props.node.id))
const fits = (v) => !courseMode.value || courseMode.value === 'mixed' || !v.videoMode || v.videoMode === courseMode.value
const fitting = computed(() => shown.value.filter(fits))
const notFitting = computed(() => shown.value.filter((v) => !fits(v)))
const notFittingReason = computed(() =>
  courseMode.value === '360'
    ? "Platte video: deze cursus gebruikt 360°-video's."
    : "360°-video: deze cursus gebruikt platte video's.",
)

async function load() {
  loadState.value = 'loading'
  try {
    videos.value = await listVideos()
    loadState.value = 'ready'
  } catch {
    loadState.value = 'error'
  }
}
onMounted(load)

// Replacing a video that can no longer be picked asks first (FR-020b); cancel closes the list.
async function choose(video) {
  if (!fits(video)) return
  await ed.chooseVideo(props.node, video)
  picking.value = false
  query.value = ''
}

function cancel() {
  picking.value = false
  query.value = ''
}
</script>

<template>
  <div class="vp">
    <div v-if="current && !picking" class="current">
      <span class="th-wrap">
        <span class="th" :style="current.thumbnailUrl ? { backgroundImage: `url(${current.thumbnailUrl})` } : null"></span>
        <PlayButton :video="current" size="large" />
      </span>
      <div class="info">
        <span class="name truncate-2" :title="current.name">{{ current.name }}</span>
        <span class="muted small">{{ formatDuration(current.durationSeconds ?? 0) }}</span>
      </div>
      <button class="btn btn-sm" @click="picking = true">Wijzig</button>
    </div>
    <input
      v-if="(!current || picking) && loadState === 'ready' && videos.length"
      v-model="query"
      class="input search"
      type="search"
      placeholder="Zoek op naam of organisatie"
      aria-label="Video zoeken op naam, beschrijving of organisatie"
      :id="idBase + '-search'"
      data-test="video-search"
    />
    <p
      v-if="(!current || picking) && loadState === 'ready' && !courseMode && videos.some((v) => v.videoMode === 'flat') && videos.some((v) => v.videoMode === '360')"
      class="hint muted small"
      data-test="video-mode-hint"
    >
      Je kunt 360°-video's of platte video's kiezen. Een cursus gebruikt één soort.
    </p>
    <ul v-if="!current || picking" class="options">
      <li v-if="loadState === 'loading'" class="muted small empty">Video's laden…</li>
      <li v-else-if="loadState === 'error'" class="muted small empty">
        De video's konden niet worden geladen. <button class="btn btn-sm btn-ghost" @click="load">Opnieuw</button>
      </li>
      <template v-else>
        <li v-for="v in fitting" :key="v.id">
          <button class="opt" :class="{ on: v.id === node.videoId }" :title="v.name" data-test="video-option" @click="choose(v)">
            <span class="th" :style="{ backgroundImage: `url(${v.thumbnailUrl})` }"></span>
            <span class="info">
              <span class="name truncate-2" :title="v.name">{{ v.name }}</span>
              <!-- Owner under the name, so the name gets the full width of the narrow panel. Same
                   label as the library (OwnerPill), as text: a button cannot sit inside this button. -->
              <span class="meta">
                <span class="muted small">{{ formatDuration(v.durationSeconds ?? 0) }}</span>
                <span class="owner" :class="{ own: v.owner.isOwn }" :title="v.owner.isOwn ? null : v.owner.name"><OriginIcon :origin="videoOrigin(v.owner)" :size="13" decorative data-test="owner-icon" /><span class="owner-text">{{ v.owner.isOwn ? 'Eigen' : v.owner.name }}</span></span>
                <VideoModePill :mode="v.videoMode" />
              </span>
            </span>
          </button>
          <!-- Watch before choosing: next to (not inside) the option, never chooses (specs/019 US4). -->
          <span class="play-spot"><PlayButton :video="v" size="small" /></span>
        </li>
        <template v-if="notFitting.length">
          <li v-for="v in notFitting" :key="v.id">
            <button
              type="button"
              class="opt off"
              aria-disabled="true"
              :title="notFittingReason"
              data-test="video-option-off"
              @click.prevent
            >
              <span class="th" :style="{ backgroundImage: `url(${v.thumbnailUrl})` }"></span>
              <span class="info">
                <span class="name truncate-2" :title="v.name">{{ v.name }}</span>
                <span class="meta"><VideoModePill :mode="v.videoMode" /></span>
              </span>
            </button>
            <span class="play-spot"><PlayButton :video="v" size="small" /></span>
          </li>
        </template>
        <li v-if="!videos.length" class="muted small empty">Nog geen video’s. Upload ze bij Video’s.</li>
        <li v-else-if="!shown.length" class="muted small empty" data-test="video-search-empty">
          Geen video’s gevonden voor “{{ query.trim() }}”.
        </li>
      </template>
    </ul>
    <div v-if="picking && current" class="cancel">
      <button class="btn btn-sm btn-ghost" @click="cancel">Annuleren</button>
    </div>
  </div>
</template>

<style scoped>
.vp { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; }
.current { display: flex; gap: 12px; align-items: center; min-width: 0; }
.th-wrap { position: relative; display: flex; flex-shrink: 0; }
.th { width: 88px; aspect-ratio: 2 / 1; border-radius: 4px; background: var(--surface-2) center / cover; flex-shrink: 0; }
.info { display: grid; grid-template-columns: minmax(0, 1fr); flex: 1; min-width: 0; }
.name { font-size: 0.9rem; }
.meta { display: flex; gap: 8px; align-items: center; min-width: 0; }
.search { width: 100%; margin-bottom: 6px; }
.options {
  list-style: none;
  margin: 0;
  padding: 4px;
  max-height: 320px;
  overflow: auto;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-sm);
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2px;
}
.opt {
  width: 100%;
  min-width: 0;
  display: flex;
  gap: 10px;
  align-items: center;
  border: 0;
  background: transparent;
  border-radius: 4px;
  padding: 4px;
  cursor: pointer;
  text-align: left;
}
.opt .th { width: 64px; }
.options > li { position: relative; }
/* The area of .th inside .opt (padding 4px, 64 × 32 px, centred), for the play button; it is not
   faded with an option that cannot be chosen, because that video still plays. */
.play-spot { position: absolute; left: 4px; top: 50%; width: 64px; height: 32px; transform: translateY(-50%); pointer-events: none; }
.play-spot :deep(.play-button) { pointer-events: auto; }
.opt:hover { background: var(--surface-2); }
.opt.on { background: var(--brand-soft); }
.empty { padding: 8px; }
.hint { margin: 0 0 6px; }
.opt.off { cursor: not-allowed; opacity: 0.6; }
.opt.off:hover { background: transparent; }
.owner {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--brand-2-soft);
  color: var(--fg);
}
.owner-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.owner.own { background: var(--surface-2); color: var(--muted); font-weight: 500; }
.cancel { margin-top: 6px; }
</style>
