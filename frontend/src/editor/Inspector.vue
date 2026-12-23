<script setup>
// The side panel that appears when a block is selected.
import { onMounted } from 'vue'
import { useEditor } from './context'
import { BLOCK_TYPES } from '../lib/blockTypes'
import BlockTypeIcon from '../components/BlockTypeIcon.vue'
import Icon from '../components/Icon.vue'
import NodeEditForm from './NodeEditForm.vue'
import { useUploads } from '../stores/uploads'

defineProps({ node: Object })
const ed = useEditor()
const uploads = useUploads()

onMounted(() => {
  uploads
    .ensureSettings()
    .then(() => uploads.loadInterrupted())
    .catch(() => {})
})
</script>

<template>
  <aside class="panel">
    <div class="head">
      <h2><BlockTypeIcon :type="node.type" />{{ BLOCK_TYPES[node.type].label }}</h2>
      <button class="icon-btn" aria-label="Sluiten" @click="ed.clearSelection()"><Icon name="x" /></button>
    </div>
    <!-- Not `node.id`: the first save gives a new block another one, and the form would start again. -->
    <NodeEditForm :key="ed.openBlock?.key" :node="node" />
  </aside>
</template>

<style scoped>
.panel {
  background: var(--surface);
  border-left: 1px solid var(--line);
  padding: 18px 20px 32px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.head { display: flex; align-items: center; justify-content: space-between; min-height: 34px; }
.head h2 { display: flex; align-items: center; gap: 8px; color: var(--brand-text); }
</style>
