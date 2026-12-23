// Dropping files on a part of the page (specs/023 research R3). While the page is open, a file that is
// dropped next to that part does nothing either: the browser would open it and leave the page.
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { modalOpen } from './dialogFocus'

const hasFiles = (event) => [...(event.dataTransfer?.types ?? [])].includes('Files')

/** The dropped files, and the names of dropped folders. Only readable during the drop event itself. */
function readDrop({ items, files: all }) {
  const files = []
  const folders = []
  for (const item of items ?? []) {
    if (item.kind !== 'file') continue
    const entry = item.webkitGetAsEntry?.()
    if (entry?.isDirectory) folders.push(entry.name)
    else {
      const file = item.getAsFile()
      if (file) files.push(file)
    }
  }
  return files.length || folders.length ? { files, folders } : { files: [...(all ?? [])], folders }
}

/**
 * `zone` is a ref to the element, `onDrop({ files, folders })` gets what was dropped on it. Returns
 * the state: 'idle', 'dragging' (files above the page) or 'over' (above the zone).
 */
export function useFileDrop(zone, onDrop) {
  const state = ref('idle')
  const inZone = (event) => zone.value?.contains(event.target) === true

  function onDrag(event) {
    if (!hasFiles(event)) return
    event.preventDefault()
    // An open window is on top of the page; nothing can be dropped then.
    const over = !modalOpen() && inZone(event)
    event.dataTransfer.dropEffect = over ? 'copy' : 'none'
    state.value = over ? 'over' : modalOpen() ? 'idle' : 'dragging'
  }
  // Without a next element the pointer left the page.
  function onLeave(event) {
    if (!event.relatedTarget) state.value = 'idle'
  }
  function onDropped(event) {
    if (!hasFiles(event)) return
    event.preventDefault()
    state.value = 'idle'
    if (!modalOpen() && inZone(event)) onDrop(readDrop(event.dataTransfer))
  }

  const listeners = { dragenter: onDrag, dragover: onDrag, dragleave: onLeave, drop: onDropped }
  onMounted(() => Object.entries(listeners).forEach(([name, listener]) => window.addEventListener(name, listener)))
  onBeforeUnmount(() => Object.entries(listeners).forEach(([name, listener]) => window.removeEventListener(name, listener)))
  return state
}
