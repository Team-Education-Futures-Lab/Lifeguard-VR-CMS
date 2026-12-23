import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getUploadSettings } from '../src/api/videos'
import UploadDialog from '../src/components/UploadDialog.vue'
import UploadRefusals from '../src/components/UploadRefusals.vue'
import VideoUploader from '../src/components/VideoUploader.vue'
import { ui } from '../src/lib/ui'
import { videoMessage } from '../src/lib/videoMessages'
import { useUploads } from '../src/stores/uploads'
import { fakeFile, instances, resetInstances, videosModule } from './tusMock'

// The one file picker and window for the whole CMS (specs/023 research R1, R4).

vi.mock('tus-js-client', async () => (await import('./tusMock')).tusModule())
vi.mock('../src/api/videos', async () => (await import('./tusMock')).videosModule())
vi.mock('../src/lib/videoPreview', () => ({ createPreview: vi.fn(async () => null) }))

let wrapper
let uploads
beforeEach(() => {
  resetInstances()
  ui.toasts.length = 0
  vi.mocked(getUploadSettings).mockReset().mockImplementation(videosModule().getUploadSettings)
  uploads = useUploads()
  wrapper = mount(VideoUploader, { attachTo: document.body })
})
afterEach(() => wrapper.unmount())
const dialog = () => wrapper.findComponent(UploadDialog)
const input = () => wrapper.get('[data-test="file-input"]')
async function choose(...files) {
  Object.defineProperty(input().element, 'files', { value: files, configurable: true })
  await input().trigger('change')
  await flushPromises()
}

describe('VideoUploader', () => {
  it('opens the file picker straight from chooseFiles, until it is gone', () => {
    const click = vi.spyOn(input().element, 'click').mockImplementation(() => {})
    uploads.chooseFiles()
    expect(click).toHaveBeenCalledOnce()
    expect(input().attributes()).toMatchObject({ accept: '.mp4,video/mp4', multiple: '' })
    wrapper.unmount()
    uploads.chooseFiles()
    expect(click).toHaveBeenCalledOnce()
  })

  it('opens the same window for chosen and dropped files, without uploading', async () => {
    await choose(fakeFile('a.mp4'), fakeFile('b.MP4'))
    expect(dialog().props('files').map((f) => f.name)).toEqual(['a.mp4', 'b.MP4'])
    dialog().vm.$emit('close')
    await flushPromises()
    expect(dialog().exists()).toBe(false)
    await uploads.offerFiles([fakeFile('c.mp4')])
    await flushPromises()
    expect(dialog().props('files').map((f) => f.name)).toEqual(['c.mp4'])
    expect(uploads.items).toEqual([])
  })

  it('starts each video of the window by itself', async () => {
    await choose(fakeFile('a.mp4'), fakeFile('b.mp4'))
    dialog().vm.$emit('upload', { file: fakeFile('a.mp4'), name: 'Bad', visibility: 'private' })
    await flushPromises()
    expect(uploads.items.map((i) => i.name)).toEqual(['Bad'])
    expect(instances).toHaveLength(1)
    expect(dialog().exists()).toBe(true)
  })

  it('opens the window with the usable files and explains the others in it', async () => {
    await uploads.offerFiles([fakeFile('a.mp4'), fakeFile('verslag.docx')], { folders: ['Vakantie'] })
    await flushPromises()
    expect(dialog().props('files')).toHaveLength(1)
    const lines = [...document.querySelectorAll('[data-test="upload-refusals"] li')].map((li) => li.textContent)
    expect(lines).toEqual([
      "Vakantie: Dit is een map. Kies de video's in de map zelf.",
      `verslag.docx: ${videoMessage('video_unsupported_format')}`,
    ])
    expect(document.querySelector('[data-test="upload-refusals"]').getAttribute('role')).toBe('alert')
    dialog().vm.$emit('close')
    await flushPromises()
    expect(uploads.refusals).toEqual([])
  })

  it('opens no window for only refused files; the next choice or "Sluiten" clears them', async () => {
    const refusals = mount(UploadRefusals)
    await choose(fakeFile('clip.mov'))
    expect(dialog().exists()).toBe(false)
    expect(getUploadSettings).not.toHaveBeenCalled()
    expect(refusals.text()).toContain('clip.mov: Dit bestandstype kan niet worden gebruikt.')
    await choose(fakeFile('foto.png'))
    expect(uploads.refusals.map((r) => r.fileName)).toEqual(['foto.png'])
    await refusals.get('[data-test="clear-refusals"]').trigger('click')
    expect(refusals.find('[data-test="upload-refusals"]').exists()).toBe(false)
  })

  it('does nothing when no file was chosen', async () => {
    await choose()
    expect(dialog().exists()).toBe(false)
  })

  it('says so when the upload settings cannot be loaded', async () => {
    vi.mocked(getUploadSettings).mockRejectedValue(new Error('500'))
    await choose(fakeFile('a.mp4'))
    expect(ui.toasts.map((t) => t.message)).toEqual(['Uploaden lukt nu niet. Probeer het later opnieuw.'])
    expect(dialog().exists()).toBe(false)
  })
})
