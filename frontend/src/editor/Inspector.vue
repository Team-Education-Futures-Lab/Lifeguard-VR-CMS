<script setup>
// The side panel that appears when a block is selected. The upload window and the file input are here
// and not in the form: a new block gets another key at its first save, which builds the form again,
// and an open window would be gone (specs/022 research R6).
import { onMounted, provide } from 'vue'
import { useEditor } from './context'
import { BLOCK_TYPES } from '../lib/blockTypes'
import BlockTypeIcon from '../components/BlockTypeIcon.vue'
import Icon from '../components/Icon.vue'
import UploadDialog from '../components/UploadDialog.vue'
import NodeEditForm from './NodeEditForm.vue'
import { toast } from '../lib/ui'
import { useUploadFlow } from '../lib/uploadFlow'
import { useUploads } from '../stores/uploads'

defineProps({ node: Object })
const ed = useEditor()
const uploads = useUploads()

const { fileInput, chosenFiles, chooseFiles, onFiles, startUploads } = useUploadFlow({
  onSettingsError: () => toast('Uploaden lukt nu niet. Probeer het later opnieuw.'),
})
provide('chooseUploadFiles', chooseFiles)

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
    <NodeEditForm :key="node.id" :node="node" />
    <input ref="fileInput" type="file" accept=".mp4,video/mp4" multiple hidden data-test="file-input" @change="onFiles" />
    <UploadDialog v-if="chosenFiles" :files="chosenFiles" :settings="uploads.settings" @close="chosenFiles = null" @submit="startUploads" />
  </aside>
</template>

<style scoped>
.panel {
  background: var(--surface);
  border-left: 1px solid var(--line);
  /* Room at the bottom, so the round upload button never covers the last controls. */
  padding: 18px 20px 80px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.head { display: flex; align-items: center; justify-content: space-between; min-height: 34px; }
.head h2 { display: flex; align-items: center; gap: 8px; color: var(--brand-text); }
</style>
