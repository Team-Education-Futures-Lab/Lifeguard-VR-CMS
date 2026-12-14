import { afterEach, describe, expect, it, vi } from 'vitest'
import { classifyPlaybackError, probeFile } from '../src/lib/playerErrors'

// Which message the player shows after a playback error (specs/019 research R4, FR-026).

describe('classifyPlaybackError', () => {
  it.each([
    [{ status: 404 }, 4, 'unavailable'],
    [{ status: 403 }, 2, 'unavailable'],
    [{ status: 401 }, 4, 'failed'],
    [{ status: 500 }, 4, 'failed'],
    [{ status: 502 }, 3, 'failed'],
    [{ networkError: true }, 4, 'failed'],
    [{ status: 200 }, 3, 'unsupported'],
    [{ status: 206 }, 4, 'unsupported'],
    [{ status: 206 }, 2, 'failed'],
    [{ status: 200 }, 2, 'failed'],
  ])('probe %o with MediaError %d is %s', (probe, mediaErrorCode, expected) => {
    expect(classifyPlaybackError({ mediaErrorCode, probe })).toBe(expected)
  })
})

describe('probeFile', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('asks one byte with the session cookie and without cache, and gives the status', async () => {
    globalThis.fetch.mockResolvedValue(new Response(null, { status: 206 }))
    expect(await probeFile('/api/organisation/videos/4/file')).toEqual({ status: 206 })
    const [url, options] = globalThis.fetch.mock.calls[0]
    expect(url).toBe('/api/organisation/videos/4/file')
    expect(options).toMatchObject({ headers: { Range: 'bytes=0-0' }, credentials: 'same-origin', cache: 'no-store' })
    expect(options.signal).toBeInstanceOf(AbortSignal)
  })

  it('gives a network error when fetch fails', async () => {
    globalThis.fetch.mockRejectedValue(new TypeError('Failed to fetch'))
    expect(await probeFile('/x')).toEqual({ networkError: true })
  })

  it('gives a network error after the time-out', async () => {
    vi.useFakeTimers()
    globalThis.fetch.mockImplementation((_url, { signal }) =>
      new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))),
    )
    const result = probeFile('/x', { timeoutMs: 50 })
    await vi.advanceTimersByTimeAsync(60)
    expect(await result).toEqual({ networkError: true })
  })
})
