<script setup>
// The file picker and the window "Video toevoegen", once for the whole CMS (specs/023 research R1).
// The library and the course editor only call the store: `chooseFiles()` or `offerFiles()`.
import { onBeforeUnmount, shallowRef, useTemplateRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useUploads } from '../stores/uploads'
import UploadDialog from './UploadDialog.vue'

const uploads = useUploads()
const route = useRoute()
const fileInput = useTemplateRef('fileInput')
const files = shallowRef(null) // the files in the window, or null when it is closed

const unregister = uploads.registerUploader({
  choose: () => fileInput.value?.click(),
  open: (chosen) => (files.value = chosen),
})
watch(files, (chosen) => (uploads.windowOpen = chosen !== null))
// The explanation belongs to the page where the files were chosen.
watch(() => route?.path, () => uploads.clearRefusals())
onBeforeUnmount(() => {
  unregister()
  uploads.windowOpen = false
})

function onFiles(event) {
  const chosen = [...event.target.files]
  // So the same file can be chosen again.
  event.target.value = ''
  uploads.offerFiles(chosen)
}
function close() {
  files.value = null
  uploads.clearRefusals()
}
</script>

<template>
  <input ref="fileInput" type="file" accept=".mp4,video/mp4" multiple hidden data-test="file-input" @change="onFiles" />
  <UploadDialog v-if="files" :files="files" :settings="uploads.settings" @upload="uploads.addFiles([$event])" @close="close" />
</template>
