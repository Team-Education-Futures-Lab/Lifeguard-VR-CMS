import { beforeEach, describe, expect, it } from 'vitest'
import { docs, mountEditor, s } from './editorHarness'
import { mountCourseEditor } from './publishHarness'

// The editor has one view: the canvas with the panel (specs/020 FR-028, research R8).

beforeEach(() => localStorage.clear())

describe('one view', () => {
  it.each([[null], ['list'], ['popover']])('shows the canvas without view buttons, also with the old preference %s', async (old) => {
    if (old) localStorage.setItem('cms:editor-variant', old)
    const { wrapper } = await mountCourseEditor(docs.doc(docs.video({ isStart: true })))
    expect(wrapper.find('[role="radiogroup"][aria-label="Weergave"]').exists()).toBe(false)
    expect(wrapper.find('canvas-editor-stub').exists()).toBe(true)
  })

  it('open() selects the step and brings it into view', () => {
    const v = docs.video({ isStart: true })
    const { ed } = mountEditor(docs.doc(v))
    ed.open(s(v.id))
    expect(ed.selectedId).toBe(s(v.id))
    expect(ed.focusRequest).toMatchObject({ id: s(v.id) })
  })
})
