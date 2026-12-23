import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import CourseCard from '../src/components/CourseCard.vue'
import Icon from '../src/components/Icon.vue'
import { ORIGIN_ICON } from '../src/lib/origin'
import { defaultStyle } from '../src/config/defaultStyle'
import { countsText, fromLibraryCourse, fromOwnCourse, fromReference } from '../src/lib/courseCard'

// The card of the course overview (specs/015 contracts/ui.md § Kaart, data-model.md § Kaartobject).

const OWN = { id: 12, name: 'Redden', description: 'Over redden.', videoMode: '360', thumbnailUrl: '/t.jpg', videoStepCount: 2, questionStepCount: 1, basedOn: null }
const REFERENCE = {
  courseId: 40,
  name: 'Stroming',
  description: 'Over stroming.',
  videoMode: 'flat',
  owner: { id: 4, name: 'Brandweer Noord', logoUrl: '/media/logos/noord.png' },
  version: { versionNumber: 2, publishedAt: '2026-11-20T10:00:00.000Z', stepCount: 4, videoCount: 1, videoStepCount: 3, questionStepCount: 1 },
  thumbnailUrl: '/r.jpg',
}

describe('lib/courseCard', () => {
  it('counts like the rest of the app, with a curly apostrophe', () => {
    expect(countsText(1, 1)).toBe('1 video · 1 vraag')
    expect(countsText(2, 3)).toBe('2 video’s · 3 vragen')
    expect(countsText(0, 0)).toBe('0 video’s · 0 vragen')
  })

  it('makes the card of an own course', () => {
    expect(fromOwnCourse(OWN, { logoUrl: '/media/logos/eigen.png', organisationName: 'Zwembad B' })).toEqual({
      kind: 'own',
      name: 'Redden',
      videoMode: '360',
      origin: '',
      originMeaning: '',
      icon: 'building',
      thumbnailUrl: '/t.jpg',
      logoUrl: '/media/logos/eigen.png',
      logoAlt: 'Logo Zwembad B',
      description: 'Over redden.',
      videoStepCount: 2,
      questionStepCount: 1,
    })
  })

  it('makes the card of an own copy', () => {
    const card = fromOwnCourse({ ...OWN, basedOn: { courseName: 'Stroming', ownerName: 'Brandweer Noord' } }, {})
    expect(card).toMatchObject({ kind: 'copy', origin: 'Brandweer Noord', originMeaning: 'Gebaseerd op een cursus van', icon: 'copy', logoUrl: defaultStyle.logoUrl })
    // Nothing to say without a name.
    expect(fromOwnCourse({ ...OWN, basedOn: { courseName: 'Stroming', ownerName: '' } }, {}).origin).toBe('')
  })

  it('makes the card of a taken-over course from its chosen version', () => {
    expect(fromReference(REFERENCE)).toEqual({
      kind: 'takenOver',
      name: 'Stroming',
      videoMode: 'flat',
      origin: 'Brandweer Noord',
      originMeaning: 'Overgenomen van',
      owner: { id: 4, name: 'Brandweer Noord' },
      icon: 'link',
      thumbnailUrl: '/r.jpg',
      logoUrl: '/media/logos/noord.png',
      logoAlt: 'Logo Brandweer Noord',
      description: 'Over stroming.',
      videoStepCount: 3,
      questionStepCount: 1,
    })
  })

  it('uses the default logo when the owner has none or no longer exists', () => {
    expect(fromReference({ ...REFERENCE, owner: { ...REFERENCE.owner, logoUrl: null } }).logoUrl).toBe(defaultStyle.logoUrl)
  })
})

async function mountCard(card, { to = null, slots = {}, props = {} } = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/courses', component: { template: '<div />' } },
      { path: '/courses/:id', component: { template: '<div />' } },
    ],
  })
  await router.push('/courses')
  const wrapper = mount(CourseCard, { props: { card, to, ...props }, slots, global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
  return { wrapper, router }
}

describe('CourseCard', () => {
  it('shows thumbnail with name and origin, logo, status and description, in this order', async () => {
    const { wrapper } = await mountCard(fromOwnCourse(OWN, { logoUrl: '/media/logos/eigen.png', organisationName: 'Zwembad B' }), {
      to: '/courses/12',
      slots: { availability: '<span>Privé</span>', status: '<span>Concept</span>' },
    })
    const parts = wrapper.get('.course-card').element.children
    expect([...parts].map((el) => el.className)).toEqual(['cc-media', 'cc-logo', 'cc-status', 'cc-description', 'cc-actions'])
    expect(wrapper.get('.cc-thumb').attributes('src')).toBe('/t.jpg')
    expect(wrapper.get('.cc-title').text()).toBe('Redden')
    // An own course needs no label that says so (specs/024 FR-019).
    expect(wrapper.find('.cc-origin').exists()).toBe(false)
    expect(wrapper.get('[data-test="owner-logo"]').attributes()).toMatchObject({ src: '/media/logos/eigen.png', alt: 'Logo Zwembad B' })
    // From top to bottom: availability, labels, and the block with only the counts (specs/024 R6).
    expect([...wrapper.get('.cc-status').element.children].map((el) => el.textContent.trim())).toEqual(['Privé', 'Concept', '2 video’s · 1 vraag'])
    expect(wrapper.get('[data-test="course-labels"]').text()).toBe('Concept')
    expect(wrapper.get('[data-test="course-counts"]').text()).toBe('2 video’s · 1 vraag')
    wrapper.unmount()
  })

  it('links the description to the main element', async () => {
    const { wrapper } = await mountCard(fromReference({ ...REFERENCE, description: 'Over redden.' }))
    const text = wrapper.get('[data-test="course-description-text"]')
    expect(text.text()).toBe('Over redden.')
    expect(wrapper.get('.cc-main').attributes('aria-describedby')).toBe(text.attributes('id'))
    wrapper.unmount()
  })

  it('opens the link on a click anywhere on the card', async () => {
    const { wrapper, router } = await mountCard(fromOwnCourse(OWN), { to: '/courses/12' })
    // The keyboard and a screen reader use the picture.
    expect(wrapper.get('a.cc-open').attributes()).toMatchObject({ href: '/courses/12', 'aria-label': 'Redden openen' })
    await wrapper.get('.cc-logo').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/courses/12')
    wrapper.unmount()
  })

  // Name and description of an own course are changed in place (specs/024 US5).
  describe('with save', () => {
    const own = (save = vi.fn().mockResolvedValue()) => mountCard(fromOwnCourse(OWN), { to: '/courses/12', props: { save } })

    it.each([
      ['name', 'Redden 2'],
      ['description', 'Nieuw.'],
    ])('changes the %s without opening the course', async (field, text) => {
      const save = vi.fn().mockResolvedValue()
      const { wrapper, router } = await own(save)
      await wrapper.get(`[data-test="edit-${field}"]`).trigger('click')
      await wrapper.get('[data-test="editor"]').trigger('click')
      const input = wrapper.get(`[data-test="${field}-input"]`)
      await input.setValue(text)
      await input.trigger('focusout')
      await flushPromises()
      expect(save.mock.calls).toEqual([[{ [field]: text }]])
      expect(router.currentRoute.value.path).toBe('/courses')
      wrapper.unmount()
    })

    it('only closes the text on a click next to it', async () => {
      const { wrapper, router } = await own()
      const logo = wrapper.get('.cc-logo')
      await wrapper.get('[data-test="edit-name"]').trigger('click')
      await logo.trigger('mousedown')
      await wrapper.get('[data-test="name-input"]').trigger('focusout')
      await logo.trigger('click')
      await flushPromises()
      expect(router.currentRoute.value.path).toBe('/courses')
      expect(wrapper.find('[data-test="name-input"]').exists()).toBe(false)
      await logo.trigger('mousedown')
      await logo.trigger('click')
      await flushPromises()
      expect(router.currentRoute.value.path).toBe('/courses/12')
      wrapper.unmount()
    })

    it('keeps the old description when it is made empty', async () => {
      const save = vi.fn()
      const { wrapper } = await own(save)
      await wrapper.get('[data-test="edit-description"]').trigger('click')
      await wrapper.get('[data-test="description-input"]').setValue(' ')
      await wrapper.get('[data-test="description-input"]').trigger('focusout')
      expect(save).not.toHaveBeenCalled()
      expect(wrapper.get('[data-test="text-problem"]').text()).toBe('Vul een beschrijving in. De oude beschrijving is teruggezet.')
      wrapper.unmount()
    })
  })

  it('without a link, has exactly one button and emits open', async () => {
    const { wrapper } = await mountCard(fromReference(REFERENCE))
    expect(wrapper.findAll('button')).toHaveLength(1)
    await wrapper.get('.cc-logo').trigger('click')
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('open')).toHaveLength(2)
    wrapper.unmount()
  })

  it('does not open from a button in the actions', async () => {
    const { wrapper, router } = await mountCard(fromOwnCourse(OWN), {
      to: '/courses/12',
      slots: { actions: '<button class="icon-btn" title="Verwijderen">x</button>' },
    })
    await wrapper.get('[title="Verwijderen"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/courses')
    wrapper.unmount()
  })

  it('does not open from the availability, also next to its button', async () => {
    const { wrapper, router } = await mountCard(fromOwnCourse(OWN), {
      to: '/courses/12',
      slots: { availability: '<div class="menu"><button class="choice">x</button></div>' },
    })
    await wrapper.get('.choice').trigger('click')
    await wrapper.get('.menu').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/courses')
    wrapper.unmount()
  })

  it('has no empty room for the availability or labels it does not have', async () => {
    const { wrapper } = await mountCard(fromReference(REFERENCE))
    expect(wrapper.get('.cc-status').element.children).toHaveLength(1)
    wrapper.unmount()
  })

  it('shows the placeholder without a thumbnail and after a load error', async () => {
    const { wrapper } = await mountCard(fromOwnCourse({ ...OWN, thumbnailUrl: null }), { to: '/courses/12' })
    expect(wrapper.find('[data-test="thumbnail-placeholder"]').exists()).toBe(true)
    await wrapper.setProps({ card: fromOwnCourse(OWN) })
    await wrapper.get('img.cc-thumb').trigger('error')
    expect(wrapper.find('[data-test="thumbnail-placeholder"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('falls back to the default logo when the logo does not load', async () => {
    const { wrapper } = await mountCard(fromReference(REFERENCE))
    await wrapper.get('[data-test="owner-logo"]').trigger('error')
    expect(wrapper.get('[data-test="owner-logo"]').attributes('src')).toBe(defaultStyle.logoUrl)
    wrapper.unmount()
  })

  // Icon and name only; the meaning of the icon is there for a screen reader (specs/027 US4).
  it('shows only the name as origin, also in the tooltip, with the data-test of its kind', async () => {
    const { wrapper } = await mountCard(fromReference(REFERENCE))
    expect(wrapper.get('[data-test="taken-over-pill"]').text()).toBe('Brandweer Noord')
    expect(wrapper.get('.cc-origin').attributes('title')).toBe('Brandweer Noord')
    expect(wrapper.get('.cc-origin').text()).toBe('Overgenomen van Brandweer Noord')
    expect(wrapper.get('.cc-origin .sr-only').text()).toBe('Overgenomen van')
    wrapper.unmount()
    const copy = await mountCard(fromOwnCourse({ ...OWN, basedOn: { courseName: 'Stroming', ownerName: 'Brandweer Noord' } }), { to: '/courses/12' })
    expect(copy.wrapper.get('[data-test="based-on"]').text()).toBe('Brandweer Noord')
    expect(copy.wrapper.get('.cc-origin').attributes('title')).toBe('Brandweer Noord')
    expect(copy.wrapper.get('.cc-origin').text()).toBe('Gebaseerd op een cursus van Brandweer Noord')
    copy.wrapper.unmount()
  })
})

// A shared course in "Ontdekken" gets the same card (specs/016 FR-010, FR-011).
describe('a shared course as a card (specs/016)', () => {
  const SHARED = {
    id: 31,
    name: 'Redden in open water',
    description: 'Over open water.',
    owner: { id: 4, name: 'Brandweer Noord', isOwn: false, logoUrl: '/media/logos/noord.png' },
    videoMode: 'flat',
    thumbnailUrl: '/api/organisation/course-library/31/thumbnail',
    videoStepCount: 2,
    questionStepCount: 1,
  }

  it('maps the course with owner, logo and counts, and falls back to the default logo', () => {
    expect(fromLibraryCourse(SHARED)).toMatchObject({
      kind: 'shared',
      origin: 'Brandweer Noord',
      originMeaning: 'Gedeeld door',
      owner: { id: 4, name: 'Brandweer Noord' },
      icon: 'globe',
      logoUrl: '/media/logos/noord.png',
      logoAlt: 'Logo Brandweer Noord',
      videoStepCount: 2,
      questionStepCount: 1,
    })
    expect(fromLibraryCourse({ ...SHARED, owner: { ...SHARED.owner, logoUrl: null } }).logoUrl).toBe(defaultStyle.logoUrl)
    expect(fromLibraryCourse({ ...SHARED, description: null, videoStepCount: undefined }).description).toBe('')
  })

  it('makes the origin a button that filters on the owner, only with ownerFilter', async () => {
    const { wrapper } = await mountCard(fromLibraryCourse(SHARED), { props: { ownerFilter: true } })
    expect(wrapper.get('[data-test="shared-by"]').text()).toBe('Brandweer Noord')
    expect(wrapper.get('.cc-origin').attributes('title')).toBe('Brandweer Noord')
    const filter = wrapper.get('.cc-origin-filter')
    expect(filter.attributes('title')).toBeUndefined()
    expect(filter.attributes('aria-label')).toBe('Gedeeld door Brandweer Noord. Alleen cursussen van deze organisatie tonen.')
    await wrapper.get('.cc-origin-filter').trigger('click')
    expect(wrapper.emitted('filter-owner')).toEqual([[{ id: 4, name: 'Brandweer Noord' }]])
    expect(wrapper.emitted('open')).toBeUndefined()
    wrapper.unmount()

    const plain = await mountCard(fromLibraryCourse(SHARED))
    expect(plain.wrapper.find('.cc-origin-filter').exists()).toBe(false)
    plain.wrapper.unmount()
  })
})

// The same origin icons everywhere, larger on the card (specs/018 US5, FR-020, FR-023).
describe('the origin icon on the card', () => {
  const LIBRARY = { ...REFERENCE, id: 40, owner: { id: 4, name: 'Brandweer Noord', logoUrl: null } }
  it.each([
    ['copy', fromOwnCourse({ ...OWN, basedOn: { courseName: 'Stroming', ownerName: 'Brandweer Noord' } }, { logoUrl: null, organisationName: 'Zwembad B' })],
    ['takenOver', fromReference(REFERENCE)],
    ['shared', fromLibraryCourse(LIBRARY)],
  ])('shows the %s icon at 18 px', async (kind, card) => {
    const { wrapper } = await mountCard(card)
    const icon = wrapper.get('.cc-origin').findComponent(Icon)
    expect(icon.props('name')).toBe(ORIGIN_ICON[kind])
    expect(icon.props('size')).toBe(18)
    wrapper.unmount()
  })
})
