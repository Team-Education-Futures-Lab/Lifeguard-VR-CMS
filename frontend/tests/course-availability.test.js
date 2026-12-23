import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import CourseAvailability from '../src/components/CourseAvailability.vue'
import { ui } from '../src/lib/ui'
import { jsonResponse } from './helpers'

// The availability of an own course, changed on its card (specs/024 research R5, contracts/ui.md § 4).

const ORGS = [
  { id: 4, name: 'Brandweer Noord' },
  { id: 5, name: 'Zwembad B' },
]
const COURSE = { id: 12, name: 'Redden', visibility: 'private', basedOn: null }
const doc = (visibility, extra = {}) => ({
  id: 12,
  availability: { visibility, accessOrganisations: visibility === 'selective' ? [ORGS[1]] : [] },
  receivers: [],
  publication: { versionNumber: 1 },
  ...extra,
})
const refuse = (status, code, more = {}) => jsonResponse(status, { error: { code, message: 'Van de server.', ...more } })

let wrapper
let puts
/** `get`, `put` and `organisations` answer the three requests. */
function mountIt(course = {}, { get = () => jsonResponse(200, doc(course.visibility ?? 'private')), put, organisations } = {}, props = {}) {
  puts = []
  globalThis.fetch.mockImplementation(async (url, options = {}) => {
    if (url === '/api/organisation/organisations') return organisations ? organisations() : jsonResponse(200, { organisations: ORGS })
    if (options.method === 'PUT') {
      const body = JSON.parse(options.body)
      puts.push(body)
      return put ? put(body) : jsonResponse(200, doc(body.visibility))
    }
    return get()
  })
  wrapper = mount(CourseAvailability, {
    props: { course: { ...COURSE, ...course }, ...props },
    global: { stubs: { teleport: true } },
    attachTo: document.body,
  })
}
const find = (name) => wrapper.find(`[data-test="${name}"]`)
async function click(name) {
  await find(name).trigger('click')
  await flushPromises()
}
async function pick(value) {
  await find('availability-button').trigger('click')
  await click(`pick-${value}`)
}
const messages = () => ui.toasts.map((t) => t.message)
beforeEach(() => (ui.toasts.length = 0))
afterEach(() => wrapper?.unmount())

describe('CourseAvailability', () => {
  it('is a button with the name of the course in its accessible name', () => {
    mountIt()
    expect(find('availability-button').text()).toBe('Privé')
    expect(find('availability-button').attributes('aria-label')).toBe('Beschikbaarheid van Redden: Privé, wijzigen')
  })

  it('saves "Publiek" at once', async () => {
    mountIt()
    await pick('public')
    expect(puts).toEqual([{ visibility: 'public', accessOrganisationIds: [], acknowledgedVideoIds: [] }])
    expect(wrapper.emitted('changed').at(-1)).toEqual(['public'])
    expect(messages()).toEqual(['Beschikbaarheid opgeslagen'])
  })

  it('does nothing when the setting stays the same', async () => {
    mountIt({ visibility: 'public' })
    await pick('public')
    expect(globalThis.fetch).not.toHaveBeenCalled()
  })

  it('asks for the organisations with "Selectief", with the current ones ticked', async () => {
    mountIt({ visibility: 'selective' })
    await pick('selective')
    expect(find('availability-dialog').text()).toContain('Jouw organisatie houdt altijd toegang.')
    expect(find('organisation-5').element.checked).toBe(true)
    expect(find('organisation-4').element.checked).toBe(false)
    await find('organisation-5').setValue(false)
    expect(find('availability-save').attributes('disabled')).toBeDefined()
    await find('organisation-5').setValue(true)
    await find('organisation-4').setValue(true)
    await click('availability-save')
    expect(puts).toEqual([{ visibility: 'selective', accessOrganisationIds: [4, 5], acknowledgedVideoIds: [] }])
  })

  it('restricts without a question when nobody took the course over', async () => {
    mountIt({ visibility: 'public' })
    await pick('private')
    expect(find('restrict-question').exists()).toBe(false)
    expect(puts).toHaveLength(1)
    expect(wrapper.emitted('changed').at(-1)).toEqual(['private'])
  })

  it('asks first when a receiver loses access, also when the card was out of date', async () => {
    mountIt({ visibility: 'selective' }, { get: () => jsonResponse(200, doc('public', { receivers: ORGS })) })
    await pick('private')
    expect(find('restrict-question').text()).toContain('2 organisaties hebben deze cursus overgenomen.')
    expect(puts).toEqual([])
    await click('restrict-cancel')
    expect(puts).toEqual([])
    expect(find('availability-dialog').exists()).toBe(false)
    await pick('private')
    await click('restrict-confirm')
    expect(puts).toHaveLength(1)
    expect(wrapper.emitted('changed').at(-1)).toEqual(['private'])
  })

  it('does not ask for a course that is not live: nobody saw it', async () => {
    mountIt({ visibility: 'public' }, { get: () => jsonResponse(200, doc('public', { publication: null })) })
    await pick('private')
    expect(find('restrict-question').exists()).toBe(false)
    expect(puts).toHaveLength(1)
  })

  it('asks the existing question about videos that are not shared', async () => {
    mountIt({}, {
      put: (body) => (body.acknowledgedVideoIds.length ? jsonResponse(200, doc('public')) : refuse(409, 'shared_videos_warning', { videos: [{ id: 7, name: 'Bad', visibility: 'private' }] })),
    })
    await pick('public')
    await click('warning-continue')
    expect(puts.map((b) => b.acknowledgedVideoIds)).toEqual([[], [7]])
    expect(wrapper.emitted('changed').at(-1)).toEqual(['public'])
  })

  it.each([
    ['the course', { get: () => refuse(500, 'internal_error') }],
    ['the organisations', { organisations: () => refuse(500, 'internal_error') }],
    ['anything at all', { get: () => Promise.reject(new TypeError('Failed to fetch')) }],
  ])('saves nothing when %s cannot be loaded', async (_, answers) => {
    mountIt({ visibility: 'public' }, answers)
    await pick('private')
    expect(puts).toEqual([])
    expect(messages()).toEqual(['Aanpassen lukt nu niet. Probeer het later opnieuw.'])
    expect(wrapper.emitted('changed')).toBeUndefined()
  })

  it('keeps the old setting when saving fails', async () => {
    mountIt({}, { put: () => refuse(500, 'internal_error') })
    await pick('public')
    expect(messages()).toEqual(['Opslaan is niet gelukt. Probeer het opnieuw.'])
    expect(wrapper.emitted('changed') ?? []).not.toContainEqual(['public'])
  })

  it.each([
    ['before the choice', { get: () => refuse(404, 'not_found') }],
    ['while saving', { put: () => refuse(404, 'not_found') }],
  ])('tells that a colleague deleted the course %s', async (_, answers) => {
    mountIt({}, answers)
    await pick('public')
    expect(wrapper.emitted('gone')).toHaveLength(1)
    expect(messages()).toEqual([])
  })

  it('cannot be changed for an own copy, and quickly says why (specs/027 US5)', async () => {
    mountIt({ basedOn: { courseName: 'Redden', ownerName: 'Brandweer Noord' } })
    const button = find('availability-button')
    expect(button.attributes()).toMatchObject({
      'aria-disabled': 'true',
      'aria-label': 'Beschikbaarheid van Redden: Privé',
    })
    expect(button.attributes('title')).toBeUndefined()
    const tip = document.getElementById(button.attributes('aria-describedby'))
    expect(tip.textContent).toBe('Een aangepaste cursus is alleen voor jouw organisatie en kan niet gedeeld worden.')
    await button.trigger('click')
    expect(find('availability-menu').exists()).toBe(false)
  })

  it('has no "Selectief" without other organisations', async () => {
    mountIt({}, {}, { selectiveDisabled: true })
    await find('availability-button').trigger('click')
    expect(find('pick-selective').attributes('aria-disabled')).toBe('true')
    expect(find('no-other-organisations').text()).toBe('Er zijn nog geen andere organisaties.')
  })
})
