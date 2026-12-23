import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteConfirmation } from '../src/lib/courseDelete'
import { ui } from '../src/lib/ui'
import { docs } from './editorHarness'
import { jsonResponse } from './helpers'
import { mountCourseEditor, publication } from './publishHarness'

// Deleting a course with the red button in the title menu of the editor (specs/018 US4, FR-014 – FR-019,
// specs/021 US3).

const RECEIVERS = [{ id: 4, name: 'Brandweer Noord' }, { id: 5, name: 'Zwembad B' }]
const live = () => ({
  ...docs.doc(docs.video({ isStart: true })),
  status: 'published',
  publication: publication(1),
  lastPublishedVersionNumber: 1,
  availability: { visibility: 'public', accessOrganisations: [] },
  receivers: RECEIVERS,
})

beforeEach(() => {
  ui.confirm = null
  ui.toasts.splice(0)
})

async function chooseDelete(wrapper) {
  await wrapper.get('[data-test="course-menu"]').trigger('click')
  await wrapper.get('[data-test="delete-course"]').trigger('click')
  await flushPromises()
}
const path = (wrapper) => wrapper.vm.$router.currentRoute.value.fullPath

describe('deleting from the editor', () => {
  it('asks with the same confirmation as "Mijn cursussen", for the state of the editor', async () => {
    const { wrapper } = await mountCourseEditor(live())
    await chooseDelete(wrapper)
    expect(ui.confirm).toMatchObject(deleteConfirmation({ name: 'Redding', status: 'published', visibility: 'public', receiverCount: 2 }))
    ui.confirm.resolve(false)
  })

  it('deletes and goes to "Mijn cursussen", without asking about unsaved changes', async () => {
    const { wrapper, calls } = await mountCourseEditor(live(), { DELETE: () => new Response(null, { status: 204 }) })
    wrapper.vm.$.setupState.course.nodes[0].x = 99
    await flushPromises()
    await chooseDelete(wrapper)
    ui.confirm.resolve(true)
    await flushPromises()
    expect(calls.filter((c) => c.action === 'DELETE')).toHaveLength(1)
    expect(path(wrapper)).toBe('/course-library?tab=mine')
    // Only the delete confirmation was asked, no question about unsaved changes.
    expect(ui.confirm).toBe(null)
    expect(ui.toasts.map((t) => t.message)).toContain('Cursus verwijderd')
  })

  it('stays in the editor with the changes and the selected step after "Annuleren"', async () => {
    const { wrapper, calls } = await mountCourseEditor(live())
    const { course, ed } = wrapper.vm.$.setupState
    ed.select(course.nodes[0].id)
    wrapper.vm.$.setupState.course.name = 'Nog niet opgeslagen'
    await flushPromises()
    await chooseDelete(wrapper)
    ui.confirm.resolve(false)
    await flushPromises()
    expect(calls.some((c) => c.action === 'DELETE')).toBe(false)
    expect(path(wrapper)).toBe('/courses/12')
    expect(wrapper.vm.$.setupState.course.name).toBe('Nog niet opgeslagen')
    expect(course.nodes).toHaveLength(1)
    expect(ed.selectedId).toBe(course.nodes[0].id)
  })

  it('is a red button with its text in the title menu, off while saving or publishing (specs/021 FR-021, FR-022)', async () => {
    const { wrapper } = await mountCourseEditor(live())
    expect(wrapper.find('[data-test="delete-course"]').exists()).toBe(false)
    await wrapper.get('[data-test="course-menu"]').trigger('click')
    const trash = wrapper.get('[data-test="delete-course"]')
    expect(trash.text()).toBe('Cursus verwijderen')
    expect(trash.classes()).toContain('btn-danger-solid')
    expect(trash.find('svg').exists()).toBe(true)
    expect(trash.attributes('disabled')).toBeUndefined()
    wrapper.vm.$.setupState.ed.saving = true
    await flushPromises()
    expect(trash.attributes('disabled')).toBeDefined()
    wrapper.vm.$.setupState.ed.saving = false
    wrapper.vm.$.setupState.ed.publishing = true
    await flushPromises()
    expect(trash.attributes('disabled')).toBeDefined()
  })

  it('stays in the editor and shows the message when deleting fails', async () => {
    const { wrapper } = await mountCourseEditor(live(), {
      DELETE: () => jsonResponse(404, { error: { code: 'not_found', message: 'Deze cursus bestaat niet meer.' } }),
    })
    await chooseDelete(wrapper)
    ui.confirm.resolve(true)
    await flushPromises()
    expect(path(wrapper)).toBe('/courses/12')
    expect(ui.toasts.map((t) => t.message)).toContain('Deze cursus bestaat niet meer.')
  })

  it('never saves a title that was just typed on a deleted course', async () => {
    vi.useFakeTimers()
    const { wrapper, calls } = await mountCourseEditor(live(), { DELETE: () => new Response(null, { status: 204 }) })
    await wrapper.get('[data-test="course-menu"]').trigger('click')
    await wrapper.get('[data-test="settings-name"]').setValue('Net getypt')
    await wrapper.get('[data-test="delete-course"]').trigger('click')
    const before = calls.filter((c) => c.action === 'details').length
    ui.confirm.resolve(true)
    await flushPromises()
    wrapper.vm.$.setupState.course.name = 'Nog later'
    await vi.advanceTimersByTimeAsync(3000)
    expect(calls.filter((c) => c.action === 'details')).toHaveLength(before)
    vi.useRealTimers()
  })

  it('saves the title after all when deleting fails', async () => {
    vi.useFakeTimers()
    const { wrapper, calls } = await mountCourseEditor(live(), {
      DELETE: () => jsonResponse(500, { error: { code: 'internal_error', message: 'Er ging iets mis.' } }),
      details: (body) => jsonResponse(200, { ...live(), name: body.name }),
    })
    await chooseDelete(wrapper)
    wrapper.vm.$.setupState.course.name = 'Net getypt'
    ui.confirm.resolve(true)
    await flushPromises()
    await vi.advanceTimersByTimeAsync(1000)
    expect(calls.filter((c) => c.action === 'details').map((c) => c.body.name)).toEqual(['Net getypt'])
    vi.useRealTimers()
  })
})
