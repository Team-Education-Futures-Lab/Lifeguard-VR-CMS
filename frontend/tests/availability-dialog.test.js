import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../src/api/client'
import AvailabilityDialog from '../src/components/AvailabilityDialog.vue'
import { ui } from '../src/lib/ui'

// Changing the availability of a video on its card (specs/023 contracts/ui.md § 5). Only the server
// knows whether other organisations use the video, so the question follows its 409 (specs/026 § 1).

const ORGS = [
  { id: 4, name: 'Brandweer Academie Noord' },
  { id: 9, name: 'Zwembad B' },
  { id: 12, name: 'Zwembad C' },
]
const PUBLIC = { visibility: 'public', accessOrganisations: [] }
const inUse = (count) =>
  Object.assign(new ApiError(409, 'video_in_use_warning', `${count} in gebruik`), { organisationCount: count })
const PRIVATE = { visibility: 'private', accessOrganisations: [] }
const selective = (...orgs) => ({ visibility: 'selective', accessOrganisations: orgs })

let save
beforeEach(() => {
  save = vi.fn().mockResolvedValue({ id: 2 })
  ui.toasts.length = 0
})
async function open(availability, to, subject = 'video') {
  const wrapper = mount(AvailabilityDialog, {
    props: { subject, availability, to, organisations: ORGS, save },
    global: { stubs: { Teleport: true } },
  })
  await flushPromises()
  return wrapper
}
const click = async (wrapper, name) => {
  await wrapper.get(`[data-test="${name}"]`).trigger('click')
  await flushPromises()
}
const messages = () => ui.toasts.map((t) => t.message)

describe('AvailabilityDialog for a video', () => {
  it('saves a wider audience straight away', async () => {
    const wrapper = await open(selective(ORGS[1]), 'public')
    expect(save).toHaveBeenCalledWith({ visibility: 'public', accessOrganisationIds: [] })
    expect(wrapper.emitted('saved')).toEqual([[{ id: 2 }]])
    expect(wrapper.find('[data-test="availability-dialog"]').exists()).toBe(false)
    expect(messages()).toEqual(['Beschikbaarheid opgeslagen'])
  })

  it('asks for the organisations with "Selectief", and needs at least one', async () => {
    const wrapper = await open(PRIVATE, 'selective')
    expect(wrapper.text()).toContain('Jouw eigen organisatie houdt altijd toegang.')
    expect(wrapper.get('[data-test="availability-save"]').attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toContain('Kies minstens één organisatie.')
    await wrapper.get('[data-test="organisation-9"]').setValue(true)
    await click(wrapper, 'availability-save')
    expect(save).toHaveBeenCalledWith({ visibility: 'selective', accessOrganisationIds: [9] })
  })

  it('restricts without a question when nobody uses the video', async () => {
    const wrapper = await open(PUBLIC, 'private')
    expect(save.mock.calls).toEqual([[{ visibility: 'private', accessOrganisationIds: [] }]])
    expect(wrapper.find('[data-test="restrict-question"]').exists()).toBe(false)
    expect(messages()).toEqual(['Beschikbaarheid opgeslagen'])

    const list = await open(selective(ORGS[0], ORGS[1]), 'selective')
    await list.get('[data-test="organisation-4"]').setValue(false)
    await click(list, 'availability-save')
    expect(save).toHaveBeenLastCalledWith({ visibility: 'selective', accessOrganisationIds: [9] })
    expect(list.emitted('saved')).toHaveLength(1)
  })

  it('asks what the server says, and closes when cancelled', async () => {
    save.mockRejectedValueOnce(inUse(2))
    const wrapper = await open(PUBLIC, 'private')
    expect(wrapper.get('[data-test="restrict-question"]').text()).toBe('2 in gebruik')
    expect(wrapper.get('.caution').findComponent({ name: 'Icon' }).props('name')).toBe('alert')
    expect(messages()).toEqual([])
    await click(wrapper, 'restrict-cancel')
    expect(save).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.emitted('saved')).toBeUndefined()
  })

  it('sends the same choice with the number after "Wijzigen", and asks again when it went up', async () => {
    save.mockRejectedValueOnce(inUse(1)).mockRejectedValueOnce(inUse(2))
    const wrapper = await open(PUBLIC, 'private')
    await click(wrapper, 'restrict-confirm')
    expect(save).toHaveBeenLastCalledWith({ visibility: 'private', accessOrganisationIds: [], acknowledgedOrganisationCount: 1 })
    expect(wrapper.get('[data-test="restrict-question"]').text()).toBe('2 in gebruik')
    await click(wrapper, 'restrict-confirm')
    expect(save).toHaveBeenLastCalledWith({ visibility: 'private', accessOrganisationIds: [], acknowledgedOrganisationCount: 2 })
    expect(wrapper.emitted('saved')).toHaveLength(1)
  })

  it('goes back to the list with "Selectief", with the choices still in it', async () => {
    save.mockRejectedValueOnce(inUse(1))
    const wrapper = await open(selective(ORGS[0], ORGS[1]), 'selective')
    await wrapper.get('[data-test="organisation-4"]').setValue(false)
    await click(wrapper, 'availability-save')
    await click(wrapper, 'restrict-cancel')
    expect(wrapper.emitted('cancel')).toBeUndefined()
    expect(wrapper.get('[data-test="organisation-4"]').element.checked).toBe(false)
    expect(wrapper.get('[data-test="organisation-9"]').element.checked).toBe(true)
    // Another choice is a new question: nothing is confirmed any more.
    await click(wrapper, 'availability-save')
    expect(save).toHaveBeenLastCalledWith({ visibility: 'selective', accessOrganisationIds: [9] })
  })

  it('says so when no chosen organisation is left', async () => {
    const wrapper = await open(selective(), 'selective')
    expect(wrapper.get('[data-test="nobody-left"]').text()).toBe('Niemand anders ziet deze video nu.')
  })

  it('reports a failure', async () => {
    save.mockRejectedValue(new ApiError(500, 'internal', 'x'))
    const wrapper = await open(PRIVATE, 'public')
    expect(messages()).toEqual(['Opslaan is niet gelukt. Probeer het opnieuw.'])
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.emitted('saved')).toBeUndefined()
  })

  // Also for a course (specs/024 R5).
  it.each(['video', 'course'])('tells that the %s is gone, without a message of its own', async (subject) => {
    save.mockRejectedValue(new ApiError(404, 'not_found', 'x'))
    const wrapper = await open(PRIVATE, 'public', subject)
    expect(wrapper.emitted('gone')).toHaveLength(1)
    expect(messages()).toEqual([])
  })
})
