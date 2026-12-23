import { mount } from '@vue/test-utils'
import { vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import CanvasEditor from '../src/editor/CanvasEditor.vue'
import { provideEditor } from '../src/editor/context'
import { toEditor } from '../src/lib/courseMapping'
import { useCourseHistory } from '../src/lib/history'

/** Mounts the canvas with the panel in the page. Vue Flow is a stand-in: `flow()` gives its props. */
export function mountCanvas(doc) {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
  const harness = {}
  const Harness = defineComponent({
    setup() {
      const initial = toEditor(doc)
      const course = ref(initial.course)
      harness.history = useCourseHistory(() => course.value)
      harness.ed = provideEditor({ course, stepVideos: initial.stepVideos, doc, history: harness.history, save: vi.fn() })
      return () => h(CanvasEditor)
    },
  })
  harness.wrapper = mount(Harness, { attachTo: document.body, global: { stubs: { VueFlow: true, Background: true, MiniMap: true } } })
  harness.flow = () => harness.wrapper.findComponent({ name: 'VueFlow' })
  return harness
}
