import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteAdminVideo, getAdminVideo, listActiveOrganisations, listAdminVideos, updateAdminVideo } from '../src/api/adminVideos'
import { ui } from '../src/lib/ui'
import AdminVideosView from '../src/views/admin/AdminVideosView.vue'

// The administrator's video list (specs/014 contracts/ui.md § Lijst): the cards of the video library,
// on which every video can be changed (specs/026 FR-053).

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
  uploadedAt: '2026-11-01T10:00:00.000Z', deletedAt: null, thumbnailUrl: `/api/admin/videos/${id}/thumbnail`,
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
  vi.mocked(updateAdminVideo).mockReset().mockImplementation(async (id, changes) => ({ ...video(id, 'Redden'), courses: [], ...changes }))
  vi.mocked(listActiveOrganisations).mockReset().mockResolvedValue([OWNER, { id: 4, name: 'Zwembad B' }])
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

  it('change a name on the card, and send only that', async () => {
    const wrapper = await mountView()
    await card(wrapper, 'Duiken').get('[data-test="edit-name"]').trigger('click')
    const field = card(wrapper, 'Duiken').get('[data-test="name-input"]')
    await field.setValue('Snorkelen')
    await field.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(updateAdminVideo).toHaveBeenCalledExactlyOnceWith(2, { name: 'Snorkelen' })
    expect(card(wrapper, 'Snorkelen').get('[data-test="usage"]').text()).toBe('Niet in gebruik')
    expect(listAdminVideos).toHaveBeenCalledTimes(1)
  })

  it('change the availability with the same menu as in the video library', async () => {
    const wrapper = await mountView()
    await card(wrapper, 'Redden').get('[data-test="availability-button"]').trigger('click')
    await card(wrapper, 'Redden').get('[data-test="pick-private"]').trigger('click')
    await flushPromises()
    expect(updateAdminVideo).toHaveBeenCalledExactlyOnceWith(1, { visibility: 'private', accessOrganisationIds: [] })
    expect(card(wrapper, 'Redden').get('[data-test="availability-button"]').attributes('aria-label')).toContain('Privé')
  })

  it('offer every organisation but the owner with "Selectief", and speak of the owner', async () => {
    const wrapper = await mountView()
    await card(wrapper, 'Redden').get('[data-test="availability-button"]').trigger('click')
    await card(wrapper, 'Redden').get('[data-test="pick-selective"]').trigger('click')
    await flushPromises()
    const dialog = wrapper.get('[data-test="availability-dialog"]')
    expect(dialog.text()).toContain('Alleen de eigenaar en de organisaties die je kiest.')
    expect(dialog.find('[data-test="organisation-3"]').exists()).toBe(false)
    await dialog.get('[data-test="organisation-4"]').setValue(true)
    await wrapper.get('[data-test="availability-save"]').trigger('click')
    await flushPromises()
    expect(updateAdminVideo).toHaveBeenCalledExactlyOnceWith(1, { visibility: 'selective', accessOrganisationIds: [4] })
  })

  // The same rule as for the owner (specs/026 FR-007).
  it('ask what the server says when others use the video', async () => {
    const inUse = Object.assign(new Error('1 in gebruik'), { status: 409, code: 'video_in_use_warning', organisationCount: 1 })
    vi.mocked(updateAdminVideo).mockRejectedValueOnce(inUse)
    const wrapper = await mountView()
    await card(wrapper, 'Redden').get('[data-test="availability-button"]').trigger('click')
    await card(wrapper, 'Redden').get('[data-test="pick-private"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-test="restrict-question"]').text()).toBe('1 in gebruik')
    await wrapper.get('[data-test="restrict-confirm"]').trigger('click')
    await flushPromises()
    expect(updateAdminVideo).toHaveBeenLastCalledWith(1, { visibility: 'private', accessOrganisationIds: [], acknowledgedOrganisationCount: 1 })
  })

  it('take a video out that is gone', async () => {
    vi.mocked(updateAdminVideo).mockRejectedValue(Object.assign(new Error('x'), { status: 404 }))
    const wrapper = await mountView()
    await card(wrapper, 'Duiken').get('[data-test="edit-name"]').trigger('click')
    const field = card(wrapper, 'Duiken').get('[data-test="name-input"]')
    await field.setValue('Snorkelen')
    await field.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(wrapper.findAll('[data-test="video"]')).toHaveLength(1)
    expect(ui.toasts.map((t) => t.message)).toEqual(['Deze video is niet meer beschikbaar.'])
  })

  it('filter on the owner with its name', async () => {
    const wrapper = await mountView()
    await card(wrapper, 'Redden').get('[data-test="owner"]').trigger('click')
    expect(wrapper.get('[data-test="owner-filter"]').element.selectedOptions[0].text).toBe('Zwembad A')
  })

  it('open the window with "Bekijken"', async () => {
    const wrapper = await mountView()
    await card(wrapper, 'Redden').get('[data-test="view-video"]').trigger('click')
    await flushPromises()
    expect(getAdminVideo).toHaveBeenCalledWith(1)
    expect(wrapper.find('[data-test="view"]').exists()).toBe(true)
  })

  it('"Verwijderen" asks first, deletes and reloads the list', async () => {
    const wrapper = await mountView()
    await card(wrapper, 'Redden').get('[data-test="delete"]').trigger('click')
    expect(ui.confirm.body).toContain('wordt gebruikt in 2 cursussen')
    ui.confirm.resolve(true)
    await flushPromises()
    expect(deleteAdminVideo).toHaveBeenCalledWith(1)
    expect(ui.toasts.map((t) => t.message)).toContain('Video verwijderd')
    expect(listAdminVideos).toHaveBeenCalledTimes(2)
  })

  it('cancelling deletes nothing', async () => {
    const wrapper = await mountView()
    await card(wrapper, 'Duiken').get('[data-test="delete"]').trigger('click')
    ui.confirm.resolve(false)
    await flushPromises()
    expect(deleteAdminVideo).not.toHaveBeenCalled()
  })

  it('a deleted video still on the server can only be viewed, without a published count', async () => {
    const wrapper = await mountView()
    await wrapper.get('[data-test="deleted-held"]').setValue(true)
    const old = card(wrapper, 'Oud')
    for (const name of ['edit-name', 'edit-description', 'availability-button', 'delete']) expect(old.find(`[data-test="${name}"]`).exists()).toBe(false)
    expect(old.find('[data-test="view-video"]').exists()).toBe(true)
    expect(old.text()).toContain('Verwijderd op')
    expect(old.get('[data-test="usage"]').text()).toBe('In 1 cursus')
  })
})
