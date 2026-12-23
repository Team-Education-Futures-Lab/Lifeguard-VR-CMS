import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import CourseEditor from '../src/editor/CourseEditor.vue'
import { editorStubs } from './editorStubs'
import { jsonResponse } from './helpers'

// Mounts the course editor with an API stand-in for the publishing tests (specs/006, 009). `routes`
// maps 'PUT', 'details', 'publish', 'unpublish', 'availability' and 'organisations' to a function that returns
// a Response; every call is recorded.

export const publication = (versionNumber = 1) => ({
  versionNumber,
  publishedAt: '2026-11-23T13:05:00.000Z',
  hasUnavailableVideo: false,
})

/** The other organisations, for "Selectief" (specs/009, 020). */
export const ORGANISATIONS = [
  { id: 4, name: 'Brandweer Noord' },
  { id: 5, name: 'Zwembad B' },
  { id: 6, name: 'Zwembad C' },
]

export async function mountCourseEditor(doc, routes = {}, props = {}, options = {}) {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:p(.*)', component: { template: '<div />' } }] })
  await router.push(`/courses/${doc.id}`)
  const calls = []
  globalThis.fetch.mockImplementation(async (url, init = {}) => {
    const method = init.method ?? 'GET'
    const action = url.endsWith('/publish')
      ? 'publish'
      : url.endsWith('/unpublish')
        ? 'unpublish'
        : url.endsWith('/availability')
          ? 'availability'
          : url.endsWith('/details')
            ? 'details'
            : url === '/api/organisation/organisations'
              ? 'organisations'
              : method
    calls.push({ action, body: init.body ? JSON.parse(init.body) : undefined })
    if (routes[action]) return routes[action](init.body ? JSON.parse(init.body) : undefined)
    if (action === 'organisations') return jsonResponse(200, { organisations: ORGANISATIONS })
    return jsonResponse(200, doc)
  })
  const wrapper = mount(CourseEditor, {
    ...options,
    props: { doc, ...props },
    global: { plugins: [router], stubs: { ...editorStubs, CanvasEditor: true, teleport: true } },
  })
  await flushPromises()
  return { wrapper, calls }
}

/** Opens the menu of the publish button (specs/021 contracts/ui.md § 2). */
export async function openMenu(wrapper) {
  await wrapper.get('[data-test="publish-menu"]').trigger('click')
}

/** Clicks 'publish' ("Publiceren", "Bijwerken") on the button itself, or 'unpublish' in its menu. */
export async function choose(wrapper, item) {
  if (item !== 'publish') await openMenu(wrapper)
  await wrapper.get(`[data-test="${item}"]`).trigger('click')
  await flushPromises()
}

/** Opens the availability button's menu and picks a status (specs/020 FR-016). */
export async function pickAvailability(wrapper, visibility) {
  await wrapper.get('[data-test="availability-button"]').trigger('click')
  await wrapper.get(`[data-test="pick-${visibility}"]`).trigger('click')
  // The organisations are loaded first; a direct choice is then sent.
  await flushPromises()
}
