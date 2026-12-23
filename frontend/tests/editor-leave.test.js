import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { h } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import CourseEditor from '../src/editor/CourseEditor.vue'
import { ui } from '../src/lib/ui'
import { docs } from './editorHarness'
import { editorStubs } from './editorStubs'
import { jsonResponse } from './helpers'

// Leaving the editor (specs/021 US4, FR-030 – FR-033, contracts/ui.md § 5).

let wrapper
let router
let calls
let fail
const doc = docs.doc(docs.video({ isStart: true }))
const Page = { template: '<div />' }

beforeEach(async () => {
  ui.confirm = null
  ui.toasts.splice(0)
  calls = []
  fail = false
  globalThis.fetch.mockImplementation(async (url, init = {}) => {
    calls.push(url.endsWith('/details') ? 'details' : (init.method ?? 'GET'))
    if (init.method === 'DELETE') return new Response(null, { status: 204 })
    if (fail) return jsonResponse(500, { error: { code: 'internal_error', message: 'Er ging iets mis.' } })
    return jsonResponse(200, { ...doc, ...(init.body ? { name: JSON.parse(init.body).name } : {}) })
  })
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/course-library', component: Page },
      { path: '/videos', component: Page },
      { path: '/login', component: Page },
      { path: '/courses/12', component: { render: () => h(CourseEditor, { doc }) } },
    ],
  })
  await router.push('/courses/12')
  wrapper = mount({ render: () => h(RouterView) }, { global: { plugins: [router], stubs: { ...editorStubs, CanvasEditor: true, teleport: true } }, attachTo: document.body })
  await flushPromises()
})
afterEach(() => wrapper.unmount())

const state = () => wrapper.findComponent(CourseEditor).vm.$.setupState
const path = () => router.currentRoute.value.path
async function changeBlock() {
  state().course.nodes[0].x += 50
  await flushPromises()
}
async function go(to) {
  if (to) router.push(to)
  else await wrapper.get('[data-test="back"]').trigger('click')
  await flushPromises()
}
async function answer(value) {
  ui.confirm.resolve(value)
  await flushPromises()
}

describe('the back button', () => {
  it('is a link with an arrow and "Cursusbibliotheek", and asks nothing without changes', async () => {
    const back = wrapper.get('[data-test="back"]')
    expect(back.element.tagName).toBe('A')
    expect(back.text()).toBe('Cursusbibliotheek')
    expect(back.find('svg').exists()).toBe(true)
    await go()
    expect(ui.confirm).toBeNull()
    expect(path()).toBe('/course-library')
  })
})

describe('with unsaved blocks', () => {
  beforeEach(changeBlock)

  it('asks with three choices', async () => {
    await go()
    expect(path()).toBe('/courses/12')
    expect(ui.confirm).toMatchObject({
      title: 'Wijzigingen niet opgeslagen',
      body: 'Wil je je wijzigingen opslaan voordat je deze pagina verlaat?',
      confirmLabel: 'Opslaan en terug',
      extraLabel: 'Niet opslaan',
    })
    await answer(false)
    expect(path()).toBe('/courses/12')
    expect(calls).toEqual([])
  })

  it('"Opslaan en terug" saves first, and stays when that fails', async () => {
    fail = true
    await go()
    await answer(true)
    expect(calls).toEqual(['PUT'])
    expect(path()).toBe('/courses/12')
    expect(ui.toasts.map((t) => t.message)).toContain('De cursus is niet opgeslagen. Probeer het opnieuw.')
    fail = false
    await go()
    await answer(true)
    expect(path()).toBe('/course-library')
  })

  it('"Niet opslaan" leaves without a request', async () => {
    await go()
    await answer('extra')
    expect(calls).toEqual([])
    expect(path()).toBe('/course-library')
  })

  it('says "Opslaan en verlaten" for another page', async () => {
    await go('/videos')
    expect(ui.confirm.confirmLabel).toBe('Opslaan en verlaten')
    await answer('extra')
    expect(path()).toBe('/videos')
  })

  it('asks nothing on the way to a login page', async () => {
    await go('/login')
    expect(ui.confirm).toBeNull()
    expect(path()).toBe('/login')
  })
})

describe('with a title that was just typed', () => {
  it('saves it and asks nothing', async () => {
    state().course.name = 'Nieuwe titel'
    await flushPromises()
    await go()
    expect(calls).toEqual(['details'])
    expect(ui.confirm).toBeNull()
    expect(path()).toBe('/course-library')
  })

  it('asks when that fails', async () => {
    fail = true
    state().course.name = 'Nieuwe titel'
    await flushPromises()
    await go()
    expect(ui.confirm.title).toBe('Wijzigingen niet opgeslagen')
    await answer('extra')
    expect(path()).toBe('/course-library')
  })
})

describe('closing or reloading the tab', () => {
  const asks = () => {
    const event = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(event)
    return event.defaultPrevented
  }

  it('lets the browser ask with an unsaved block or title, not when all is saved', async () => {
    expect(asks()).toBe(false)
    state().course.name = 'Nieuwe titel'
    await flushPromises()
    expect(asks()).toBe(true)
    await state().ed.flushDetails()
    expect(asks()).toBe(false)
    await changeBlock()
    expect(asks()).toBe(true)
  })
})
