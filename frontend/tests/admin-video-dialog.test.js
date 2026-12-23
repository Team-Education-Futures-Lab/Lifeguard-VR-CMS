import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteAdminVideo, getAdminVideo } from '../src/api/adminVideos'
import { ui } from '../src/lib/ui'
import AdminVideoDialog from '../src/components/AdminVideoDialog.vue'
import AvailabilityBadge from '../src/components/AvailabilityBadge.vue'

// The administrator's video window (specs/014 US1, US2, contracts/ui.md § Venster).

vi.mock('../src/api/adminVideos', () => ({
  getAdminVideo: vi.fn(),
  deleteAdminVideo: vi.fn(),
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
  owner: OWNER,
  visibility: 'public',
  accessOrganisations: [],
  courseCount: 0,
  courses: [],
  ...extra,
})
beforeEach(() => {
  vi.mocked(getAdminVideo).mockReset().mockResolvedValue(video())
  vi.mocked(deleteAdminVideo).mockReset().mockResolvedValue(undefined)
  ui.toasts.length = 0
  ui.confirm = null
})

async function mountDialog(props = {}) {
  const wrapper = mount(AdminVideoDialog, { props: { videoId: 7, ...props }, global: { stubs: { Teleport: true } } })
  await flushPromises()
  return wrapper
}

describe('viewing', () => {
  // specs/026 FR-038
  it.each([
    ['private', [], 'Privé (Zwembad A)'],
    ['selective', [{ id: 4, name: 'Zwembad B' }, { id: 5, name: 'Zwembad C' }], 'Selectief Zwembad B, Zwembad C'],
    ['selective', [], 'Selectief geen organisaties meer gekozen. Alleen de eigenaar ziet deze video.'],
    ['public', [], 'Publiek'],
  ])('shows the badge of the availability with what belongs to it: %s', async (visibility, accessOrganisations, text) => {
    vi.mocked(getAdminVideo).mockResolvedValue(video({ visibility, accessOrganisations }))
    const cell = (await mountDialog()).get('[data-test="availability-text"]')
    expect(cell.getComponent(AvailabilityBadge).props()).toMatchObject({ visibility, iconOnly: false })
    expect(cell.text()).toBe(text)
  })

  // Changing happens on the card (specs/026 FR-053).
  it('has no form', async () => {
    const wrapper = await mountDialog()
    expect(wrapper.find('form').exists()).toBe(false)
    expect(wrapper.findAll('.modal-foot button').map((b) => b.text())).toEqual(['Verwijderen', 'Sluiten'])
  })

  it('says the video is no longer available on a 404', async () => {
    vi.mocked(getAdminVideo).mockRejectedValue(Object.assign(new Error('Niet gevonden.'), { status: 404 }))
    const wrapper = await mountDialog()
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
    expect(wrapper.find('[data-test="delete"]').exists()).toBe(false)
  })

  it('notes when the owner is deleted', async () => {
    vi.mocked(getAdminVideo).mockResolvedValue(video({ owner: { ...OWNER, deleted: true } }))
    const wrapper = await mountDialog()
    expect(wrapper.get('[data-test="deleted-owner-note"]').text()).toBe('Deze organisatie is verwijderd. Geen enkele organisatie ziet deze video.')
  })
})

describe('improvements after the manual test (2026-12-04)', () => {
  it('labels each course "Gepubliceerd" or "Concept"', async () => {
    const course = (id, name, published) => ({ id, name, ownerName: 'Zwembad A', ownerDeleted: false, courseDeleted: false, usage: 'current', published })
    vi.mocked(getAdminVideo).mockResolvedValue(video({ courseCount: 2, courses: [course(1, 'Live', true), course(2, 'Nieuw', false)] }))
    const wrapper = await mountDialog()
    const [live, draft] = wrapper.findAll('[data-test="course"]')
    expect(live.find('[data-test="course-published"]').text()).toBe('Gepubliceerd')
    expect(draft.find('[data-test="course-concept"]').text()).toBe('Concept')
  })
})
