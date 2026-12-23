import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import VideoNode from '../src/editor/VideoNode.vue'
import QuestionNode from '../src/editor/QuestionNode.vue'
import { mountCanvas } from './canvasHarness'
import { docs, mountEditor, s } from './editorHarness'

// Blocks on the canvas: plus, type and keyboard (specs/022 US3, US4, research R2, R8, R9).

vi.mock('../src/api/videos', async () => (await import('./tusMock')).videosModule())

let wrapper
afterEach(() => wrapper?.unmount())

describe('the plus under a video block', () => {
  it('is only there without a next block, and follows connect, disconnect and undo', async () => {
    const v2 = docs.video()
    const v1 = docs.video({ isStart: true })
    const harness = mountEditor(docs.doc(v1, v2), { component: VideoNode, props: (course) => ({ node: course.nodes[0] }) })
    wrapper = harness.wrapper
    const { ed, history } = harness
    const plus = () => wrapper.find('[data-test="plus"]').exists()
    const point = () => wrapper.find('[data-handle="next"]').exists()
    expect([plus(), point()]).toEqual([true, true])
    ed.connect(s(v1.id), 'next', s(v2.id))
    await flushPromises()
    history.flush()
    expect([plus(), point()]).toEqual([false, true])
    history.undo()
    await flushPromises()
    expect(plus()).toBe(true)
    ed.connect(s(v1.id), 'next', s(v2.id))
    ed.disconnect(s(v1.id), 'next')
    await flushPromises()
    expect(plus()).toBe(true)
  })
})

describe('the type of a block', () => {
  it.each([
    ['video', VideoNode, 'Videoblok'],
    ['question', QuestionNode, 'Vraagblok'],
  ])('%s: icon and name', (type, component, label) => {
    ;({ wrapper } = mountEditor(docs.doc(docs[type]({ isStart: true })), { component, props: (course) => ({ node: course.nodes[0] }) }))
    const kind = wrapper.get('[data-test="block-type"]')
    expect(kind.text()).toBe(label)
    expect(kind.get('[data-block-type]').attributes('data-block-type')).toBe(type)
  })
})

describe('choosing a block', () => {
  it('gives Vue Flow a name per block, a click margin and no keyboard of its own', () => {
    const harness = mountCanvas(docs.doc(docs.video({ isStart: true }), docs.question()))
    wrapper = harness.wrapper
    const props = harness.flow().props()
    expect(props.nodes.map((n) => n.ariaLabel)).toEqual(['Videoblok: Zwembad', 'Vraagblok: Wat doe je?'])
    expect(props).toMatchObject({ nodeDragThreshold: 5, disableKeyboardA11y: true, edgesFocusable: false })
  })

  it.each(['Enter', ' '])('"%s" on a block opens its panel', async (key) => {
    const v = docs.video({ isStart: true })
    const harness = mountCanvas(docs.doc(v, docs.question()))
    wrapper = harness.wrapper
    const block = document.createElement('div')
    block.className = 'vue-flow__node'
    block.dataset.id = s(v.id)
    wrapper.get('.canvas').element.append(block)
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    block.dispatchEvent(event)
    await flushPromises()
    expect(event.defaultPrevented).toBe(true)
    expect(harness.ed.selectedId).toBe(s(v.id))
    expect(wrapper.get('aside.panel h2').text()).toBe('Videoblok')
    expect(wrapper.get('aside.panel .head [data-block-type]').attributes('data-block-type')).toBe('video')
  })
})
