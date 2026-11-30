<script setup>
// The type of a video or course: "360°" or "Plat" (specs/012 contracts/ui.md). Neutral, so it does
// not compete with the owner pill; nothing is shown without a type (a course without videos).
import { VIDEO_MODE_LABELS } from '../lib/videoMode'

defineProps({ mode: { type: String, default: null } })
</script>

<template>
  <span
    v-if="mode === '360' || mode === 'flat'"
    class="mode-pill"
    :title="mode === '360' ? '360°-video: in de VR-bril kijk je er helemaal omheen' : 'Platte video: in de VR-bril zie je hem op een scherm'"
    data-test="video-mode"
  >{{ VIDEO_MODE_LABELS[mode] }}</span>
</template>

<style scoped>
.mode-pill {
  display: inline-flex;
  align-items: center;
  padding: 1px 7px;
  border-radius: 4px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--muted);
  font-size: 0.74rem;
  font-weight: 600;
  line-height: 1.4;
  white-space: nowrap;
}
</style>
