import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { ui } from '../src/lib/ui'
import { docs } from './editorHarness'
import { jsonResponse } from './helpers'
import { choose, mountCourseEditor, publication } from './publishHarness'

// "Publiceren" and "Bijwerken" in the editor (specs/006 US1, US2, FR-007, specs/021 US1, research R4).

beforeEach(() => ui.toasts.splice(0))

/** A complete course: a video step that is start and end. */
const complete = () => docs.doc(docs.video({ isStart: true }))
const withStatus = (doc, status, versionNumber = 1) => ({ ...doc, status, publication: publication(versionNumber), lastPublishedVersionNumber: versionNumber })

const dialog = (wrapper) => wrapper.find('[data-test="publish-dialog"]')

describe('the confirmation (FR-003)', () => {
  it('says what happens the first time, and cancelling changes nothing', async () => {
    const { wrapper, calls } = await mountCourseEditor(complete())
    await choose(wrapper, 'publish')
    expect(dialog(wrapper).attributes('data-mode')).toBe('confirm')
    expect(dialog(wrapper).text()).toContain('Cursus publiceren?')
    expect(dialog(wrapper).text()).toContain('De cursus komt op de VR-brillen van jullie organisatie.')
    expect(wrapper.get('[data-test="publish-confirm"]').text()).toBe('Publiceren')
    await wrapper.get('[data-test="publish-cancel"]').trigger('click')
    expect(dialog(wrapper).exists()).toBe(false)
    expect(calls.filter((c) => c.action === 'publish')).toEqual([])
  })

  it.each([
    ['private', 'Andere organisaties zien deze cursus niet.'],
    ['selective', 'De gekozen organisaties zien hem ook in de cursusbibliotheek.'],
    ['public', 'Alle organisaties zien hem ook in de cursusbibliotheek.'],
  ])('says who else sees it with %s, without a choice', async (visibility, text) => {
    const { wrapper } = await mountCourseEditor({ ...complete(), availability: { visibility, accessOrganisations: [] } })
    await choose(wrapper, 'publish')
    expect(dialog(wrapper).get('[data-test="library-note"]').text()).toBe(text)
    expect(dialog(wrapper).find('input').exists()).toBe(false)
  })

  it('is not asked for "Bijwerken" (clarification 1)', async () => {
    const next = withStatus({ ...complete(), draftVersionNumber: 2 }, 'published', 4)
    const { wrapper, calls } = await mountCourseEditor(withStatus(complete(), 'published_changed', 3), { publish: () => jsonResponse(200, next) })
    await choose(wrapper, 'publish')
    expect(dialog(wrapper).exists()).toBe(false)
    expect(calls.filter((c) => c.action === 'publish')).toHaveLength(1)
    expect(wrapper.emitted('published')).toEqual([[next, 'Bijgewerkt naar versie 4']])
  })
})

describe('saving first (specs/021 FR-004)', () => {
  const actions = (calls) => calls.map((c) => c.action).filter((a) => ['PUT', 'details', 'publish'].includes(a))

  it('saves blocks and a title that was just typed, and then publishes without an availability', async () => {
    const doc = withStatus(complete(), 'published')
    const { wrapper, calls } = await mountCourseEditor(doc, {
      PUT: (body) => jsonResponse(200, { ...doc, name: body.name, status: 'published_changed' }),
      publish: () => jsonResponse(200, { ...doc, draftVersionNumber: 2, publication: publication(2) }),
    })
    const { course } = wrapper.vm.$.setupState
    course.nodes[0].videoId = 8
    course.name = 'Net getypt'
    await flushPromises()
    await choose(wrapper, 'publish')
    expect(actions(calls)).toEqual(['PUT', 'publish'])
    expect(calls.find((c) => c.action === 'PUT').body.name).toBe('Net getypt')
    expect(calls.find((c) => c.action === 'publish').body ?? {}).toEqual({})
  })

  it('sends nothing to the headsets when saving fails', async () => {
    const { wrapper, calls } = await mountCourseEditor(withStatus(complete(), 'published'), { PUT: () => jsonResponse(500, {}) })
    wrapper.vm.$.setupState.course.nodes[0].videoId = 8
    await flushPromises()
    await choose(wrapper, 'publish')
    expect(actions(calls)).toEqual(['PUT'])
    expect(ui.toasts.map((t) => t.message)).toContain('De cursus is niet opgeslagen. Probeer het opnieuw.')
  })

  it('saves also when messages keep the course from being published', async () => {
    const doc = docs.doc(docs.video({ isStart: true, videoId: null, video: null }))
    const { wrapper, calls } = await mountCourseEditor(doc, { PUT: () => jsonResponse(200, doc) })
    wrapper.vm.$.setupState.course.nodes[0].x = 99
    await flushPromises()
    await choose(wrapper, 'publish')
    expect(actions(calls)).toEqual(['PUT'])
    expect(dialog(wrapper).attributes('data-mode')).toBe('issues')
  })

  it('says "Alles is al bijgewerkt" when there turns out to be nothing new', async () => {
    const doc = withStatus(complete(), 'published')
    const { wrapper, calls } = await mountCourseEditor(doc, { PUT: () => jsonResponse(200, doc) })
    wrapper.vm.$.setupState.course.nodes[0].videoId = 8
    await flushPromises()
    await choose(wrapper, 'publish')
    expect(actions(calls)).toEqual(['PUT'])
    expect(wrapper.get('[data-test="saved-flash"]').text()).toBe('Alles is al bijgewerkt')
  })

  it('holds the canvas and the buttons while it is busy, so nothing gets lost (R4)', async () => {
    const doc = withStatus(complete(), 'published')
    let answer
    const { wrapper } = await mountCourseEditor(doc, { PUT: () => new Promise((resolve) => (answer = () => resolve(jsonResponse(200, doc)))) })
    const { course } = wrapper.vm.$.setupState
    course.nodes[0].videoId = 8
    await flushPromises()
    await choose(wrapper, 'publish')
    expect(wrapper.get('.stage').attributes('inert')).toBeDefined()
    expect(wrapper.get('[data-test="publish"]').text()).toContain('Bezig…')
    for (const name of ['course-menu', 'publish', 'publish-menu', 'availability-button', 'save']) {
      expect(wrapper.get(`[data-test="${name}"]`).attributes('disabled'), name).toBeDefined()
    }
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }))
    expect(course.nodes[0].videoId).toBe(8)
    answer()
    await flushPromises()
    expect(wrapper.get('.stage').attributes('inert')).toBeUndefined()
  })
})

describe('after publishing', () => {
  it('hands the new draft to the view, with "Gepubliceerd als versie 1"', async () => {
    const next = withStatus({ ...complete(), draftVersionNumber: 2 }, 'published')
    const { wrapper, calls } = await mountCourseEditor(complete(), { publish: () => jsonResponse(200, next) })
    await choose(wrapper, 'publish')
    await wrapper.get('[data-test="publish-confirm"]').trigger('click')
    await flushPromises()
    expect(wrapper.emitted('published')).toEqual([[next, 'Gepubliceerd als versie 1']])
    // Nothing unsaved, so nothing to save first.
    expect(calls.map((c) => c.action).filter((a) => a !== 'GET' && a !== 'organisations')).toEqual(['publish'])
  })

  it('shows the message it was given right away (after the view loaded the new draft)', async () => {
    const { wrapper } = await mountCourseEditor(withStatus(complete(), 'published'), {}, { notice: 'Gepubliceerd als versie 1' })
    expect(wrapper.get('[data-test="saved-flash"]').text()).toBe('Gepubliceerd als versie 1')
    expect(wrapper.get('[data-test="publish-control"]').attributes('data-state')).toBe('current')
  })

  it('shows an error and changes nothing when the request fails', async () => {
    const { wrapper } = await mountCourseEditor(complete(), {
      publish: () => jsonResponse(500, { error: { code: 'internal_error', message: 'Er ging iets mis.' } }),
    })
    await choose(wrapper, 'publish')
    await wrapper.get('[data-test="publish-confirm"]').trigger('click')
    await flushPromises()
    expect(ui.toasts.map((t) => t.message)).toContain('Publiceren is niet gelukt. Probeer het opnieuw.')
    expect(wrapper.emitted('published')).toBeUndefined()
  })

  it('has its own message when updating fails', async () => {
    const { wrapper } = await mountCourseEditor(withStatus(complete(), 'published_changed'), { publish: () => jsonResponse(500, {}) })
    await choose(wrapper, 'publish')
    expect(ui.toasts.map((t) => t.message)).toContain('Bijwerken is niet gelukt. Probeer het opnieuw.')
  })
})

describe('"Nog niet klaar om te publiceren" (US2, FR-007, verbeterronde V1)', () => {
  const incomplete = () => docs.doc(docs.video({ isStart: true, videoId: null, video: null }))

  it('opens straight away with the messages of the editor, grouped as "nog te doen", without a request', async () => {
    const { wrapper, calls } = await mountCourseEditor(incomplete())
    await choose(wrapper, 'publish')
    expect(dialog(wrapper).attributes('data-mode')).toBe('issues')
    expect(dialog(wrapper).text()).toContain('Nog niet klaar om te publiceren')
    expect(dialog(wrapper).find('[data-group="videos"] [data-test="group-head"]').text()).toContain('Videoblokken zonder video')
    expect(dialog(wrapper).findAll('[data-test="todo-item"] .msg').map((i) => i.text())).toEqual(['Kies een video'])
    expect(calls.filter((c) => c.action === 'publish')).toEqual([])
  })

  it('closes and opens the step when a message is clicked', async () => {
    const { wrapper } = await mountCourseEditor(incomplete())
    await choose(wrapper, 'publish')
    await dialog(wrapper).get('[data-test="todo-item"]').trigger('click')
    expect(dialog(wrapper).exists()).toBe(false)
  })

  it('shows the messages of the server', async () => {
    const doc = complete()
    const stepId = doc.steps[0].id
    const { wrapper } = await mountCourseEditor(doc, {
      publish: () =>
        jsonResponse(422, {
          error: {
            code: 'course_incomplete',
            message: 'De cursus is nog niet klaar om te publiceren.',
            issues: [{ code: 'videoUnavailable', message: 'Video niet meer beschikbaar: kies een andere.', stepId }],
          },
        }),
    })
    await choose(wrapper, 'publish')
    await wrapper.get('[data-test="publish-confirm"]').trigger('click')
    await flushPromises()
    expect(dialog(wrapper).attributes('data-mode')).toBe('issues')
    expect(dialog(wrapper).get('[data-test="todo-item"]').text()).toContain('Video niet meer beschikbaar: kies een andere.')
    await wrapper.get('[data-test="publish-close"]').trigger('click')
    expect(dialog(wrapper).exists()).toBe(false)
  })
})

describe('an own copy of a taken-over course (specs/011 FR-012, FR-013)', () => {
  const copy = () => ({ ...complete(), basedOn: { courseName: 'Redden', ownerName: 'Brandweer Noord' } })

  it('has no availability choice and sends none', async () => {
    const { wrapper, calls } = await mountCourseEditor(copy(), { publish: () => jsonResponse(200, { ...copy(), status: 'published', publication: publication(1), lastPublishedVersionNumber: 1 }) })
    await choose(wrapper, 'publish')
    expect(dialog(wrapper).find('[data-test="copy-not-shared"]').text()).toBe('Een aangepaste cursus is alleen voor jouw organisatie en kan niet gedeeld worden.')
    expect(dialog(wrapper).find('input[type="radio"]').exists()).toBe(false)
    expect(dialog(wrapper).find('[data-test="library-note"]').exists()).toBe(false)
    await wrapper.get('[data-test="publish-confirm"]').trigger('click')
    await flushPromises()
    const [sent] = calls.filter((c) => c.action === 'publish')
    expect(sent.body?.visibility).toBeUndefined()
  })
})
