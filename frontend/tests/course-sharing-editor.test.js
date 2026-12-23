import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import AvailabilityPicker from '../src/components/AvailabilityPicker.vue'
import SharedVideosWarningDialog from '../src/components/SharedVideosWarningDialog.vue'
import { ui } from '../src/lib/ui'
import { docs } from './editorHarness'
import { jsonResponse } from './helpers'
import { choose, mountCourseEditor, publication, pickAvailability } from './publishHarness'

// Sharing a course from the editor (specs/009 US1, US3, US4, US5, contracts/ui.md).

beforeEach(() => ui.toasts.splice(0))

const complete = (availability) => ({ ...docs.doc(docs.video({ isStart: true })), ...(availability ? { availability } : {}) })
const live = (availability, status = 'published_changed') => ({
  ...complete(availability),
  status,
  publication: publication(2),
  lastPublishedVersionNumber: 2,
})
const PUBLIC = { visibility: 'public', accessOrganisations: [] }
const dialog = (wrapper) => wrapper.find('[data-test="publish-dialog"]')
const confirmPublish = async (wrapper) => {
  await wrapper.get('[data-test="publish-confirm"]').trigger('click')
  await flushPromises()
}
const warning = { error: { code: 'shared_videos_warning', message: "Deze cursus bevat video's die niet Publiek zijn.", videos: [{ id: 7, name: 'Eigen video' }, { id: 9, name: 'Van B' }] } }

describe('AvailabilityPicker', () => {
  it('speaks of a course in the course library with subject "course", and of a video otherwise', () => {
    const value = { visibility: 'private', accessOrganisationIds: [] }
    const course = mount(AvailabilityPicker, { props: { modelValue: value, idPrefix: 'c', subject: 'course', organisations: [{ id: 5, name: 'Zwembad B' }] } })
    expect(course.text()).toContain('Alle organisaties zien deze cursus in de cursusbibliotheek.')
    expect(course.text()).toContain('Alleen jouw organisatie ziet deze cursus.')
    expect(course.text()).toContain('Jouw eigen organisatie en de organisaties die je kiest. Jouw organisatie houdt altijd toegang.')
    const video = mount(AvailabilityPicker, { props: { modelValue: value, idPrefix: 'v' } })
    expect(video.text()).toContain('Alle organisaties kunnen deze video zien.')
    // The same names everywhere (specs/023 FR-039).
    const names = (w) => w.findAll('.option-label').map((l) => l.text())
    expect(names(course)).toEqual(['Publiek', 'Selectief', 'Privé'])
    expect(names(video)).toEqual(['Publiek', 'Selectief', 'Privé'])
  })
})

describe('the warning about restricted videos (US3)', () => {
  it('lists the videos, says what it means, and is an alert dialog', () => {
    const wrapper = mount(SharedVideosWarningDialog, { props: { videos: warning.error.videos }, global: { stubs: { teleport: true } } })
    const box = wrapper.get('[data-test="shared-videos-warning"]')
    expect(box.attributes('role')).toBe('alertdialog')
    expect(box.text()).toContain("Video's die niet Publiek zijn")
    expect(box.text()).toContain('mogen deze video\'s binnen de cursus gebruiken als ze de cursus overnemen')
    expect(wrapper.findAll('[data-test="warning-video"]').map((li) => li.text())).toEqual(['Eigen video', 'Van B'])
  })

  it('"Doorgaan" only confirms the videos (specs/021 R4)', async () => {
    let first = true
    const { wrapper, calls } = await mountCourseEditor(complete(PUBLIC), {
      publish: () => {
        if (first) {
          first = false
          return jsonResponse(409, warning)
        }
        return jsonResponse(200, { ...live(PUBLIC, 'published'), draftVersionNumber: 2 })
      },
    })
    await choose(wrapper, 'publish')
    await confirmPublish(wrapper)
    expect(wrapper.findAll('[data-test="warning-video"]')).toHaveLength(2)
    await wrapper.get('[data-test="warning-continue"]').trigger('click')
    await flushPromises()
    expect(calls.filter((c) => c.action === 'publish').map((c) => c.body ?? {})).toEqual([{}, { acknowledgedVideoIds: [7, 9] }])
    expect(wrapper.emitted('published')).toHaveLength(1)
  })

  it('"Annuleren" stops, without another window', async () => {
    const { wrapper, calls } = await mountCourseEditor(complete(PUBLIC), { publish: () => jsonResponse(409, warning) })
    await choose(wrapper, 'publish')
    await confirmPublish(wrapper)
    await wrapper.get('[data-test="warning-cancel"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-test="shared-videos-warning"]').exists()).toBe(false)
    expect(dialog(wrapper).exists()).toBe(false)
    expect(calls.filter((c) => c.action === 'publish')).toHaveLength(1)
  })
})

describe('"Beschikbaarheid wijzigen" (US4)', () => {
  it('of a course that is not live never asks about losing access (specs/020 FR-016)', async () => {
    const { wrapper, calls } = await mountCourseEditor(complete(PUBLIC), { availability: () => jsonResponse(200, complete()) })
    await pickAvailability(wrapper, 'private')
    expect(wrapper.find('[data-test="restrict-question"]').exists()).toBe(false)
    expect(calls.filter((c) => c.action === 'availability')).toHaveLength(1)
  })

  it('asks before restricting, saves, and keeps the status', async () => {
    const saved = { ...live({ visibility: 'selective', accessOrganisations: [{ id: 5, name: 'Zwembad B' }] }) }
    const { wrapper, calls } = await mountCourseEditor(live(PUBLIC), { availability: () => jsonResponse(200, saved) })
    await pickAvailability(wrapper, 'selective')
    const box = () => wrapper.get('[data-test="availability-dialog"]')
    await box().get('[data-test="organisation-5"]').setValue(true)
    await wrapper.get('[data-test="availability-save"]').trigger('click')
    expect(wrapper.get('[data-test="restrict-question"]').text()).toBe('2 organisaties kunnen deze cursus daarna niet meer zien in de cursusbibliotheek.')
    await wrapper.get('[data-test="restrict-confirm"]').trigger('click')
    await flushPromises()
    expect(calls.find((c) => c.action === 'availability').body).toEqual({ visibility: 'selective', accessOrganisationIds: [5], acknowledgedVideoIds: [] })
    expect(wrapper.find('[data-test="availability-dialog"]').exists()).toBe(false)
    expect(ui.toasts.map((t) => t.message)).toContain('Beschikbaarheid opgeslagen')
    expect(wrapper.get('[data-test="publish-control"]').attributes('data-state')).toBe('outdated')
  })

  it('shows the warning when sharing more, and "Doorgaan" confirms the videos', async () => {
    let first = true
    const { wrapper, calls } = await mountCourseEditor(live(), {
      availability: () => {
        if (first) {
          first = false
          return jsonResponse(409, warning)
        }
        return jsonResponse(200, live(PUBLIC))
      },
    })
    await pickAvailability(wrapper, 'public')
    await wrapper.get('[data-test="warning-continue"]').trigger('click')
    await flushPromises()
    expect(calls.filter((c) => c.action === 'availability').map((c) => c.body.acknowledgedVideoIds)).toEqual([[], [7, 9]])
    expect(wrapper.find('[data-test="availability-dialog"]').exists()).toBe(false)
  })
})

describe('a course that a colleague deleted (specs/024 R5)', () => {
  it('closes the dialog and says so', async () => {
    const { wrapper } = await mountCourseEditor(live(), {
      availability: () => jsonResponse(404, { error: { code: 'not_found', message: 'Niet gevonden.' } }),
    })
    await pickAvailability(wrapper, 'selective')
    await wrapper.get('[data-test="organisation-5"]').setValue(true)
    await wrapper.get('[data-test="availability-save"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-test="availability-dialog"]').exists()).toBe(false)
    expect(ui.toasts.at(-1).message).toBe('Deze cursus is niet meer beschikbaar.')
  })
})

describe('unpublishing a shared course (US5)', () => {
  it('says that other organisations no longer see it in the course library', async () => {
    const shared = (await mountCourseEditor(live(PUBLIC, 'published'))).wrapper
    await choose(shared, 'unpublish')
    expect(shared.get('[data-test="unpublish-library-note"]').text()).toBe('Andere organisaties zien hem dan ook niet meer in de cursusbibliotheek.')
    const own = (await mountCourseEditor(live(undefined, 'published'))).wrapper
    await choose(own, 'unpublish')
    expect(own.find('[data-test="unpublish-library-note"]').exists()).toBe(false)
  })
})

// The organisations that took the course over (specs/010 FR-019).
describe('receivers of a taken-over course', () => {
  const RECEIVERS = [{ id: 4, name: 'Brandweer Noord' }, { id: 5, name: 'Zwembad B' }]
  const withReceivers = (availability, status) => ({ ...live(availability, status), receivers: RECEIVERS })

  it('are counted when unpublishing', async () => {
    const { wrapper } = await mountCourseEditor(withReceivers(PUBLIC, 'published'))
    await choose(wrapper, 'unpublish')
    expect(wrapper.get('[data-test="unpublish-receivers"]').text()).toBe('2 organisaties hebben deze cursus overgenomen en houden hun huidige versie.')
  })

  it('are counted in the restrict confirmation, only those that lose access', async () => {
    const { wrapper } = await mountCourseEditor(withReceivers(PUBLIC))
    await pickAvailability(wrapper, 'selective')
    const box = () => wrapper.get('[data-test="availability-dialog"]')
    await box().get('[data-test="organisation-5"]').setValue(true)
    await wrapper.get('[data-test="availability-save"]').trigger('click')
    expect(wrapper.get('[data-test="restrict-receivers"]').text()).toBe('1 daarvan heeft deze cursus overgenomen en houdt haar huidige versie.')
  })
})
