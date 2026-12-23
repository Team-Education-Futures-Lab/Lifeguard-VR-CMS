import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { COPY_NOT_SHARED } from '../src/lib/courseReference'
import { formatPublishedAt } from '../src/lib/publication'
import { ui } from '../src/lib/ui'
import { docs } from './editorHarness'
import { jsonResponse } from './helpers'
import { mountCourseEditor, publication } from './publishHarness'

// The title button and the title menu (specs/021 US2, US3, contracts/ui.md § 3, § 4).

let wrapper
beforeEach(() => {
  ui.confirm = null
  ui.toasts.splice(0)
})
afterEach(() => wrapper?.unmount())

const base = (extra = {}) => ({ ...docs.doc(docs.video({ isStart: true })), ...extra })
const live = (extra = {}) => base({ status: 'published', publication: publication(3), lastPublishedVersionNumber: 3, ...extra })
const echo = (doc) => ({ details: (body) => jsonResponse(200, { ...doc, name: body.name, description: body.description }) })

async function mountWith(doc, routes = echo(doc)) {
  const result = await mountCourseEditor(doc, routes, {}, { attachTo: document.body })
  wrapper = result.wrapper
  return { ...result, ...wrapper.vm.$.setupState, sent: (action) => result.calls.filter((c) => c.action === action).map((c) => c.body) }
}
const button = () => wrapper.get('[data-test="course-menu"]')
const panel = () => wrapper.find('[data-test="course-menu-panel"]')
const nameField = () => wrapper.get('[data-test="settings-name"]')
const descriptionField = () => wrapper.get('[data-test="settings-description"]')
const inPanel = (name) => panel().find(`[data-test="${name}"]`)
const focused = () => document.activeElement.dataset.test
async function open() {
  await button().trigger('click')
  await flushPromises()
}

describe('the title button', () => {
  it.each([
    ['private', 'Privé'],
    ['selective', 'Selectief'],
    ['public', 'Publiek'],
  ])('says %s in the tooltip and the name, without an icon', async (visibility, label) => {
    await mountWith(base({ availability: { visibility, accessOrganisations: [] } }))
    expect(button().text()).toBe('Redding')
    expect(button().find('.availability-badge').exists()).toBe(false)
    expect(button().attributes()).toMatchObject({
      title: `Redding\nBeschikbaarheid: ${label}`,
      'aria-label': `Redding, titel en beschrijving aanpassen. Beschikbaarheid: ${label}`,
      'aria-haspopup': 'dialog',
      'aria-expanded': 'false',
    })
    // The pencil always has its room; it only becomes visible (FR-012).
    expect(button().find('.pencil svg').exists()).toBe(true)
  })

  it('shows the text of the field, or the last saved title when it is empty', async () => {
    await mountWith(base())
    await open()
    await nameField().setValue('Nieuwe titel')
    expect(button().text()).toBe('Nieuwe titel')
    await nameField().setValue(' ')
    expect(button().text()).toBe('Redding')
  })
})

describe('the fields', () => {
  it('can be changed straight away, with the focus on the title', async () => {
    const { course } = await mountWith(base())
    await open()
    expect(panel().attributes()).toMatchObject({ role: 'dialog', 'aria-label': 'Cursusgegevens' })
    expect(panel().attributes('aria-modal')).toBeUndefined()
    expect(focused()).toBe('settings-name')
    expect(nameField().element.value).toBe('Redding')
    expect(inPanel('settings-name-counter').text()).toBe('248 tekens over')
    expect(descriptionField().attributes()).toMatchObject({ rows: '6', placeholder: 'Voor wie is deze cursus, welk niveau en hoe lang duurt hij?' })
    await descriptionField().setValue('Voor beginners')
    expect(course.description).toBe('Voor beginners')
    expect(wrapper.text()).not.toContain('Naam en beschrijving…')
  })

  it.each([
    ['settings-name', 'name', 'Vul een titel in.', 'Redding'],
    ['settings-description', 'description', 'Vul een beschrijving in.', 'Diep bad'],
  ])('%s: an empty field says so and gets its text back when the menu closes', async (test, key, message, saved) => {
    const { course, sent } = await mountWith(base())
    await open()
    const field = wrapper.get(`[data-test="${test}"]`)
    await field.setValue('  ')
    const error = inPanel('settings-error')
    expect(error.text()).toBe(message)
    expect(field.attributes('aria-describedby').split(' ')).toContain(error.attributes('id'))
    expect(field.attributes('aria-invalid')).toBe('true')
    await panel().trigger('keydown', { key: 'Escape' })
    await flushPromises()
    expect(course[key]).toBe(saved)
    expect(sent('details')).toEqual([])
  })

  it('says how saving goes, on one place', async () => {
    let answer
    const doc = base()
    const { ed } = await mountWith(doc, { details: () => new Promise((resolve) => (answer = resolve)) })
    await open()
    const state = () => inPanel('details-state')
    expect(state().attributes('role')).toBe('status')
    expect(state().text()).toBe('')
    await nameField().setValue('Nieuw')
    await nameField().trigger('focusout')
    await flushPromises()
    expect(state().text()).toBe('Opslaan…')
    answer(jsonResponse(200, { ...doc, name: 'Nieuw' }))
    await flushPromises()
    expect(state().text()).toBe('Opgeslagen')
    expect(wrapper.get('[data-test="saved-flash"]').text()).toBe('')

    await nameField().setValue('Nieuwer')
    expect(state().text()).toBe('')
    await nameField().trigger('focusout')
    await flushPromises()
    answer(jsonResponse(500, {}))
    await flushPromises()
    expect(state().text()).toBe('Niet opgeslagen. Probeer het opnieuw.')
    expect(ui.toasts).toEqual([])
    expect(ed.canSave).toBe(true)
  })

  it('opens with the message at the field when the server refuses the title', async () => {
    const { course } = await mountWith(base(), {
      PUT: () => jsonResponse(400, { error: { code: 'validation_failed', message: 'Controleer', fields: { name: 'De naam mag maximaal 255 tekens lang zijn.' } } }),
    })
    course.nodes[0].x = 99
    await flushPromises()
    await wrapper.get('[data-test="save"]').trigger('click')
    await flushPromises()
    expect(inPanel('settings-error').text()).toBe('De naam mag maximaal 255 tekens lang zijn.')
  })
})

describe('closing', () => {
  it('Escape closes, saves at once and gives the focus back; the message is under "Opslaan" (R9)', async () => {
    const { sent } = await mountWith(base())
    await open()
    await nameField().setValue('Nieuwe titel')
    await nameField().trigger('keydown', { key: 'Escape' })
    await flushPromises()
    expect(panel().exists()).toBe(false)
    expect(focused()).toBe('course-menu')
    expect(sent('details').map((b) => b.name)).toEqual(['Nieuwe titel'])
    expect(wrapper.get('[data-test="saved-flash"]').text()).toBe('Opgeslagen')
  })

  it('closes on a click outside, a second click and when the focus leaves', async () => {
    await mountWith(base())
    await open()
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    await flushPromises()
    expect(panel().exists()).toBe(false)
    await open()
    await open()
    expect(panel().exists()).toBe(false)
    await open()
    wrapper.get('[data-test="save"]').element.removeAttribute('disabled')
    wrapper.get('[data-test="save"]').element.focus()
    await flushPromises()
    expect(panel().exists()).toBe(false)
  })

  it('Escape first closes open availability options', async () => {
    await mountWith(base())
    await open()
    await inPanel('availability-button').trigger('click')
    await flushPromises()
    await inPanel('availability-menu').trigger('keydown', { key: 'Escape' })
    expect(inPanel('availability-menu').exists()).toBe(false)
    expect(panel().exists()).toBe(true)
  })
})

describe('everything else about the course (US3)', () => {
  const buttons = () => wrapper.findAll('[data-test="availability-button"]').map((b) => b.text())

  it('has the same availability as the bar, wherever it is chosen', async () => {
    const doc = base()
    const { sent } = await mountWith(doc, {
      availability: (body) => jsonResponse(200, { ...doc, availability: { visibility: body.visibility, accessOrganisations: [] } }),
    })
    await open()
    await inPanel('availability-button').trigger('click')
    expect(panel().findAll('[role="menuitemradio"]').map((i) => i.text())).toEqual(['Privé', 'Selectief', 'Publiek'])
    await inPanel('pick-public').trigger('click')
    await flushPromises()
    expect(sent('availability')).toHaveLength(1)
    expect(panel().exists()).toBe(true)
    expect(buttons()).toEqual(['Publiek', 'Publiek'])
    expect(button().attributes('title')).toContain('Beschikbaarheid: Publiek')
  })

  it('closes for a question, and then gives the focus to the title button; "Annuleren" changes nothing', async () => {
    await mountWith(live({ availability: { visibility: 'public', accessOrganisations: [] }, receivers: [{ id: 5, name: 'Zwembad B' }] }))
    await open()
    await inPanel('availability-button').trigger('click')
    await inPanel('pick-private').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-test="restrict-question"]').exists()).toBe(true)
    expect(panel().exists()).toBe(false)
    await wrapper.get('[data-test="restrict-cancel"]').trigger('click')
    await flushPromises()
    expect(focused()).toBe('course-menu')
    expect(buttons()).toEqual(['Publiek'])
    expect(button().attributes('title')).toContain('Beschikbaarheid: Publiek')
  })

  it('shows the version on the headsets with date and time, or "Niet gepubliceerd"', async () => {
    await mountWith(live())
    await open()
    expect(inPanel('course-version').text()).toBe(`Versie 3 · ${formatPublishedAt(publication().publishedAt)}`)
    wrapper.unmount()
    await mountWith(base())
    await open()
    expect(inPanel('course-version').text()).toBe('Niet gepubliceerd')
    expect(inPanel('course-menu-origin').exists()).toBe(false)
  })

  it('says where an own copy comes from, and keeps it "Privé"', async () => {
    await mountWith(base({ basedOn: { courseName: 'Redden', ownerName: 'Brandweer Noord' } }))
    expect(button().attributes('title')).toBe('Redding\nBeschikbaarheid: Privé')
    await open()
    expect(inPanel('course-menu-origin').text()).toBe('Gebaseerd op Redden van Brandweer Noord')
    expect(inPanel('availability-button').attributes()).toMatchObject({ 'aria-disabled': 'true', title: COPY_NOT_SHARED })
  })

  it('closes for the question of "Cursus verwijderen", and gives the focus back after "Annuleren"', async () => {
    await mountWith(live())
    await open()
    await inPanel('delete-course').trigger('click')
    await flushPromises()
    expect(panel().exists()).toBe(false)
    expect(ui.confirm.title).toBe('Hele cursus verwijderen?')
    ui.confirm.resolve(false)
    await flushPromises()
    expect(focused()).toBe('course-menu')
  })
})
