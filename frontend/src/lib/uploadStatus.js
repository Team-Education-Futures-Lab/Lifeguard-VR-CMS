// Percentage and text of an upload, for the upload indicator and the video list of a video block
// (specs/002 contracts/ui.md, specs/022 research R6). Customer-facing texts, therefore in Dutch.
import { TEXT } from '../stores/uploads'
import { formatSize } from './format'

export function percent(item) {
  return item.bytesTotal > 0 ? Math.floor((item.bytesUploaded / item.bytesTotal) * 100) : 0
}

export function statusText(item) {
  switch (item.state) {
    case 'queued':
      return 'Wacht…'
    case 'uploading':
      return `${percent(item)}% (${formatSize(item.bytesUploaded)} van ${formatSize(item.bytesTotal)})`
    case 'retrying':
      return 'Verbinding verbroken, opnieuw proberen…'
    case 'verifying':
      return 'Video wordt gecontroleerd…'
    case 'done':
      return 'Toegevoegd aan de bibliotheek'
    case 'expired':
      return TEXT.expired
    default:
      return item.message
  }
}

/**
 * The uploads that belong in a video list: all of them, but a finished one only until the list was
 * loaded again. `settled` has the ids of uploads that were finished before `videos` was loaded, so
 * an upload whose video was removed afterwards does not stay (specs/022 data-model.md § Upload).
 */
export function uploadsToShow(items, videos, settled = new Set()) {
  const loaded = new Set(videos.map((v) => v.id))
  return items.filter((i) => i.state !== 'done' || !(settled.has(i.id) || loaded.has(i.video?.id)))
}
