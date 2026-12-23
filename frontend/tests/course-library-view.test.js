import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { getLibraryCourse, listLibraryCourses } from '../src/api/courseLibrary'
import { ui } from '../src/lib/ui'
import { useAuth } from '../src/stores/auth'
import { jsonResponse } from './helpers'
import CourseLibraryView from '../src/views/CourseLibraryView.vue'

// The course library with the tabs "Mijn cursussen", "Overgenomen" and "Ontdekken"
// (specs/016 contracts/ui.md; the tabs take over specs/004, 006, 009, 010, 011, 012 and 015).

vi.mock('../src/api/courseLibrary', () => ({ listLibraryCourses: vi.fn(), getLibraryCourse: vi.fn() }))

const OWN = { id: 3, name: 'Zwembad A', isOwn: true, logoUrl: null }
const OTHER = { id: 4, name: 'Brandweer Noord', isOwn: false, logoUrl: '/media/logos/noord.png' }
const THIRD = { id: 5, name: 'Reddingsbrigade Zuid', isOwn: false, logoUrl: null }

const COURSE = {
  id: 12,
  name: 'Redding in het diepe bad',
  description: 'Over het diepe bad.',
  updatedAt: new Date().toISOString(),
  videoStepCount: 1,
  questionStepCount: 2,
  status: 'draft',
  visibility: 'private',
}
const publication = (versionNumber = 1) => ({ versionNumber, publishedAt: '2026-11-23T13:05:00.000Z', hasUnavailableVideo: false })

const REF = {
  courseId: 31,
  name: 'Redden in open water',
  description: 'Over open water.',
  owner: { id: 4, name: 'Brandweer Noord', logoUrl: '/media/logos/noord.png' },
  addedAt: '2026-11-25T10:00:00.000Z',
  version: { versionNumber: 2, publishedAt: '2026-11-20T09:12:00.000Z', stepCount: 3, videoCount: 1, videoStepCount: 2, questionStepCount: 1 },
  thumbnailUrl: '/api/organisation/course-references/31/thumbnail?v=2',
  newVersion: null,
  notice: false,
  withdrawn: null,
}

const SHARED = [
  {
    id: 31, name: 'Redden in open water', description: 'Stroming en golven.\nVoor gevorderden.', owner: OTHER,
    versionNumber: 3, publishedAt: '2026-11-20T09:12:00.000Z', stepCount: 14, videoCount: 6, videoMode: 'flat',
    videoStepCount: 6, questionStepCount: 8, thumbnailUrl: '/api/organisation/course-library/31/thumbnail',
  },
  {
    id: 41, name: 'Duiken', description: null, owner: THIRD, versionNumber: 1, publishedAt: '2026-11-22T10:00:00.000Z',
    stepCount: 1, videoCount: 1, videoMode: '360', videoStepCount: 1, questionStepCount: 0, thumbnailUrl: null,
  },
  // An own shared course: only in "Mijn cursussen" (FR-008).
  { id: 12, name: 'Redding in het diepe bad', description: null, owner: OWN, versionNumber: 1, publishedAt: '2026-11-22T10:00:00.000Z', videoMode: 'flat' },
]

/** Answers the API of the page; `post` handles POST /courses, `extra` anything else first. */
function mockApi({ courses = [COURSE], references = [REF], coursesStatus = 200, referencesStatus = 200, post, extra } = {}) {
  globalThis.fetch.mockImplementation(async (url, options = {}) => {
    const answer = extra?.(url, options)
    if (answer) return answer
    const method = options.method ?? 'GET'
    if (url === '/api/organisation/courses' && method === 'GET')
      return coursesStatus === 200 ? jsonResponse(200, { courses }) : jsonResponse(coursesStatus, { error: { code: 'internal_error', message: 'Er ging iets mis.' } })
    if (url === '/api/organisation/courses' && method === 'POST') return post(JSON.parse(options.body))
    if (url.startsWith('/api/organisation/courses/') && method === 'DELETE') return new Response(null, { status: 204 })
    if (url === '/api/organisation/course-references' && method === 'GET')
      return referencesStatus === 200
        ? jsonResponse(200, { references, noticeCount: references.filter((r) => r.notice).length })
        : jsonResponse(referencesStatus, { error: { code: 'internal_error', message: 'Er ging iets mis.' } })
    return jsonResponse(404, { error: { code: 'not_found', message: 'Niet gevonden.' } })
  })
}

beforeEach(() => {
  sessionStorage.clear()
  vi.mocked(listLibraryCourses).mockReset().mockResolvedValue(SHARED)
  vi.mocked(getLibraryCourse).mockReset().mockImplementation(async (id) => SHARED.find((c) => c.id === id))
  ui.toasts.length = 0
})

async function mountView(path = '/course-library') {
  const Blank = { template: '<div />' }
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/courses/:id', component: Blank }, { path: '/:p(.*)', component: Blank }] })
  await router.push(path)
  const wrapper = mount(CourseLibraryView, { global: { plugins: [router], stubs: { teleport: true } }, attachTo: document.body })
  await flushPromises()
  return { wrapper, router }
}
const tabButton = (wrapper, tab) => wrapper.get(`[data-test="tab-${tab}"]`)
async function openTab(wrapper, tab) {
  await tabButton(wrapper, tab).trigger('click')
  await flushPromises()
}
const libraryCards = (wrapper) => wrapper.findAll('[data-test="library-course"]')
const answer = async (yes) => {
  await flushPromises()
  ui.confirm.resolve(yes)
  await flushPromises()
}

// ---------------------------------------------------------------- the page and its tabs

describe('the tabs (US1, FR-003 – FR-007)', () => {
  it('shows three tabs with their numbers, and "Mijn cursussen" first', async () => {
    mockApi({ courses: [COURSE, { ...COURSE, id: 13 }], references: [REF] })
    const { wrapper, router } = await mountView()
    expect(wrapper.get('h1').text()).toBe('Cursusbibliotheek')
    const tabs = wrapper.findAll('[role="tab"]')
    expect(tabs.map((t) => t.get('.tab-label').text())).toEqual(['Mijn cursussen', 'Overgenomen cursussen', 'Publieke cursussen'])
    expect(tabs.map((t) => t.get('[data-test="tab-count"]').text())).toEqual(['2', '1', '2'])
    expect(tabButton(wrapper, 'mine').attributes('aria-selected')).toBe('true')
    expect(tabButton(wrapper, 'mine').attributes('aria-label')).toBe('Mijn cursussen, 2 cursussen')
    expect(tabButton(wrapper, 'taken-over').attributes('aria-label')).toBe('Overgenomen cursussen, 1 cursus')
    expect(router.currentRoute.value.query.tab).toBe('mine')
    wrapper.unmount()
  })

  it('puts the chosen tab in the link and follows the link back', async () => {
    mockApi()
    const { wrapper, router } = await mountView()
    await openTab(wrapper, 'discover')
    expect(router.currentRoute.value.query.tab).toBe('discover')
    expect(libraryCards(wrapper)).toHaveLength(2)
    router.back()
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBe('mine')
    expect(tabButton(wrapper, 'mine').attributes('aria-selected')).toBe('true')
    wrapper.unmount()
  })

  it('opens the tab of the link, and "Mijn cursussen" for an unknown tab', async () => {
    mockApi()
    let { wrapper } = await mountView('/course-library?tab=taken-over')
    expect(tabButton(wrapper, 'taken-over').attributes('aria-selected')).toBe('true')
    expect(wrapper.find('[data-test="taken-over-row"]').exists()).toBe(true)
    wrapper.unmount()
    sessionStorage.clear()
    ;({ wrapper } = await mountView('/course-library?tab=onzin'))
    expect(tabButton(wrapper, 'mine').attributes('aria-selected')).toBe('true')
    wrapper.unmount()
  })

  it('moves between tabs with the arrow keys, Home and End', async () => {
    mockApi()
    const { wrapper, router } = await mountView()
    expect(wrapper.findAll('[role="tab"]').map((t) => t.attributes('tabindex'))).toEqual(['0', '-1', '-1'])
    await tabButton(wrapper, 'mine').trigger('keydown', { key: 'ArrowRight' })
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBe('taken-over')
    await tabButton(wrapper, 'taken-over').trigger('keydown', { key: 'End' })
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBe('discover')
    expect(document.activeElement).toBe(tabButton(wrapper, 'discover').element)
    await tabButton(wrapper, 'discover').trigger('keydown', { key: 'ArrowRight' })
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBe('mine')
    await tabButton(wrapper, 'mine').trigger('keydown', { key: 'ArrowLeft' })
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBe('discover')
    await tabButton(wrapper, 'discover').trigger('keydown', { key: 'Home' })
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBe('mine')
    expect(wrapper.get('[role="tabpanel"]').attributes('aria-labelledby')).toBe('tab-mine')
    wrapper.unmount()
  })

  it('shows "Nieuwe cursus" on every tab, so the head does not change', async () => {
    mockApi()
    const { wrapper } = await mountView()
    for (const tab of ['mine', 'taken-over', 'discover']) {
      await openTab(wrapper, tab)
      expect(wrapper.find('[data-test="new-course"]').exists()).toBe(true)
    }
    await wrapper.get('[data-test="new-course"]').trigger('click')
    expect(wrapper.find('form#new-course').exists()).toBe(true)
    wrapper.unmount()
  })

  it('shows an error in one tab while the others work, and retries that list (FR-028)', async () => {
    mockApi({ referencesStatus: 500 })
    const { wrapper } = await mountView()
    expect(tabButton(wrapper, 'mine').get('[data-test="tab-count"]').text()).toBe('1')
    expect(tabButton(wrapper, 'taken-over').find('[data-test="tab-count"]').exists()).toBe(false)
    await openTab(wrapper, 'taken-over')
    expect(wrapper.text()).toContain('De overgenomen cursussen konden niet worden geladen.')
    mockApi()
    await wrapper.findAll('button').find((b) => b.text() === 'Opnieuw').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-test="taken-over-row"]').exists()).toBe(true)
    expect(tabButton(wrapper, 'taken-over').get('[data-test="tab-count"]').text()).toBe('1')
    wrapper.unmount()
  })

  it('updates the number after deleting a course', async () => {
    mockApi()
    const { wrapper } = await mountView()
    await wrapper.get('[title="Verwijderen"]').trigger('click')
    await answer(true)
    expect(tabButton(wrapper, 'mine').get('[data-test="tab-count"]').text()).toBe('0')
    wrapper.unmount()
  })
})

describe('the notice on "Overgenomen" (US6, FR-021)', () => {
  it('shows the number of taken-over courses with a new version, also in the name of the tab', async () => {
    mockApi({ references: [{ ...REF, notice: true, newVersion: { versionNumber: 3 } }, { ...REF, courseId: 32, name: 'B' }] })
    const { wrapper } = await mountView()
    const tab = tabButton(wrapper, 'taken-over')
    expect(tab.get('[data-test="tab-notice-count"]').text()).toBe('1')
    expect(tab.attributes('aria-label')).toBe('Overgenomen cursussen, 2 cursussen, 1 cursus met een nieuwe versie')
    wrapper.unmount()
  })

  it('shows nothing without new versions', async () => {
    mockApi()
    const { wrapper } = await mountView()
    expect(wrapper.find('[data-test="tab-notice-count"]').exists()).toBe(false)
    wrapper.unmount()
  })
})

describe('remembering the tab and the filters (US7, FR-022 – FR-024)', () => {
  beforeEach(() => {
    useAuth().organisation = { id: 3, name: 'Zwembad A' }
  })

  it('comes back on the last tab with its filters, also without a tab in the link', async () => {
    mockApi()
    let { wrapper } = await mountView()
    let router
    await openTab(wrapper, 'discover')
    await wrapper.get('[data-test="search"]').setValue('redden')
    await wrapper.get('[data-test="video-mode-filter"]').setValue('flat')
    wrapper.unmount()

    ;({ wrapper, router } = await mountView('/course-library'))
    expect(router.currentRoute.value.query.tab).toBe('discover')
    expect(wrapper.get('[data-test="search"]').element.value).toBe('redden')
    expect(wrapper.get('[data-test="video-mode-filter"]').element.value).toBe('flat')
    expect(libraryCards(wrapper)).toHaveLength(1)
    wrapper.unmount()
  })

  it('keeps separate filters per tab', async () => {
    mockApi()
    const { wrapper } = await mountView()
    await wrapper.get('[data-test="search"]').setValue('diepe')
    await openTab(wrapper, 'taken-over')
    expect(wrapper.get('[data-test="search"]').element.value).toBe('')
    await openTab(wrapper, 'mine')
    expect(wrapper.get('[data-test="search"]').element.value).toBe('diepe')
    wrapper.unmount()
  })

  it('ignores what was saved in a broken form', async () => {
    sessionStorage.setItem('courseLibrary:3', '{kapot')
    mockApi()
    const { wrapper, router } = await mountView()
    expect(router.currentRoute.value.query.tab).toBe('mine')
    expect(wrapper.get('[data-test="search"]').element.value).toBe('')
    wrapper.unmount()
  })
})

describe('search and filters (US5, FR-015 – FR-019)', () => {
  it('shows "N van M cursussen" only while searching or filtering', async () => {
    mockApi({ courses: [COURSE, { ...COURSE, id: 13, name: 'Zwemmen' }] })
    const { wrapper } = await mountView()
    expect(wrapper.find('[data-test="result-count"]').exists()).toBe(false)
    await wrapper.get('[data-test="search"]').setValue('zwem')
    expect(wrapper.get('[data-test="result-count"]').text()).toBe('1 van 2 cursussen')
    expect(wrapper.get('[data-test="result-count-live"]').attributes('aria-live')).toBe('polite')
    wrapper.unmount()
  })

  it('filters own courses on status', async () => {
    mockApi({
      courses: [
        { ...COURSE, id: 1, name: 'Concept' },
        { ...COURSE, id: 2, name: 'Live', status: 'published', publication: publication() },
        { ...COURSE, id: 3, name: 'Gewijzigd', status: 'published_changed', publication: publication() },
      ],
    })
    const { wrapper } = await mountView()
    const names = () => wrapper.findAll('li.row').map((r) => r.get('[data-test="name"]').text())
    await wrapper.get('[data-test="status-filter"]').setValue('published')
    expect(names()).toEqual(['Live'])
    await wrapper.get('[data-test="status-filter"]').setValue('changed')
    expect(names()).toEqual(['Gewijzigd'])
    await wrapper.get('[data-test="status-filter"]').setValue('draft')
    expect(names()).toEqual(['Concept'])
    wrapper.unmount()
  })

  it('says when nothing is found, and clears search and filters', async () => {
    mockApi()
    const { wrapper } = await mountView()
    await wrapper.get('[data-test="search"]').setValue('bestaat niet')
    await wrapper.get('[data-test="status-filter"]').setValue('published')
    expect(wrapper.get('[data-test="no-results"]').text()).toContain('Geen cursussen gevonden')
    await wrapper.get('[data-test="clear-filters"]').trigger('click')
    expect(wrapper.get('[data-test="search"]').element.value).toBe('')
    expect(wrapper.get('[data-test="status-filter"]').element.value).toBe('all')
    expect(wrapper.findAll('li.row')).toHaveLength(1)
    wrapper.unmount()
  })

  it('has no status filter on the other tabs, and a sort only on "Ontdekken"', async () => {
    mockApi()
    const { wrapper } = await mountView()
    expect(wrapper.find('[data-test="sort"]').exists()).toBe(false)
    await openTab(wrapper, 'taken-over')
    expect(wrapper.find('[data-test="status-filter"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="sort"]').exists()).toBe(false)
    await openTab(wrapper, 'discover')
    expect(wrapper.find('[data-test="status-filter"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="sort"]').exists()).toBe(true)
    wrapper.unmount()
  })
})

// ---------------------------------------------------------------- "Mijn cursussen"

describe('"Mijn cursussen": the list (specs/004, 006, 009, 015)', () => {
  it('shows the empty state with "Nieuwe cursus" and "Ontdek cursussen" (FR-014)', async () => {
    mockApi({ courses: [] })
    const { wrapper, router } = await mountView()
    const empty = wrapper.get('[data-test="empty-mine"]')
    expect(empty.text()).toContain('Er zijn nog geen eigen cursussen.')
    await empty.get('[data-test="empty-discover"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBe('discover')
    wrapper.unmount()
  })

  it('opens "Nieuwe cursus" from the empty state', async () => {
    mockApi({ courses: [] })
    const { wrapper } = await mountView()
    await wrapper.get('[data-test="empty-new-course"]').trigger('click')
    expect(wrapper.find('form#new-course').exists()).toBe(true)
    wrapper.unmount()
  })

  it('shows each course as a card with counts and the status Concept', async () => {
    mockApi()
    const { wrapper } = await mountView()
    const row = wrapper.get('li.row')
    expect(row.find('.course-card').exists()).toBe(true)
    expect(row.text()).toContain('Redding in het diepe bad')
    expect(row.get('[data-test="course-counts"]').text()).toBe('1 video · 2 vragen')
    expect(row.get('[data-test="publication-status"]').text()).toBe('Concept')
    wrapper.unmount()
  })

  it('shows a load error with a retry button', async () => {
    mockApi({ coursesStatus: 500 })
    const { wrapper } = await mountView()
    expect(wrapper.text()).toContain('De cursussen konden niet worden geladen.')
    mockApi()
    await wrapper.findAll('button').find((b) => b.text() === 'Opnieuw').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Redding in het diepe bad')
    wrapper.unmount()
  })

  it('sorts on the last change', async () => {
    mockApi({
      courses: [
        { ...COURSE, id: 1, name: 'Oud', updatedAt: '2026-01-01T10:00:00Z' },
        { ...COURSE, id: 2, name: 'Nieuw', updatedAt: '2026-11-01T10:00:00Z' },
      ],
    })
    const { wrapper } = await mountView()
    expect(wrapper.findAll('li.row').map((r) => r.get('[data-test="name"]').text())).toEqual(['Nieuw', 'Oud'])
    wrapper.unmount()
  })

  it('shows draft, published and published with changes', async () => {
    mockApi({
      courses: [
        { ...COURSE, id: 1, name: 'Nooit', updatedAt: '2026-11-04T10:00:00Z' },
        { ...COURSE, id: 3, name: 'Live', status: 'published', publication: publication(2), updatedAt: '2026-11-03T10:00:00Z' },
        { ...COURSE, id: 4, name: 'Gewijzigd', status: 'published_changed', publication: publication(1), updatedAt: '2026-11-02T10:00:00Z' },
      ],
    })
    const { wrapper } = await mountView()
    const statuses = wrapper.findAll('li.row').map((row) => row.get('[data-test="publication-status"]'))
    expect(statuses.map((s) => s.attributes('data-status'))).toEqual(['draft', 'published', 'published_changed'])
    expect(statuses.map((s) => s.text())).toEqual(['Concept', 'Gepubliceerd', 'Gepubliceerd · wijzigingen nog niet gepubliceerd'])
    wrapper.unmount()
  })

  it('shows the availability of every own course, also of a draft (specs/024 FR-011)', async () => {
    mockApi({
      courses: [
        { ...COURSE, id: 1, name: 'Concept', visibility: 'public', updatedAt: '2026-11-04T10:00:00Z' },
        { ...COURSE, id: 2, name: 'Eigen', status: 'published', publication: publication(), visibility: 'private', updatedAt: '2026-11-03T10:00:00Z' },
        { ...COURSE, id: 4, name: 'Selectief', status: 'published_changed', publication: publication(), visibility: 'selective', updatedAt: '2026-11-01T10:00:00Z' },
      ],
    })
    const { wrapper } = await mountView()
    expect(wrapper.findAll('li.row').map((row) => row.get('[data-test="course-availability"] [data-test="availability-button"]').text())).toEqual(['Publiek', 'Privé', 'Selectief'])
    for (const tab of ['taken-over', 'discover']) {
      await openTab(wrapper, tab)
      expect(wrapper.findAll('.course-card').length).toBeGreaterThan(0)
      expect(wrapper.find('[data-test="course-availability"]').exists()).toBe(false)
    }
    wrapper.unmount()
  })

  describe('changing the availability on the card (specs/024 US2)', () => {
    const COURSES = [
      { ...COURSE, id: 1, name: 'Een', updatedAt: '2026-11-04T10:00:00Z' },
      { ...COURSE, id: 2, name: 'Twee', updatedAt: '2026-11-03T10:00:00Z' },
      { ...COURSE, id: 3, name: 'Drie', updatedAt: '2026-11-02T10:00:00Z' },
    ]
    const document_ = (visibility) => ({ availability: { visibility, accessOrganisations: [] }, receivers: [], publication: null })
    const names = (wrapper) => wrapper.findAll('li.row').map((r) => r.get('[data-test="name"]').text())
    async function setup({ get = () => jsonResponse(200, document_('private')), organisations = [{ id: 4, name: 'Brandweer Noord' }] } = {}) {
      mockApi({
        courses: COURSES,
        extra: (url, options) => {
          if (url === '/api/organisation/organisations') return jsonResponse(200, { organisations })
          if (options.method === 'PUT') return jsonResponse(200, document_(JSON.parse(options.body).visibility))
          return /\/courses\/\d+$/.test(url) ? get() : null
        },
      })
      return mountView()
    }
    async function pick(wrapper, index, value) {
      await wrapper.findAll('[data-test="availability-button"]')[index].trigger('click')
      await wrapper.get(`[data-test="pick-${value}"]`).trigger('click')
      await flushPromises()
    }

    it('changes only that course, in the same place, without leaving or loading the list again', async () => {
      const { wrapper, router } = await setup()
      await pick(wrapper, 1, 'public')
      expect(names(wrapper)).toEqual(['Een', 'Twee', 'Drie'])
      expect(wrapper.findAll('[data-test="availability-button"]').map((b) => b.text())).toEqual(['Privé', 'Publiek', 'Privé'])
      expect(router.currentRoute.value.path).toBe('/course-library')
      expect(globalThis.fetch.mock.calls.filter(([url]) => url === '/api/organisation/courses')).toHaveLength(1)
      wrapper.unmount()
    })

    it('removes a course a colleague deleted, and moves the focus to a card next to it', async () => {
      const { wrapper } = await setup({ get: () => jsonResponse(404, { error: { code: 'not_found', message: 'Niet gevonden.' } }) })
      await pick(wrapper, 2, 'public')
      expect(names(wrapper)).toEqual(['Een', 'Twee'])
      expect(ui.toasts.map((t) => t.message)).toEqual(['Deze cursus is niet meer beschikbaar.'])
      expect(document.activeElement.getAttribute('aria-label')).toBe('Twee openen')
      await pick(wrapper, 0, 'public')
      expect(document.activeElement.getAttribute('aria-label')).toBe('Twee openen')
      wrapper.unmount()
    })

    it('loads the organisations once for all cards, and has no "Selectief" without them', async () => {
      const { wrapper } = await setup({ organisations: [] })
      expect(globalThis.fetch.mock.calls.filter(([url]) => url === '/api/organisation/organisations')).toHaveLength(1)
      await wrapper.get('[data-test="availability-button"]').trigger('click')
      expect(wrapper.get('[data-test="pick-selective"]').attributes('aria-disabled')).toBe('true')
      wrapper.unmount()
    })
  })

  describe('changing the name and description on the card (specs/024 US5)', () => {
    const COURSES = [
      { ...COURSE, id: 1, name: 'Een', status: 'published', publication: publication(), updatedAt: '2026-11-04T10:00:00Z' },
      { ...COURSE, id: 2, name: 'Twee', status: 'published', publication: publication(), updatedAt: '2026-11-03T10:00:00Z' },
    ]
    const names = (wrapper) => wrapper.findAll('li.row').map((r) => r.get('[data-test="name"]').text())
    /** A server with one course; `put` and `publish` answer instead of storing. */
    async function setup({ put, publish, status = 'published' } = {}) {
      const puts = []
      const publishes = []
      const stored = { draftVersionNumber: 4, name: 'Twee', description: 'Van een collega.', status }
      mockApi({
        courses: COURSES,
        extra: (url, options) => {
          if (url === '/api/organisation/courses/2/publish') {
            publishes.push(stored.name)
            if (publish) return publish()
            stored.draftVersionNumber += 1
            stored.status = 'published'
            return jsonResponse(200, stored)
          }
          if (options.method === 'PUT' && url === '/api/organisation/courses/2/details') {
            const body = JSON.parse(options.body)
            puts.push(body)
            if (put) return put()
            Object.assign(stored, body, { status: status === 'draft' ? 'draft' : 'published_changed' })
            return jsonResponse(200, stored)
          }
          return url === '/api/organisation/courses/2' ? jsonResponse(200, stored) : null
        },
      })
      return { ...(await mountView()), puts, publishes }
    }
    async function type(wrapper, field, text) {
      const row = wrapper.findAll('li.row').at(-1)
      await row.get(`[data-test="edit-${field}"]`).trigger('click')
      await row.get(`[data-test="${field}-input"]`).setValue(text)
      await row.get(`[data-test="${field}-input"]`).trigger('focusout')
    }

    it('saves only that text, publishes it at once and keeps the place of the card', async () => {
      const { wrapper, router, puts, publishes } = await setup()
      await type(wrapper, 'name', 'Twee nieuw')
      await flushPromises()
      expect(puts).toEqual([{ draftVersionNumber: 4, name: 'Twee nieuw', description: 'Van een collega.' }])
      expect(names(wrapper)).toEqual(['Een', 'Twee nieuw'])
      expect(wrapper.findAll('[data-test="publication-status"]').map((s) => s.attributes('data-status'))).toEqual(['published', 'published'])
      expect(publishes).toEqual(['Twee nieuw'])
      expect(ui.toasts).toHaveLength(0)
      expect(router.currentRoute.value.path).toBe('/course-library')
      wrapper.unmount()
    })

    it.each(['draft', 'published_changed'])('does not publish a course that is %s: nothing unfinished goes live', async (status) => {
      const { wrapper, puts, publishes } = await setup({ status })
      await type(wrapper, 'name', 'Twee nieuw')
      await flushPromises()
      expect(puts).toHaveLength(1)
      expect(publishes).toEqual([])
      wrapper.unmount()
    })

    it('says so when the text is saved but could not go live', async () => {
      const { wrapper } = await setup({ publish: () => jsonResponse(422, { error: { code: 'course_incomplete', message: 'Niet klaar.' } }) })
      await type(wrapper, 'name', 'Twee nieuw')
      await flushPromises()
      expect(names(wrapper)).toEqual(['Een', 'Twee nieuw'])
      expect(wrapper.findAll('[data-test="publication-status"]')[1].attributes('data-status')).toBe('published_changed')
      expect(ui.toasts.map((t) => t.message)).toEqual(['“Twee nieuw” is bewaard, maar nog niet gepubliceerd. Open de cursus om hem te publiceren.'])
      wrapper.unmount()
    })

    it('saves both texts one after the other, so neither is lost', async () => {
      const { wrapper, puts } = await setup()
      await type(wrapper, 'name', 'Twee nieuw')
      await type(wrapper, 'description', 'Ook nieuw.')
      await flushPromises()
      expect(puts.at(-1)).toEqual({ draftVersionNumber: 5, name: 'Twee nieuw', description: 'Ook nieuw.' })
      wrapper.unmount()
    })

    it('keeps the typed text when saving fails', async () => {
      const { wrapper } = await setup({ put: () => jsonResponse(500, { error: { code: 'internal_error', message: 'Fout.' } }) })
      await type(wrapper, 'name', 'Twee nieuw')
      await flushPromises()
      expect(wrapper.get('[data-test="save-error"]').text()).toBe('Niet opgeslagen. Probeer het opnieuw.')
      expect(wrapper.get('[data-test="name-input"]').element.value).toBe('Twee nieuw')
      wrapper.unmount()
    })

    it('removes a course a colleague deleted, with one message', async () => {
      const { wrapper } = await setup({ put: () => jsonResponse(404, { error: { code: 'not_found', message: 'Niet gevonden.' } }) })
      await type(wrapper, 'name', 'Twee nieuw')
      await flushPromises()
      expect(names(wrapper)).toEqual(['Een'])
      expect(ui.toasts.map((t) => t.message)).toEqual(['Deze cursus is niet meer beschikbaar.'])
      wrapper.unmount()
    })

    it('still saves and shows the text after changing tabs', async () => {
      const { wrapper, puts } = await setup()
      const row = wrapper.findAll('li.row').at(-1)
      await row.get('[data-test="edit-name"]').trigger('click')
      await row.get('[data-test="name-input"]').setValue('Twee nieuw')
      await openTab(wrapper, 'taken-over')
      await openTab(wrapper, 'mine')
      expect(puts).toHaveLength(1)
      expect(names(wrapper)).toEqual(['Een', 'Twee nieuw'])
      wrapper.unmount()
    })

    it('keeps a card in the list while its text is open, also when it no longer matches the search', async () => {
      const { wrapper } = await setup()
      const search = wrapper.get('[data-test="search"]')
      await search.setValue('twee')
      await wrapper.get('[data-test="edit-name"]').trigger('click')
      await search.setValue('een')
      expect(names(wrapper)).toEqual(['Een', 'Twee'])
      await wrapper.get('[data-test="name-input"]').trigger('focusout')
      expect(names(wrapper)).toEqual(['Een'])
      wrapper.unmount()
    })
  })

  // No card names a version, a date or "bewerkt" (specs/024 FR-018, SC-007).
  it('shows no version, date or "bewerkt" on any card', async () => {
    mockApi({
      courses: [{ ...COURSE, status: 'published_changed', publication: publication(7), videoMode: 'flat', liveVideoMode: '360' }],
      references: [
        { ...REF, courseId: 1, newVersion: { versionNumber: 3 }, notice: true },
        { ...REF, courseId: 2, newVersion: { versionNumber: 3 } },
        { ...REF, courseId: 3, withdrawn: 'unpublished' },
      ],
    })
    const { wrapper } = await mountView()
    for (const tab of ['mine', 'taken-over', 'discover']) {
      await openTab(wrapper, tab)
      const cards = wrapper.findAll('.course-card')
      expect(cards.length).toBeGreaterThan(0)
      for (const card of cards) {
        expect(card.text()).not.toMatch(/op de quest|versie \d|20\d\d|november|bewerkt/i)
        expect(card.get('[data-test="course-counts"]').text()).toMatch(/^\d+ video(’s)? · \d+ (vraag|vragen)$/)
      }
    }
    wrapper.unmount()
  })

  it('names who took a course over (FR-031)', async () => {
    mockApi({
      courses: [
        { ...COURSE, id: 1, updatedAt: '2026-11-04T10:00:00Z', receivers: [{ id: 4, name: 'Brandweer Noord' }, { id: 5, name: 'Reddingsbrigade Zuid' }] },
        { ...COURSE, id: 2, updatedAt: '2026-11-03T10:00:00Z', receivers: [{ id: 4, name: 'Brandweer Noord' }] },
        { ...COURSE, id: 3, updatedAt: '2026-11-02T10:00:00Z', receivers: [] },
      ],
    })
    const { wrapper } = await mountView()
    const [two, one, none] = wrapper.findAll('li.row').map((r) => r.find('[data-test="course-receivers"]'))
    expect(two.text()).toBe('Overgenomen door 2 organisaties')
    expect(two.attributes('aria-label')).toBe('Overgenomen door: Brandweer Noord, Reddingsbrigade Zuid')
    expect(one.text()).toBe('Overgenomen door 1 organisatie')
    expect(none.exists()).toBe(false)
    wrapper.unmount()
  })

  it('shows the organisation an own copy comes from', async () => {
    mockApi({ courses: [{ ...COURSE, id: 87, name: 'Redden', basedOn: { courseName: 'Redden', ownerName: 'Brandweer Noord' } }] })
    const { wrapper } = await mountView()
    expect(wrapper.get('[data-test="based-on"]').text()).toBe('Brandweer Noord')
    wrapper.unmount()
  })

  it('shows the type of the draft (specs/012, changed by specs/024 FR-018)', async () => {
    mockApi({
      courses: [
        { ...COURSE, id: 1, name: 'Plat', videoMode: 'flat', liveVideoMode: '360', status: 'published_changed', publication: { versionNumber: 3, publishedAt: '2026-11-20T10:00:00Z' }, updatedAt: '2026-11-04T10:00:00Z' },
        { ...COURSE, id: 2, name: 'Leeg', videoMode: null, liveVideoMode: null, updatedAt: '2026-11-03T10:00:00Z' },
      ],
    })
    const { wrapper } = await mountView()
    const [plat, leeg] = wrapper.findAll('li.row')
    expect(plat.get('[data-test="video-mode"]').text()).toBe('Plat')
    expect(leeg.find('[data-test="video-mode"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('opens the editor on a click on the card, and not on the delete button', async () => {
    mockApi()
    const { wrapper, router } = await mountView()
    await wrapper.get('[title="Verwijderen"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/course-library')
    expect(wrapper.get('[title="Verwijderen"]').attributes('aria-label')).toBe('Redding in het diepe bad verwijderen')
    await answer(false)
    await wrapper.get('.cc-logo').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/courses/12')
    wrapper.unmount()
  })
})

describe('"Mijn cursussen": a new course (specs/004 FR-026)', () => {
  const posts = () => globalThis.fetch.mock.calls.filter(([, options]) => options?.method === 'POST')

  it('does not create a course with empty fields and marks them', async () => {
    mockApi({ post: () => jsonResponse(201, {}) })
    const { wrapper } = await mountView()
    await wrapper.get('[data-test="new-course"]').trigger('click')
    await wrapper.get('form#new-course').trigger('submit')
    await flushPromises()
    expect(posts()).toHaveLength(0)
    expect(wrapper.get('[data-test="create-error"]').text()).toBe('Vul een naam en een beschrijving in.')
    expect(wrapper.get('[data-test="course-name"]').classes()).toContain('invalid')
    wrapper.unmount()
  })

  it('creates the course and opens the editor', async () => {
    mockApi({ post: (body) => jsonResponse(201, { id: 31, ...body, status: 'draft', steps: [] }) })
    const { wrapper, router } = await mountView()
    await wrapper.get('[data-test="new-course"]').trigger('click')
    await wrapper.get('[data-test="course-name"]').setValue('  Nieuwe cursus  ')
    await wrapper.get('[data-test="course-description"]').setValue('Uitleg')
    await wrapper.get('form#new-course').trigger('submit')
    await flushPromises()
    expect(JSON.parse(posts()[0][1].body)).toEqual({ name: 'Nieuwe cursus', description: 'Uitleg' })
    expect(router.currentRoute.value.path).toBe('/courses/31')
    wrapper.unmount()
  })

  it('shows the server message for a name that is too long', async () => {
    mockApi({
      post: () => jsonResponse(400, { error: { code: 'validation_failed', message: 'Controleer de ingevulde gegevens.', fields: { name: 'De naam mag maximaal 255 tekens lang zijn.' } } }),
    })
    const { wrapper } = await mountView()
    await wrapper.get('[data-test="new-course"]').trigger('click')
    expect(wrapper.get('[data-test="course-name-counter"]').text()).toBe('255 tekens over')
    await wrapper.get('[data-test="course-name"]').setValue('Naam')
    await wrapper.get('[data-test="course-description"]').setValue('Uitleg')
    await wrapper.get('form#new-course').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[data-test="create-error"]').text()).toBe('De naam mag maximaal 255 tekens lang zijn.')
    wrapper.unmount()
  })
})

describe('"Mijn cursussen": deleting (specs/004 US5, 006 FR-021, 009 FR-025, 010 FR-019)', () => {
  const deletes = () => globalThis.fetch.mock.calls.filter(([, options]) => options?.method === 'DELETE')

  it('asks first and only deletes after confirming', async () => {
    mockApi()
    const { wrapper } = await mountView()
    await wrapper.get('[title="Verwijderen"]').trigger('click')
    expect(ui.confirm).toMatchObject({ title: 'Hele cursus verwijderen?', body: 'De hele cursus “Redding in het diepe bad” wordt verwijderd, met alle blokken.', confirmLabel: 'Cursus verwijderen' })
    await answer(false)
    expect(deletes()).toHaveLength(0)
    await wrapper.get('[title="Verwijderen"]').trigger('click')
    await answer(true)
    expect(deletes()[0][0]).toBe('/api/organisation/courses/12')
    expect(wrapper.find('li.row').exists()).toBe(false)
    expect(ui.toasts.at(-1).message).toBe('Cursus verwijderd')
    wrapper.unmount()
  })

  it('names the VR headsets, the course library and the receivers in the question', async () => {
    mockApi({ courses: [{ ...COURSE, status: 'published', publication: publication(), visibility: 'public', receiverCount: 2 }] })
    const { wrapper } = await mountView()
    await wrapper.get('[title="Verwijderen"]').trigger('click')
    expect(ui.confirm.body).toContain('Na verwijderen is hij niet meer te downloaden op de VR-brillen.')
    expect(ui.confirm.body).toContain('Andere organisaties zien hem dan ook niet meer in de cursusbibliotheek.')
    expect(ui.confirm.body).toContain('2 organisaties hebben deze cursus overgenomen en houden hun huidige versie.')
    await answer(false)
    wrapper.unmount()
  })
})

// ---------------------------------------------------------------- "Overgenomen"

describe('"Overgenomen" (specs/010, 011, 015)', () => {
  it('shows the empty state with a link to "Ontdekken" (FR-014)', async () => {
    mockApi({ references: [] })
    const { wrapper } = await mountView('/course-library?tab=taken-over')
    const empty = wrapper.get('[data-test="empty-taken-over"]')
    expect(empty.text()).toContain('Je hebt nog geen cursussen van andere organisaties overgenomen.')
    expect(empty.get('[data-test="empty-discover"]').attributes('href')).toBe('/course-library?tab=discover')
    wrapper.unmount()
  })

  it('shows a taken-over course as a card without edit or delete', async () => {
    mockApi()
    const { wrapper } = await mountView('/course-library?tab=taken-over')
    const row = wrapper.get('[data-test="taken-over-row"]')
    expect(row.get('[data-test="taken-over-pill"]').text()).toBe('Brandweer Noord')
    expect(row.get('img').attributes('src')).toBe(REF.thumbnailUrl)
    expect(row.get('[data-test="owner-logo"]').attributes()).toMatchObject({ src: '/media/logos/noord.png', alt: 'Logo Brandweer Noord' })
    expect(row.get('[data-test="course-counts"]').text()).toBe('2 video’s · 1 vraag')
    expect(row.find('a[href^="/courses/"]').exists()).toBe(false)
    expect(row.find('[title="Verwijderen"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('sorts by name', async () => {
    mockApi({ references: [{ ...REF, courseId: 1, name: 'Zwemmen' }, { ...REF, courseId: 2, name: 'Aquarobics' }] })
    const { wrapper } = await mountView('/course-library?tab=taken-over')
    expect(wrapper.findAll('[data-test="taken-over-row"]').map((r) => r.get('.cc-main').text())).toEqual(['Aquarobics', 'Zwemmen'])
    wrapper.unmount()
  })

  it('shows the notice, the quiet text after keeping, and the explanation', async () => {
    mockApi({
      references: [
        { ...REF, courseId: 1, name: 'A', newVersion: { versionNumber: 3 }, notice: true },
        { ...REF, courseId: 2, name: 'B', newVersion: { versionNumber: 3 }, notice: false },
        { ...REF, courseId: 3, name: 'C', withdrawn: 'no_access' },
      ],
    })
    const { wrapper } = await mountView('/course-library?tab=taken-over')
    const [a, b, c] = wrapper.findAll('[data-test="taken-over-row"]')
    expect(a.get('[data-test="new-version-notice"]').text()).toBe('Nieuwe versie beschikbaar')
    expect(b.get('[data-test="newer-version"]').text()).toBe('Nieuwere versie beschikbaar')
    expect(c.get('[data-test="withdrawn"]').text()).toBe('De eigenaar deelt deze cursus niet meer met jullie. Jullie houden de huidige versie.')
    wrapper.unmount()
  })

  it('filters on the organisation of a clicked origin, and the chip clears it', async () => {
    mockApi({ references: [REF, { ...REF, courseId: 32, name: 'Duiken', owner: { id: 5, name: 'Reddingsbrigade Zuid' } }] })
    const { wrapper } = await mountView('/course-library?tab=taken-over')
    await wrapper.findAll('[data-test="taken-over-row"]')[1].get('.cc-origin-filter').trigger('click')
    expect(wrapper.get('[data-test="owner-filter"]').text()).toContain('Organisatie: Brandweer Noord')
    expect(wrapper.findAll('[data-test="taken-over-row"]')).toHaveLength(1)
    await wrapper.get('[data-test="owner-filter"]').trigger('click')
    expect(wrapper.findAll('[data-test="taken-over-row"]')).toHaveLength(2)
    wrapper.unmount()
  })

  it('opens the window on a click, and the editor of the copy after "Aanpassen" (specs/011 FR-007)', async () => {
    mockApi({ extra: (url) => (url === '/api/organisation/course-references/31/copy' ? jsonResponse(201, { courseId: 87 }) : null) })
    const { wrapper, router } = await mountView('/course-library?tab=taken-over')
    await wrapper.get('[data-test="taken-over-row"] button.cc-main').trigger('click')
    expect(wrapper.find('[data-test="taken-over-details"]').exists()).toBe(true)
    await wrapper.get('[data-test="copy-reference"]').trigger('click')
    await answer(true)
    expect(router.currentRoute.value.path).toBe('/courses/87')
    wrapper.unmount()
  })

  it('opens the window of the course in "?open=" and removes it from the link (FR-013)', async () => {
    mockApi()
    const { wrapper, router } = await mountView('/course-library?tab=taken-over&open=31')
    expect(wrapper.find('[data-test="taken-over-details"]').exists()).toBe(true)
    expect(router.currentRoute.value.query).toEqual({ tab: 'taken-over' })
    wrapper.unmount()
  })

  it('ignores "?open=" for a course that is not taken over', async () => {
    mockApi()
    const { wrapper, router } = await mountView('/course-library?tab=taken-over&open=999')
    expect(wrapper.find('[data-test="taken-over-details"]').exists()).toBe(false)
    expect(router.currentRoute.value.query).toEqual({ tab: 'taken-over' })
    wrapper.unmount()
  })
})

// ---------------------------------------------------------------- "Ontdekken"

describe('"Ontdekken" (specs/009, 010, 012, 016 US3, US4)', () => {
  const discover = () => mountView('/course-library?tab=discover')
  const openWindow = async (wrapper, name) => {
    await libraryCards(wrapper).find((c) => c.text().includes(name)).get('button.cc-main').trigger('click')
    await flushPromises()
  }
  const takeOverState = (wrapper) => wrapper.get('[data-test="add-course"]').attributes('data-state')

  it('leaves out own shared courses (FR-008)', async () => {
    mockApi()
    const { wrapper } = await discover()
    expect(libraryCards(wrapper).map((c) => c.get('.cc-main').text())).toEqual(['Duiken', 'Redden in open water'])
    expect(tabButton(wrapper, 'discover').get('[data-test="tab-count"]').text()).toBe('2')
    wrapper.unmount()
  })

  it('shows each course as the same card, with owner, logo and counts (FR-010, FR-011)', async () => {
    mockApi()
    const { wrapper } = await discover()
    const [duiken, redden] = libraryCards(wrapper)
    expect(redden.find('.course-card').exists()).toBe(true)
    expect(redden.get('[data-test="shared-by"]').text()).toBe('Brandweer Noord')
    expect(redden.get('[data-test="owner-logo"]').attributes('src')).toBe('/media/logos/noord.png')
    expect(redden.get('img.cc-thumb').attributes('src')).toBe('/api/organisation/course-library/31/thumbnail')
    expect(redden.get('[data-test="course-counts"]').text()).toBe('6 video’s · 8 vragen')
    expect(redden.get('[data-test="course-description-text"]').text()).toContain('Stroming en golven.')
    expect(duiken.find('[data-test="thumbnail-placeholder"]').exists()).toBe(true)
    expect(libraryCards(wrapper).map((c) => c.get('[data-test="video-mode"]').text())).toEqual(['360°', 'Plat'])
    wrapper.unmount()
  })

  it('opens the window of the taken-over course at once for a course with "Al overgenomen" (FR-012, specs/024 FR-007)', async () => {
    mockApi()
    const { wrapper, router } = await discover()
    const [duiken, redden] = libraryCards(wrapper)
    expect(duiken.find('[data-test="already-taken-over"]').exists()).toBe(false)
    expect(redden.get('[data-test="already-taken-over"]').text()).toBe('Al overgenomen')
    expect(redden.find('[data-test="view-taken-over"]').exists()).toBe(false)
    await openWindow(wrapper, 'Redden in open water')
    expect(wrapper.find('[data-test="taken-over-details"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="library-details"]').exists()).toBe(false)
    // Still the same tab.
    expect(router.currentRoute.value.query).toEqual({ tab: 'discover' })
    wrapper.unmount()
  })

  it('removes a taken-over course from this tab, after which it can be added again', async () => {
    mockApi({ extra: (url, init) => (init.method === 'DELETE' ? new Response(null, { status: 204 }) : null) })
    const { wrapper } = await discover()
    await openWindow(wrapper, 'Redden in open water')
    await wrapper.get('[data-test="remove-reference"]').trigger('click')
    await answer(true)
    expect(wrapper.find('[data-test="taken-over-details"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="already-taken-over"]').exists()).toBe(false)
    await openWindow(wrapper, 'Redden in open water')
    expect(takeOverState(wrapper)).toBe('idle')
    wrapper.unmount()
  })

  it('opens the editor of the copy after "Aanpassen"', async () => {
    mockApi({ extra: (url) => (url === '/api/organisation/course-references/31/copy' ? jsonResponse(201, { courseId: 87 }) : null) })
    const { wrapper, router } = await discover()
    await openWindow(wrapper, 'Redden in open water')
    await wrapper.get('[data-test="copy-reference"]').trigger('click')
    await answer(true)
    expect(router.currentRoute.value.path).toBe('/courses/87')
    wrapper.unmount()
  })

  it('shows the empty state without shared courses', async () => {
    mockApi()
    vi.mocked(listLibraryCourses).mockResolvedValue([SHARED[2]])
    const { wrapper } = await discover()
    expect(wrapper.get('[data-test="empty-discover-list"]').text()).toBe('Er zijn nog geen cursussen die andere organisaties delen.')
    wrapper.unmount()
  })

  it('filters on the organisation of a clicked origin, and the chip clears it', async () => {
    mockApi()
    const { wrapper } = await discover()
    await libraryCards(wrapper)[1].get('.cc-origin-filter').trigger('click')
    expect(wrapper.get('[data-test="owner-filter"]').text()).toContain('Organisatie: Brandweer Noord')
    expect(libraryCards(wrapper)).toHaveLength(1)
    await wrapper.get('[data-test="owner-filter"]').trigger('click')
    expect(libraryCards(wrapper)).toHaveLength(2)
    wrapper.unmount()
  })

  it('filters on the type and clears it with the other filters (specs/012)', async () => {
    mockApi()
    const { wrapper } = await discover()
    await wrapper.get('[data-test="video-mode-filter"]').setValue('flat')
    expect(libraryCards(wrapper).map((c) => c.get('.cc-main').text())).toEqual(['Redden in open water'])
    await wrapper.get('[data-test="search"]').setValue('bestaat niet')
    await wrapper.get('[data-test="clear-filters"]').trigger('click')
    expect(wrapper.get('[data-test="video-mode-filter"]').element.value).toBe('all')
    expect(libraryCards(wrapper)).toHaveLength(2)
    wrapper.unmount()
  })

  it('keeps search and filters after the course window was opened and closed', async () => {
    mockApi()
    const { wrapper } = await discover()
    await wrapper.get('[data-test="search"]').setValue('redden')
    await openWindow(wrapper, 'Redden in open water')
    expect(wrapper.find('[data-test="taken-over-details"]').exists()).toBe(true)
    await wrapper.get('[data-test="details-close"]').trigger('click')
    expect(wrapper.get('[data-test="search"]').element.value).toBe('redden')
    expect(libraryCards(wrapper)).toHaveLength(1)
    wrapper.unmount()
  })

  it('removes a course that is no longer available, with a message', async () => {
    mockApi()
    vi.mocked(getLibraryCourse).mockRejectedValue(Object.assign(new Error('Niet gevonden.'), { status: 404 }))
    const { wrapper } = await discover()
    await openWindow(wrapper, 'Duiken')
    expect(ui.toasts.map((t) => t.message)).toEqual(['Deze cursus is niet meer beschikbaar.'])
    expect(libraryCards(wrapper)).toHaveLength(1)
    expect(tabButton(wrapper, 'discover').get('[data-test="tab-count"]').text()).toBe('1')
    wrapper.unmount()
  })

  it('shows the summary and "Sluiten", without the parts for the owner', async () => {
    mockApi()
    const { wrapper } = await discover()
    await openWindow(wrapper, 'Duiken')
    const details = wrapper.get('[data-test="library-details"]')
    expect(details.find('[data-test="details-availability"]').exists()).toBe(false)
    expect(details.find('[data-test="details-receivers"]').exists()).toBe(false)
    expect(details.find('[data-test="open-editor"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="add-course"]').exists()).toBe(true)
    wrapper.unmount()
  })

  // An own copy already (specs/027 US3): on the card and in the window, right without reloading the page.
  describe('with an own copy', () => {
    const withCopy = (hasCopy) => SHARED.map((c) => (c.owner.isOwn ? c : { ...c, hasCopy }))
    const label = (wrapper, i) => libraryCards(wrapper)[i].find('[data-test="has-copy-label"]')
    const COPY = { ...COURSE, id: 87, name: 'Duiken', basedOn: { courseName: 'Duiken', ownerName: 'Reddingsbrigade Zuid' } }
    /** Deletes the first own course and goes to "Publieke cursussen". */
    async function deleteFirst(wrapper) {
      await wrapper.get('[title="Verwijderen"]').trigger('click')
      await answer(true)
      await openTab(wrapper, 'discover')
    }

    it('has a label, but never next to "Al overgenomen"', async () => {
      mockApi()
      vi.mocked(listLibraryCourses).mockResolvedValue(withCopy(true))
      const { wrapper } = await discover()
      expect(label(wrapper, 0).text()).toBe('Al een eigen kopie')
      expect(label(wrapper, 0).find('svg').exists()).toBe(true)
      // The second one is taken over now.
      expect(label(wrapper, 1).exists()).toBe(false)
      expect(libraryCards(wrapper)[1].find('[data-test="already-taken-over"]').exists()).toBe(true)
      wrapper.unmount()
    })

    it('gets the label back when the taken-over course is removed', async () => {
      mockApi({ extra: (url, init) => (init.method === 'DELETE' ? new Response(null, { status: 204 }) : null) })
      vi.mocked(listLibraryCourses).mockResolvedValue(withCopy(true))
      const { wrapper } = await discover()
      await openWindow(wrapper, 'Redden in open water')
      await wrapper.get('[data-test="remove-reference"]').trigger('click')
      await answer(true)
      expect(label(wrapper, 1).exists()).toBe(true)
      wrapper.unmount()
    })

    it('loses the label when the copy is deleted', async () => {
      mockApi({ courses: [COPY] })
      vi.mocked(listLibraryCourses).mockResolvedValueOnce(withCopy(true)).mockResolvedValue(withCopy(false))
      const { wrapper } = await mountView()
      await deleteFirst(wrapper)
      expect(listLibraryCourses).toHaveBeenCalledTimes(2)
      expect(label(wrapper, 0).exists()).toBe(false)
      wrapper.unmount()
    })

    it('keeps the list when it cannot be loaded again, and does not load it for a course that is no copy', async () => {
      mockApi({ courses: [COPY] })
      vi.mocked(listLibraryCourses).mockResolvedValueOnce(withCopy(true)).mockRejectedValue(Object.assign(new Error('Mislukt'), { status: 500 }))
      const first = await mountView()
      await deleteFirst(first.wrapper)
      expect(libraryCards(first.wrapper)).toHaveLength(2)
      expect(label(first.wrapper, 0).exists()).toBe(true)
      first.wrapper.unmount()

      mockApi()
      vi.mocked(listLibraryCourses).mockReset().mockResolvedValue(withCopy(false))
      const second = await mountView()
      await deleteFirst(second.wrapper)
      expect(listLibraryCourses).toHaveBeenCalledTimes(1)
      second.wrapper.unmount()
    })

    it('shows on the card what the window just heard from the server', async () => {
      mockApi()
      vi.mocked(getLibraryCourse).mockImplementation(async (id) => ({ ...SHARED.find((c) => c.id === id), hasCopy: true }))
      const { wrapper } = await discover()
      expect(label(wrapper, 0).exists()).toBe(false)
      await openWindow(wrapper, 'Duiken')
      expect(wrapper.find('[data-test="has-copy-notice"]').exists()).toBe(true)
      expect(label(wrapper, 0).exists()).toBe(true)
      wrapper.unmount()
    })

    it.each(['discover', 'taken-over'])('loads the list again when a colleague made the copy first (%s)', async (tab) => {
      const refused = jsonResponse(409, { error: { code: 'course_already_copied', message: 'Er is al een kopie.' } })
      mockApi({ extra: (url) => (url === '/api/organisation/course-references/31/copy' ? refused : null) })
      vi.mocked(listLibraryCourses).mockResolvedValueOnce(withCopy(false)).mockResolvedValue(withCopy(true))
      const { wrapper } = await mountView(`/course-library?tab=${tab}`)
      if (tab === 'discover') await openWindow(wrapper, 'Redden in open water')
      else await wrapper.get('[data-test="taken-over-row"] .cc-open, [data-test="taken-over-row"] .cc-main').trigger('click')
      await flushPromises()
      mockApi({ references: [], extra: (url) => (url === '/api/organisation/course-references/31/copy' ? refused : null) })
      await wrapper.get('[data-test="copy-reference"]').trigger('click')
      await answer(true)
      if (tab !== 'discover') await openTab(wrapper, 'discover')
      expect(label(wrapper, 1).exists()).toBe(true)
      wrapper.unmount()
    })
  })

  // Taking over (specs/024 US1): no question first, and the button of the window shows the outcome.
  describe('taking over', () => {
    const DUIKEN = { ...REF, courseId: 41, name: 'Duiken', owner: { id: 5, name: 'Reddingsbrigade Zuid' } }
    const refuse = (status, code) => jsonResponse(status, { error: { code, message: 'Van de server.' } })
    const FAILED = 'Overnemen is niet gelukt. Probeer het later opnieuw.'
    /** The page, whose POST waits for `answer(response)`. */
    async function setup(options = {}) {
      const requests = []
      mockApi({
        ...options,
        extra: (url, init) =>
          url === '/api/organisation/course-references' && init.method === 'POST'
            ? new Promise((resolve) => requests.push({ body: JSON.parse(init.body), resolve }))
            : null,
      })
      const { wrapper } = await discover()
      const answer = async (response) => {
        requests.at(-1).resolve(response)
        await flushPromises()
      }
      return { wrapper, requests, answer }
    }
    async function start(wrapper, name = 'Duiken') {
      await openWindow(wrapper, name)
      await wrapper.get('[data-test="add-course"]').trigger('click')
      await flushPromises()
    }
    const close = (wrapper) => wrapper.get('[data-test="details-close"]').trigger('click')
    const label = (wrapper) => libraryCards(wrapper)[0].find('[data-test="already-taken-over"]')
    const takenOverCount = (wrapper) => tabButton(wrapper, 'taken-over').get('[data-test="tab-count"]').text()
    const messages = () => ui.toasts.map((t) => t.message)
    beforeEach(() => (ui.confirm = null))

    it('starts at once, and turns green with the label and the count right away', async () => {
      const { wrapper, requests, answer } = await setup()
      await start(wrapper)
      expect(ui.confirm).toBe(null)
      expect(requests.map((r) => r.body)).toEqual([{ courseId: 41 }])
      expect(takeOverState(wrapper)).toBe('busy')
      expect(label(wrapper).exists()).toBe(false)
      await answer(jsonResponse(201, DUIKEN))
      expect(takeOverState(wrapper)).toBe('done')
      expect(wrapper.get('[data-test="add-course"]').classes()).toContain('celebrate')
      expect(label(wrapper).exists()).toBe(true)
      expect(takenOverCount(wrapper)).toBe('2')
      expect(messages()).toEqual([])
      expect(wrapper.get('[data-test="view-taken-over"]').attributes('href')).toBe('/course-library?tab=taken-over&open=41')
      wrapper.unmount()
    })

    it('shows a failure in the window, without a message elsewhere', async () => {
      const { wrapper, answer } = await setup()
      await start(wrapper)
      await answer(refuse(500, 'internal_error'))
      expect(wrapper.get('[data-test="add-error"]').text()).toBe(FAILED)
      expect(takeOverState(wrapper)).toBe('idle')
      expect(label(wrapper).exists()).toBe(false)
      expect(messages()).toEqual([])
      wrapper.unmount()
    })

    it('names the course in a message when the window was closed before the failure', async () => {
      const { wrapper, answer } = await setup()
      await start(wrapper)
      await close(wrapper)
      await answer(refuse(500, 'internal_error'))
      expect(messages()).toEqual([`“Duiken”: ${FAILED}`])
      wrapper.unmount()
    })

    it('also tells it on another tab', async () => {
      const { wrapper, answer } = await setup()
      await start(wrapper)
      await openTab(wrapper, 'mine')
      await answer(refuse(500, 'internal_error'))
      expect(messages()).toEqual([`“Duiken”: ${FAILED}`])
      wrapper.unmount()
    })

    it('is still busy when the window opens again, and then shows the outcome', async () => {
      const { wrapper, requests, answer } = await setup()
      await start(wrapper)
      await close(wrapper)
      await openWindow(wrapper, 'Duiken')
      expect(takeOverState(wrapper)).toBe('busy')
      await wrapper.get('[data-test="add-course"]').trigger('click')
      expect(requests).toHaveLength(1)
      await answer(jsonResponse(201, DUIKEN))
      expect(takeOverState(wrapper)).toBe('done')
      expect(wrapper.get('[data-test="add-course"]').classes()).not.toContain('celebrate')
      wrapper.unmount()
    })

    it('tells about a failure when the window was opened again meanwhile', async () => {
      const { wrapper, answer } = await setup()
      await start(wrapper)
      await close(wrapper)
      await openWindow(wrapper, 'Duiken')
      await answer(refuse(500, 'internal_error'))
      expect(takeOverState(wrapper)).toBe('idle')
      expect(messages()).toEqual([`“Duiken”: ${FAILED}`])
      wrapper.unmount()
    })

    it('leaves the window of another course alone', async () => {
      const { wrapper, answer } = await setup({ references: [] })
      await start(wrapper)
      await close(wrapper)
      await openWindow(wrapper, 'Redden in open water')
      await answer(refuse(404, 'not_found'))
      expect(wrapper.get('[role="dialog"]').attributes('aria-label')).toBe('Redden in open water')
      expect(takeOverState(wrapper)).toBe('idle')
      expect(messages()).toEqual(['Deze cursus is niet meer beschikbaar.'])
      wrapper.unmount()
    })

    it('updates the label and the count when a colleague was first', async () => {
      const { wrapper, answer } = await setup()
      await start(wrapper)
      // The colleague's course is in the list the store loads again.
      const waiting = globalThis.fetch.getMockImplementation()
      globalThis.fetch.mockImplementation(async (url, init = {}) =>
        url === '/api/organisation/course-references' && init.method !== 'POST' ? jsonResponse(200, { references: [REF, DUIKEN] }) : waiting(url, init),
      )
      await answer(refuse(409, 'course_already_added'))
      expect(takeOverState(wrapper)).toBe('done')
      expect(label(wrapper).exists()).toBe(true)
      expect(takenOverCount(wrapper)).toBe('2')
      expect(messages()).toEqual([])
      wrapper.unmount()
    })

    it('closes the window and loads the list again when the course is no longer available', async () => {
      const { wrapper, answer } = await setup()
      await start(wrapper)
      await answer(refuse(404, 'not_found'))
      expect(wrapper.find('[data-test="library-details"]').exists()).toBe(false)
      expect(messages()).toEqual(['Deze cursus is niet meer beschikbaar.'])
      expect(vi.mocked(listLibraryCourses)).toHaveBeenCalledTimes(2)
      wrapper.unmount()
    })
  })
})
