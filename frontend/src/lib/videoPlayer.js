import { reactive } from 'vue'
import { videoOrigin } from './origin'

// The one video player of the CMS (specs/019 research R6, data-model.md § Spelerstoestand).
// VideoPlayer.vue is mounted once in App.vue and shows `current`; at most one video plays (FR-008).
export const player = reactive({ current: null, opener: null })

/**
 * Opens the player for `video` ({ name, videoMode, fileUrl, origin }). `opener` is the play button,
 * which gets the focus back on closing (FR-007). Does nothing while a video is open (a double
 * click) or without a fileUrl.
 */
export function openVideo(video, opener = null) {
  if (player.current || !video?.fileUrl) return
  const { name, videoMode, fileUrl, origin } = video
  player.current = { name, videoMode, fileUrl, origin }
  player.opener = opener
}

/** Closes the player and focuses the play button again, if it is still in the page. */
export function closeVideo() {
  const opener = player.opener
  player.current = null
  player.opener = null
  if (opener?.isConnected) opener.focus()
}

export function isPlayerOpen() {
  return player.current !== null
}

/**
 * The origin in the info line (research R9): own or another organisation for teachers; for the
 * administrator only the name of the organisation, without icon.
 */
export function originForOwner(owner, { admin = false } = {}) {
  if (admin) return { icon: null, text: owner?.name ?? '' }
  return videoOrigin(owner)
}
