import { ref } from 'vue'
import { useUploads } from '../stores/uploads'

/**
 * Choosing files, the upload window and starting the uploads, for the video library and the course
 * editor (specs/022 research R6). The page has a file input with `ref="fileInput"` and `onFiles`, and
 * shows UploadDialog while `chosenFiles` is set. `onSettingsError` is called when the upload settings
 * cannot be loaded; without it nothing happens then.
 */
export function useUploadFlow({ onSettingsError = () => {} } = {}) {
  const uploads = useUploads()
  const fileInput = ref(null)
  const chosenFiles = ref(null) // files in the upload dialog, or null when it is closed

  function chooseFiles() {
    fileInput.value.click()
  }

  async function onFiles(event) {
    const files = [...event.target.files]
    event.target.value = ''
    if (files.length === 0) return
    try {
      await uploads.ensureSettings()
    } catch {
      onSettingsError()
      return
    }
    chosenFiles.value = files
  }

  // The dialog has checked every file before anything is sent (specs/002 FR-013).
  function startUploads(entries) {
    chosenFiles.value = null
    uploads.addFiles(entries)
  }

  return { fileInput, chosenFiles, chooseFiles, onFiles, startUploads }
}
