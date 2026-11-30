// The rules for 360° and flat videos (specs/012 research R1, R2, R4). Pure functions; the browser
// has the same rules in frontend/src/lib/videoMode.js, and tests/fixtures/video-mode-cases.json
// keeps the two equal.

export const VIDEO_MODES = ['360', 'flat']

/** A missing, 0:1 or 1:1 sample aspect ratio means square pixels. */
export const squarePixels = (sar) => !sar || sar === '0:1' || sar === '1:1'

/** Whether a rotation (in degrees, any sign) turns the picture a quarter: 90 or 270. */
export const quarterTurn = (rotation) => Math.abs(Math.round(Number(rotation) || 0)) % 180 === 90

/**
 * '360' when the picture as stored is exactly twice as wide as high, with square pixels and no
 * quarter-turn rotation; otherwise 'flat' (FR-001). A phone video filmed upright is often stored
 * landscape with a rotation: it is shown upright, so it is never 360°.
 */
export function videoModeOf({ width, height, sampleAspectRatio = null, rotation = 0 }) {
  if (width > 0 && height > 0 && width === 2 * height && squarePixels(sampleAspectRatio) && !quarterTurn(rotation)) {
    return '360'
  }
  return 'flat'
}

/**
 * Whether the frame size is within the limits (FR-002, FR-002a): a 360° video by width and height,
 * a flat video by its long and short side, so portrait videos fit too. No minimum.
 */
export function resolutionAllowed({ width, height, videoMode }, { maxWidth, maxHeight }) {
  if (videoMode === '360') return width <= maxWidth && height <= maxHeight
  return Math.max(width, height) <= maxWidth && Math.min(width, height) <= maxHeight
}

/**
 * The type of a draft or version, derived from the videos in its video steps (data-model.md):
 * '360', 'flat', 'mixed' (only during checks; never allowed) or null when it has no videos.
 * Every video counts, also a soft deleted, restricted or granted one (spec, decision 2).
 * `videoModeById`: Map videoId → '360' | 'flat'.
 */
export function versionVideoMode(steps, videoModeById) {
  const modes = new Set()
  for (const step of steps) {
    if (step.stepType !== 'video' || step.videoId === null || step.videoId === undefined) continue
    const mode = videoModeById.get(step.videoId)
    if (mode) modes.add(mode)
  }
  if (modes.size === 0) return null
  if (modes.size > 1) return 'mixed'
  return [...modes][0]
}

/** The type the Quests and the course library get: a version without videos counts as '360'. */
export const effectiveVideoMode = (mode) => (mode === 'flat' ? 'flat' : '360')

export const MIXED_VIDEO_MODES_MESSAGE = "Gebruik in één cursus alleen 360°-video's of alleen platte video's."
