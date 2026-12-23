import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../src/api/client'
import AvailabilityDialog from '../src/components/AvailabilityDialog.vue'
import { ui } from '../src/lib/ui'

// Changing the availability of a video on its card (specs/023 contracts/ui.md § 5).

const ORGS = [
  { id: 4, name: 'Brandweer Academie Noord' },
  { id: 9, name: 'Zwembad B' },
  { id: 12, name: 'Zwembad C' },
]
const PUBLIC = { visibility: 'public', accessOrganisations: [] }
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

  it('warns first when organisations lose access, and saves nothing when cancelled', async () => {
    const wrapper = await open(PUBLIC, 'private')
    const question = wrapper.get('[data-test="restrict-question"]')
    expect(question.text()).toBe('3 organisaties kunnen deze video daarna niet meer zien.')
    expect(wrapper.get('.caution').findComponent({ name: 'Icon' }).props('name')).toBe('alert')
    await click(wrapper, 'restrict-cancel')
    expect(save).not.toHaveBeenCalled()
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })

  it('counts only the organisations that lose access, and saves after "Wijzigen"', async () => {
    const wrapper = await open(selective(ORGS[0], ORGS[1]), 'selective')
    await wrapper.get('[data-test="organisation-4"]').setValue(false)
    await click(wrapper, 'availability-save')
    expect(wrapper.get('[data-test="restrict-question"]').text()).toBe('1 organisatie kan deze video daarna niet meer zien.')
    await click(wrapper, 'restrict-confirm')
    expect(save).toHaveBeenCalledWith({ visibility: 'selective', accessOrganisationIds: [9] })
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
