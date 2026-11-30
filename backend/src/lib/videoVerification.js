import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { config } from '../config/env.js'
import { videoMessage } from './videoMessages.js'
import { resolutionAllowed, videoModeOf } from './videoMode.js'

// Checks an uploaded file with ffprobe and creates the thumbnail with ffmpeg (specs/002
// research R4). Audio is never checked (FR-002a).

const run = promisify(execFile)

// Two 20 s budgets keep verification within the 60 s of FR-015, with room to move the files.
const PROBE_TIMEOUT_MS = 20_000
const THUMBNAIL_TIMEOUT_MS = 20_000

export class VideoRejectedError extends Error {
  constructor(code, details = {}) {
    super(videoMessage(code, details))
    this.code = code
    this.status = 422
  }
}

async function ffprobe(file) {
  try {
    const { stdout } = await run(
      'ffprobe',
      ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file],
      { timeout: PROBE_TIMEOUT_MS, maxBuffer: 10 * 1024 * 1024 },
    )
    return JSON.parse(stdout)
  } catch {
    throw new VideoRejectedError('video_unreadable')
  }
}

/**
 * The rotation of the video stream in degrees (0 without one): from the display matrix that newer
 * ffprobe versions report, or the older `rotate` tag. A phone video filmed upright is often stored
 * landscape with a rotation of 90 or -90 (specs/012 research R1).
 */
export function streamRotation(video) {
  const matrix = (video.side_data_list ?? []).find((data) => data.rotation !== undefined)
  if (matrix) return Number(matrix.rotation) || 0
  return Number(video.tags?.rotate) || 0
}

/**
 * Checks, in this order: readable with a video stream, MP4 (not QuickTime), H.264, and the
 * resolution limit for its type (specs/012 FR-002, FR-002a). Decides the type itself: '360' when
 * the picture as shown is exactly twice as wide as high, otherwise 'flat' (FR-001, FR-004).
 * Returns the duration in whole seconds, the frame size and the type.
 */
export async function probeVideo(file) {
  const info = await ffprobe(file)
  const video = info.streams?.find((stream) => stream.codec_type === 'video')
  if (!info.format || !video) throw new VideoRejectedError('video_unreadable')

  // ffprobe reports MOV as "mov,mp4,..." as well; the major brand tells them apart.
  const formatName = info.format.format_name ?? ''
  const brand = (info.format.tags?.major_brand ?? '').trim()
  if (!formatName.split(',').includes('mp4') || brand === 'qt') {
    throw new VideoRejectedError('video_unsupported_format')
  }
  if (video.codec_name !== 'h264') throw new VideoRejectedError('video_unsupported_codec')

  const { width, height } = video
  if (!width || !height) throw new VideoRejectedError('video_unreadable')
  const videoMode = videoModeOf({ width, height, sampleAspectRatio: video.sample_aspect_ratio, rotation: streamRotation(video) })
  if (!resolutionAllowed({ width, height, videoMode }, { maxWidth: config.VIDEO_MAX_WIDTH, maxHeight: config.VIDEO_MAX_HEIGHT })) {
    throw new VideoRejectedError('video_resolution_too_high', { videoMode })
  }

  const duration = Number(info.format.duration ?? video.duration)
  if (!Number.isFinite(duration) || duration <= 0) throw new VideoRejectedError('video_unreadable')
  return { durationSeconds: Math.round(duration), width, height, videoMode }
}

/**
 * The scale filter of the thumbnail: a 360° video fills 1024x512; a flat video is shown whole,
 * undistorted, with dark bars where it does not fill the frame (specs/012 FR-011a, research R10).
 * ffmpeg turns a video with a rotation upright before the filter.
 */
export const thumbnailFilter = (videoMode) =>
  videoMode === 'flat'
    ? 'scale=1024:512:force_original_aspect_ratio=decrease,pad=1024:512:(ow-iw)/2:(oh-ih)/2:color=black'
    : 'scale=1024:512'

/**
 * Writes one 1024x512 JPEG frame to `dest`, taken at 10% of the duration (at least 1 s, but
 * before the end), because the very first frame is often black.
 */
export async function makeThumbnail(src, dest, durationSeconds, videoMode = '360') {
  const at = Math.min(Math.max(1, durationSeconds * 0.1), Math.max(0, durationSeconds - 0.5))
  try {
    await run(
      'ffmpeg',
      ['-v', 'error', '-y', '-ss', at.toFixed(2), '-i', src, '-frames:v', '1', '-vf', thumbnailFilter(videoMode), '-q:v', '4', dest],
      { timeout: THUMBNAIL_TIMEOUT_MS },
    )
  } catch {
    throw new VideoRejectedError('video_unreadable')
  }
}
