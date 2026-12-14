// Which message the video player shows after a playback error (specs/019 research R4, FR-026).
// A <video> only gives a MediaError (2 network, 3 decode, 4 source not usable), and a 404 and a file
// the browser cannot play both give 4. So the player asks the same address for one byte and decides
// from that answer.

/**
 * `probe` is { status } or { networkError: true }; `mediaErrorCode` the code of the MediaError.
 * Returns 'unavailable', 'failed' or 'unsupported'.
 */
export function classifyPlaybackError({ mediaErrorCode, probe }) {
  if (!probe || probe.networkError) return 'failed'
  const { status } = probe
  if (status === 404 || status === 403) return 'unavailable'
  if (status === 200 || status === 206) return mediaErrorCode === 3 || mediaErrorCode === 4 ? 'unsupported' : 'failed'
  // 401 (session expired), 5xx and anything else: the loading message with "Opnieuw".
  return 'failed'
}

/**
 * One request for the first byte of the file. Deliberately not through api/client.js: an expired
 * session must give the loading message, not a jump to the login page (research R4).
 */
export async function probeFile(url, { timeoutMs = 10000 } = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, {
      headers: { Range: 'bytes=0-0' },
      credentials: 'same-origin',
      cache: 'no-store',
      signal: controller.signal,
    })
    return { status: response.status }
  } catch {
    return { networkError: true }
  } finally {
    clearTimeout(timer)
  }
}
