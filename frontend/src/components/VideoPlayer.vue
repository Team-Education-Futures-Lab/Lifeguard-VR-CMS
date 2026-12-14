<script setup>
// The one video player of the CMS (specs/019 contracts/ui.md § Speler, research R4 – R7, R11). Mounted
// once in App.vue; it shows lib/videoPlayer.js `player.current`. A flat video plays in a plain <video>;
// a 360° video in PanoramaView with that <video> hidden as its source, or flat with a notice when
// looking around is not possible (FR-017). The player changes nothing in the page underneath: it only
// writes to lib/videoPlayer.js, and no key in it reaches the page (research R7, R10).
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { formatPlayerTime } from '../lib/format'
import { classifyPlaybackError, probeFile } from '../lib/playerErrors'
import { closeVideo, player } from '../lib/videoPlayer'
import Icon from './Icon.vue'
import OriginIcon from './OriginIcon.vue'
import PanoramaView from './PanoramaView.vue'
import VideoModePill from './VideoModePill.vue'

const MESSAGES = {
  unavailable: 'Deze video is niet (meer) beschikbaar.',
  failed: 'De video kon niet worden geladen. Controleer je verbinding en probeer het opnieuw.',
  unsupported: 'Deze video kan in deze browser niet worden afgespeeld.',
}
const VOLUME_KEY = 'videoPlayer.volume'
const MUTED_KEY = 'videoPlayer.muted'

const current = computed(() => player.current)
const root = ref(null)
const videoEl = ref(null)
const toggleButton = ref(null)
const panorama = ref(null)

const playing = ref(false)
const loading = ref(true)
// null, or 'unavailable', 'failed' or 'unsupported' (data-model.md § Toestand binnen de speler).
const error = ref(null)
const currentTime = ref(0)
const duration = ref(0)
const volume = ref(1)
const muted = ref(false)
const fullscreen = ref(false)
const flatFallback = ref(false)
const naturalSize = ref(null)

// What the teacher wants: kept over an error, so "Opnieuw" plays on only when it was playing.
let wantsToPlay = false
let lastTime = 0

const lookAround = computed(() => current.value?.videoMode === '360' && !flatFallback.value)
const disabled = computed(() => error.value !== null)
const time = computed(() => formatPlayerTime(currentTime.value, duration.value))
const seekText = computed(() => time.value.replace(' / ', ' van '))
const stageRatio = computed(() => {
  if (current.value?.videoMode !== 'flat' || !naturalSize.value) return '16 / 9'
  return `${naturalSize.value.width} / ${naturalSize.value.height}`
})

function readSession() {
  const stored = Number.parseFloat(sessionStorage.getItem(VOLUME_KEY))
  volume.value = Number.isFinite(stored) ? Math.min(1, Math.max(0, stored)) : 1
  muted.value = sessionStorage.getItem(MUTED_KEY) === 'true'
}

function saveSession() {
  sessionStorage.setItem(VOLUME_KEY, String(volume.value))
  sessionStorage.setItem(MUTED_KEY, String(muted.value))
}

function startPlaying() {
  const video = videoEl.value
  if (!video) return
  wantsToPlay = true
  let result
  try {
    result = video.play()
  } catch {
    result = null
  }
  // A refused autoplay (NotAllowedError) leaves the player on "Afspelen", without a message (FR-005).
  result?.catch?.(() => {
    if (videoEl.value === video) playing.value = false
  })
}

function pausePlaying() {
  wantsToPlay = false
  videoEl.value?.pause()
}

function toggle() {
  if (disabled.value) return
  if (playing.value) pausePlaying()
  else startPlaying()
}

/** Every time the player opens: 0:00, forward, the remembered volume, then play (spec Assumptions). */
async function onOpen() {
  playing.value = false
  loading.value = true
  error.value = null
  currentTime.value = 0
  duration.value = 0
  flatFallback.value = false
  naturalSize.value = null
  wantsToPlay = false
  lastTime = 0
  readSession()
  await nextTick()
  const video = videoEl.value
  if (!video) return
  video.volume = volume.value
  video.muted = muted.value
  toggleButton.value?.focus()
  startPlaying()
}

/** Stops sound and loading at once (FR-006, SC-002): pause, empty src, load. */
function release() {
  const video = videoEl.value
  if (!video) return
  video.pause()
  video.removeAttribute('src')
  video.load()
  if (document.fullscreenElement && document.fullscreenElement === root.value) {
    document.exitFullscreen?.().catch?.(() => {})
  }
}

// flush 'pre': release while the <video> is still in the page, before it is removed.
watch(
  () => player.current,
  (now, before) => {
    if (before && !now) release()
    if (now && !before) onOpen()
  },
  { flush: 'pre' },
)

onMounted(() => {
  document.addEventListener('fullscreenchange', onFullscreenChange)
  if (player.current) onOpen()
})

onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  release()
})

function close() {
  closeVideo()
}

// Media events of the <video>.
function onPlay() {
  playing.value = true
}
function onPause() {
  playing.value = false
}
function onPlaying() {
  playing.value = true
  loading.value = false
}
function onWaiting() {
  loading.value = true
}
function onCanPlay() {
  loading.value = false
}
function onTimeUpdate() {
  const t = videoEl.value?.currentTime ?? 0
  currentTime.value = t
  if (Number.isFinite(t)) lastTime = t
}
function onDuration() {
  const d = videoEl.value?.duration
  duration.value = Number.isFinite(d) ? d : 0
}
function onMetadata() {
  onDuration()
  const video = videoEl.value
  if (video?.videoWidth && video?.videoHeight) naturalSize.value = { width: video.videoWidth, height: video.videoHeight }
}

/** A loading error: one probe of the address decides the message (research R4). */
async function onError() {
  const video = videoEl.value
  if (!video || !player.current || !video.getAttribute('src')) return
  const fileUrl = player.current.fileUrl
  const mediaErrorCode = video.error?.code
  const keepPlaying = wantsToPlay
  const probe = await probeFile(fileUrl)
  if (player.current?.fileUrl !== fileUrl) return
  error.value = classifyPlaybackError({ mediaErrorCode, probe })
  loading.value = false
  playing.value = false
  wantsToPlay = keepPlaying
}

/** "Opnieuw": the address again, back to the last known time, and on playing if it was (R4). */
function retry() {
  const video = videoEl.value
  if (!video || !player.current) return
  const resumeAt = lastTime
  const resume = wantsToPlay
  error.value = null
  loading.value = true
  video.addEventListener(
    'loadedmetadata',
    () => {
      video.currentTime = resumeAt
      if (resume) startPlaying()
    },
    { once: true },
  )
  video.setAttribute('src', player.current.fileUrl)
  video.load()
}

function onSeek(event) {
  const video = videoEl.value
  if (!video) return
  const value = Number(event.target.value)
  video.currentTime = value
  currentTime.value = value
}

// De tijdbalk spoelt precies met de muis (step "any"); de pijltjes gaan 5 s terug of vooruit.
const SEEK_STEP_SECONDS = 5

function onSeekKey(event) {
  const direction = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key]
  const video = videoEl.value
  if (!direction || !video) return
  event.preventDefault()
  const max = Number.isFinite(video.duration) ? video.duration : 0
  const value = Math.min(max, Math.max(0, video.currentTime + direction * SEEK_STEP_SECONDS))
  video.currentTime = value
  currentTime.value = value
}

function toggleMute() {
  muted.value = !muted.value
  if (videoEl.value) videoEl.value.muted = muted.value
  saveSession()
}

function onVolume(event) {
  volume.value = Number(event.target.value) / 100
  if (videoEl.value) videoEl.value.volume = volume.value
  saveSession()
}

function toggleFullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen?.()
    return
  }
  const result = root.value?.requestFullscreen?.()
  result?.catch?.(() => {})
}

function onFullscreenChange() {
  fullscreen.value = Boolean(root.value) && document.fullscreenElement === root.value
}

function onFallback() {
  flatFallback.value = true
}

/** Every focusable control in the player, in order, for the focus trap. */
function focusables() {
  if (!root.value) return []
  return [...root.value.querySelectorAll('button, input, [tabindex="0"]')].filter(
    (el) => !el.disabled && el.getAttribute('tabindex') !== '-1' && el.offsetParent !== undefined,
  )
}

// The player handles its own keys and then stops them, so no key reaches the page (research R7).
function onKeydown(event) {
  if (event.key === 'Escape') {
    // In full screen the browser leaves full screen itself; otherwise Escape closes the player.
    if (!document.fullscreenElement) {
      event.preventDefault()
      close()
    }
  } else if (event.key === 'Tab') {
    const list = focusables()
    if (list.length > 0) {
      const first = list[0]
      const last = list[list.length - 1]
      const inside = list.includes(document.activeElement)
      if (event.shiftKey && (document.activeElement === first || !inside)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (document.activeElement === last || !inside)) {
        event.preventDefault()
        first.focus()
      }
    }
  } else if (event.key === ' ' && event.target === videoEl.value) {
    event.preventDefault()
    toggle()
  }
  event.stopPropagation()
}
</script>

<template>
  <Teleport to="body">
    <div v-if="current" class="player-backdrop">
      <div
        ref="root"
        class="player"
        :class="{ fullscreen }"
        role="dialog"
        aria-modal="true"
        :aria-label="current.name"
        data-test="video-player"
        @keydown="onKeydown"
      >
        <div class="info" data-test="player-info">
          <span class="name truncate" :title="current.name" data-test="player-name">{{ current.name }}</span>
          <VideoModePill :mode="current.videoMode" />
          <span class="origin" data-test="player-origin">
            <OriginIcon v-if="current.origin?.icon" :origin="current.origin" :size="14" decorative />
            <span class="truncate">{{ current.origin?.text }}</span>
          </span>
          <button
            type="button"
            class="control close"
            title="Sluiten"
            aria-label="Sluiten"
            data-test="player-close"
            @click="close"
          >
            <Icon name="x" :size="18" />
          </button>
        </div>

        <div class="stage" :style="{ aspectRatio: stageRatio }">
          <video
            ref="videoEl"
            class="video"
            :class="{ source: lookAround }"
            :src="current.fileUrl"
            playsinline
            :tabindex="lookAround ? -1 : 0"
            :aria-hidden="lookAround ? 'true' : undefined"
            @click="toggle"
            @play="onPlay"
            @pause="onPause"
            @playing="onPlaying"
            @waiting="onWaiting"
            @canplay="onCanPlay"
            @timeupdate="onTimeUpdate"
            @durationchange="onDuration"
            @loadedmetadata="onMetadata"
            @error="onError"
          />
          <PanoramaView v-if="lookAround && videoEl" ref="panorama" :video="videoEl" @toggle="toggle" @fallback="onFallback" />

          <p v-if="flatFallback" class="fallback" role="status" data-test="player-flat-fallback">
            Rondkijken werkt niet in deze browser. Je ziet de hele video plat.
          </p>
          <span v-if="loading && !error" class="spinner" role="status" aria-label="Laden…" />
          <div v-if="error" class="message" role="alert" data-test="player-message">
            <p>{{ MESSAGES[error] }}</p>
            <button v-if="error === 'failed'" type="button" class="btn" data-test="player-retry" @click="retry">Opnieuw</button>
          </div>
        </div>

        <div class="controls">
          <button
            ref="toggleButton"
            type="button"
            class="control"
            :title="playing ? 'Pauzeren' : 'Afspelen'"
            :aria-label="playing ? 'Pauzeren' : 'Afspelen'"
            :disabled="disabled"
            data-test="player-toggle"
            @click="toggle"
          >
            <Icon :name="playing ? 'pause' : 'play'" :size="18" />
          </button>
          <input
            class="seek"
            type="range"
            min="0"
            :max="duration || 0"
            step="any"
            :value="currentTime"
            aria-label="Tijd in de video"
            :aria-valuetext="seekText"
            :disabled="disabled"
            data-test="player-seek"
            @input="onSeek"
            @keydown="onSeekKey"
          />
          <span class="time" data-test="player-time">{{ time }}</span>
          <button
            type="button"
            class="control"
            :title="muted ? 'Geluid aan' : 'Geluid uit'"
            :aria-label="muted ? 'Geluid aan' : 'Geluid uit'"
            :disabled="disabled"
            data-test="player-mute"
            @click="toggleMute"
          >
            <Icon :name="muted ? 'volumeoff' : 'volume'" :size="18" />
          </button>
          <input
            class="volume"
            type="range"
            min="0"
            max="100"
            step="10"
            :value="Math.round(volume * 100)"
            aria-label="Volume"
            :disabled="disabled"
            data-test="player-volume"
            @input="onVolume"
          />
          <template v-if="lookAround">
            <button
              type="button"
              class="control"
              title="Vooruit kijken"
              aria-label="Vooruit kijken"
              :disabled="disabled"
              data-test="player-reset-view"
              @click="panorama?.resetView()"
            >
              <Icon name="compass" :size="18" />
            </button>
            <button
              type="button"
              class="control"
              title="Uitzoomen"
              aria-label="Uitzoomen"
              :disabled="disabled"
              data-test="player-zoom-out"
              @click="panorama?.zoomOut()"
            >
              <Icon name="zoomout" :size="18" />
            </button>
            <button
              type="button"
              class="control"
              title="Inzoomen"
              aria-label="Inzoomen"
              :disabled="disabled"
              data-test="player-zoom-in"
              @click="panorama?.zoomIn()"
            >
              <Icon name="zoomin" :size="18" />
            </button>
          </template>
          <button
            type="button"
            class="control"
            :title="fullscreen ? 'Volledig scherm sluiten' : 'Volledig scherm'"
            :aria-label="fullscreen ? 'Volledig scherm sluiten' : 'Volledig scherm'"
            :disabled="disabled"
            data-test="player-fullscreen"
            @click="toggleFullscreen"
          >
            <Icon :name="fullscreen ? 'fullscreenexit' : 'fullscreen'" :size="18" />
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
/* Above every window (Modal.vue's .backdrop is 50, a confirmation 60), below the toasts (80). */
.player-backdrop {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgb(0 0 0 / 0.82);
}
.player {
  width: min(1200px, 100vw - 48px);
  max-height: calc(100vh - 48px);
  display: flex;
  flex-direction: column;
  background: #111;
  color: #f2f2f2;
  border-radius: var(--r);
  overflow: hidden;
  box-shadow: var(--shadow-lg);
}
.player.fullscreen { width: 100vw; height: 100vh; max-height: none; border-radius: 0; }
.info {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 8px 8px 8px 16px;
}
.name { font-weight: 600; flex: 0 1 auto; }
.origin { display: inline-flex; align-items: center; gap: 5px; min-width: 0; font-size: 0.85rem; color: #c8c8c8; }
.close { margin-left: auto; }
.stage {
  position: relative;
  width: 100%;
  max-height: calc(100vh - 160px);
  background: #000;
  overflow: hidden;
}
.player.fullscreen .stage { flex: 1; max-height: none; aspect-ratio: auto !important; }
.video { display: block; width: 100%; height: 100%; object-fit: contain; cursor: pointer; }
/* The source of the look-around view: still in the page (so it decodes), but not seen. */
.video.source {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.stage :deep(.panorama) { position: absolute; inset: 0; }
.fallback {
  position: absolute;
  top: 10px;
  left: 50%;
  transform: translateX(-50%);
  margin: 0;
  padding: 6px 12px;
  border-radius: var(--r);
  background: rgb(0 0 0 / 0.7);
  font-size: 0.85rem;
  max-width: calc(100% - 20px);
  text-align: center;
}
.spinner {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 42px;
  height: 42px;
  margin: -21px 0 0 -21px;
  border: 3px solid rgb(255 255 255 / 0.25);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.9s linear infinite;
  pointer-events: none;
}
@keyframes spin { to { transform: rotate(360deg); } }
.message {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 12px;
  padding: 24px;
  background: rgb(0 0 0 / 0.75);
  text-align: center;
}
.message p { margin: 0; max-width: 440px; }
.controls {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
}
.control {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  padding: 0;
  border: 0;
  border-radius: var(--r);
  background: transparent;
  color: inherit;
  cursor: pointer;
  flex-shrink: 0;
}
.control:hover:not(:disabled) { background: rgb(255 255 255 / 0.12); }
.control:disabled { opacity: 0.35; cursor: not-allowed; }
.control:focus-visible,
.seek:focus-visible,
.volume:focus-visible,
.video:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}
.seek { flex: 1; min-width: 80px; accent-color: #fff; }
.volume { width: 90px; accent-color: #fff; }
.time { font-variant-numeric: tabular-nums; font-size: 0.85rem; white-space: nowrap; padding: 0 6px; }
</style>
