import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { docs } from './editorHarness'
import { jsonResponse } from './helpers'
import { mountCourseEditor, openMenu, publication } from './publishHarness'

// The publish button in the bar: status and action in one (specs/021 US1, contracts/ui.md § 2), and a
// save from a draft that was published meanwhile (specs/006 research R14).

const complete = () => docs.doc(docs.video({ isStart: true }))
const withStatus = (doc, status) => ({ ...doc, status, publication: publication(1), lastPublishedVersionNumber: 1 })
const control = (wrapper) => wrapper.get('[data-test="publish-control"]')
const state = (wrapper) => control(wrapper).attributes('data-state')
const main = (wrapper) => wrapper.find('[data-test="publish"]')
const menuButton = (wrapper) => wrapper.find('[data-test="publish-menu"]')
const list = (wrapper) => wrapper.find('[data-test="publish-menu-list"]')

let mounted
afterEach(() => mounted?.unmount())
async function mount(doc, routes = {}, options = {}) {
  const result = await mountCourseEditor(doc, routes, {}, options)
  mounted = result.wrapper
  return result
}

describe('the three states', () => {
  it('"Niet gepubliceerd" publishes, without an arrow or a menu', async () => {
    const { wrapper } = await mount(complete())
    expect(state(wrapper)).toBe('off')
    expect(control(wrapper).text()).toBe('Niet gepubliceerdPubliceren')
    expect(control(wrapper).findAll('button')).toHaveLength(1)
    expect(main(wrapper).attributes('aria-label')).toBe('Niet gepubliceerd: Publiceren op de VR-brillen')
    expect(main(wrapper).attributes('aria-haspopup')).toBeUndefined()
    expect(menuButton(wrapper).exists()).toBe(false)
  })

  it('"Niet bijgewerkt" updates; the arrow only opens the menu', async () => {
    const { wrapper, calls } = await mount(withStatus(complete(), 'published_changed'))
    expect(state(wrapper)).toBe('outdated')
    expect(control(wrapper).text()).toBe('Niet bijgewerktBijwerken')
    expect(main(wrapper).attributes('aria-label')).toBe('Niet bijgewerkt: Bijwerken op de VR-brillen')
    expect(menuButton(wrapper).attributes()).toMatchObject({ 'aria-label': 'Meer opties voor publiceren', 'aria-haspopup': 'menu', 'aria-expanded': 'false' })
    await openMenu(wrapper)
    expect(menuButton(wrapper).attributes('aria-expanded')).toBe('true')
    expect(calls.filter((c) => c.action === 'publish')).toEqual([])
  })

  it('"Alles bijgewerkt" is one button that opens the menu, with only "Van bril halen"', async () => {
    const { wrapper } = await mount(withStatus(complete(), 'published'))
    expect(state(wrapper)).toBe('current')
    expect(control(wrapper).text()).toBe('Alles bijgewerktGepubliceerd')
    expect(control(wrapper).findAll('button')).toHaveLength(1)
    expect(main(wrapper).exists()).toBe(false)
    await openMenu(wrapper)
    expect(list(wrapper).attributes('role')).toBe('menu')
    expect(list(wrapper).findAll('button').map((b) => [b.text(), b.attributes('data-test'), b.attributes('role')])).toEqual([['Van bril halen', 'unpublish', 'menuitem']])
  })

  it('stays "Alles bijgewerkt" when a block moves, and asks for an update when its content changes (specs/027 US2)', async () => {
    const { wrapper } = await mount(withStatus(complete(), 'published'))
    const { course } = wrapper.vm.$.setupState.ed
    course.nodes[0].x += 40
    await flushPromises()
    expect(control(wrapper).text()).toBe('Alles bijgewerktGepubliceerd')
    expect(wrapper.get('[data-test="save"]').attributes('disabled')).toBeUndefined()
    course.nodes[0].videoId = null
    await flushPromises()
    expect(control(wrapper).text()).toBe('Niet bijgewerktBijwerken')
  })

  it('is always as wide as the longest texts', async () => {
    const { wrapper } = await mount(complete())
    const ghosts = control(wrapper).findAll('.stack-ghost').map((g) => g.attributes('data-label'))
    expect(ghosts).toEqual(['Niet gepubliceerd', 'Niet bijgewerkt', 'Alles bijgewerkt', 'Publiceren', 'Bijwerken', 'Gepubliceerd', 'Bezig…'])
  })

  it('goes to "Niet bijgewerkt" with an unsaved block at once, and back when it is undone (FR-029)', async () => {
    const { wrapper } = await mount(withStatus(complete(), 'published'))
    const { course } = wrapper.vm.$.setupState
    course.nodes[0].videoId = null
    await flushPromises()
    expect(state(wrapper)).toBe('outdated')
    course.nodes[0].videoId = 17
    await flushPromises()
    expect(state(wrapper)).toBe('current')
  })

  it('follows the answer of a save, without reloading', async () => {
    const doc = withStatus(complete(), 'published')
    const { wrapper } = await mount(doc, { PUT: () => jsonResponse(200, { ...doc, status: 'published_changed' }) })
    wrapper.vm.$.setupState.course.nodes[0].x = 99
    await flushPromises()
    await wrapper.get('[data-test="save"]').trigger('click')
    await flushPromises()
    expect(state(wrapper)).toBe('outdated')
  })
})

describe('busy', () => {
  it('says "Bezig…" while publishing and is off, also while saving', async () => {
    const { wrapper } = await mount(withStatus(complete(), 'published_changed'))
    const { ed } = wrapper.vm.$.setupState
    ed.publishing = true
    await flushPromises()
    expect(control(wrapper).text()).toBe('Niet bijgewerktBezig…')
    expect(control(wrapper).findAll('button').every((b) => b.attributes('disabled') !== undefined)).toBe(true)
    ed.publishing = false
    ed.saving = true
    await flushPromises()
    expect(control(wrapper).text()).toBe('Niet bijgewerktBijwerken')
    expect(main(wrapper).attributes('disabled')).toBeDefined()
  })
})

describe('the keyboard', () => {
  it('opens with arrow down on the item, and Escape gives the focus back', async () => {
    const { wrapper } = await mount(withStatus(complete(), 'published'), {}, { attachTo: document.body })
    await menuButton(wrapper).trigger('keydown', { key: 'ArrowDown' })
    await flushPromises()
    expect(document.activeElement.dataset.test).toBe('unpublish')
    await list(wrapper).trigger('keydown', { key: 'Escape' })
    expect(list(wrapper).exists()).toBe(false)
    expect(document.activeElement.dataset.test).toBe('publish-menu')
  })

  it('closes on a click outside and on Tab', async () => {
    const { wrapper } = await mount(withStatus(complete(), 'published'), {}, { attachTo: document.body })
    await openMenu(wrapper)
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    await flushPromises()
    expect(list(wrapper).exists()).toBe(false)
    await openMenu(wrapper)
    await list(wrapper).trigger('keydown', { key: 'Tab' })
    expect(list(wrapper).exists()).toBe(false)
  })
})

describe('a draft that was published meanwhile (research R14)', () => {
  it('shows the message of the server and offers to reload the page', async () => {
    const message = 'Deze cursus is intussen gepubliceerd. Laad de pagina opnieuw om verder te werken.'
    const { wrapper } = await mount(complete(), { PUT: () => jsonResponse(409, { error: { code: 'draft_replaced', message } }) })
    wrapper.vm.$.setupState.course.nodes[0].x = 99
    await flushPromises()
    await wrapper.get('[data-test="save"]').trigger('click')
    await flushPromises()
    const dialog = wrapper.get('[data-test="draft-replaced"]')
    expect(dialog.attributes('role')).toBe('alertdialog')
    expect(dialog.text()).toContain('Cursus is intussen gepubliceerd')
    expect(dialog.text()).toContain(message)
    const reload = vi.fn()
    vi.stubGlobal('location', { ...window.location, reload })
    await wrapper.get('[data-test="reload"]').trigger('click')
    expect(reload).toHaveBeenCalled()
    vi.unstubAllGlobals()
  })
})
