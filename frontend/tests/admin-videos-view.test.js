import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteAdminVideo, getAdminVideo, listActiveOrganisations, listAdminVideos } from '../src/api/adminVideos'
import { ui } from '../src/lib/ui'
import { closeVideo, player } from '../src/lib/videoPlayer'
import AdminVideosView from '../src/views/admin/AdminVideosView.vue'

// The administrator's video list (specs/014 contracts/ui.md § Lijst), with the buttons on the
// cards and the published count from the manual test of 2026-12-04.

vi.mock('../src/api/adminVideos', () => ({
  listAdminVideos: vi.fn(),
  getAdminVideo: vi.fn(),
  updateAdminVideo: vi.fn(),
  deleteAdminVideo: vi.fn(),
  listActiveOrganisations: vi.fn(),
}))

const OWNER = { id: 3, name: 'Zwembad A', deleted: false }
const video = (id, name, extra = {}) => ({
  id, name, description: null, videoMode: '360', durationSeconds: 90, fileSizeBytes: 1000,
  uploadedAt: '2026-11-01T10:00:00.000Z', deletedAt: null, thumbnailUrl: `/api/admin/videos/${id}/thumbnail`, fileUrl: `/api/admin/videos/${id}/file`,
  owner: OWNER, visibility: 'public', accessOrganisations: [], courseCount: 0, publishedCourseCount: 0, ...extra,
})

beforeEach(() => {
  vi.mocked(listAdminVideos).mockReset().mockResolvedValue({
    videos: [video(1, 'Redden', { courseCount: 2, publishedCourseCount: 1 }), video(2, 'Duiken')],
    deletedHeldVideos: [video(3, 'Oud', { deletedAt: '2026-11-20T10:00:00.000Z', courseCount: 1 })],
    storage: null,
  })
  vi.mocked(getAdminVideo).mockReset().mockImplementation(async (id) => ({ ...video(id, 'Redden'), courses: [] }))
  vi.mocked(deleteAdminVideo).mockReset().mockResolvedValue(undefined)
  vi.mocked(listActiveOrganisations).mockReset().mockResolvedValue([])
  ui.toasts.length = 0
  ui.confirm = null
})

async function mountView() {
  const wrapper = mount(AdminVideosView, { global: { stubs: { Teleport: true } } })
  await flushPromises()
  return wrapper
}
const card = (wrapper, name) => wrapper.findAll('[data-test="video"]').find((li) => li.text().includes(name))

describe('the cards', () => {
  it('say how many of the courses are published', async () => {
    const wrapper = await mountView()
    expect(card(wrapper, 'Redden').get('[data-test="usage"]').text()).toBe('In 2 cursussen (1 gepubliceerd)')
    expect(card(wrapper, 'Duiken').get('[data-test="usage"]').text()).toBe('Niet in gebruik')
  })

  it('"Wijzigen" opens the window in the form', async () => {
    const wrapper = await mountView()
    await card(wrapper, 'Redden').get('[data-test="row-edit"]').trigger('click')
    await flushPromises()
    expect(getAdminVideo).toHaveBeenCalledWith(1)
    expect(wrapper.find('[data-test="edit-name"]').exists()).toBe(true)
  })

  it('"Verwijderen" asks first, deletes and reloads the list', async () => {
    const wrapper = await mountView()
    await card(wrapper, 'Redden').get('[data-test="row-delete"]').trigger('click')
    expect(ui.confirm.body).toContain('wordt gebruikt in 2 cursussen')
    ui.confirm.resolve(true)
    await flushPromises()
    expect(deleteAdminVideo).toHaveBeenCalledWith(1)
    expect(ui.toasts.map((t) => t.message)).toContain('Video verwijderd')
    expect(listAdminVideos).toHaveBeenCalledTimes(2)
  })

  it('cancelling deletes nothing', async () => {
    const wrapper = await mountView()
    await card(wrapper, 'Duiken').get('[data-test="row-delete"]').trigger('click')
    ui.confirm.resolve(false)
    await flushPromises()
    expect(deleteAdminVideo).not.toHaveBeenCalled()
  })

  it('a deleted video still on the server has no buttons and no published count', async () => {
    const wrapper = await mountView()
    await wrapper.get('[data-test="deleted-held"]').setValue(true)
    const old = card(wrapper, 'Oud')
    expect(old.find('[data-test="row-edit"]').exists()).toBe(false)
    expect(old.find('[data-test="row-delete"]').exists()).toBe(false)
    expect(old.get('[data-test="usage"]').text()).toBe('In 1 cursus')
  })
})

describe('play button (specs/019 US5)', () => {
  it('is on every row, also a deleted one, next to the open button, and plays with the admin address and no icon', async () => {
    closeVideo()
    const wrapper = await mountView()
    const expectPlayButtons = (count) => {
      const rows = wrapper.findAll('[data-test="video"]')
      expect(rows).toHaveLength(count)
      for (const row of rows) {
        expect(row.find('[data-test="play-video"]').exists()).toBe(true)
        expect(row.get('button.open').find('[data-test="play-video"]').exists()).toBe(false)
      }
    }
    expectPlayButtons(2)
    await wrapper.get('[data-test="deleted-held"]').setValue(true)
    expectPlayButtons(1)
    await card(wrapper, 'Oud').get('[data-test="play-video"]').trigger('click')
    expect(player.current).toEqual({ name: 'Oud', videoMode: '360', fileUrl: '/api/admin/videos/3/file', origin: { icon: null, text: 'Zwembad A' } })
    expect(getAdminVideo).not.toHaveBeenCalled()
    closeVideo()
  })

  it('still opens the window with the rest of the row', async () => {
    closeVideo()
    const wrapper = await mountView()
    await card(wrapper, 'Redden').get('button.open').trigger('click')
    await flushPromises()
    expect(getAdminVideo).toHaveBeenCalledWith(1)
    expect(player.current).toBeNull()
  })
})
