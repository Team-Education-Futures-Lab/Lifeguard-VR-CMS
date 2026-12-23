import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import OrganisationLayout from '../src/components/OrganisationLayout.vue'
import { jsonResponse } from './helpers'

// The counter of new versions next to "Cursussen" (specs/010 FR-012, contracts/ui.md § Teller).

const ref = (courseId, notice) => ({ courseId, name: `Cursus ${courseId}`, notice, newVersion: notice ? { versionNumber: 2 } : null })

function mockApi(references) {
  globalThis.fetch.mockImplementation(async (url) => {
    if (url === '/api/organisation/course-references') return jsonResponse(200, { references, noticeCount: references.filter((r) => r.notice).length })
    return jsonResponse(404, { error: { code: 'not_found', message: 'Niet gevonden.' } })
  })
}

async function mountLayout(path = '/course-library') {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:p(.*)', component: { template: '<div />' } }] })
  await router.push(path)
  const wrapper = mount(OrganisationLayout, {
    attachTo: document.body,
    global: { plugins: [router], stubs: { UploadIndicator: true, VideoUploader: true, OrgLogo: true } },
  })
  await flushPromises()
  return { wrapper, router }
}

describe('the notice counter', () => {
  it('shows the number of courses with a notice, with a label', async () => {
    mockApi([ref(1, true), ref(2, true), ref(3, false)])
    const { wrapper } = await mountLayout()
    const count = wrapper.get('[data-test="notice-count"]')
    expect(count.text()).toBe('2')
    expect(count.attributes('aria-label')).toBe('2 cursussen met een nieuwe versie')
  })

  it('uses the singular for one course', async () => {
    mockApi([ref(1, true)])
    const { wrapper } = await mountLayout()
    expect(wrapper.get('[data-test="notice-count"]').attributes('aria-label')).toBe('1 cursus met een nieuwe versie')
  })

  it('is not there without notices', async () => {
    mockApi([ref(3, false)])
    const { wrapper } = await mountLayout()
    expect(wrapper.find('[data-test="notice-count"]').exists()).toBe(false)
  })
})

// The menu of an organisation (specs/016 US1, US8, FR-001, FR-002, FR-025, contracts/ui.md § Menubalk).
describe('the menu', () => {
  const items = (nav) => nav.findAll('a').map((a) => a.text().replace(/\d+$/, '').trim())

  it('has Cursusbibliotheek, Videobibliotheek, Klassikale les, Huisstijl and Quest koppelen', async () => {
    mockApi([])
    const { wrapper } = await mountLayout()
    expect(items(wrapper.get('.org-nav'))).toEqual(['Cursusbibliotheek', 'Videobibliotheek', 'Klassikale les', 'Huisstijl', 'Quest koppelen'])
    expect(items(wrapper.get('[data-test="menu-panel"]'))).toEqual(['Cursusbibliotheek', 'Videobibliotheek', 'Klassikale les', 'Huisstijl', 'Quest koppelen'])
    wrapper.unmount()
  })

  it('marks Cursusbibliotheek on the library and in the editor', async () => {
    mockApi([])
    for (const path of ['/course-library?tab=discover', '/courses/12']) {
      const { wrapper } = await mountLayout(path)
      const link = wrapper.get('.org-nav a')
      expect(link.classes()).toContain('on')
      expect(link.attributes('aria-current')).toBe('page')
      wrapper.unmount()
    }
    const { wrapper } = await mountLayout('/videos')
    expect(wrapper.get('.org-nav a').classes()).not.toContain('on')
    wrapper.unmount()
  })

  it('stays open when the page adds its tab to the address, and closes on a choice of the same page', async () => {
    mockApi([])
    const { wrapper, router } = await mountLayout()
    const button = wrapper.get('[data-test="menu-button"]')
    await button.trigger('click')
    await router.replace({ query: { tab: 'mine' } })
    await flushPromises()
    expect(button.attributes('aria-expanded')).toBe('true')
    await wrapper.get('[data-test="menu-panel"]').findAll('a')[0].trigger('click')
    await flushPromises()
    expect(button.attributes('aria-expanded')).toBe('false')
  })

  it('shows the counter at Cursusbibliotheek and next to the menu button', async () => {
    mockApi([ref(1, true)])
    const { wrapper } = await mountLayout()
    expect(wrapper.get('.org-nav a').get('[data-test="notice-count"]').text()).toBe('1')
    expect(wrapper.get('[data-test="menu-notice-count"]').text()).toBe('1')
    wrapper.unmount()
  })

  it('opens and closes the panel with the button, and says so', async () => {
    mockApi([])
    const { wrapper } = await mountLayout()
    const button = wrapper.get('[data-test="menu-button"]')
    expect(button.attributes()).toMatchObject({ 'aria-expanded': 'false', 'aria-controls': 'org-menu', 'aria-label': 'Menu' })
    expect(wrapper.get('[data-test="menu-panel"]').isVisible()).toBe(false)
    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(wrapper.get('[data-test="menu-panel"]').isVisible()).toBe(true)
    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('false')
    wrapper.unmount()
  })

  it('closes on Escape with the focus back on the button', async () => {
    mockApi([])
    const { wrapper } = await mountLayout()
    const button = wrapper.get('[data-test="menu-button"]')
    await button.trigger('click')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(button.element)
    wrapper.unmount()
  })

  it('closes on a click outside, and not on a click inside', async () => {
    mockApi([])
    const { wrapper } = await mountLayout()
    const button = wrapper.get('[data-test="menu-button"]')
    await button.trigger('click')
    wrapper.get('[data-test="menu-panel"]').element.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flushPromises()
    expect(button.attributes('aria-expanded')).toBe('true')
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flushPromises()
    expect(button.attributes('aria-expanded')).toBe('false')
    wrapper.unmount()
  })

  it('closes after choosing an item', async () => {
    mockApi([])
    const { wrapper, router } = await mountLayout()
    const button = wrapper.get('[data-test="menu-button"]')
    await button.trigger('click')
    await wrapper.get('[data-test="menu-panel"]').findAll('a')[1].trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/videos')
    expect(button.attributes('aria-expanded')).toBe('false')
    wrapper.unmount()
  })
})
