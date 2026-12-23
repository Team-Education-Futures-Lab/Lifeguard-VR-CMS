<script setup>
// Uploads at the top of the video list of a video block (specs/022 US2, data-model.md § Upload).
// A row is not a choice: the video can be chosen once it is in the list itself. Goes inside a <ul>.
import { ref, watch } from 'vue'
import { percent, statusText } from '../lib/uploadStatus'
import { useUploads } from '../stores/uploads'

const props = defineProps({ items: { type: Array, required: true } })
const uploads = useUploads()

const BUSY = ['uploading', 'retrying', 'verifying']
const barValue = (item) => (item.state === 'verifying' ? 100 : percent(item))

// Read out another state, not every percent.
const announcement = ref('')
watch(
  () => new Map(props.items.map((i) => [i.id, i.state])),
  (states, before) => {
    const changed = props.items.filter((i) => before.has(i.id) && before.get(i.id) !== states.get(i.id))
    if (changed.length) announcement.value = changed.map((i) => `${i.name}: ${i.state === 'uploading' ? 'uploaden is bezig' : statusText(i)}`).join('. ')
  },
)
</script>

<template>
  <li v-for="item in items" :key="item.id" class="row" :class="item.state" data-test="upload-row" :data-state="item.state">
    <span class="name truncate" :title="item.name">{{ item.name }}</span>
    <div v-if="BUSY.includes(item.state)" class="bar" role="progressbar" :aria-label="item.name" :aria-valuenow="barValue(item)" aria-valuemin="0" aria-valuemax="100">
      <span :style="{ width: barValue(item) + '%' }"></span>
    </div>
    <div class="line">
      <span class="status">{{ statusText(item) }}</span>
      <button v-if="item.state === 'queued'" type="button" class="link" @click="uploads.cancel(item.id)">Verwijderen uit wachtrij</button>
      <button v-else-if="['uploading', 'retrying'].includes(item.state)" type="button" class="link" @click="uploads.cancel(item.id)">Annuleren</button>
      <button v-else-if="['rejected', 'expired'].includes(item.state)" type="button" class="link" @click="uploads.dismiss(item.id)">Sluiten</button>
    </div>
  </li>
  <li class="sr-only"><span role="status">{{ announcement }}</span></li>
</template>

<style scoped>
.row { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; padding: 8px; border-radius: 4px; background: var(--surface-2); }
.name { font-size: 0.9rem; font-weight: 500; }
.line { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; min-width: 0; }
.status { font-size: 0.82rem; color: var(--muted); min-width: 0; overflow-wrap: anywhere; }
.rejected .status, .expired .status { color: var(--err); }
.done .status { color: var(--ok); }
.bar { height: 6px; border-radius: 3px; background: var(--line-strong); overflow: hidden; }
.bar span { display: block; height: 100%; background: var(--brand); transition: width 0.2s; }
.link { border: 0; background: none; padding: 0; color: var(--brand-text); font: inherit; font-size: 0.82rem; cursor: pointer; white-space: nowrap; }
.link:hover { text-decoration: underline; }
</style>
