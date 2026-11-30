// The rules for 360° and flat videos (specs/012 research R1 – R3), the same as
// backend/src/lib/videoMode.js; backend/tests/fixtures/video-mode-cases.json keeps the two equal.
// The server always decides the type itself; the browser only shows it before the upload.

/** A missing, 0:1 or 1:1 sample aspect ratio means square pixels. */
export const squarePixels = (sar) => !sar || sar === '0:1' || sar === '1:1'

/** Whether a rotation (in degrees, any sign) turns the picture a quarter: 90 or 270. */
export const quarterTurn = (rotation) => Math.abs(Math.round(Number(rotation) || 0)) % 180 === 90

/** '360' when exactly twice as wide as high, square pixels, no quarter turn; otherwise 'flat'. */
export function videoModeOf({ width, height, sampleAspectRatio = null, rotation = 0 }) {
  if (width > 0 && height > 0 && width === 2 * height && squarePixels(sampleAspectRatio) && !quarterTurn(rotation)) {
    return '360'
  }
  return 'flat'
}

/** 360°: by width and height; flat: by long and short side (FR-002a). No minimum. */
export function resolutionAllowed({ width, height, videoMode }, { maxWidth, maxHeight }) {
  if (videoMode === '360') return width <= maxWidth && height <= maxHeight
  return Math.max(width, height) <= maxWidth && Math.min(width, height) <= maxHeight
}

/** A course or version without videos counts as 360° for the course library and the Quests. */
export const effectiveVideoMode = (mode) => (mode === 'flat' ? 'flat' : '360')

/** The type of a set of steps from their videos: '360', 'flat', 'mixed' or null (no videos). */
export function modeOfVideos(videos) {
  const modes = new Set(videos.filter(Boolean).map((video) => video.videoMode).filter(Boolean))
  if (modes.size === 0) return null
  if (modes.size > 1) return 'mixed'
  return [...modes][0]
}

export const VIDEO_MODE_LABELS = { 360: '360°', flat: 'Plat' }
