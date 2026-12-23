import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { removeAnswer } from '../src/lib/course'
import { renameTaskId, taskRows } from '../src/lib/taskList'
import { docs, mountEditor, settle } from './editorHarness'

// The list of tasks in the side panel stands still while a block is open (specs/027 US1, FR-001 –
// FR-009, research R1).

describe('taskRows', () => {
  const tasks = [
    { id: 'noQuestion:s1', msg: 'Vul de vraag in' },
    { id: 'emptyAnswer:s1:a2', msg: 'Antwoord B is leeg' },
  ]

  it('keeps every line in its place, solved or not', () => {
    expect(taskRows(tasks, [tasks[1]])).toEqual([
      { ...tasks[0], done: true },
      { ...tasks[1], done: false },
    ])
  })

  it('shows the current text of an open task and leaves new tasks out', () => {
    const now = [{ id: 'emptyAnswer:s1:a2', msg: 'Antwoord A is leeg' }, { id: 'noVideo:s1', msg: 'Kies een video' }]
    expect(taskRows(tasks, now).map((t) => t.msg)).toEqual(['Vul de vraag in', 'Antwoord A is leeg'])
  })

  it('renames the keys in an id', () => {
    expect(renameTaskId('emptyAnswer:n_1:x_2', { n_1: 's5', x_2: 'a6' })).toBe('emptyAnswer:s5:a6')
    expect(renameTaskId('noStart', { n_1: 's5' })).toBe('noStart')
  })
})

describe('the tasks of the open block', () => {
  let ed
  let history
  let save
  let q
  const rows = () => taskRows(ed.openBlock.tasks, ed.issues.issues)
  const texts = () => rows().map((t) => (t.done ? '✓ ' : '') + t.msg)
  const failure = (extra) => Object.assign(new Error('Mislukt'), { status: 500, ...extra })

  /** A question without text and with three empty answers, and a complete video block. */
  function start(options) {
    const answers = [1, 2, 3].map((n) => ({ id: 900 + n, answerText: '', isCorrect: n === 1, nextStepId: null }))
    const doc = docs.doc(docs.question({ id: 90, isStart: true, questionText: '', answers }), docs.video({ id: 91 }))
    ;({ ed, history, save } = mountEditor(doc, options))
    q = ed.course.nodes[0]
    ed.select('s90')
  }
  const OPEN = ['Vul de vraag in', 'Antwoord A is leeg', 'Antwoord B is leeg', 'Antwoord C is leeg']

  beforeEach(() => {
    vi.useFakeTimers()
    start()
  })
  afterEach(() => vi.useRealTimers())

  it('ticks a solved task off, and opens it again when the problem is back', async () => {
    expect(texts()).toEqual(OPEN)
    q.question = 'Wat doe je?'
    await nextTick()
    expect(texts()).toEqual(['✓ Vul de vraag in', ...OPEN.slice(1)])
    q.question = ''
    await nextTick()
    expect(texts()).toEqual(OPEN)
  })

  it('counts the task of a removed answer as solved; the others get their new letter', async () => {
    removeAnswer(q, 'a901')
    await nextTick()
    expect(texts()).toEqual(['Vul de vraag in', '✓ Antwoord A is leeg', 'Antwoord A is leeg', 'Antwoord B is leeg'])
    // A solved task keeps the text it had last.
    q.answers[0].text = 'Ingrijpen'
    await nextTick()
    expect(texts()[2]).toBe('✓ Antwoord A is leeg')
  })

  it('leaves a new task out, but counts it in the top bar and on the block', async () => {
    const before = ed.issues.issues.length
    ed.connect('s90', 'a-a901', 's91')
    await nextTick()
    expect(ed.issues.byNode.s90.length).toBeGreaterThan(4)
    expect(ed.issues.issues.length).toBeGreaterThan(before)
    expect(texts()).toEqual(OPEN)
  })

  describe('starts again', () => {
    beforeEach(async () => {
      q.question = 'Wat doe je?'
      await settle()
      expect(texts()[0]).toBe('✓ Vul de vraag in')
    })
    const isNew = () => expect(texts()).toEqual(OPEN.slice(1))

    it('with another block and back', () => {
      ed.select('s91')
      expect(ed.openBlock.key).toBe('s91')
      ed.select('s90')
      isNew()
    })

    it('after closing the panel', () => {
      ed.clearSelection()
      expect(ed.openBlock).toBeNull()
      ed.select('s90')
      isNew()
    })

    it('with a task from the top bar, also of the block that is open', () => {
      ed.open('s90')
      isNew()
    })

    it('when publishing is refused by the check of the editor', async () => {
      save.mockImplementation(async (payload) => saved(payload))
      expect(await ed.preparePublish()).toBeNull()
      expect(ed.publishIssues.length).toBeGreaterThan(0)
      isNew()
      expect(ed.openBlock.key).toBe('s90')
    })
  })

  /** The answer of the server to a saved payload: new steps and answers get ids from 500. */
  function saved(payload) {
    let id = 500
    const ids = new Map(payload.steps.map((step) => [step.key, step.id ?? ++id]))
    return {
      ...docs.doc(),
      steps: payload.steps.map((step) => ({
        id: ids.get(step.key),
        stepType: step.stepType,
        isStart: step.isStart,
        positionX: step.positionX,
        positionY: step.positionY,
        ...(step.stepType === 'video'
          ? { videoId: step.videoId ?? null, video: null, nextStepId: null }
          : { questionText: step.questionText, feedback: null, answers: step.answers.map((x) => ({ id: x.id ?? ++id, answerText: x.answerText, isCorrect: x.isCorrect, nextStepId: null })) }),
      })),
    }
  }

  it('starts again when the server refuses to publish, not when publishing fails', async () => {
    q.question = 'Wat doe je?'
    await nextTick()
    const { ed: other } = publishing(failure({ status: 409, code: 'course_incomplete', issues: [] }))
    other.select('s90')
    other.course.nodes[0].question = 'Wat doe je?'
    await nextTick()
    await other.publish()
    expect(taskRows(other.openBlock.tasks, other.issues.issues).some((t) => t.done)).toBe(false)

    const { ed: down } = publishing(failure())
    down.select('s90')
    down.course.nodes[0].question = 'Wat doe je?'
    await nextTick()
    await down.publish()
    expect(taskRows(down.openBlock.tasks, down.issues.issues)[0].done).toBe(true)
  })
  function publishing(error) {
    return mountEditor(docs.doc(docs.question({ id: 90, isStart: true, questionText: '' })), { publish: vi.fn().mockRejectedValue(error) })
  }

  it('starts again when the open block went away and came back with undo and redo', async () => {
    const added = ed.addNode('question', { x: 0, y: 300 })
    ed.select(added.id)
    await settle()
    ed.course.nodes[2].question = 'Wat nu?'
    await settle()
    history.undo()
    history.undo()
    await nextTick()
    expect(ed.course.nodes).toHaveLength(2)
    history.redo()
    history.redo()
    await nextTick()
    expect(texts()).not.toContain('✓ Vul de vraag in')
    expect(texts()).not.toContain('Vul de vraag in')
  })

  describe('stays as it is', () => {
    beforeEach(async () => {
      q.question = 'Wat doe je?'
      await settle()
    })
    const stays = () => expect(texts()).toEqual(['✓ Vul de vraag in', ...OPEN.slice(1)])

    it('with a click on the block that is already open', () => {
      ed.select('s90')
      stays()
    })

    it('after saving', async () => {
      save.mockImplementation(async (payload) => saved(payload))
      expect(await ed.saveDraft()).toBe(true)
      stays()
    })

    it('when saving fails', async () => {
      save.mockRejectedValue(failure())
      expect(await ed.saveDraft()).toBe(false)
      stays()
    })

    it('after undo: the task is open again on the same line', async () => {
      history.undo()
      await nextTick()
      expect(texts()).toEqual(OPEN)
    })

    it('when a new block is saved for the first time and gets another key', async () => {
      const added = ed.addNode('question', { x: 0, y: 300 })
      ed.select(added.id)
      const key = ed.openBlock.key
      const before = ed.openBlock.tasks.length
      ed.course.nodes[2].question = 'Wat nu?'
      await settle()
      save.mockImplementation(async (payload) => saved(payload))
      expect(await ed.saveDraft()).toBe(true)
      await nextTick()
      expect(ed.selectedId).toBe('s501')
      expect(ed.openBlock.key).toBe(key)
      expect(ed.openBlock.tasks).toHaveLength(before)
      expect(rows().filter((t) => t.done).map((t) => t.msg)).toEqual(['Vul de vraag in'])
    })
  })
})
