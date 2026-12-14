import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import CourseMenu from '../src/editor/CourseMenu.vue'
import Icon from '../src/components/Icon.vue'
import { docs, mountEditor } from './editorHarness'

// The menu at the name of the course in the editor (specs/018 US4, US5, contracts/ui.md § 1–2):
// the origin and "Naam en beschrijving…". Deleting is a button in the bar (editor-delete.test.js).

const BASED_ON = { courseId: 40, courseName: 'Redden', ownerName: 'Brandweer Noord' }
let harness
afterEach(() => harness?.wrapper.unmount())

function mountMenu(doc = docs.doc(docs.video({ isStart: true }))) {
  harness = mountEditor(doc, { component: CourseMenu })
  harness.wrapper.element.ownerDocument.body.appendChild(harness.wrapper.element)
  return harness.wrapper
}
const button = (wrapper) => wrapper.get('[data-test="course-menu"]')
async function open(wrapper) {
  await button(wrapper).trigger('click')
  await nextTick()
}
const items = (wrapper) => wrapper.findAll('[role="menuitem"]')

describe('the menu at the name', () => {
  it('shows the origin icon and the name on the button; opens the menu with origin and one item', async () => {
    const wrapper = mountMenu()
    expect(button(wrapper).attributes('aria-haspopup')).toBe('menu')
    expect(button(wrapper).attributes('aria-expanded')).toBe('false')
    expect(button(wrapper).text()).toContain('Redding')
    expect(wrapper.find('[data-test="course-menu-list"]').exists()).toBe(false)

    await open(wrapper)
    expect(button(wrapper).attributes('aria-expanded')).toBe('true')
    expect(wrapper.get('[data-test="course-menu-list"]').attributes('role')).toBe('menu')
    expect(wrapper.get('[data-test="course-menu-origin"]').text()).toBe('Eigen')
    expect(items(wrapper).map((item) => item.text())).toEqual(['Naam en beschrijving…'])
    expect(wrapper.find('[data-test="course-menu-delete"]').exists()).toBe(false)
  })

  it('opens "Naam en beschrijving" and closes', async () => {
    const wrapper = mountMenu()
    await open(wrapper)
    await wrapper.get('[data-test="course-menu-settings"]').trigger('click')
    expect(harness.ed.showSettings).toBe(true)
    expect(wrapper.find('[data-test="course-menu-list"]').exists()).toBe(false)
  })

  it('works with the keyboard: focus on the item, arrows stay on it, Escape back to the button', async () => {
    const wrapper = mountMenu()
    await open(wrapper)
    const [settings] = items(wrapper)
    expect(document.activeElement).toBe(settings.element)
    await settings.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(settings.element)
    await settings.trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('[data-test="course-menu-list"]').exists()).toBe(false)
    expect(document.activeElement).toBe(button(wrapper).element)
  })

  it('closes on a click outside', async () => {
    const wrapper = mountMenu()
    await open(wrapper)
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    await nextTick()
    expect(wrapper.find('[data-test="course-menu-list"]').exists()).toBe(false)
  })
})

describe('the origin in the bar (specs/018 US5)', () => {
  it('shows the building with "Eigen" for an own course', () => {
    const wrapper = mountMenu()
    const origin = wrapper.get('[data-test="editor-origin"]')
    expect(origin.attributes('title')).toBe('Eigen')
    expect(origin.attributes('aria-label')).toBe('Eigen')
    expect(origin.findComponent(Icon).props('name')).toBe('building')
  })

  it('shows the copy icon with "Gebaseerd op …" for an own copy, also at the top of the menu', async () => {
    const wrapper = mountMenu({ ...docs.doc(docs.video({ isStart: true })), basedOn: BASED_ON })
    const origin = wrapper.get('[data-test="editor-origin"]')
    expect(origin.attributes('title')).toBe('Gebaseerd op Redden van Brandweer Noord')
    expect(origin.findComponent(Icon).props('name')).toBe('copy')
    await open(wrapper)
    expect(wrapper.get('[data-test="course-menu-origin"]').text()).toBe('Gebaseerd op Redden van Brandweer Noord')
  })
})
