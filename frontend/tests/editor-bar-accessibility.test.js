import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { docs } from './editorHarness'
import { mountCourseEditor, publication } from './publishHarness'

// Names, order and keyboard of the editor bar and the title menu (specs/020 US4, FR-001 – FR-003,
// specs/021 FR-035 – FR-037).

const live = () => ({ ...docs.doc(docs.video({ isStart: true, videoId: null, video: null })), status: 'published', publication: publication(1), lastPublishedVersionNumber: 1 })
const key = (target, options) => target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...options }))

describe('the editor bar', () => {
  it('has the actions on the course left and saving right', async () => {
    const { wrapper } = await mountCourseEditor(live())
    const left = [...wrapper.get('header.bar > .left').element.children]
    expect(left.map((el) => el.dataset.test)).toEqual(['back', 'title-slot', 'publish-control', 'availability-control'])
    const right = [...wrapper.get('header.bar > .right').element.children].filter((el) => el.dataset.test !== 'saved-flash')
    expect(right.map((el) => el.getAttribute('aria-label') ?? el.dataset.test ?? el.classList[0])).toEqual(['Ongedaan maken', 'Opnieuw', 'completeness', 'save'])
  })

  it('gives every button with only an icon a tooltip and a name, and every control a place in the tab order', async () => {
    const { wrapper } = await mountCourseEditor({ ...live(), status: 'published_changed' })
    await wrapper.get('[data-test="course-menu"]').trigger('click')
    const controls = wrapper.get('header.bar').findAll('button, a')
    expect(controls.length).toBeGreaterThan(9)
    for (const control of controls) {
      expect(control.attributes('tabindex'), control.html()).not.toBe('-1')
      if (control.text()) continue
      expect(control.attributes('title'), control.html()).toBeTruthy()
      expect(control.attributes('aria-label'), control.html()).toBeTruthy()
    }
    // Native buttons: Enter and space work without extra code (FR-031).
    for (const name of ['course-menu', 'publish', 'publish-menu', 'availability-button', 'delete-course', 'todo', 'save']) {
      expect(wrapper.get(`header.bar [data-test="${name}"]`).element.tagName).toBe('BUTTON')
    }
    expect(wrapper.get('[data-test="back"]').element.tagName).toBe('A')
    for (const field of wrapper.findAll('[data-test="course-menu-panel"] input, [data-test="course-menu-panel"] textarea')) {
      expect(wrapper.find(`label[for="${field.attributes('id')}"]`).exists()).toBe(true)
    }
  })

  it('says every status in words, not only with a colour (specs/021 FR-037)', async () => {
    const { wrapper } = await mountCourseEditor(live())
    expect(wrapper.get('[data-test="publish-control"]').text()).toContain('Alles bijgewerkt')
    expect(wrapper.get('header.bar .left > [data-test="availability-control"]').text()).toContain('Privé')
    expect(wrapper.get('[data-test="course-menu"]').attributes('aria-label')).toContain('Beschikbaarheid: Privé')
    expect(wrapper.get('[data-test="todo"]').attributes('aria-label')).toBe('1 punt nog te doen')
  })

  it('keeps Ctrl+Z, Ctrl+Y and Ctrl+Shift+Z, but not inside a text field', async () => {
    const { wrapper } = await mountCourseEditor(live())
    const state = wrapper.vm.$.setupState
    const x = () => state.course.nodes[0].x
    state.course.nodes[0].x = 40
    await flushPromises()
    state.history.flush()

    const field = document.createElement('input')
    document.body.append(field)
    key(field, { key: 'z', ctrlKey: true })
    expect(x()).toBe(40)
    field.remove()

    key(document.body, { key: 'z', ctrlKey: true })
    await flushPromises()
    expect(x()).toBe(0)
    key(document.body, { key: 'y', ctrlKey: true })
    await flushPromises()
    expect(x()).toBe(40)
    key(document.body, { key: 'z', ctrlKey: true })
    await flushPromises()
    key(document.body, { key: 'Z', ctrlKey: true, shiftKey: true })
    await flushPromises()
    expect(x()).toBe(40)
    wrapper.unmount()
  })
})
