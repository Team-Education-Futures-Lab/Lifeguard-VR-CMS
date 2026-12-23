import { RouterLinkStub, flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CourseLibraryDetailsDialog from '../src/components/CourseLibraryDetailsDialog.vue'
import Icon from '../src/components/Icon.vue'
import { ORIGIN_ICON } from '../src/lib/origin'
import { ui } from '../src/lib/ui'

// The origin in the window of a course in the course library (specs/018 US5, FR-022, contracts/ui.md § 4).

const OWNER = { id: 4, name: 'Brandweer Noord', logoUrl: null }
const COURSE = {
  id: 40,
  name: 'Redden in open water',
  description: 'Over open water.',
  owner: OWNER,
  videoMode: 'flat',
  versionNumber: 2,
  publishedAt: '2026-11-20T09:12:00.000Z',
  stepCount: 3,
  videoCount: 1,
  thumbnailUrl: null,
  takenOver: false,
}

const mountDialog = (props = {}) =>
  mount(CourseLibraryDetailsDialog, {
    props: { course: COURSE, takeOver: vi.fn(), ...props },
    global: { stubs: { teleport: true, RouterLink: RouterLinkStub } },
  })

describe('the origin in the window of a shared course', () => {
  it('shows the globe with only the name of the organisation (specs/027 US4) on the first line, before the type', () => {
    const wrapper = mountDialog()
    const origin = wrapper.get('[data-test="library-origin"]')
    expect(origin.text()).toBe('Brandweer Noord')
    expect(origin.attributes('title')).toBe('Brandweer Noord')
    const icon = origin.findComponent(Icon)
    expect(icon.props('name')).toBe(ORIGIN_ICON.shared)
    expect(icon.props('size')).toBe(18)
    const line = wrapper.get('p.owner').element
    expect(line.firstElementChild).toBe(origin.element)
    expect(line.querySelector('[data-test="video-mode"]')).not.toBe(null)
  })

  it('filters the library on the organisation when its name is clicked', async () => {
    const wrapper = mountDialog()
    const org = wrapper.get('[data-test="library-origin"] [data-test="owner"]')
    expect(org.attributes('title')).toBeUndefined()
    expect(org.attributes('aria-label')).toBe('Gedeeld door Brandweer Noord. Alleen cursussen van deze organisatie tonen.')
    await org.trigger('click')
    expect(wrapper.emitted('filter-owner')).toEqual([[OWNER]])
  })
})

// Taking over in the window (specs/024 US1, contracts/ui.md § 2). The tab does the request (research R1).
describe('taking over', () => {
  const button = (wrapper) => wrapper.get('[data-test="add-course"]')
  const state = (wrapper) => button(wrapper).attributes('data-state')
  async function click(wrapper) {
    await button(wrapper).trigger('click')
    await flushPromises()
  }
  beforeEach(() => {
    ui.confirm = null
    ui.toasts.length = 0
  })

  it('starts at once, without a question, and only once', async () => {
    let answer
    const takeOver = vi.fn(() => new Promise((resolve) => (answer = resolve)))
    const wrapper = mountDialog({ takeOver })
    expect(state(wrapper)).toBe('idle')
    await click(wrapper)
    await click(wrapper)
    expect(ui.confirm).toBe(null)
    expect(takeOver).toHaveBeenCalledTimes(1)
    expect(state(wrapper)).toBe('busy')
    answer({ outcome: 'done' })
    await flushPromises()
    expect(state(wrapper)).toBe('done')
  })

  it('celebrates, tells a screen reader and offers "Bekijken"', async () => {
    const wrapper = mountDialog({ takeOver: async () => ({ outcome: 'done' }) })
    expect(wrapper.get('[role="status"]').text()).toBe('')
    expect(wrapper.find('[data-test="view-taken-over"]').exists()).toBe(false)
    await click(wrapper)
    expect(button(wrapper).classes()).toContain('celebrate')
    expect(wrapper.get('[role="status"]').text()).toBe('“Redden in open water” is overgenomen.')
    expect(wrapper.getComponent(RouterLinkStub).props('to')).toEqual({ path: '/course-library', query: { tab: 'taken-over', open: '40' } })
    expect(wrapper.find('[data-test="already-taken-over"]').exists()).toBe(false)
    expect(ui.toasts).toEqual([])
  })

  it('does not celebrate when a colleague was first, or when it was taken over before', async () => {
    const wrapper = mountDialog({ takeOver: async () => ({ outcome: 'already' }) })
    await click(wrapper)
    expect(state(wrapper)).toBe('done')
    expect(button(wrapper).classes()).not.toContain('celebrate')

    const again = mountDialog({ course: { ...COURSE, takenOver: true } })
    expect(state(again)).toBe('done')
    expect(button(again).classes()).not.toContain('celebrate')
    expect(again.get('[role="status"]').text()).toBe('')
  })

  it('opens busy while the request of an earlier window still runs', async () => {
    const takeOver = vi.fn()
    const wrapper = mountDialog({ takeOver, busy: true })
    expect(state(wrapper)).toBe('busy')
    await click(wrapper)
    expect(takeOver).not.toHaveBeenCalled()
  })

  it('explains a failure, and a new attempt removes the explanation', async () => {
    const takeOver = vi.fn().mockResolvedValueOnce({ outcome: 'failed', message: 'Overnemen is niet gelukt.' })
    const wrapper = mountDialog({ takeOver })
    await click(wrapper)
    const error = wrapper.get('[data-test="add-error"]')
    expect(error.text()).toBe('Overnemen is niet gelukt.')
    expect(error.attributes('role')).toBe('alert')
    expect(state(wrapper)).toBe('idle')
    takeOver.mockReturnValueOnce(new Promise(() => {}))
    await click(wrapper)
    expect(wrapper.find('[data-test="add-error"]').exists()).toBe(false)
    expect(state(wrapper)).toBe('busy')
  })

})

// An own copy already (specs/027 US3, contracts/ui.md § 3): said right above the button.
describe('with an own copy', () => {
  const NOTICE =
    'Jullie hebben al een aangepaste kopie van deze cursus. Neem je hem opnieuw over, dan komt de oorspronkelijke cursus erbij. Jullie kopie verandert niet.'
  const copied = { ...COURSE, hasCopy: true }
  const notice = (wrapper) => wrapper.find('.modal-foot [data-test="has-copy-notice"]')
  const add = (wrapper) => wrapper.get('[data-test="add-course"]')

  it('says so before the button, which refers to it, in the part that never scrolls', () => {
    const wrapper = mountDialog({ course: copied })
    expect(notice(wrapper).text().replace(/\s+/g, ' ')).toBe(NOTICE)
    expect(notice(wrapper).element.compareDocumentPosition(add(wrapper).element)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(add(wrapper).attributes('aria-describedby')).toBe(notice(wrapper).attributes('id'))
    expect(wrapper.find('[data-test="has-copy-hint"]').exists()).toBe(false)
  })

  it('is not there without a copy, or when the course is taken over', () => {
    for (const course of [COURSE, { ...COURSE, hasCopy: false }, { ...copied, takenOver: true }]) {
      const wrapper = mountDialog({ course })
      expect(notice(wrapper).exists()).toBe(false)
      expect(add(wrapper).attributes('aria-describedby')).toBeUndefined()
    }
  })

  it('takes over with one click; then the notice is gone, but its room stays so the button does not move', async () => {
    const takeOver = vi.fn(async () => ({ outcome: 'done' }))
    ui.confirm = null
    const wrapper = mountDialog({ course: copied, takeOver })
    await add(wrapper).trigger('click')
    await flushPromises()
    expect(ui.confirm).toBe(null)
    expect(takeOver).toHaveBeenCalledTimes(1)
    expect(notice(wrapper).element.style.visibility).toBe('hidden')
    expect(add(wrapper).attributes('aria-describedby')).toBeUndefined()
  })

  it('shows a failure between the notice and the button', async () => {
    const wrapper = mountDialog({ course: copied, takeOver: async () => ({ outcome: 'failed', message: 'Overnemen is niet gelukt.' }) })
    await add(wrapper).trigger('click')
    await flushPromises()
    expect([...wrapper.get('.foot').element.children].slice(0, 3).map((el) => el.dataset.test)).toEqual(['has-copy-notice', 'add-error', 'add-course'])
    expect(notice(wrapper).element.style.visibility).toBe('')
  })
})
