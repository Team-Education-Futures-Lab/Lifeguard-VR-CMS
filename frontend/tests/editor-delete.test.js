import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { deleteConfirmation } from '../src/lib/courseDelete'
import { ui } from '../src/lib/ui'
import { docs } from './editorHarness'
import { jsonResponse } from './helpers'
import { mountCourseEditor, publication } from './publishHarness'

// Deleting a course with the red trash button in the bar of the editor (specs/018 US4, FR-014 – FR-019).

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
    wrapper.vm.$.setupState.course.name = 'Nog niet opgeslagen'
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

  it('stays in the editor with the changes after "Annuleren"', async () => {
    const { wrapper, calls } = await mountCourseEditor(live())
    wrapper.vm.$.setupState.course.name = 'Nog niet opgeslagen'
    await flushPromises()
    await chooseDelete(wrapper)
    ui.confirm.resolve(false)
    await flushPromises()
    expect(calls.some((c) => c.action === 'DELETE')).toBe(false)
    expect(path(wrapper)).toBe('/courses/12')
    expect(wrapper.vm.$.setupState.course.name).toBe('Nog niet opgeslagen')
  })

  it('has a trash button between redo and the completeness status, not while saving or publishing (FR-019)', async () => {
    const { wrapper } = await mountCourseEditor(live())
    const right = [...wrapper.get('.right').element.children]
    const at = right.indexOf(wrapper.get('[data-test="delete-course"]').element)
    expect(right[at - 1].getAttribute('title')).toBe('Opnieuw (Ctrl+Y)')
    expect(right[at + 1].classList).toContain('completeness')
    const trash = wrapper.get('[data-test="delete-course"]')
    expect(trash.attributes('aria-label')).toBe('Cursus verwijderen')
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
})
