import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { effectiveVideoMode, modeOfVideos, resolutionAllowed, videoModeOf } from '../src/lib/videoMode'

// The browser and the server use the same type and resolution rules (specs/012 research R3): the
// same cases run through backend/src/lib/videoMode.js in backend/tests/unit/videoMode.test.js.
const { limits, cases } = JSON.parse(
  readFileSync(path.resolve(process.cwd(), '../backend/tests/fixtures/video-mode-cases.json'), 'utf8'),
)

describe('browser rules = server rules', () => {
  it.each(cases.map((c) => [c.name, c]))('%s', (_name, c) => {
    const videoMode = videoModeOf(c)
    expect(videoMode).toBe(c.videoMode)
    expect(resolutionAllowed({ width: c.width, height: c.height, videoMode }, limits)).toBe(c.allowed)
  })
})

describe('modeOfVideos', () => {
  it('derives the type of a course from its videos', () => {
    expect(modeOfVideos([])).toBeNull()
    expect(modeOfVideos([null, { videoMode: '360' }, { videoMode: '360' }])).toBe('360')
    expect(modeOfVideos([{ videoMode: 'flat' }])).toBe('flat')
    expect(modeOfVideos([{ videoMode: 'flat' }, { videoMode: '360' }])).toBe('mixed')
  })
  it('counts a course without videos as 360 for the Quests and the library', () => {
    expect(effectiveVideoMode(null)).toBe('360')
    expect(effectiveVideoMode('flat')).toBe('flat')
  })
})
