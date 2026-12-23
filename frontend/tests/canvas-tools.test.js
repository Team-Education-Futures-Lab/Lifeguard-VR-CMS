import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import CanvasEditor from '../src/editor/CanvasEditor.vue'
import { provideEditor } from '../src/editor/context'
import { toEditor } from '../src/lib/courseMapping'
import { useCourseHistory } from '../src/lib/history'
import { docs } from './editorHarness'
import { mountCourseEditor } from './publishHarness'

// "Canvas ordenen" is a small button with the zoom buttons (specs/020 US6, FR-027, FR-029).

vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })

function mountCanvas(doc) {
  let ed
  const Harness = defineComponent({
    setup() {
      const initial = toEditor(doc)
      const course = ref(initial.course)
      ed = provideEditor({ course, stepVideos: initial.stepVideos, doc, history: useCourseHistory(() => course.value), save: vi.fn() })
      return () => h(CanvasEditor)
    },
  })
  const wrapper = mount(Harness, { global: { stubs: { VueFlow: true, Background: true, MiniMap: true } } })
  return { wrapper, ed }
}

describe('the buttons at the bottom left of the canvas (specs/022 FR-002)', () => {
  it('add a block with a plus in front of its name', async () => {
    const { wrapper, ed } = mountCanvas(docs.doc(docs.video({ isStart: true })))
    const buttons = wrapper.findAll('.tools.left button')
    expect(buttons.map((b) => [b.attributes('data-test'), b.text()])).toEqual([['add-video', 'Videoblok'], ['add-question', 'Vraagblok']])
    expect(buttons.map((b) => b.findComponent({ name: 'Icon' }).props('name'))).toEqual(['plus', 'plus'])
    await buttons[1].trigger('click')
    expect(ed.course.nodes.map((n) => n.type)).toEqual(['video', 'question'])
  })
})

describe('the buttons at the bottom right of the canvas', () => {
  it('are four icon buttons with a tooltip and a name', () => {
    const { wrapper } = mountCanvas(docs.doc(docs.video({ isStart: true })))
    const buttons = wrapper.findAll('.tools.right button')
    const names = ['Inzoomen', 'Uitzoomen', 'Alles in beeld', 'Canvas ordenen']
    expect(buttons.map((b) => b.attributes('title'))).toEqual(names)
    expect(buttons.map((b) => b.attributes('aria-label'))).toEqual(names)
    expect(buttons.every((b) => b.text() === '')).toBe(true)
  })

  it('orders the canvas with the last one', async () => {
    const { wrapper, ed } = mountCanvas(docs.doc(docs.video({ isStart: true })))
    ed.tidyCanvas = vi.fn()
    await wrapper.get('[data-test="tidy"]').trigger('click')
    expect(ed.tidyCanvas).toHaveBeenCalledOnce()
  })

  it('is no longer in the bar', async () => {
    const { wrapper } = await mountCourseEditor(docs.doc(docs.video({ isStart: true })))
    expect(wrapper.get('header.bar').text()).not.toContain('Canvas ordenen')
    expect(wrapper.get('header.bar').find('[data-test="tidy"]').exists()).toBe(false)
  })
})
