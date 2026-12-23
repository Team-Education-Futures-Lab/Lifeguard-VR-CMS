<script setup>
// The rows of the uploads, the same in the progress window and in the video list of a video block
// (specs/023 contracts/ui.md § 7). Goes inside a <ul>. A row is not a choice: a video can be chosen
// once it is in the list itself. UploadIndicator.vue tells screen readers what changes.
import { percent, statusText } from '../lib/uploadStatus'
import { useUploads } from '../stores/uploads'
import Icon from './Icon.vue'

defineProps({ items: { type: Array, required: true } })
const uploads = useUploads()

const SENDING = ['uploading', 'retrying']
const BUSY = [...SENDING, 'verifying']
const FAILED = ['rejected', 'expired']
const barValue = (item) => (item.state === 'verifying' ? 100 : percent(item))
</script>

<template>
  <li v-for="item in items" :key="item.id" class="row" :class="item.state" data-test="upload-row" :data-state="item.state">
    <div class="line">
      <span class="name truncate" :title="item.name">{{ item.name }}</span>
      <span v-if="item.resumed && SENDING.includes(item.state)" class="tag">Hervat</span>
    </div>
    <div v-if="BUSY.includes(item.state)" class="bar" role="progressbar" :aria-label="item.name" :aria-valuenow="barValue(item)" aria-valuemin="0" aria-valuemax="100">
      <span :style="{ width: barValue(item) + '%' }"></span>
    </div>
    <div class="line">
      <span class="status">
        <Icon v-if="item.state === 'done'" name="check" :size="14" />
        <Icon v-else-if="FAILED.includes(item.state)" name="alert" :size="14" />
        <span>{{ statusText(item) }}</span>
      </span>
      <button v-if="item.state === 'queued'" type="button" class="link" :aria-label="`Verwijderen uit wachtrij: ${item.name}`" @click="uploads.cancel(item.id)">Verwijderen uit wachtrij</button>
      <button v-else-if="SENDING.includes(item.state)" type="button" class="link" :aria-label="`Annuleren: ${item.name}`" @click="uploads.cancel(item.id)">Annuleren</button>
      <button v-else-if="item.state !== 'verifying'" type="button" class="link" :aria-label="`Sluiten: ${item.name}`" @click="uploads.dismiss(item.id)">Sluiten</button>
    </div>
  </li>
</template>

<style scoped>
.row { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; padding: 8px; border-radius: 4px; background: var(--surface-2); }
.name { font-size: 0.9rem; font-weight: 500; }
.line { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; min-width: 0; }
.tag { background: var(--brand-soft); color: var(--brand-text); }
.status { display: flex; align-items: flex-start; gap: 5px; font-size: 0.82rem; color: var(--muted); min-width: 0; overflow-wrap: anywhere; }
/* No dot of the general .status: the icon and the text say it. */
.status::before { content: none; }
.status > svg { margin-top: 2px; flex-shrink: 0; }
.rejected .status, .expired .status { color: var(--err); }
.done .status { color: var(--ok); }
.bar { height: 6px; border-radius: 3px; background: var(--line-strong); overflow: hidden; }
.bar span { display: block; height: 100%; background: var(--brand); transition: width 0.2s; }
.link { border: 0; background: none; padding: 0; color: var(--brand-text); font: inherit; font-size: 0.82rem; cursor: pointer; white-space: nowrap; }
.link:hover { text-decoration: underline; }
</style>
