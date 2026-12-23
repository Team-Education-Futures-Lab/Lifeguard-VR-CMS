<script setup>
// Where videos are dropped or chosen in the video library (specs/023 contracts/ui.md § 3).
import { computed, ref } from 'vue'
import { useFileDrop } from '../lib/fileDrop'
import { formatGb } from '../lib/format'
import { useUploads } from '../stores/uploads'
import Icon from './Icon.vue'
import UploadRefusals from './UploadRefusals.vue'

const uploads = useUploads()
const zone = ref(null)
const button = ref(null)
const state = useFileDrop(zone, ({ files, folders }) => uploads.offerFiles(files, { folders }))
const maxGb = computed(() => (uploads.settings ? formatGb(uploads.settings.maxFileSizeBytes) : '10'))

defineExpose({ focus: () => button.value?.focus() })
</script>

<template>
  <section ref="zone" class="zone" :class="state" aria-label="Video's toevoegen" data-test="drop-zone" :data-state="state">
    <Icon name="upload" :size="40" />
    <p class="title">{{ state === 'over' ? 'Laat los om toe te voegen' : "Sleep video's hierheen" }}</p>
    <button ref="button" type="button" class="btn btn-primary" data-test="choose-files" @click="uploads.chooseFiles()">Bestanden kiezen</button>
    <p class="small">Je kunt meerdere video's tegelijk toevoegen.</p>
    <p class="muted small">MP4, maximaal {{ maxGb }} GB per video</p>
    <UploadRefusals v-if="!uploads.windowOpen" />
  </section>
</template>

<style scoped>
.zone {
  display: grid;
  justify-items: center;
  /* At the top: an open upload list at the bottom right does not cover the button. */
  align-content: start;
  gap: 10px;
  min-width: 0;
  padding: 40px 20px 24px;
  outline: 2px dashed var(--line-strong);
  outline-offset: -2px;
  border-radius: var(--r-lg);
  background: var(--surface);
  text-align: center;
}
.zone > svg { color: var(--brand-text); }
.title { font-size: 1.1rem; font-weight: 600; }
.dragging { outline: 4px dashed var(--brand); outline-offset: -4px; background: var(--brand-soft); }
.over { outline: 4px solid var(--brand); outline-offset: -4px; background: color-mix(in srgb, var(--brand) 18%, white); }
</style>
