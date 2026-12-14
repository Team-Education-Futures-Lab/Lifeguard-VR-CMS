import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Modal from '../src/components/Modal.vue'
import VideoPlayer from '../src/components/VideoPlayer.vue'
import OverviewList from '../src/editor/OverviewList.vue'
import VideoNode from '../src/editor/VideoNode.vue'
import VideoPicker from '../src/editor/VideoPicker.vue'
import { snapCourse } from '../src/lib/history'
import { closeVideo, player } from '../src/lib/videoPlayer'
import { docs, mountEditor, s } from './editorHarness'
import { mountCourseEditor } from './publishHarness'

// Playing a video in the course editor (specs/019 US3, FR-009, SC-006): a play button on the block,
// in the panel and window of a step and on each row of "Lijst"; watching changes nothing in the course.

vi.mock('../src/api/videos', () => ({ listVideos: vi.fn(async () => []) }))

const OWNER = { id: 3, name: 'Zwemclub West', isOwn: false }
const stepVideo = (stepId) => ({
  id: 17,
  name: 'Zwembad',
  durationSeconds: 60,
  thumbnailUrl: `/api/organisation/courses/12/steps/${stepId}/videos/17/thumbnail`,
  fileUrl: `/api/organisation/courses/12/steps/${stepId}/videos/17/file`,
  owner: OWNER,
  videoMode: '360',
  available: true,
  keptByLiveVersion: false,
})
function videoStep(extra = {}) {
  const step = docs.video(extra)
  step.video = stepVideo(step.id)
  return step
}

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve())
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {})
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null)
})

const mounted = []
afterEach(() => {
  closeVideo()
  for (const wrapper of mounted.splice(0)) wrapper.unmount()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

/** Everything watching may never change (SC-006). */
const state = (ed, history) => ({
  course: snapCourse(ed.course),
  dirty: ed.dirty,
  canUndo: history.canUndo.value,
  canRedo: history.canRedo.value,
  selectedId: ed.selectedId,
  modalId: ed.modalId,
})

describe('the block on the canvas ("Canvas", "Canvas + paneel")', () => {
  it('has a play button that opens the player with the address of the step, without selecting the block', async () => {
    const step = videoStep({ isStart: true })
    const doc = docs.doc(step)
    const { wrapper, ed, history } = mountEditor(doc, { component: VideoNode, props: (course) => ({ node: course.nodes[0] }) })
    const before = state(ed, history)
    const play = wrapper.get('[data-test="play-video"]')
    expect(play.classes()).toEqual(expect.arrayContaining(['nodrag', 'nopan', 'small']))
    await play.trigger('pointerdown')
    await play.trigger('mousedown')
    await play.trigger('click')
    expect(player.current).toEqual({
      name: 'Zwembad',
      videoMode: '360',
      fileUrl: step.video.fileUrl,
      origin: { kind: 'shared', icon: 'globe', text: 'Zwemclub West' },
    })
    closeVideo()
    await nextTick()
    expect(state(ed, history)).toEqual(before)
  })

  it('has no play button on a video step without a video', () => {
    const { wrapper } = mountEditor(docs.doc(docs.video({ videoId: null, video: null })), {
      component: VideoNode,
      props: (course) => ({ node: course.nodes[0] }),
    })
    expect(wrapper.find('[data-test="play-video"]').exists()).toBe(false)
  })
})

describe('the rows of "Lijst"', () => {
  it('has a play button on each video row, next to the row button, that does not open the step', async () => {
    const intro = videoStep({ isStart: true })
    const q = docs.question()
    intro.nextStepId = q.id
    const { wrapper, ed, history } = mountEditor(docs.doc(intro, q), { component: OverviewList })
    const before = state(ed, history)
    const plays = wrapper.findAll('[data-test="play-video"]')
    expect(plays).toHaveLength(1)
    expect(wrapper.get('.step').find('[data-test="play-video"]').exists()).toBe(false)
    await plays[0].trigger('click')
    expect(player.current.fileUrl).toBe(intro.video.fileUrl)
    expect(ed.selectedId).toBe(null)
    closeVideo()
    await nextTick()
    expect(state(ed, history)).toEqual(before)
  })

  it('has no play button for unreachable steps', () => {
    const { wrapper } = mountEditor(docs.doc(videoStep()), { component: OverviewList })
    expect(wrapper.find('[data-test="unreachable"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="play-video"]').exists()).toBe(false)
  })
})

describe('the chosen video in the panel and the window of a step', () => {
  it('has a play button on the thumbnail', async () => {
    const step = videoStep({ isStart: true })
    const { wrapper, ed, history } = mountEditor(docs.doc(step), { component: VideoPicker, props: (course) => ({ node: course.nodes[0] }) })
    await flushPromises()
    const before = state(ed, history)
    const play = wrapper.get('.current [data-test="play-video"]')
    expect(play.classes()).toContain('large')
    await play.trigger('click')
    expect(player.current.fileUrl).toBe(step.video.fileUrl)
    closeVideo()
    await nextTick()
    expect(state(ed, history)).toEqual(before)
  })
})

describe('keys while the player is open (FR-009, research R7)', () => {
  it('Escape with the player above a window closes only the player', async () => {
    const onClose = vi.fn()
    mounted.push(mount(Modal, { props: { title: 'Onderdeel' }, attrs: { onClose }, attachTo: document.body }))
    mounted.push(mount(VideoPlayer, { attachTo: document.body }))
    const step = videoStep()
    const { wrapper } = mountEditor(docs.doc(step), { component: VideoNode, props: (course) => ({ node: course.nodes[0] }) })
    await wrapper.get('[data-test="play-video"]').trigger('click')
    await flushPromises()
    // Escape inside the player is handled there; one on the window must not close the window either.
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(onClose).not.toHaveBeenCalled()
    document.querySelector('[data-test="player-toggle"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await nextTick()
    expect(player.current).toBeNull()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('Ctrl+Z on the window does nothing in the course editor while the player is open', async () => {
    const step = videoStep({ isStart: true })
    const doc = docs.doc(step)
    const { wrapper } = await mountCourseEditor(doc)
    mounted.push(wrapper)
    const setup = wrapper.vm.$.setupState
    setup.course.name = 'Nieuwe naam'
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 400))
    player.current = { name: 'Zwembad', videoMode: '360', fileUrl: step.video.fileUrl, origin: { icon: null, text: '' } }
    const ctrlZ = () => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }))
    ctrlZ()
    await flushPromises()
    expect(setup.course.name).toBe('Nieuwe naam')
    closeVideo()
    ctrlZ()
    await flushPromises()
    expect(setup.course.name).toBe('Redding')
  })
})

it('remembers fileUrl and owner of a video picked from the library (research R2)', async () => {
  const step = docs.video({ videoId: null, video: null, isStart: true })
  const { ed } = mountEditor(docs.doc(step))
  const libraryVideo = {
    id: 33, name: 'Pier', durationSeconds: 20, thumbnailUrl: '/api/organisation/videos/33/thumbnail',
    fileUrl: '/api/organisation/videos/33/file', owner: OWNER, videoMode: '360',
  }
  await ed.chooseVideo(ed.course.nodes[0], libraryVideo)
  expect(ed.stepVideos[33]).toMatchObject({ fileUrl: '/api/organisation/videos/33/file', owner: OWNER })
  expect(snapCourse(ed.course)).not.toContain('/file')
  expect(s(step.id)).toBe(ed.course.nodes[0].id)
})
