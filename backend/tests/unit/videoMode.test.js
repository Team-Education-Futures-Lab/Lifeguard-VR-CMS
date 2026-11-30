import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { effectiveVideoMode, resolutionAllowed, versionVideoMode, videoModeOf } from '../../src/lib/videoMode.js'

// specs/012 research R1 – R4. The same cases run against frontend/src/lib/videoMode.js.
const { limits, cases } = JSON.parse(readFileSync(new URL('../fixtures/video-mode-cases.json', import.meta.url), 'utf8'))

describe('videoModeOf and resolutionAllowed (shared cases)', () => {
  for (const c of cases) {
    it(c.name, () => {
      const videoMode = videoModeOf(c)
      expect(videoMode).toBe(c.videoMode)
      expect(resolutionAllowed({ width: c.width, height: c.height, videoMode }, limits)).toBe(c.allowed)
    })
  }
})

describe('versionVideoMode', () => {
  const modes = new Map([[1, '360'], [2, '360'], [3, 'flat'], [4, 'flat']])
  const video = (videoId) => ({ stepType: 'video', videoId })
  const question = { stepType: 'question', videoId: null }

  it('is null without videos', () => {
    expect(versionVideoMode([], modes)).toBeNull()
    expect(versionVideoMode([question, video(null)], modes)).toBeNull()
  })
  it('is the type of the videos when they are all the same', () => {
    expect(versionVideoMode([video(1), question, video(2), video(1)], modes)).toBe('360')
    expect(versionVideoMode([video(3), video(4), video(null)], modes)).toBe('flat')
  })
  it('is mixed with both types', () => {
    expect(versionVideoMode([video(1), video(3)], modes)).toBe('mixed')
  })
})

describe('effectiveVideoMode', () => {
  it('counts a version without videos as 360', () => {
    expect(effectiveVideoMode(null)).toBe('360')
    expect(effectiveVideoMode('360')).toBe('360')
    expect(effectiveVideoMode('flat')).toBe('flat')
  })
})
