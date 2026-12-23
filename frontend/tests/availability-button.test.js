import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { COPY_NOT_SHARED } from '../src/lib/courseReference'
import { docs } from './editorHarness'
import { jsonResponse } from './helpers'
import { mountCourseEditor, pickAvailability, publication } from './publishHarness'
import { ui } from '../src/lib/ui'

// The availability button in the bar of the editor (specs/020 US2, FR-013, FR-015, FR-016, FR-019).

const doc = (extra = {}) => ({ ...docs.doc(docs.video({ isStart: true })), ...extra })
const button = (wrapper) => wrapper.get('[data-test="availability-button"]')
const live = (visibility, accessOrganisations = []) =>
  doc({ status: 'published', publication: publication(), lastPublishedVersionNumber: 1, availability: { visibility, accessOrganisations } })
const menu = (wrapper) => wrapper.find('[data-test="availability-menu"]')
const dialogOpen = (wrapper) => wrapper.find('[data-test="availability-dialog"]').exists()
const sent = (calls) => calls.filter((c) => c.action === 'availability').map((c) => c.body)
const arrow = (wrapper) => button(wrapper).find('.arrow')

describe('the availability button', () => {
  it.each([
    ['private', 'Privé'],
    ['selective', 'Selectief'],
    ['public', 'Publiek'],
  ])('shows the stored status %s as "%s"', async (visibility, name) => {
    const { wrapper } = await mountCourseEditor(doc({ availability: { visibility, accessOrganisations: [] } }))
    expect(button(wrapper).text()).toBe(name)
    expect(button(wrapper).attributes('aria-label')).toBe(`Beschikbaarheid: ${name}`)
    expect(arrow(wrapper).exists()).toBe(true)
  })

  it('is always as wide as the longest name', async () => {
    const { wrapper } = await mountCourseEditor(doc())
    expect(button(wrapper).findAll('.stack-ghost').map((g) => g.attributes('data-label'))).toEqual(['Privé', 'Selectief', 'Publiek'])
  })

  it('opens a menu with the three settings, not the dialog', async () => {
    const { wrapper, calls } = await mountCourseEditor(doc())
    await button(wrapper).trigger('click')
    await flushPromises()
    const items = menu(wrapper).findAll('[role="menuitemradio"]')
    expect(items.map((i) => i.text())).toEqual(['Privé', 'Selectief', 'Publiek'])
    expect(items.map((i) => i.attributes('aria-checked'))).toEqual(['true', 'false', 'false'])
    expect(button(wrapper).attributes()).toMatchObject({ 'aria-haspopup': 'menu', 'aria-expanded': 'true' })
    // They look like the button and say nothing more than the name.
    expect(menu(wrapper).text()).toBe('PrivéSelectiefPubliek')
    for (const item of items) expect(item.classes()).toEqual(expect.arrayContaining(button(wrapper).classes()))
    expect(items[0].attributes('style')).toBe(button(wrapper).attributes('style'))
    expect(items.map((i) => i.findAll('svg').length)).toEqual([1, 0, 0])
    expect(dialogOpen(wrapper)).toBe(false)
    expect(sent(calls)).toEqual([])
  })

  it('stores "Publiek" straight away, without a dialog', async () => {
    const { wrapper, calls } = await mountCourseEditor(doc(), {
      availability: () => jsonResponse(200, doc({ availability: { visibility: 'public', accessOrganisations: [] } })),
    })
    await pickAvailability(wrapper, 'public')
    expect(sent(calls)).toEqual([{ visibility: 'public', accessOrganisationIds: [], acknowledgedVideoIds: [] }])
    expect(menu(wrapper).exists()).toBe(false)
    expect(dialogOpen(wrapper)).toBe(false)
    expect(button(wrapper).text()).toBe('Publiek')
  })

  it('only closes the menu when the current setting is chosen again', async () => {
    const { wrapper, calls } = await mountCourseEditor(live('public'))
    await pickAvailability(wrapper, 'public')
    expect(menu(wrapper).exists()).toBe(false)
    expect(dialogOpen(wrapper)).toBe(false)
    expect(sent(calls)).toEqual([])
  })

  it('opens the choice of organisations for "Selectief", also when it is the current setting', async () => {
    const chosen = { visibility: 'selective', accessOrganisations: [{ id: 5, name: 'Zwembad B' }] }
    const { wrapper, calls } = await mountCourseEditor(doc({ availability: chosen }), { availability: () => jsonResponse(200, doc({ availability: chosen })) })
    await pickAvailability(wrapper, 'selective')
    const box = () => wrapper.get('[data-test="availability-dialog"]')
    expect(box().attributes('aria-label')).toBe('Organisaties kiezen')
    expect(box().findAll('input[type="radio"]')).toHaveLength(0)
    expect(box().text()).toContain('Jouw organisatie houdt altijd toegang.')
    expect(box().get('[data-test="organisation-5"]').element.checked).toBe(true)
    await box().get('[data-test="organisation-5"]').setValue(false)
    expect(box().get('[data-test="no-organisation"]').text()).toBe('Kies minstens één organisatie.')
    expect(box().get('[data-test="availability-save"]').attributes('disabled')).toBeDefined()
    await box().get('[data-test="organisation-6"]').setValue(true)
    await box().get('[data-test="availability-save"]').trigger('click')
    await flushPromises()
    expect(sent(calls)).toEqual([{ visibility: 'selective', accessOrganisationIds: [6], acknowledgedVideoIds: [] }])
    expect(dialogOpen(wrapper)).toBe(false)
  })

  it('cancelling the choice of organisations keeps the setting', async () => {
    const { wrapper, calls } = await mountCourseEditor(doc())
    await pickAvailability(wrapper, 'selective')
    await wrapper.get('[data-test="availability-cancel"]').trigger('click')
    expect(button(wrapper).text()).toBe('Privé')
    expect(sent(calls)).toEqual([])
  })

  it('asks first when an organisation that took over a live course loses it', async () => {
    const { wrapper, calls } = await mountCourseEditor({ ...live('public'), receivers: [{ id: 5, name: 'Zwembad B' }] }, { availability: () => jsonResponse(200, live('private')) })
    await pickAvailability(wrapper, 'private')
    expect(wrapper.get('[data-test="restrict-question"]').text()).toContain('1 organisatie heeft deze cursus overgenomen.')
    expect(sent(calls)).toEqual([])
    await wrapper.get('[data-test="restrict-cancel"]').trigger('click')
    expect(dialogOpen(wrapper)).toBe(false)
    expect(button(wrapper).text()).toBe('Publiek')

    await pickAvailability(wrapper, 'private')
    await wrapper.get('[data-test="restrict-confirm"]').trigger('click')
    await flushPromises()
    expect(sent(calls)).toHaveLength(1)
    expect(button(wrapper).text()).toBe('Privé')
  })

  it('changes nothing when it cannot tell who loses access', async () => {
    const { wrapper, calls } = await mountCourseEditor(live('public'), { organisations: () => jsonResponse(500, {}) })
    await pickAvailability(wrapper, 'private')
    expect(sent(calls)).toEqual([])
    expect(dialogOpen(wrapper)).toBe(false)
    expect(ui.toasts.map((t) => t.message)).toContain('Opslaan is niet gelukt. Probeer het opnieuw.')
  })

  it('shows the warning about restricted videos, and cancelling it changes nothing', async () => {
    const { wrapper, calls } = await mountCourseEditor(live('private'), {
      availability: (body) =>
        body.acknowledgedVideoIds.length
          ? jsonResponse(200, live('public'))
          : jsonResponse(409, { error: { code: 'shared_videos_warning', message: 'Let op', videos: [{ id: 7, name: 'Eigen', visibility: 'private', ownerName: 'Zwembad A', isOwner: true, organisations: [] }] } }),
    })
    await pickAvailability(wrapper, 'public')
    await wrapper.get('[data-test="warning-cancel"]').trigger('click')
    expect(button(wrapper).text()).toBe('Privé')
    await pickAvailability(wrapper, 'public')
    await wrapper.get('[data-test="warning-continue"]').trigger('click')
    await flushPromises()
    expect(sent(calls).map((b) => b.acknowledgedVideoIds)).toEqual([[], [], [7]])
    expect(button(wrapper).text()).toBe('Publiek')
  })

  it('works with the keyboard: arrows move, Escape closes and gives the focus back', async () => {
    const { wrapper } = await mountCourseEditor(doc(), {}, {}, { attachTo: document.body })
    await button(wrapper).trigger('click')
    await flushPromises()
    const focused = () => document.activeElement.dataset.test
    expect(focused()).toBe('pick-private')
    await menu(wrapper).trigger('keydown', { key: 'ArrowDown' })
    expect(focused()).toBe('pick-selective')
    await menu(wrapper).trigger('keydown', { key: 'ArrowUp' })
    await menu(wrapper).trigger('keydown', { key: 'ArrowUp' })
    expect(focused()).toBe('pick-public')
    await menu(wrapper).trigger('keydown', { key: 'Escape' })
    expect(menu(wrapper).exists()).toBe(false)
    expect(focused()).toBe('availability-button')
    wrapper.unmount()
  })

  it('keeps Escape to itself while the options are open, so a menu around it stays (specs/021 R6)', async () => {
    const { wrapper } = await mountCourseEditor(doc(), {}, {}, { attachTo: document.body })
    const around = vi.fn()
    window.addEventListener('keydown', around)
    await button(wrapper).trigger('click')
    await flushPromises()
    await menu(wrapper).trigger('keydown', { key: 'Escape' })
    expect(menu(wrapper).exists()).toBe(false)
    expect(around).not.toHaveBeenCalled()
    await button(wrapper).trigger('keydown', { key: 'Escape' })
    expect(around).toHaveBeenCalledOnce()
    window.removeEventListener('keydown', around)
    wrapper.unmount()
  })

  it('cannot be changed for an own copy, and quickly says why (specs/027 US5)', async () => {
    const { wrapper } = await mountCourseEditor(doc({ basedOn: { courseName: 'Origineel', ownerName: 'Zwembad B', versionNumber: 1 } }))
    expect(button(wrapper).text()).toBe('Privé')
    expect(arrow(wrapper).exists()).toBe(false)
    expect(button(wrapper).attributes()).toMatchObject({ 'aria-disabled': 'true' })
    // No second, slower tooltip.
    expect(button(wrapper).attributes('title')).toBeUndefined()
    const tip = () => wrapper.get('[data-test="quick-tooltip"]')
    expect(tip().text()).toBe(COPY_NOT_SHARED)
    expect(button(wrapper).attributes('aria-describedby')).toBe(tip().attributes('id'))
    expect(tip().element.style.display).toBe('none')
    // Still reachable with the keyboard, so the explanation can be read.
    expect(button(wrapper).attributes('disabled')).toBeUndefined()
    await button(wrapper).trigger('click')
    await flushPromises()
    expect(tip().element.style.display).toBe('')
    expect(menu(wrapper).exists()).toBe(false)
    expect(dialogOpen(wrapper)).toBe(false)
  })
})
