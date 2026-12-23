import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountCanvas } from './canvasHarness'
import { docs, s } from './editorHarness'
import { mountCourseEditor } from './publishHarness'

// Keys of the canvas do not work through an open window, and Delete in the panel does not remove
// the block (specs/022 research R7).

vi.mock('../src/api/videos', async () => (await import('./tusMock')).videosModule())

let wrapper
afterEach(() => {
  wrapper?.unmount()
  document.body.innerHTML = ''
})

const press = (el, key, extra = {}) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra }))

/** A window on top, with a button that has the focus. */
function openWindow() {
  const el = document.createElement('div')
  el.innerHTML = '<div role="dialog" aria-modal="true"><button>OK</button></div>'
  document.body.append(el)
  return el.querySelector('button')
}

function selectedCanvas() {
  const v = docs.video({ isStart: true })
  const harness = mountCanvas(docs.doc(v))
  wrapper = harness.wrapper
  harness.ed.select(s(v.id))
  return { ...harness, id: s(v.id) }
}

describe('keys on the canvas', () => {
  it.each(['Escape', 'Delete', 'Backspace'])('%s does nothing while a window is open', async (key) => {
    const { ed, id } = selectedCanvas()
    press(openWindow(), key)
    await flushPromises()
    expect(ed.course.nodes).toHaveLength(1)
    expect(ed.selectedId).toBe(id)
  })

  it.each(['Delete', 'Backspace'])('%s on a button in the panel does not remove the block', async (key) => {
    const { ed } = selectedCanvas()
    await flushPromises()
    press(document.querySelector('aside.panel button'), key)
    await flushPromises()
    expect(ed.course.nodes).toHaveLength(1)
  })

  it('Escape in the panel closes the panel', async () => {
    const { ed } = selectedCanvas()
    await flushPromises()
    press(document.querySelector('aside.panel button'), 'Escape')
    expect(ed.selectedId).toBeNull()
  })

  it('Delete on the canvas removes the selected block, as before', async () => {
    const { ed } = selectedCanvas()
    press(document.body, 'Delete')
    await flushPromises()
    expect(ed.course.nodes).toHaveLength(0)
  })
})

describe('Ctrl+Z', () => {
  it('works in the editor, but not while a window is open', async () => {
    wrapper = (await mountCourseEditor(docs.doc(docs.video({ isStart: true })), {}, {}, { attachTo: document.body })).wrapper
    const { ed, history } = wrapper.vm.$.setupState
    ed.addNode('video', { x: 0, y: 300 })
    await flushPromises()
    history.flush()
    const button = openWindow()
    press(button, 'z', { ctrlKey: true })
    expect(ed.course.nodes).toHaveLength(2)
    button.closest('[role="dialog"]').remove()
    press(document.body, 'z', { ctrlKey: true })
    expect(ed.course.nodes).toHaveLength(1)
  })
})
