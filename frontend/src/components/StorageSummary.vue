<script setup>
// Storage of the server at the top of the administrator's video overview (specs/014 FR-015 –
// FR-017, contracts/ui.md § Opslagruimte). `storage` is null when the server could not read it.
import { computed } from 'vue'

const props = defineProps({ storage: { type: Object, default: null } })

const GIB = 1024 ** 3
const oneDecimal = new Intl.NumberFormat('nl-NL', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const gb = (bytes) => oneDecimal.format(Number(bytes) / GIB)

const usedPercent = computed(() => {
  const s = props.storage
  if (!s || s.totalBytes <= 0) return 0
  return Math.min(100, Math.max(0, (s.usedBytes / s.totalBytes) * 100))
})
</script>

<template>
  <section class="storage" aria-label="Opslagruimte" data-test="storage">
    <h2>Opslagruimte</h2>
    <p v-if="!storage" class="muted" data-test="storage-unknown">Opslagruimte kon niet worden gelezen</p>
    <template v-else>
      <div
        class="bar"
        role="progressbar"
        :aria-valuenow="Math.round(usedPercent)"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-label="Gebruikte opslagruimte"
        data-test="storage-bar"
      >
        <span class="fill" :class="storage.status" :style="{ width: `${usedPercent}%` }"></span>
      </div>
      <p class="line" data-test="storage-line">
        {{ gb(storage.usedBytes) }} GB gebruikt van {{ gb(storage.totalBytes) }} GB · {{ gb(storage.freeBytes) }} GB vrij
      </p>
      <p class="line muted" data-test="storage-videos">
        Video's: {{ gb(storage.activeVideosBytes) }} GB · Verwijderd, nog op de server: {{ gb(storage.deletedHeldVideosBytes) }} GB
      </p>
      <p v-if="storage.status === 'low'" class="warning low" role="status" data-test="storage-low">
        Er is weinig opslagruimte. Organisaties kunnen straks geen grote video's meer uploaden.
      </p>
      <p v-if="storage.status === 'full'" class="warning full" role="alert" data-test="storage-full">
        De opslag is vol. Organisaties kunnen geen nieuwe video's uploaden.
      </p>
    </template>
  </section>
</template>

<style scoped>
.storage { display: grid; gap: 6px; padding: 14px 16px; border: 1px solid var(--line); border-radius: var(--r); background: var(--surface); }
h2 { margin: 0; font-size: 1rem; }
.bar { height: 10px; border-radius: 999px; background: var(--surface-2); overflow: hidden; }
.fill { display: block; height: 100%; background: var(--brand); }
.fill.low { background: #d97706; }
.fill.full { background: var(--err); }
.line { margin: 0; font-size: 0.9rem; }
.muted { color: var(--muted); }
.warning { margin: 0; padding: 8px 12px; border-radius: var(--r); font-weight: 500; font-size: 0.9rem; }
.warning.low { background: #fef3c7; color: #92400e; }
.warning.full { background: var(--err-soft); color: var(--err); }
</style>
