<script setup>
// The look-around view of a 360° video (specs/019 contracts/ui.md § Rondkijkweergave, research R5).
// `video` is the hidden <video> of the player, the source of the frames. Dragging grabs the picture;
// a press without dragging is a click (play/pause). Without WebGL, with a video too wide for the
// GPU or after a lost context it emits `fallback` and the player shows the flat video (FR-017).
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { createPanoramaRenderer, dragView, INITIAL_VIEW, isClick, LIMITS, stepView, zoomView } from '../lib/panorama'

const props = defineProps({ video: { type: Object, default: null } })
const emit = defineEmits(['toggle', 'fallback'])

const canvas = ref(null)
const grabbing = ref(false)
let renderer = null
let view = { ...INITIAL_VIEW }
let resizeObserver = null
let gaveUp = false
let press = null

function fallback() {
  if (gaveUp) return
  gaveUp = true
  emit('fallback')
}

function setView(next) {
  view = next
  renderer?.setView(view)
}

/** After the metadata the width of the video is known: does it fit on the GPU? */
function checkSize() {
  if (renderer && !renderer.supported) fallback()
}

onMounted(() => {
  const video = props.video
  if (!video) return
  renderer = createPanoramaRenderer(canvas.value, video)
  if (!renderer.supported) {
    fallback()
    return
  }
  renderer.onContextLost(fallback)
  renderer.setView(view)
  renderer.resize()
  video.addEventListener('loadedmetadata', checkSize)
  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(() => renderer?.resize())
    resizeObserver.observe(canvas.value)
  }
  // Wheel with passive: false, so the page does not scroll while zooming.
  canvas.value.addEventListener('wheel', onWheel, { passive: false })
})

onBeforeUnmount(() => {
  props.video?.removeEventListener('loadedmetadata', checkSize)
  canvas.value?.removeEventListener('wheel', onWheel)
  resizeObserver?.disconnect()
  renderer?.dispose()
  renderer = null
})

function onPointerDown(event) {
  if (event.button !== undefined && event.button !== 0) return
  canvas.value.focus()
  canvas.value.setPointerCapture?.(event.pointerId)
  press = { startX: event.clientX, startY: event.clientY, lastX: event.clientX, lastY: event.clientY }
  grabbing.value = true
}

function onPointerMove(event) {
  if (!press) return
  const dx = event.clientX - press.lastX
  const dy = event.clientY - press.lastY
  press.lastX = event.clientX
  press.lastY = event.clientY
  setView(dragView(view, dx, dy, canvas.value.clientHeight || canvas.value.height))
}

function onPointerUp(event) {
  if (!press) return
  const moved = { dx: event.clientX - press.startX, dy: event.clientY - press.startY }
  press = null
  grabbing.value = false
  canvas.value.releasePointerCapture?.(event.pointerId)
  if (isClick(moved.dx, moved.dy)) emit('toggle')
}

function onPointerCancel() {
  press = null
  grabbing.value = false
}

function onWheel(event) {
  event.preventDefault()
  setView(zoomView(view, event.deltaY))
}

function onKeydown(event) {
  if (event.key === ' ') {
    event.preventDefault()
    emit('toggle')
    return
  }
  const next = stepView(view, event.key)
  if (next) {
    event.preventDefault()
    setView(next)
  }
}

defineExpose({
  resetView: () => setView({ ...INITIAL_VIEW }),
  zoomIn: () => setView(stepView(view, '+')),
  zoomOut: () => setView(stepView(view, '-')),
  get view() {
    return view
  },
  LIMITS,
})
</script>

<template>
  <canvas
    ref="canvas"
    class="panorama"
    :class="{ grabbing }"
    tabindex="0"
    role="application"
    aria-label="360°-beeld. Sleep met de muis of gebruik de pijltjestoetsen om rond te kijken."
    data-test="player-panorama"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerCancel"
    @keydown="onKeydown"
  />
</template>

<style scoped>
.panorama {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: none;
  background: #000;
}
.panorama.grabbing { cursor: grabbing; }
</style>
