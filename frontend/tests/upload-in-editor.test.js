import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getUploadSettings, listVideos } from '../src/api/videos'
import VideoUploader from '../src/components/VideoUploader.vue'
import Inspector from '../src/editor/Inspector.vue'
import { ui } from '../src/lib/ui'
import { useUploads } from '../src/stores/uploads'
import { docs, mountEditor } from './editorHarness'
import { fakeFile, instances, resetInstances, storedUploads, successPayload } from './tusMock'

// Uploading from a video block with the code of the video library (specs/022 US2, contracts/ui.md § 5).

vi.mock('tus-js-client', async () => (await import('./tusMock')).tusModule())
vi.mock('../src/api/videos', async () => (await import('./tusMock')).videosModule())
vi.mock('../src/lib/videoPreview', () => ({ createPreview: vi.fn(async () => null) }))

const OWNER = { id: 1, name: 'Eigen org', isOwn: true }
const video = (id, name, videoMode = '360') => ({ id, name, description: null, durationSeconds: 30, thumbnailUrl: `/t/${id}`, videoMode, owner: OWNER })
const LIST = [video(1, 'Bad'), video(2, 'Duikplank')]

let wrapper
let ed
beforeEach(() => {
  resetInstances()
  ui.toasts.splice(0)
  vi.mocked(listVideos).mockReset().mockResolvedValue(LIST)
  vi.mocked(getUploadSettings).mockClear()
})
afterEach(() => {
  wrapper?.unmount()
  document.body.innerHTML = ''
})

async function open(...others) {
  const harness = mountEditor(docs.doc(docs.video({ isStart: true, videoId: null, video: null }), ...others), {
    component: Inspector,
    props: (course) => ({ node: course.nodes[0] }),
  })
  ;({ wrapper, ed } = harness)
  document.body.append(wrapper.element)
  await flushPromises()
}
const find = (name) => wrapper.find(`[data-test="${name}"]`)
const names = () => wrapper.findAll('[data-test="video-option"] .name').map((n) => n.text())
async function upload(name = 'nieuw.mp4') {
  await useUploads().addFiles([fakeFile(name, 100)])
  await flushPromises()
}
async function finish(id, name, videoMode) {
  instances.at(-1).options.onSuccess(successPayload(video(id, name, videoMode)))
  await flushPromises()
}

describe('the upload button', () => {
  it.each([
    ['with videos', () => {}],
    ['without videos', () => listVideos.mockResolvedValue([])],
    ['while loading', () => listVideos.mockReturnValue(new Promise(() => {}))],
    ['after an error', () => listVideos.mockRejectedValue(new Error('500'))],
  ])('is there %s, with a tooltip and a name', async (_, prepare) => {
    prepare()
    await open()
    expect(find('upload-video').attributes()).toMatchObject({ title: 'Video uploaden', 'aria-label': 'Video uploaden' })
    expect(find('upload-video').findComponent({ name: 'Icon' }).props('name')).toBe('upload')
  })

  it('opens the shared file picker; the editor has no picker, window or drop zone of its own', async () => {
    const choose = vi.fn()
    useUploads().registerUploader({ choose })
    await open()
    await find('upload-video').trigger('click')
    expect(choose).toHaveBeenCalledOnce()
    expect(find('file-input').exists()).toBe(false)
    expect(find('drop-zone').exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'UploadDialog' }).exists()).toBe(false)
  })

  it('explains a refused file next to the button, but not when the window shows it', async () => {
    await open()
    await useUploads().offerFiles([fakeFile('clip.mov')])
    await flushPromises()
    expect(find('upload-refusals').text()).toContain('clip.mov: Dit bestandstype kan niet worden gebruikt.')
    useUploads().windowOpen = true
    await flushPromises()
    expect(find('upload-refusals').exists()).toBe(false)
  })
})

describe('the shared window', () => {
  it('stays open when the form of a new block is built again at its first save', async () => {
    await open()
    const uploader = mount(VideoUploader, { attachTo: document.body })
    await useUploads().offerFiles([fakeFile('nieuw.mp4')])
    await flushPromises()
    wrapper.unmount()
    await open()
    expect(uploader.findComponent({ name: 'UploadDialog' }).exists()).toBe(true)
    uploader.unmount()
  })
})

describe('uploads in the video list', () => {
  it('stand above the videos, also with a search term that finds nothing', async () => {
    await open()
    await upload()
    expect(wrapper.get('.options').element.children[0].dataset.test).toBe('upload-row')
    // It cannot be chosen: its only button cancels.
    expect(find('upload-row').findAll('button').map((b) => b.text())).toEqual(['Annuleren'])
    await find('video-search').setValue('bestaat niet')
    expect(find('video-search-empty').exists()).toBe(true)
    expect(find('upload-row').exists()).toBe(true)
  })

  it('bring the new video in without losing list, search term or focus, and do not choose it', async () => {
    await open()
    await upload()
    const search = find('video-search')
    await search.setValue('d')
    search.element.focus()
    let answer
    listVideos.mockReturnValue(new Promise((resolve) => (answer = resolve)))
    await finish(3, 'Diep bad')
    expect(find('upload-row').attributes('data-state')).toBe('done')
    expect(names()).toEqual(['Bad', 'Duikplank'])
    answer([...LIST, video(3, 'Diep bad')])
    await flushPromises()
    expect(names()).toEqual(['Bad', 'Duikplank', 'Diep bad'])
    expect(find('upload-row').exists()).toBe(false)
    expect(find('video-search').element).toBe(search.element)
    expect(search.element.value).toBe('d')
    expect(document.activeElement).toBe(search.element)
    expect(ed.course.nodes[0].videoId).toBeNull()
    await wrapper.findAll('[data-test="video-option"]')[2].trigger('click')
    expect(ed.course.nodes[0].videoId).toBe(3)
  })

  it('leave out what succeeded before the block was opened, also while the videos load (specs/026 FR-025)', async () => {
    await upload('eerder.mp4')
    await finish(1, 'Bad')
    vi.mocked(listVideos).mockReturnValue(new Promise(() => {}))
    await open()
    expect(find('upload-row').exists()).toBe(false)
    await upload('nu.mp4')
    expect(wrapper.findAll('[data-test="upload-row"]')).toHaveLength(1)
    expect(find('upload-row').text()).toContain('nu')
  })

  it('cannot be chosen when the new video is of the other type', async () => {
    await open(docs.video({ video: { id: 17, name: 'Al gekozen', durationSeconds: 60, thumbnailUrl: '/t/17', available: true, keptByLiveVersion: false, videoMode: '360' } }))
    await upload()
    listVideos.mockResolvedValue([...LIST, video(3, 'Plat', 'flat')])
    await finish(3, 'Plat', 'flat')
    expect(names()).toEqual(['Bad', 'Duikplank'])
    expect(find('video-option-off').text()).toContain('Plat')
  })

  it('keep the old list when loading again fails, with "Opnieuw"', async () => {
    await open()
    await upload()
    listVideos.mockRejectedValue(new Error('500'))
    await finish(3, 'Diep bad')
    expect(names()).toEqual(['Bad', 'Duikplank'])
    expect(find('reload-failed').text()).toContain('De nieuwe video kon niet worden geladen.')
    listVideos.mockResolvedValue([...LIST, video(3, 'Diep bad')])
    await find('reload-failed').get('button').trigger('click')
    await flushPromises()
    expect(names()).toContain('Diep bad')
    expect(find('reload-failed').exists()).toBe(false)
  })

  it('replace the text of an empty list', async () => {
    listVideos.mockResolvedValue([])
    await open()
    expect(wrapper.text()).toContain("Nog geen video's. Upload er een met de knop hierboven.")
    await upload()
    expect(wrapper.text()).not.toContain("Nog geen video's")
  })
})

describe('an interrupted upload', () => {
  it('shows the notice of the library, and "Verwijderen" takes it away', async () => {
    storedUploads.push({ urlStorageKey: 'k', uploadUrl: '/api/organisation/video-uploads/1', size: 100, metadata: { name: 'Half' } })
    globalThis.fetch.mockResolvedValue(new Response(null, { status: 200, headers: { 'Upload-Offset': '40', 'Upload-Length': '100' } }))
    await open()
    await flushPromises()
    expect(find('resume-notice').text()).toContain('Half, 40% klaar')
    await find('resume-notice').get('button').trigger('click')
    expect(find('resume-notice').exists()).toBe(false)
  })
})
