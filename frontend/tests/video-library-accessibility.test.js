import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { getVideo, listVideos } from '../src/api/videos'
import AvailabilityDialog from '../src/components/AvailabilityDialog.vue'
import UploadDialog from '../src/components/UploadDialog.vue'
import UploadIndicator from '../src/components/UploadIndicator.vue'
import { checkVideo } from '../src/lib/videoCheck'
import { useUploads } from '../src/stores/uploads'
import VideosView from '../src/views/VideosView.vue'
import { fakeFile, instances, resetInstances, SETTINGS, tusError } from './tusMock'

// The whole video library for the keyboard and a screen reader (specs/023 FR-045, FR-046, FR-049).

vi.mock('tus-js-client', async () => (await import('./tusMock')).tusModule())
vi.mock('../src/api/videos', async () => (await import('./tusMock')).videosModule())
vi.mock('../src/lib/videoCheck', () => ({ checkVideo: vi.fn() }))
vi.mock('../src/lib/videoPreview', () => ({ createPreview: vi.fn().mockResolvedValue(null) }))

const base = { description: 'Tekst', durationSeconds: 5, fileSizeBytes: 100, thumbnailUrl: '/t', uploadedAt: '2026-10-01T00:00:00Z', videoMode: '360' }
const own = { id: 3, name: 'Zwembad A', isOwn: true }
const VIDEOS = [
  { ...base, id: 1, name: 'Een', owner: own, visibility: 'private' },
  { ...base, id: 2, name: 'Twee', owner: own, visibility: 'selective' },
  { ...base, id: 3, name: 'Drie', owner: own, visibility: 'public' },
  { ...base, id: 4, name: 'Vier', owner: { id: 4, name: 'Zwembad B', isOwn: false } },
]

let pinia
let mounted
beforeEach(() => {
  resetInstances()
  pinia = createPinia()
  setActivePinia(pinia)
  vi.mocked(listVideos).mockReset().mockResolvedValue(VIDEOS)
  vi.mocked(getVideo).mockReset().mockResolvedValue(VIDEOS[0])
  vi.mocked(checkVideo).mockReset().mockResolvedValue({ status: 'ok', videoMode: '360' })
  mounted = []
})
afterEach(() => mounted.forEach((wrapper) => wrapper.unmount()))
function show(component, options = {}) {
  const wrapper = mount(component, { attachTo: document.body, ...options, global: { plugins: [pinia], stubs: { Teleport: true }, ...options.global } })
  mounted.push(wrapper)
  return wrapper
}

/** The page, the window "Video toevoegen" with a bad file, the availability window and the progress. */
const SCREENS = {
  async library() {
    const wrapper = show(VideosView)
    await flushPromises()
    return wrapper
  },
  async 'an opened availability menu'() {
    const wrapper = await SCREENS.library()
    await wrapper.get('[data-test="availability-button"]').trigger('click')
    return wrapper
  },
  async 'a text that is being changed'() {
    const wrapper = await SCREENS.library()
    await wrapper.get('[data-test="edit-name"]').trigger('click')
    return wrapper
  },
  async 'the window'() {
    vi.mocked(checkVideo).mockResolvedValue({ status: 'invalid', message: 'Kan niet.' })
    const wrapper = show(UploadDialog, { props: { files: [fakeFile('a.mp4', 1), fakeFile('b.mp4', 1)], settings: SETTINGS } })
    await flushPromises()
    return wrapper
  },
  async 'the availability window'() {
    return show(AvailabilityDialog, {
      props: { subject: 'video', availability: { visibility: 'private', accessOrganisations: [] }, organisations: [{ id: 4, name: 'B' }], to: 'selective', save: vi.fn() },
    })
  },
  async 'the progress'() {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/videos', component: { template: '<p />' } }] })
    await router.push('/videos')
    const wrapper = show(UploadIndicator, { global: { plugins: [pinia, router] } })
    await useUploads().addFiles([fakeFile('a.mp4', 1), fakeFile('b.mp4', 1)])
    await flushPromises()
    instances[0].options.onError(tusError(422, { error: { code: 'video_unreadable', message: 'Kapot.' } }))
    await flushPromises()
    return wrapper
  },
}

describe.each(Object.entries(SCREENS))('%s', (_name, open) => {
  it('gives every control a name, and one with only an icon a tooltip', async () => {
    const wrapper = await open()
    const controls = wrapper.findAll('button, input, textarea, select, [role="menuitemradio"]')
    expect(controls.length).toBeGreaterThan(0)
    for (const { element } of controls) {
      const text = element.tagName === 'BUTTON' ? element.textContent.trim() : ''
      const label = element.id && wrapper.element.ownerDocument.querySelector(`label[for="${element.id}"]`)
      const name = element.getAttribute('aria-label') || text || (label || element.closest('label'))?.textContent.trim()
      expect(name, element.outerHTML).toBeTruthy()
      if (element.tagName === 'BUTTON' && !text) expect(element.title, element.outerHTML).toBeTruthy()
    }
  })

  it('has every control in the tab order, or in a menu with arrow keys', async () => {
    const wrapper = await open()
    for (const { element } of wrapper.findAll('button, input, textarea, select')) {
      if (element.type === 'file' || element.closest('[role="menu"]')) continue
      expect(element.tabIndex, element.outerHTML).toBeGreaterThanOrEqual(0)
    }
    // Nothing that only works with a mouse.
    for (const { element } of wrapper.findAll('div, span, li, img')) expect(element.getAttribute('role'), element.outerHTML).not.toBe('button')
  })
})

describe('without colour', () => {
  it('shows the availability with another icon and another word', async () => {
    const wrapper = await SCREENS.library()
    const buttons = wrapper.findAll('[data-test="availability-button"]')
    expect(buttons.map((b) => b.attributes('title')).sort()).toEqual(['Beschikbaarheid: Privé', 'Beschikbaarheid: Publiek', 'Beschikbaarheid: Selectief'])
    expect(new Set(buttons.map((b) => b.get('.availability-icon').attributes('style'))).size).toBe(3)
  })

  it('says a problem and the progress in words', async () => {
    const dialog = await SCREENS['the window']()
    expect(dialog.get('[data-test="problem"]').text()).toBe('Kan niet.')
    const progress = await SCREENS['the progress']()
    const rows = progress.findAll('[data-test="upload-row"]')
    expect(rows[0].text()).toContain('Kapot.')
    expect(rows[0].find('svg').exists()).toBe(true)
    expect(rows[1].get('[role="progressbar"]').attributes('aria-valuenow')).toBeDefined()
  })
})
