<script setup>
// The files of the last choice that cannot be used, with the reason (specs/023 research R4). In the
// window "Video toevoegen", and without that window where the files were chosen.
import { useUploads } from '../stores/uploads'

const uploads = useUploads()
</script>

<template>
  <div v-if="uploads.refusals.length" class="refusals" role="alert" data-test="upload-refusals">
    <ul>
      <li v-for="refusal in uploads.refusals" :key="refusal.id"><strong>{{ refusal.fileName }}</strong>: {{ refusal.message }}</li>
    </ul>
    <button type="button" class="btn btn-sm" data-test="clear-refusals" @click="uploads.clearRefusals()">Sluiten</button>
  </div>
</template>

<style scoped>
.refusals {
  display: grid;
  justify-items: start;
  gap: 8px;
  padding: 10px 12px;
  border-radius: var(--r);
  background: var(--err-soft);
  color: var(--err);
  font-size: 0.85rem;
  text-align: left;
  overflow-wrap: anywhere;
}
ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; max-height: 180px; overflow-y: auto; }
</style>
