import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ui } from '../src/lib/ui'
import { docs } from './editorHarness'
import { jsonResponse } from './helpers'
import { mountCourseEditor, pickAvailability, publication } from './publishHarness'

// Title and description are saved by themselves, apart from the blocks (specs/021 US2, FR-023 –
// FR-029, contracts/api.md).

beforeEach(() => {
  vi.useFakeTimers()
  ui.toasts.splice(0)
})
let wrapper
afterEach(() => {
  wrapper?.unmount()
  vi.useRealTimers()
})

const base = (extra = {}) => ({ ...docs.doc(docs.video({ isStart: true })), ...extra })
const live = (extra = {}) => base({ status: 'published', publication: publication(1), lastPublishedVersionNumber: 1, ...extra })
/** Answers a details request the way the server does. */
const details = (doc, extra = {}) => (body) => jsonResponse(200, { ...doc, name: body.name.trim(), description: body.description.trim(), ...extra })

async function mountWith(doc, routes) {
  const result = await mountCourseEditor(doc, routes)
  wrapper = result.wrapper
  const { course, ed } = wrapper.vm.$.setupState
  return { ...result, course, ed, sent: (action) => result.calls.filter((c) => c.action === action).map((c) => c.body) }
}
async function wait(ms = 800) {
  await flushPromises()
  await vi.advanceTimersByTimeAsync(ms)
  await flushPromises()
}
const save = () => wrapper.get('[data-test="save"]')

describe('saving by itself', () => {
  it('sends the title without the blocks, which stay unsaved', async () => {
    const doc = base()
    const { course, ed, sent } = await mountWith(doc, { details: details(doc) })
    course.nodes[0].x = 99
    course.name = 'Nieuwe titel '
    await wait()
    expect(sent('details')).toEqual([{ draftVersionNumber: 1, name: 'Nieuwe titel', description: 'Diep bad' }])
    expect(sent('PUT')).toEqual([])
    expect(ed.detailsDirty).toBe(false)
    expect(ed.blocksDirty).toBe(true)
    expect(course.name).toBe('Nieuwe titel ')
    expect(save().attributes('disabled')).toBeUndefined()
  })

  it('sends the last saved description while that field is empty', async () => {
    const doc = base()
    const { course, sent } = await mountWith(doc, { details: details(doc) })
    course.description = ''
    course.name = 'Nieuwe titel'
    await wait()
    expect(sent('details')).toEqual([{ draftVersionNumber: 1, name: 'Nieuwe titel', description: 'Diep bad' }])
  })

  it('never sends an empty title', async () => {
    const { course, sent } = await mountWith(base())
    course.name = '  '
    await wait()
    expect(sent('details')).toEqual([])
  })

  it('takes over the publication status, not the availability or the blocks (FR-018, FR-029)', async () => {
    const doc = live()
    const { course, ed } = await mountWith(doc, {
      details: details(doc, { status: 'published_changed', availability: { visibility: 'public', accessOrganisations: [] }, steps: [] }),
    })
    course.name = 'Nieuwe titel'
    await wait()
    expect(ed.publication.status).toBe('published_changed')
    expect(ed.availability.visibility).toBe('private')
    expect(course.nodes).toHaveLength(1)
  })

  it('does not change "Opslaan" while typing the title', async () => {
    const doc = base()
    const { course } = await mountWith(doc, { details: details(doc) })
    course.name = 'Nieuwe titel'
    await flushPromises()
    expect(save().attributes('disabled')).toBeDefined()
  })
})

describe('together with "Opslaan"', () => {
  it('a late answer to "Opslaan" does not put back the availability', async () => {
    const doc = base()
    let answer
    const { course, ed } = await mountWith(doc, {
      PUT: () => new Promise((resolve) => (answer = () => resolve(jsonResponse(200, { ...doc, steps: [{ ...doc.steps[0], positionX: 99 }] })))),
      availability: () => jsonResponse(200, { ...doc, availability: { visibility: 'public', accessOrganisations: [] } }),
    })
    course.nodes[0].x = 99
    await flushPromises()
    await save().trigger('click')
    await flushPromises()
    await pickAvailability(wrapper, 'public')
    expect(ed.availability.visibility).toBe('public')
    answer()
    await flushPromises()
    expect(ed.blocksDirty).toBe(false)
    expect(ed.availability.visibility).toBe('public')
  })

  it('waits for "Opslaan" and then sends the last title', async () => {
    const doc = base()
    let answer
    const { course, sent } = await mountWith(doc, {
      PUT: () => new Promise((resolve) => (answer = () => resolve(jsonResponse(200, doc)))),
      details: details(doc),
    })
    course.nodes[0].x = 99
    await flushPromises()
    await save().trigger('click')
    await flushPromises()
    course.name = 'Laatste titel'
    await wait()
    expect(sent('details')).toEqual([])
    answer()
    await flushPromises()
    expect(sent('details').map((b) => b.name)).toEqual(['Laatste titel'])
  })
})

describe('when it fails', () => {
  it('keeps the text, says so, and "Opslaan" saves it after all', async () => {
    const doc = base()
    const { course, ed, sent } = await mountWith(doc, {
      details: () => jsonResponse(500, { error: { code: 'internal_error', message: 'Er ging iets mis.' } }),
      PUT: (body) => jsonResponse(200, { ...doc, name: body.name }),
    })
    course.name = 'Nieuwe titel'
    await wait()
    expect(course.name).toBe('Nieuwe titel')
    expect(ui.toasts.map((t) => t.message)).toEqual(['De titel en beschrijving zijn niet opgeslagen. Probeer het opnieuw.'])
    expect(save().attributes('disabled')).toBeUndefined()
    await save().trigger('click')
    await flushPromises()
    expect(sent('PUT')[0].name).toBe('Nieuwe titel')
    expect(ed.dirty).toBe(false)
  })

  // A click on "Opslaan" first takes the focus out of the title, and that tries again: the button may
  // not go off then, or the click is lost.
  it('"Opslaan" stays on during another try, until it is saved', async () => {
    const answers = []
    const doc = base()
    const { course, ed } = await mountWith(doc, { details: () => new Promise((resolve) => answers.push(resolve)) })
    course.name = 'Nieuwe titel'
    await wait()
    answers.shift()(jsonResponse(500, { error: { code: 'internal_error', message: 'Er ging iets mis.' } }))
    await flushPromises()
    ed.flushDetails()
    await flushPromises()
    expect(ed.detailsState).toBe('saving')
    expect(save().text()).toBe('Opslaan')
    expect(save().attributes('disabled')).toBeUndefined()
    answers.shift()(jsonResponse(200, { ...doc, name: 'Nieuwe titel' }))
    await flushPromises()
    expect(save().attributes('disabled')).toBeDefined()
    course.name = 'Nog nieuwer'
    await flushPromises()
    expect(save().attributes('disabled')).toBeDefined()
  })

  it('shows the window and stops when a colleague published meanwhile', async () => {
    const message = 'Deze cursus is intussen gepubliceerd. Laad de pagina opnieuw om verder te werken.'
    const { course, sent } = await mountWith(base(), { details: () => jsonResponse(409, { error: { code: 'draft_replaced', message } }) })
    course.name = 'Nieuwe titel'
    await wait()
    expect(wrapper.get('[data-test="draft-replaced"]').text()).toContain(message)
    course.name = 'Nog nieuwer'
    await wait(2000)
    expect(sent('details')).toHaveLength(1)
    expect(ui.toasts).toEqual([])
  })
})
