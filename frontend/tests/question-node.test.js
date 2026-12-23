import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import NodeEditForm from '../src/editor/NodeEditForm.vue'
import QuestionNode from '../src/editor/QuestionNode.vue'
import { provideEditor } from '../src/editor/context'
import { addNode } from '../src/lib/course'
import { toEditor } from '../src/lib/courseMapping'
import { useCourseHistory } from '../src/lib/history'
import { docs, mountEditor } from './editorHarness'
import { editorStubs } from './editorStubs'

// Question steps: 2 to 4 answers, exactly one correct (specs/004 US3, FR-013, FR-026), shown in green
// and red with a mark, and the start checkbox at the top (specs/022 US1, US5).

const EMPTY = { id: 12, name: 'Redding', description: 'Diep bad', steps: [] }

let ed
let node

/** Mounts `component` for one new question step inside a provided editor. */
function mountWith(component) {
  const Harness = defineComponent({
    setup() {
      const initial = toEditor(EMPTY)
      const course = ref(initial.course)
      const history = useCourseHistory(() => course.value)
      ed = provideEditor({ course, stepVideos: initial.stepVideos, doc: EMPTY, history, save: async () => EMPTY })
      node = addNode(course.value, 'question', { x: 0, y: 0 })
      return () => h(component, { node: course.value.nodes[0] })
    },
  })
  return mount(Harness, { global: { stubs: editorStubs } })
}

const correctFlags = () => ed.course.nodes[0].answers.map((a) => a.correct)

describe('a new question step', () => {
  beforeEach(() => mountWith(NodeEditForm))

  it('has two empty answers, the first one correct, and no video', () => {
    const q = ed.course.nodes[0]
    expect(q.answers.map((a) => a.text)).toEqual(['', ''])
    expect(correctFlags()).toEqual([true, false])
    expect(q).not.toHaveProperty('videoId')
    expect(ed.course.startId).toBe(node.id)
  })
})

describe('answers in the edit form', () => {
  let wrapper
  beforeEach(() => {
    wrapper = mountWith(NodeEditForm)
  })

  it('adds answers up to 4', async () => {
    await wrapper.find('[data-test="add-answer"]').trigger('click')
    await wrapper.find('[data-test="add-answer"]').trigger('click')
    expect(wrapper.findAll('[data-test="answer"]')).toHaveLength(4)
    expect(wrapper.find('[data-test="add-answer"]').exists()).toBe(false)
  })

  it('removes answers down to 2, and the first one becomes correct when the correct one goes', async () => {
    await wrapper.find('[data-test="add-answer"]').trigger('click')
    await wrapper.findAll('input[type="radio"]')[2].trigger('change')
    expect(correctFlags()).toEqual([false, false, true])
    await wrapper.find('[aria-label="Antwoord C verwijderen"]').trigger('click')
    expect(correctFlags()).toEqual([true, false])
    expect(wrapper.find('[aria-label="Antwoord A verwijderen"]').exists()).toBe(false)
  })

  it('always keeps exactly one correct answer', async () => {
    await wrapper.findAll('input[type="radio"]')[1].trigger('change')
    expect(correctFlags()).toEqual([false, true])
  })

  it('cuts an answer at 255 characters', async () => {
    await wrapper.findAll('[data-test="answer"]')[0].setValue('a'.repeat(300))
    expect(ed.course.nodes[0].answers[0].text).toHaveLength(255)
  })

  it('has a question field with a counter of 1000, and no feedback field (specs/022 FR-007)', () => {
    expect(wrapper.find('[data-test="question-counter"]').text()).toBe('1000 tekens over')
    expect(wrapper.find('[data-test="feedback"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Feedback')
  })

  it('has a "Gaat naar" choice per answer and no "Daarna" (specs/005 FR-021)', () => {
    expect(wrapper.text()).not.toContain('Daarna')
    expect(wrapper.findAll('[data-test="target"]')).toHaveLength(2)
  })
})

describe('right and wrong answers (specs/022 US1)', () => {
  const Both = { components: { NodeEditForm, QuestionNode }, props: ['node'], template: '<div><NodeEditForm :node="node" /><QuestionNode :node="node" /></div>' }
  let wrapper
  beforeEach(async () => {
    wrapper = mountWith(Both)
    await wrapper.find('[data-test="add-answer"]').trigger('click')
  })
  const rows = () => wrapper.findAll('[data-test="answer-row"]')
  const flags = (list) => list.map((row) => row.attributes('data-correct'))
  const canvasFlags = () => flags(wrapper.findAll('.qnode .answers li'))
  const icons = (row) => row.findAllComponents({ name: 'Icon' }).map((i) => i.props('name'))

  it('marks every answer, with a mark that is not a button', () => {
    expect(flags(rows())).toEqual(['true', 'false', 'false'])
    const marks = rows().map((row) => row.get('[data-test="answer-mark"]'))
    expect(marks.map((m) => icons(m)[0])).toEqual(['check', 'x', 'x'])
    expect(marks.every((m) => m.element.tagName === 'SPAN' && m.attributes('aria-hidden') === 'true')).toBe(true)
  })

  it('changes panel and canvas at once with one click on the radio', async () => {
    const radios = wrapper.findAll('input[type="radio"]')
    expect(radios.map((x) => x.attributes('title'))).toEqual(['Dit is het goede antwoord', 'Maak dit het goede antwoord', 'Maak dit het goede antwoord'])
    expect(radios[2].attributes('aria-label')).toBe('Antwoord C is goed')
    await radios[2].trigger('change')
    expect(flags(rows())).toEqual(['false', 'false', 'true'])
    expect(canvasFlags()).toEqual(['false', 'false', 'true'])
    expect(wrapper.findAll('.qnode .answers li').map((li) => li.find('.ok').exists())).toEqual([false, false, true])
  })

  it('does not change by clicking or typing in the text of another answer', async () => {
    const field = wrapper.findAll('[data-test="answer"]')[1]
    await field.trigger('click')
    await field.setValue('Afwachten')
    expect(correctFlags()).toEqual([true, false, false])
  })

  it('makes another answer correct when the correct one is removed, with a bin as icon', async () => {
    const remove = wrapper.get('[aria-label="Antwoord A verwijderen"]')
    expect(icons(remove)).toEqual(['trash'])
    await remove.trigger('click')
    expect(flags(rows())).toEqual(['true', 'false'])
    expect(canvasFlags()).toEqual(['true', 'false'])
  })
})

describe('"Startonderdeel" at the top (specs/022 US5)', () => {
  it.each(['video', 'question'])('comes right after the messages of a %s block, or first without them', async (type) => {
    const step = type === 'video' ? docs.video({ isStart: true, videoId: null, video: null }) : docs.question({ isStart: true, questionText: '' })
    const { wrapper, ed: editor } = mountEditor(docs.doc(step, docs.video()), { component: NodeEditForm, props: (course) => ({ node: course.nodes[0] }) })
    editor.open(editor.course.nodes[0].id)
    await wrapper.vm.$nextTick()
    const parts = () => [...wrapper.get('.form').element.children]
    expect(parts()[0].dataset.test).toBe('step-issues')
    expect(parts()[1].querySelector('[data-test="start"]')).not.toBeNull()
    expect(parts().at(-1).querySelector('[data-test="remove-step"]')).not.toBeNull()

    await wrapper.get('[data-test="start"]').setValue(false)
    expect(editor.course.startId).toBeNull()
    editor.setStart(editor.course.nodes[1].id)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-test="start"]').setValue(true)
    expect(editor.course.startId).toBe(editor.course.nodes[0].id)
  })

  it('is the first part of a block without messages', () => {
    const { wrapper } = mountEditor(docs.doc(docs.video({ isStart: true })), { component: NodeEditForm, props: (course) => ({ node: course.nodes[0] }) })
    expect(wrapper.get('.form').element.children[0].querySelector('[data-test="start"]')).not.toBeNull()
  })
})

describe('the tasks at the top (specs/027 US1)', () => {
  const open = async (step) => {
    const mounted = mountEditor(docs.doc(step), { component: NodeEditForm, props: (course) => ({ node: course.nodes[0] }) })
    mounted.ed.open(mounted.ed.course.nodes[0].id)
    await mounted.wrapper.vm.$nextTick()
    return mounted
  }
  const tasks = (wrapper) => wrapper.findAll('[data-test="step-task"]')

  it('keeps a solved task in its place, with a check mark and a text for screen readers', async () => {
    const { wrapper } = await open(docs.question({ isStart: true, questionText: '' }))
    expect(tasks(wrapper).map((li) => [li.attributes('data-done'), li.text()])).toEqual([['false', 'Vul de vraag in']])
    expect(tasks(wrapper)[0].find('svg').exists()).toBe(false)

    await wrapper.get('[data-test="question"]').setValue('Wat doe je?')
    expect(tasks(wrapper).map((li) => [li.attributes('data-done'), li.text()])).toEqual([['true', 'Opgelost: Vul de vraag in']])
    expect(tasks(wrapper)[0].get('.sr-only').text()).toBe('Opgelost:')
    expect(tasks(wrapper)[0].find('svg').exists()).toBe(true)
  })

  it('makes open tasks red after "Opslaan", never the solved ones (FR-009)', async () => {
    const { wrapper, ed: editor, save } = await open(docs.question({ isStart: true, questionText: '', answers: [{ id: 1, answerText: '', isCorrect: true, nextStepId: null }, { id: 2, answerText: 'B', isCorrect: false, nextStepId: null }] }))
    save.mockRejectedValue(Object.assign(new Error('Mislukt'), { status: 500 }))
    await editor.saveDraft()
    await wrapper.vm.$nextTick()
    expect(tasks(wrapper).map((li) => li.classes('flagged'))).toEqual([true, true])
    await wrapper.get('[data-test="question"]').setValue('Wat doe je?')
    expect(tasks(wrapper).map((li) => li.classes('flagged'))).toEqual([false, true])
  })

  it('shows no list when the block has no tasks at the moment it opens', async () => {
    const { wrapper } = await open(docs.question({ isStart: true }))
    await wrapper.get('[data-test="question"]').setValue('')
    expect(wrapper.find('[data-test="step-issues"]').exists()).toBe(false)
  })
})

describe('the question block on the canvas', () => {
  it('shows "Nieuwe vraag", the letters and the correct answer, and Start', async () => {
    const wrapper = mountWith(QuestionNode)
    expect(wrapper.text()).toContain('Nieuwe vraag')
    expect(wrapper.text()).toContain('Start')
    expect(wrapper.findAll('.answers li').map((li) => li.find('.l').text())).toEqual(['A', 'B'])
    expect(wrapper.findAll('.answers li')[0].find('.ok').exists()).toBe(true)
    // specs/005 FR-019: one connection point per answer, plus the incoming one.
    expect(wrapper.findAll('.vue-flow__handle').map((h) => h.attributes('data-handle'))).toEqual(['in', ...ed.course.nodes[0].answers.map((a) => 'a-' + a.id)])
  })
})
