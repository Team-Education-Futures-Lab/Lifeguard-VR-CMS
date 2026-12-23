import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../src/api/client'
import { getVideo, listOtherOrganisations } from '../src/api/videos'
import AvailabilityDialog from '../src/components/AvailabilityDialog.vue'
import VideoCard from '../src/components/VideoCard.vue'
import { ui } from '../src/lib/ui'

// The card of a video (specs/023 contracts/ui.md § 6).

vi.mock('../src/api/videos', async () => (await import('./tusMock')).videosModule())

const ORGS = [
  { id: 4, name: 'Brandweer Academie Noord' },
  { id: 9, name: 'Zwembad B' },
]
const OWN = {
  id: 2, name: 'Bad', description: 'Overzicht', durationSeconds: 95, fileSizeBytes: 3221225472, uploadedAt: '2026-10-22T09:14:03Z',
  thumbnailUrl: '/t/2', videoMode: '360', owner: { id: 3, name: 'Zwembad A', isOwn: true }, visibility: 'private',
}
const { visibility: _, ...rest } = OWN
const OTHERS = { ...rest, owner: { id: 4, name: 'Brandweer Academie Noord', isOwn: false } }

let wrapper
let save
beforeEach(() => {
  save = vi.fn().mockImplementation(async (changes) => ({ ...OWN, ...changes }))
  vi.mocked(getVideo).mockReset().mockResolvedValue(OWN)
  vi.mocked(listOtherOrganisations).mockReset().mockResolvedValue(ORGS)
  ui.toasts.length = 0
})
afterEach(() => wrapper?.unmount())
function mountCard(video = OWN, props = {}) {
  wrapper = mount(VideoCard, { props: { video, organisations: ORGS, save, ...props }, attachTo: document.body })
}
const find = (name) => wrapper.find(`[data-test="${name}"]`)
const messages = () => ui.toasts.map((t) => t.message)
async function pick(value) {
  await find('availability-button').trigger('click')
  await find(`pick-${value}`).trigger('click')
  await flushPromises()
}

describe('what is on the card', () => {
  it('has the details, but no upload date and no window behind the image', () => {
    mountCard()
    for (const text of ['Bad', 'Overzicht', 'Eigen', '360°', '00:01:35', '3,0 GB']) expect(wrapper.text()).toContain(text)
    expect(wrapper.text()).not.toMatch(/geüpload|2026/i)
    const image = wrapper.get('img')
    expect(image.element.closest('button, a')).toBeNull()
    expect(image.attributes('draggable')).toBe('false')
  })

  it('can be changed and removed when it is an own video', async () => {
    mountCard()
    expect(find('edit-name').attributes('title')).toBe('Naam van Bad aanpassen')
    expect(find('edit-description').attributes('title')).toBe('Beschrijving van Bad aanpassen')
    expect(find('availability-button').text()).toBe('Privé')
    expect(find('availability-button').attributes('aria-label')).toBe('Beschikbaarheid van Bad: Privé, wijzigen')
    // Only the icon where the page asks for it, as for the administrator.
    wrapper.unmount()
    mountCard(OWN, { iconOnlyAvailability: true })
    expect(find('availability-button').text()).toBe('')
    expect(find('availability-button').attributes('title')).toBe('Beschikbaarheid: Privé')
    expect(find('delete').classes()).toContain('btn-danger')
    await find('delete').trigger('click')
    expect(wrapper.emitted('delete')).toHaveLength(1)
  })

  it('is only shown when it belongs to another organisation', async () => {
    mountCard(OTHERS)
    for (const name of ['edit-name', 'edit-description', 'availability-button', 'delete']) expect(find(name).exists()).toBe(false)
    await find('owner').trigger('click')
    expect(wrapper.emitted('filter-owner')).toEqual([[OTHERS.owner]])
  })

  it('has the same rows without a description and for another organisation', () => {
    mountCard({ ...OTHERS, description: null })
    expect(wrapper.findAll('.inline-text')).toHaveLength(2)
    expect(wrapper.find('.actions').exists()).toBe(true)
  })
})

describe('changing a text', () => {
  it.each([
    ['name', { name: 'Nieuw' }],
    ['description', { description: 'Nieuw' }],
  ])('sends only the %s', async (field, changes) => {
    mountCard()
    await find(`edit-${field}`).trigger('click')
    expect(wrapper.emitted('editing')).toEqual([[true]])
    await find(`${field}-input`).setValue('Nieuw')
    await find(`${field}-input`).trigger('focusout')
    await flushPromises()
    expect(save.mock.calls).toEqual([[changes]])
    expect(wrapper.emitted('editing')).toEqual([[true], [false]])
  })
})

describe('changing the availability', () => {
  it('saves Publiek at once, after asking the server how it is now', async () => {
    mountCard()
    await pick('public')
    expect(getVideo).toHaveBeenCalledWith(2)
    expect(save.mock.calls).toEqual([[{ visibility: 'public', accessOrganisationIds: [] }]])
    expect(messages()).toEqual(['Beschikbaarheid opgeslagen'])
  })

  it('asks only when the server says that others use the video', async () => {
    vi.mocked(getVideo).mockResolvedValue({ ...OWN, visibility: 'public' })
    save.mockRejectedValueOnce(Object.assign(new ApiError(409, 'video_in_use_warning', 'In gebruik.'), { organisationCount: 1 }))
    mountCard({ ...OWN, visibility: 'selective' })
    await pick('private')
    expect(wrapper.emitted('changed')).toEqual([[{ visibility: 'public' }]])
    expect(document.querySelector('[data-test="restrict-question"]').textContent).toBe('In gebruik.')
    document.querySelector('[data-test="restrict-confirm"]').click()
    await flushPromises()
    expect(save).toHaveBeenLastCalledWith({ visibility: 'private', accessOrganisationIds: [], acknowledgedOrganisationCount: 1 })
    expect(messages()).toEqual(['Beschikbaarheid opgeslagen'])
  })

  it('opens the organisations of a video that is Selectief already', async () => {
    vi.mocked(getVideo).mockResolvedValue({ ...OWN, visibility: 'selective', accessOrganisations: [ORGS[1]] })
    mountCard({ ...OWN, visibility: 'selective' })
    await pick('selective')
    expect(document.querySelector('[data-test="organisation-9"]').checked).toBe(true)
    expect(document.querySelector('[data-test="organisation-4"]').checked).toBe(false)
  })

  it('does nothing for the same choice', async () => {
    mountCard()
    await pick('private')
    expect(getVideo).not.toHaveBeenCalled()
    expect(save).not.toHaveBeenCalled()
  })

  it.each([
    ['the video', () => vi.mocked(getVideo).mockRejectedValue(new ApiError(500, 'internal', 'x'))],
    ['the organisations', () => vi.mocked(listOtherOrganisations).mockRejectedValue(new ApiError(500, 'internal', 'x'))],
  ])('saves nothing when %s cannot be loaded', async (_name, breakIt) => {
    breakIt()
    mountCard({ ...OWN, visibility: 'public' })
    await pick('private')
    expect(messages()).toEqual(['Aanpassen lukt nu niet. Probeer het later opnieuw.'])
    expect(save).not.toHaveBeenCalled()
    expect(wrapper.findComponent(AvailabilityDialog).exists()).toBe(false)
  })

  it('tells when the video is gone', async () => {
    vi.mocked(getVideo).mockRejectedValue(new ApiError(404, 'not_found', 'x'))
    mountCard()
    await pick('public')
    expect(wrapper.emitted('gone')).toHaveLength(1)
    expect(messages()).toEqual([])
  })

  it('switches Selectief off without other organisations', async () => {
    mountCard(OWN, { organisations: [] })
    await find('availability-button').trigger('click')
    expect(find('pick-selective').attributes('aria-disabled')).toBe('true')
  })
})
