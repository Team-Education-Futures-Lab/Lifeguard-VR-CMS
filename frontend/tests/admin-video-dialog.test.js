import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteAdminVideo, getAdminVideo, listActiveOrganisations, updateAdminVideo } from '../src/api/adminVideos'
import { ui } from '../src/lib/ui'
import { closeVideo, player } from '../src/lib/videoPlayer'
import AdminVideoDialog from '../src/components/AdminVideoDialog.vue'

// The administrator's video window (specs/014 US1, US2, contracts/ui.md § Venster).

vi.mock('../src/api/adminVideos', () => ({
  getAdminVideo: vi.fn(),
  updateAdminVideo: vi.fn(),
  deleteAdminVideo: vi.fn(),
  listActiveOrganisations: vi.fn(),
}))

const OWNER = { id: 3, name: 'Zwembad A', deleted: false }
const video = (extra = {}) => ({
  id: 7,
  name: 'Redden',
  description: null,
  videoMode: '360',
  durationSeconds: 90,
  fileSizeBytes: 1000,
  uploadedAt: '2026-11-01T10:00:00.000Z',
  deletedAt: null,
  thumbnailUrl: '/api/admin/videos/7/thumbnail',
  fileUrl: '/api/admin/videos/7/file',
  owner: OWNER,
  visibility: 'public',
  accessOrganisations: [],
  courseCount: 0,
  courses: [],
  ...extra,
})
const ORGANISATIONS = [OWNER, { id: 4, name: 'Zwembad B' }, { id: 5, name: 'Zwembad C' }]

function apiError(status, message, fields) {
  return Object.assign(new Error(message), { status, fields })
}

beforeEach(() => {
  vi.mocked(getAdminVideo).mockReset().mockResolvedValue(video())
  vi.mocked(updateAdminVideo).mockReset()
  vi.mocked(deleteAdminVideo).mockReset().mockResolvedValue(undefined)
  vi.mocked(listActiveOrganisations).mockReset().mockResolvedValue(ORGANISATIONS)
  ui.toasts.length = 0
  ui.confirm = null
})

async function mountDialog(props = {}) {
  const wrapper = mount(AdminVideoDialog, { props: { videoId: 7, ...props }, global: { stubs: { Teleport: true } } })
  await flushPromises()
  return wrapper
}

describe('editing', () => {
  it('shows whose video it is, saves, toasts and tells the list to reload', async () => {
    vi.mocked(updateAdminVideo).mockResolvedValue(video({ name: 'Nieuw' }))
    const wrapper = await mountDialog()
    await wrapper.get('[data-test="edit"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-test="edit-note"]').text()).toBe('Je wijzigt een video van Zwembad A. De wijziging komt in het logboek.')
    // The owner is never one of the organisations to choose (FR-009a).
    expect(wrapper.find('[data-test="organisation-3"]').exists()).toBe(false)
    await wrapper.get('[data-test="edit-name"]').setValue('Nieuw')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(updateAdminVideo).toHaveBeenCalledWith(7, { name: 'Nieuw', description: '', visibility: 'public', accessOrganisationIds: [] })
    expect(ui.toasts.map((t) => t.message)).toContain('Wijzigingen opgeslagen')
    expect(wrapper.emitted('changed')).toHaveLength(1)
    expect(wrapper.find('[data-test="view"]').exists()).toBe(true)
  })

  it('asks first when organisations lose access, and cancelling saves nothing', async () => {
    const wrapper = await mountDialog()
    await wrapper.get('[data-test="edit"]').trigger('click')
    await flushPromises()
    await wrapper.get('[data-test="visibility-private"]').setValue(true)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(ui.confirm.title).toBe('Beschikbaarheid beperken?')
    expect(ui.confirm.body).toContain('2 organisaties')
    ui.confirm.resolve(false)
    await flushPromises()
    expect(updateAdminVideo).not.toHaveBeenCalled()
  })

  it('shows the field errors of the server under the fields', async () => {
    vi.mocked(updateAdminVideo).mockRejectedValue(apiError(400, 'Controleer de invoer.', { name: 'Vul een naam in.' }))
    const wrapper = await mountDialog()
    await wrapper.get('[data-test="edit"]').trigger('click')
    await flushPromises()
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.text()).toContain('Vul een naam in.')
    expect(wrapper.find('form').exists()).toBe(true)
  })

  it('says the video is no longer available on a 404', async () => {
    vi.mocked(updateAdminVideo).mockRejectedValue(apiError(404, 'Niet gevonden.'))
    const wrapper = await mountDialog()
    await wrapper.get('[data-test="edit"]').trigger('click')
    await flushPromises()
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[data-test="load-error"]').text()).toBe('Deze video is niet meer beschikbaar.')
    expect(wrapper.emitted('changed')).toHaveLength(1)
  })
})

describe('deleting (FR-010)', () => {
  it('names the courses in the confirmation, deletes, toasts and closes', async () => {
    vi.mocked(getAdminVideo).mockResolvedValue(video({ courseCount: 2 }))
    const wrapper = await mountDialog()
    await wrapper.get('[data-test="delete"]').trigger('click')
    expect(ui.confirm.title).toBe('Video verwijderen?')
    expect(ui.confirm.body).toContain('wordt gebruikt in 2 cursussen')
    ui.confirm.resolve(true)
    await flushPromises()
    expect(deleteAdminVideo).toHaveBeenCalledWith(7)
    expect(ui.toasts.map((t) => t.message)).toContain('Video verwijderd')
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('cancelling deletes nothing', async () => {
    const wrapper = await mountDialog()
    await wrapper.get('[data-test="delete"]').trigger('click')
    ui.confirm.resolve(false)
    await flushPromises()
    expect(deleteAdminVideo).not.toHaveBeenCalled()
  })
})

describe('a deleted video that is still on the server (FR-022, FR-023)', () => {
  it('is read-only, explains why it is still there and lists the courses', async () => {
    vi.mocked(getAdminVideo).mockResolvedValue(
      video({
        deletedAt: '2026-11-20T10:00:00.000Z',
        courses: [{ id: 1, name: 'Cursus X', ownerName: 'Zwembad A', ownerDeleted: false, courseDeleted: true, usage: 'current' }],
      }),
    )
    const wrapper = await mountDialog()
    expect(wrapper.get('[data-test="deleted-explanation"]').text()).toContain('staat nog op de server')
    expect(wrapper.get('[data-test="course"]').text()).toContain('Cursus verwijderd')
    expect(wrapper.find('[data-test="edit"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="delete"]').exists()).toBe(false)
  })

  it('notes when the owner is deleted', async () => {
    vi.mocked(getAdminVideo).mockResolvedValue(video({ owner: { ...OWNER, deleted: true } }))
    const wrapper = await mountDialog()
    expect(wrapper.get('[data-test="deleted-owner-note"]').text()).toBe('Deze organisatie is verwijderd. Geen enkele organisatie ziet deze video.')
  })
})

describe('improvements after the manual test (2026-12-04)', () => {
  it('opens straight in the form with initialMode "edit"', async () => {
    const wrapper = await mountDialog({ initialMode: 'edit' })
    expect(wrapper.find('form').exists()).toBe(true)
    expect(wrapper.get('[data-test="edit-name"]').element.value).toBe('Redden')
  })

  it('stays read-only for a deleted video, also with initialMode "edit"', async () => {
    vi.mocked(getAdminVideo).mockResolvedValue(video({ deletedAt: '2026-11-20T10:00:00.000Z' }))
    const wrapper = await mountDialog({ initialMode: 'edit' })
    expect(wrapper.find('form').exists()).toBe(false)
    expect(wrapper.find('[data-test="view"]').exists()).toBe(true)
  })

  it('labels each course "Gepubliceerd" or "Concept"', async () => {
    const course = (id, name, published) => ({ id, name, ownerName: 'Zwembad A', ownerDeleted: false, courseDeleted: false, usage: 'current', published })
    vi.mocked(getAdminVideo).mockResolvedValue(video({ courseCount: 2, courses: [course(1, 'Live', true), course(2, 'Nieuw', false)] }))
    const wrapper = await mountDialog()
    const [live, draft] = wrapper.findAll('[data-test="course"]')
    expect(live.find('[data-test="course-published"]').text()).toBe('Gepubliceerd')
    expect(draft.find('[data-test="course-concept"]').text()).toBe('Concept')
  })
})

describe('play button (specs/019 US5)', () => {
  it('plays the video from the window with the admin address and the organisation without icon', async () => {
    closeVideo()
    const wrapper = await mountDialog()
    const play = wrapper.get('[data-test="play-video"]')
    expect(play.classes()).toContain('large')
    await play.trigger('click')
    expect(player.current).toEqual({ name: 'Redden', videoMode: '360', fileUrl: '/api/admin/videos/7/file', origin: { icon: null, text: 'Zwembad A' } })
    closeVideo()
  })
})
