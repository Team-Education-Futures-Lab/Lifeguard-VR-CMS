import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import CanvasEditor from '../src/editor/CanvasEditor.vue'
import { provideEditor } from '../src/editor/context'
import { toEditor } from '../src/lib/courseMapping'
import { useCourseHistory } from '../src/lib/history'
import { docs } from './editorHarness'

// The hint on a canvas without blocks (specs/025 FR-013, FR-014, contracts/ui.md § 3).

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
  const wrapper = mount(Harness, { global: { stubs: { VueFlow: true, Background: true, MiniMap: true, Inspector: true } } })
  return { wrapper, ed }
}
const hint = (wrapper) => wrapper.find('[data-test="canvas-hint"]')

describe('the hint on an empty canvas', () => {
  it('names the two buttons', () => {
    const { wrapper } = mountCanvas(docs.doc())
    expect(hint(wrapper).text().replace(/\s+/g, ' ')).toBe('Begin met + Videoblok of + Vraagblok')
  })

  it.each([
    ['add-video', 'video'],
    ['add-question', 'question'],
    ['hint-add-video', 'video'],
    ['hint-add-question', 'question'],
  ])('goes away after %s, and that block is the start', async (button, kind) => {
    const { wrapper, ed } = mountCanvas(docs.doc())
    await wrapper.get(`[data-test="${button}"]`).trigger('click')
    expect(hint(wrapper).exists()).toBe(false)
    expect(ed.course.nodes.map((n) => n.type)).toEqual([kind])
    expect(ed.course.startId).toBe(ed.course.nodes[0].id)
  })

  it('comes back when the last block is removed', async () => {
    const { wrapper, ed } = mountCanvas(docs.doc(docs.video({ isStart: true })))
    expect(hint(wrapper).exists()).toBe(false)
    await ed.removeNode(ed.course.nodes[0].id)
    await nextTick()
    expect(hint(wrapper).exists()).toBe(true)
  })
})
