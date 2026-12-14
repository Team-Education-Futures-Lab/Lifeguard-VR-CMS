<script setup>
// The play button on a thumbnail (specs/019 contracts/ui.md § Afspeelknop, research R8). It is always a
// sibling of the button or node it lies on, never inside it, and it stops pointerdown, mousedown and
// click, so nothing underneath is selected, dragged or chosen. The parent has position: relative.
import { ref } from 'vue'
import { openVideo, originForOwner } from '../lib/videoPlayer'
import Icon from './Icon.vue'

const props = defineProps({
  // { name, videoMode, fileUrl, owner }
  video: { type: Object, default: null },
  size: { type: String, default: 'large' },
  // The administrator sees the organisation without origin icon (research R9).
  admin: { type: Boolean, default: false },
})

const button = ref(null)

function open() {
  const { name, videoMode, fileUrl, owner } = props.video
  openVideo({ name, videoMode, fileUrl, origin: originForOwner(owner, { admin: props.admin }) }, button.value)
}
</script>

<template>
  <button
    v-if="video?.fileUrl"
    ref="button"
    type="button"
    class="play-button"
    :class="size"
    title="Afspelen"
    :aria-label="`${video.name} afspelen`"
    data-test="play-video"
    @click.stop.prevent="open"
    @pointerdown.stop
    @mousedown.stop
  >
    <Icon name="play" :size="size === 'large' ? 18 : 12" />
  </button>
</template>

<style scoped>
.play-button {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1.5px solid rgb(255 255 255 / 0.85);
  border-radius: 50%;
  background: rgb(0 0 0 / 0.55);
  color: #fff;
  cursor: pointer;
  transition: background 0.12s ease;
}
.play-button:hover { background: rgb(0 0 0 / 0.75); }
.play-button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; box-shadow: 0 0 0 4px var(--brand); }
.large { width: 40px; height: 40px; }
.large :deep(svg) { margin-left: 2px; }
.small { width: 24px; height: 24px; border-width: 1px; }
.small :deep(svg) { margin-left: 1px; }
</style>
