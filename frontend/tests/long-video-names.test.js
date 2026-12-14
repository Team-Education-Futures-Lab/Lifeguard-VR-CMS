import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import VideoNode from '../src/editor/VideoNode.vue'
import VideoPicker from '../src/editor/VideoPicker.vue'
import { docs, mountEditor } from './editorHarness'

// A long video name stays inside its box: cut off on at most two lines, the full name as tooltip
// and as text for screen readers (specs/018 US1, FR-001 – FR-003, research R1). The layout itself
// is checked in e2e (e2e/tests/018-editor-library-polish/long-video-name.spec.js).

vi.mock('../src/api/videos', () => ({ listVideos: vi.fn() }))
const { listVideos } = await import('../src/api/videos')

const NAME = 'LangeNaamZonderSpaties'.padEnd(200, 'x')

let harness
afterEach(() => harness?.wrapper.unmount())

describe('long video names (specs/018 US1)', () => {
  it('cuts the name off in the block on the canvas and keeps the full name', async () => {
    const video = { id: 17, name: NAME, durationSeconds: 60, thumbnailUrl: '/t/17', available: true, keptByLiveVersion: false }
    harness = mountEditor(docs.doc(docs.video({ video })), { component: VideoNode, props: (course) => ({ node: course.nodes[0] }) })
    const label = harness.wrapper.get('.t')
    expect(label.classes()).toContain('truncate-2')
    expect(label.attributes('title')).toBe(NAME)
    expect(label.text()).toBe(NAME)
  })

  it('cuts the name off in the video picker, for the chosen video and every option', async () => {
    listVideos.mockResolvedValue([
      { id: 17, name: NAME, description: null, durationSeconds: 30, thumbnailUrl: '/t/17', videoMode: '360', owner: { id: 1, name: 'Eigen org', isOwn: true } },
    ])
    const video = { id: 17, name: NAME, durationSeconds: 60, thumbnailUrl: '/t/17', available: true, keptByLiveVersion: false }
    harness = mountEditor(docs.doc(docs.video({ video })), { component: VideoPicker, props: (course) => ({ node: course.nodes[0] }) })
    await flushPromises()
    const current = harness.wrapper.get('.current .name')
    expect(current.classes()).toContain('truncate-2')
    expect(current.attributes('title')).toBe(NAME)

    await harness.wrapper.get('.current button').trigger('click')
    const option = harness.wrapper.get('[data-test="video-option"] .name')
    expect(option.classes()).toContain('truncate-2')
    expect(option.attributes('title')).toBe(NAME)
    expect(option.text()).toBe(NAME)
  })
})
