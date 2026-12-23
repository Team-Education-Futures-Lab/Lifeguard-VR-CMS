import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import UploadIndicator from '../src/components/UploadIndicator.vue'
import { useUploads } from '../src/stores/uploads'
import { fakeFile, instances, resetInstances, successPayload, tusError } from './tusMock'

vi.mock('tus-js-client', async () => (await import('./tusMock')).tusModule())
vi.mock('../src/api/videos', async () => (await import('./tusMock')).videosModule())

let pinia
let mounted
beforeEach(() => {
  resetInstances()
  pinia = createPinia()
  setActivePinia(pinia)
})
afterEach(() => {
  mounted?.unmount()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function mountAt(path) {
  const Blank = { template: '<div />' }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/videos', component: Blank }, { path: '/settings/style', component: Blank }],
  })
  await router.push(path)
  return (mounted = mount(UploadIndicator, { global: { plugins: [pinia, router] }, attachTo: document.body }))
}

async function startUpload(name = 'a.mp4') {
  const store = useUploads()
  await store.addFiles([fakeFile(name, 100)])
  await flushPromises()
  return store
}

const panel = (wrapper) => wrapper.find('[data-test="panel"]')
const circle = (wrapper) => wrapper.find('[data-test="circle"]')
const rejection = () => tusError(422, { error: { code: 'video_not_360', message: 'Dit is geen 360°-video.' } })

describe('visibility (FR-006a)', () => {
  it('is always visible on the video page, also without uploads', async () => {
    const wrapper = await mountAt('/videos')
    expect(circle(wrapper).exists()).toBe(true)
    expect(panel(wrapper).exists()).toBe(false)
  })

  it('is on other pages while an upload did not succeed, or the window is open (specs/026 FR-024)', async () => {
    const wrapper = await mountAt('/settings/style')
    expect(circle(wrapper).exists()).toBe(false)
    const store = await startUpload()
    await wrapper.get('[data-test="close-panel"]').trigger('click')
    expect(circle(wrapper).exists()).toBe(true)
    instances[0].options.onError(rejection())
    await flushPromises()
    await wrapper.get('[data-test="close-panel"]').trigger('click')
    expect(circle(wrapper).exists()).toBe(true)
    store.dismiss(store.items[0].id)
    await flushPromises()
    expect(circle(wrapper).exists()).toBe(false)
  })
})

describe('the window opens and closes', () => {
  const tick = async (ms) => {
    vi.advanceTimersByTime(ms)
    await flushPromises()
  }
  const succeed = async (index = 0) => {
    instances[index].options.onSuccess(successPayload({ id: index + 1 }))
    await flushPromises()
  }

  it.each(['/videos', '/settings/style'])('opens when the user adds a video, on %s', async (path) => {
    const wrapper = await mountAt(path)
    await startUpload()
    expect(panel(wrapper).text()).toContain('Uploads')
    expect(panel(wrapper).findAll('[data-test="upload-row"]')).toHaveLength(1)
  })

  it('stays open while uploads run, and closes 5 seconds after all succeeded; they stay in the list', async () => {
    vi.useFakeTimers()
    const wrapper = await mountAt('/settings/style')
    const store = await startUpload()
    await tick(60_000)
    expect(panel(wrapper).exists()).toBe(true)
    await succeed()
    expect(panel(wrapper).text()).toContain('Toegevoegd aan de bibliotheek')
    await tick(4900)
    expect(panel(wrapper).exists()).toBe(true)
    await tick(100)
    expect(panel(wrapper).exists()).toBe(false)
    expect(store.items.map((i) => i.state)).toEqual(['done'])
    // On another page than /videos the button goes too.
    expect(circle(wrapper).exists()).toBe(false)
  })

  // The history (specs/026 data-model.md § Uploadvenster).
  it('shows what succeeded at a click, and a window the user opened stays open', async () => {
    vi.useFakeTimers()
    const wrapper = await mountAt('/videos')
    await startUpload()
    await succeed()
    await tick(5000)
    expect(circle(wrapper).attributes('aria-label')).toBe('Uploads tonen')
    await circle(wrapper).trigger('click')
    expect(panel(wrapper).text()).toContain('Toegevoegd aan de bibliotheek')
    expect(circle(wrapper).attributes('aria-label')).toBe('Uploads verbergen')
    await tick(60_000)
    expect(panel(wrapper).exists()).toBe(true)
  })

  it.each(['circle', 'close-panel'])('stops the clock when the user closes it in those 5 seconds with %s', async (button) => {
    vi.useFakeTimers()
    const wrapper = await mountAt('/videos')
    await startUpload()
    await succeed()
    await tick(2000)
    await wrapper.get(`[data-test="${button}"]`).trigger('click')
    expect(panel(wrapper).exists()).toBe(false)
    await circle(wrapper).trigger('click')
    await tick(60_000)
    expect(panel(wrapper).exists()).toBe(true)
  })

  it('closes when its last line is taken away', async () => {
    vi.useFakeTimers()
    const wrapper = await mountAt('/videos')
    const store = await startUpload()
    await succeed()
    await tick(5000)
    await circle(wrapper).trigger('click')
    store.dismiss(store.items[0].id)
    await flushPromises()
    expect(panel(wrapper).exists()).toBe(false)
  })

  it('counts again after a new upload in those 5 seconds', async () => {
    vi.useFakeTimers()
    const wrapper = await mountAt('/videos')
    await startUpload()
    await succeed()
    await tick(3000)
    await startUpload('b.mp4')
    await tick(10_000)
    expect(panel(wrapper).exists()).toBe(true)
    await succeed(1)
    await tick(4900)
    expect(panel(wrapper).exists()).toBe(true)
    await tick(100)
    expect(panel(wrapper).exists()).toBe(false)
  })

  it('stays open with a failed upload, with the reason', async () => {
    vi.useFakeTimers()
    const wrapper = await mountAt('/videos')
    await startUpload()
    await startUpload('b.mp4')
    instances[0].options.onError(rejection())
    await flushPromises()
    await succeed(1)
    await tick(60_000)
    expect(panel(wrapper).text()).toContain('Dit is geen 360°-video.')
  })

  it('closes with "Sluiten" without stopping the upload, and opens again with the round button', async () => {
    const wrapper = await mountAt('/settings/style')
    const store = await startUpload()
    expect(wrapper.get('[data-test="close-panel"]').attributes('title')).toBe('Uploads verbergen')
    await wrapper.get('[data-test="close-panel"]').trigger('click')
    expect(panel(wrapper).exists()).toBe(false)
    expect(store.items[0].state).toBe('uploading')
    expect(instances[0].aborted).toBeNull()
    expect(circle(wrapper).attributes('aria-label')).toBe('Uploads tonen (Uploaden: 1 bezig, 0 wachtend)')
    await circle(wrapper).trigger('click')
    expect(panel(wrapper).exists()).toBe(true)
  })

  it('gives the focus to the round button when it closes around the focus', async () => {
    const wrapper = await mountAt('/videos')
    await startUpload()
    wrapper.get('[data-test="close-panel"]').element.focus()
    await wrapper.get('[data-test="close-panel"]').trigger('click')
    expect(document.activeElement).toBe(circle(wrapper).element)
  })

  it('stays closed when a waiting upload starts, and opens when one fails', async () => {
    const wrapper = await mountAt('/settings/style')
    await startUpload()
    await startUpload('b.mp4')
    await wrapper.get('[data-test="close-panel"]').trigger('click')
    await succeed()
    expect(useUploads().items[1].state).toBe('uploading')
    expect(panel(wrapper).exists()).toBe(false)
    instances[1].options.onError(rejection())
    await flushPromises()
    expect(panel(wrapper).text()).toContain('Dit is geen 360°-video.')
  })

  it('does not count a cancelled upload as failed', async () => {
    const wrapper = await mountAt('/videos')
    const store = await startUpload()
    await store.cancel(store.items[0].id)
    await flushPromises()
    expect(panel(wrapper).exists()).toBe(false)
    expect(store.failedCount).toBe(0)
  })

  it('shows the progress in the ring, and tells screen readers the states but no percents', async () => {
    const wrapper = await mountAt('/videos')
    const status = () => wrapper.get('[data-test="upload-status"]').text()
    await startUpload()
    expect(status()).toBe('a: uploaden is bezig')
    instances[0].options.onProgress(40, 100)
    await flushPromises()
    expect(circle(wrapper).attributes('style')).toContain('--progress: 40%')
    expect(status()).toBe('a: uploaden is bezig')
    instances[0].options.onProgress(100, 100)
    await flushPromises()
    expect(status()).toBe('a: Video wordt gecontroleerd…')
  })
})

describe('clicking the round button without uploads', () => {
  it('opens the window with an explanation, never the file picker (specs/026 FR-020)', async () => {
    const wrapper = await mountAt('/videos')
    const choose = vi.fn()
    useUploads().registerUploader({ choose })
    expect(circle(wrapper).attributes()).toMatchObject({ 'aria-label': 'Uploads tonen', 'aria-expanded': 'false' })
    await circle(wrapper).trigger('click')
    expect(choose).not.toHaveBeenCalled()
    expect(wrapper.get('[data-test="uploads-empty"]').text()).toBe('Nog geen uploads. Wat je in dit tabblad uploadt, zie je hier terug.')
    expect(circle(wrapper).attributes()).toMatchObject({ 'aria-label': 'Uploads verbergen', 'aria-expanded': 'true' })
    await circle(wrapper).trigger('click')
    expect(panel(wrapper).exists()).toBe(false)
  })
})

describe('drop animation when an upload starts (FR-006d)', () => {
  it('drops a file icon into the button and removes it afterwards', async () => {
    vi.useFakeTimers()
    const wrapper = await mountAt('/videos')
    await startUpload()
    expect(wrapper.find('[data-test="drop"]').exists()).toBe(true)
    vi.advanceTimersByTime(1000)
    await flushPromises()
    expect(wrapper.find('[data-test="drop"]').exists()).toBe(false)
  })

  it('plays no animation with prefers-reduced-motion', async () => {
    vi.stubGlobal('matchMedia', (query) => ({ matches: query.includes('reduce'), media: query }))
    const wrapper = await mountAt('/videos')
    await startUpload()
    expect(wrapper.find('[data-test="drop"]').exists()).toBe(false)
  })
})
