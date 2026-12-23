import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive, ref } from 'vue'
import { provideEditor } from '../src/editor/context'
import { toEditor } from '../src/lib/courseMapping'
import { useCourseHistory } from '../src/lib/history'
import { ui } from '../src/lib/ui'

// Unsaved changes, undo and saving in the editor (specs/004 FR-009, FR-020a, research R10).

const doc = {
  id: 12,
  name: 'Redding',
  description: 'Diep bad',
  draftVersionNumber: 4,
  status: 'draft',
  publication: null,
  lastPublishedVersionNumber: 3,
  steps: [
    {
      id: 103,
      stepType: 'question',
      isStart: true,
      positionX: 0,
      positionY: 0,
      questionText: 'Wat doe je eerst?',
      feedback: null,
      answers: [
        { id: 501, answerText: 'Alarmeren', isCorrect: true },
        { id: 502, answerText: 'Springen', isCorrect: false },
      ],
    },
  ],
}

let ed
let history
let save
let saveDetails

/** Mounts a tiny component that provides the editor, the way CourseEditor.vue does. */
function mountEditor(source = doc) {
  const initial = toEditor(source)
  const Harness = defineComponent({
    setup() {
      const course = ref(initial.course)
      history = useCourseHistory(() => course.value)
      ed = provideEditor({ course, stepVideos: reactive(initial.stepVideos), doc: source, history, save, saveDetails })
      return () => h('div')
    },
  })
  return mount(Harness)
}

/** Lets the history's 350 ms grouping pass. */
async function settle() {
  await nextTick()
  vi.advanceTimersByTime(400)
}

beforeEach(() => {
  vi.useFakeTimers()
  save = vi.fn()
  saveDetails = vi.fn().mockResolvedValue(doc)
})
afterEach(() => {
  vi.useRealTimers()
})

describe('unsaved changes', () => {
  it('has none right after loading', () => {
    mountEditor()
    expect(ed.dirty).toBe(false)
  })

  it('has some after changing a question, and none after undoing it', async () => {
    mountEditor()
    ed.course.nodes[0].question = 'Wat doe je nu?'
    await settle()
    expect(ed.dirty).toBe(true)
    history.undo()
    await nextTick()
    expect(ed.course.nodes[0].question).toBe('Wat doe je eerst?')
    expect(ed.dirty).toBe(false)
  })

  it('counts moving a block as a change', async () => {
    mountEditor()
    ed.course.nodes[0].x = 40
    await settle()
    expect(ed.dirty).toBe(true)
  })
})

// The place of a block on the canvas is no content: the publish button leaves it out, "Opslaan" and
// leaving the page do not (specs/027 US2, research R2).
describe('content changes, without the places of the blocks', () => {
  const move = () => (ed.course.nodes[0].x += 40)

  it('has none after moving a block or "Canvas ordenen", but there is something to save', async () => {
    mountEditor()
    move()
    await nextTick()
    expect([ed.contentDirty, ed.blocksDirty, ed.dirty, ed.canSave]).toEqual([false, true, true, true])
    ed.course.nodes[0].y = 900
    ed.tidyCanvas()
    await nextTick()
    expect([ed.contentDirty, ed.blocksDirty]).toEqual([false, true])
  })

  it.each([
    ['the title', () => (ed.course.name = 'Nieuwe titel')],
    ['the description', () => (ed.course.description = 'Nieuwe tekst')],
    ['a question', () => (ed.course.nodes[0].question = 'Wat nu?')],
    ['an answer', () => (ed.course.nodes[0].answers[1].text = 'Wachten')],
    ['the correct answer', () => ed.course.nodes[0].answers.forEach((a) => (a.correct = !a.correct))],
    ['a connection', () => ed.connect('s103', 'a-a501', 's103')],
    ['the start block', () => ed.setStart(null)],
    ['a new block', () => ed.addNode('video', { x: 0, y: 300 })],
    ['a removed block', () => ed.removeNode('s103')],
  ])('has some after changing %s, also together with a move', async (_name, change) => {
    mountEditor()
    move()
    await change()
    await nextTick()
    expect(ed.contentDirty).toBe(true)
  })

  it('has some after choosing another video, and none after saving it', async () => {
    const source = { ...doc, steps: [{ id: 7, stepType: 'video', isStart: true, positionX: 0, positionY: 0, videoId: null, video: null }] }
    mountEditor(source)
    ed.course.nodes[0].videoId = 17
    await nextTick()
    expect(ed.contentDirty).toBe(true)
    save.mockResolvedValue({ ...source, steps: [{ ...source.steps[0], videoId: 17 }] })
    await ed.saveDraft()
    move()
    await nextTick()
    expect([ed.contentDirty, ed.blocksDirty]).toEqual([false, true])
  })
})

// Title and description are kept apart from the blocks (specs/021 research R2, data-model.md).
describe('title and description apart from the blocks', () => {
  it('a changed block is a block change only, and can be saved', async () => {
    mountEditor()
    ed.course.nodes[0].x = 40
    await nextTick()
    expect([ed.blocksDirty, ed.detailsDirty, ed.dirty, ed.canSave]).toEqual([true, false, true, true])
  })

  it('a changed title is unsaved, but "Opslaan" is only for a failed automatic save', async () => {
    mountEditor()
    ed.course.name = 'Nieuwe titel'
    await nextTick()
    expect([ed.blocksDirty, ed.detailsDirty, ed.dirty, ed.canSave]).toEqual([false, true, true, false])
    ed.detailsState = 'failed'
    expect(ed.canSave).toBe(true)
  })

  it.each([['  Redding ', 'Diep bad'], ['', 'Diep bad'], ['Redding', '   ']])('spaces around it or an empty field are no change (%j, %j)', async (name, description) => {
    mountEditor()
    ed.course.name = name
    ed.course.description = description
    await nextTick()
    expect(ed.dirty).toBe(false)
  })

  it('undo and redo never touch them, and a new title is no step in the history (FR-029a)', async () => {
    mountEditor()
    ed.course.nodes[0].question = 'Andere vraag'
    await settle()
    ed.course.name = 'Nieuwe titel'
    ed.course.description = 'Nieuwe tekst'
    await settle()
    history.undo()
    await settle()
    expect(ed.course.nodes[0].question).toBe('Wat doe je eerst?')
    expect(history.canUndo.value).toBe(false)
    history.redo()
    await nextTick()
    expect(ed.course).toMatchObject({ name: 'Nieuwe titel', description: 'Nieuwe tekst' })
    expect(ed.course.nodes[0].question).toBe('Andere vraag')
  })
})

describe('start step and removing (US4, FR-018, FR-020)', () => {
  it('has only one start step, and the start can be switched off', async () => {
    mountEditor()
    const other = ed.addNode('video', { x: 0, y: 300 })
    ed.setStart(other.id)
    expect(ed.course.startId).toBe(other.id)
    ed.setStart(null)
    expect(ed.course.startId).toBeNull()
  })

  it('leaves no start step when the start step is removed, without asking', async () => {
    mountEditor()
    expect(ed.course.startId).toBe('s103')
    expect(await ed.removeNode('s103')).toBe(true)
    expect(ed.course.startId).toBeNull()
    expect(ui.confirm).toBeNull()
    expect(ui.toasts.at(-1)).toMatchObject({ message: 'Onderdeel verwijderd', actionLabel: 'Ongedaan maken' })
  })
})

describe('saving', () => {
  it('sends the payload, takes over the new keys and is clean afterwards', async () => {
    mountEditor()
    const added = ed.addNode('video', { x: 0, y: 300 })
    await settle()
    save.mockResolvedValue({
      ...doc,
      steps: [...doc.steps, { id: 104, stepType: 'video', isStart: false, positionX: 0, positionY: 300, videoId: null, video: null }],
    })
    expect(await ed.saveDraft()).toBe(true)
    const payload = save.mock.calls[0][0]
    // The number of the loaded draft goes along (specs/006 research R14).
    expect(payload.draftVersionNumber).toBe(4)
    expect(payload.steps[0].id).toBe(103)
    expect(payload.steps[1]).not.toHaveProperty('id')
    expect(ed.course.nodes.map((n) => n.id)).toEqual(['s103', 's104'])
    expect(added.id).toBe('s104')
    expect(ed.dirty).toBe(false)
  })

  it('replaces the keys in the history too, so undo after saving uses the saved steps', async () => {
    mountEditor()
    ed.addNode('video', { x: 0, y: 300 })
    await settle()
    ed.course.nodes[1].x = 50
    await settle()
    save.mockResolvedValue({
      ...doc,
      steps: [...doc.steps, { id: 104, stepType: 'video', isStart: false, positionX: 50, positionY: 300, videoId: null, video: null }],
    })
    await ed.saveDraft()
    history.undo()
    await nextTick()
    expect(ed.course.nodes[1]).toMatchObject({ id: 's104', x: 0 })
    expect(ed.dirty).toBe(true)
  })

  it('sends a step that was restored after its removal was saved as a new step', async () => {
    mountEditor()
    await ed.removeNode('s103')
    await settle()
    save.mockResolvedValueOnce({ ...doc, steps: [] })
    await ed.saveDraft()
    history.undo()
    await nextTick()
    expect(ed.course.nodes.map((n) => n.id)).toEqual(['s103'])
    save.mockResolvedValueOnce(doc)
    await ed.saveDraft()
    const payload = save.mock.calls[1][0]
    expect(payload.steps[0]).not.toHaveProperty('id')
    expect(payload.steps[0].answers.every((a) => !('id' in a))).toBe(true)
  })

  it('keeps the changes and stays unsaved when saving fails', async () => {
    mountEditor()
    ed.course.name = 'Nieuwe naam'
    await settle()
    save.mockRejectedValue(Object.assign(new Error('Netwerkfout'), { status: 0 }))
    expect(await ed.saveDraft()).toBe(false)
    await flushPromises()
    expect(ed.course.name).toBe('Nieuwe naam')
    expect(ed.dirty).toBe(true)
  })

  it('sends the last saved value of an empty field, and leaves the field alone (specs/021 R3)', async () => {
    mountEditor()
    ed.course.name = 'Nieuwe titel'
    ed.course.description = '   '
    ed.course.nodes[0].x = 40
    await nextTick()
    save.mockResolvedValue({ ...doc, name: 'Nieuwe titel' })
    expect(await ed.saveDraft()).toBe(true)
    expect(save.mock.calls[0][0]).toMatchObject({ name: 'Nieuwe titel', description: 'Diep bad' })
    expect(ed.course.description).toBe('   ')
    expect(ed.savedDetails).toEqual({ name: 'Nieuwe titel', description: 'Diep bad' })
    expect(ed.dirty).toBe(false)
  })

  it('opens the title menu when the server refuses the title', async () => {
    mountEditor()
    ed.course.nodes[0].x = 40
    await nextTick()
    save.mockRejectedValue(Object.assign(new Error('Controleer de ingevulde gegevens.'), { status: 400, code: 'validation_failed', fields: { name: 'De naam mag maximaal 255 tekens lang zijn.' } }))
    await ed.saveDraft()
    expect(ed.detailsOpen).toBe(true)
  })

  it('marks the fields of a validation error', async () => {
    mountEditor()
    ed.course.nodes[0].question = 'Andere vraag'
    await settle()
    save.mockRejectedValue(Object.assign(new Error('Controleer de ingevulde gegevens.'), { status: 400, code: 'validation_failed', fields: { 'steps.0.answers': 'Kies precies één goed antwoord.' } }))
    await ed.saveDraft()
    expect(save).toHaveBeenCalled()
    expect(ed.fieldErrors).toEqual({ 'steps.0.answers': 'Kies precies één goed antwoord.' })
  })
})

describe('a draft that was published meanwhile (specs/006 research R14)', () => {
  it('keeps the changes and remembers the message of the server', async () => {
    mountEditor()
    ed.addNode('video', { x: 0, y: 300 })
    await settle()
    const message = 'Deze cursus is intussen gepubliceerd. Laad de pagina opnieuw om verder te werken.'
    save.mockRejectedValue(Object.assign(new Error(message), { status: 409, code: 'draft_replaced' }))
    expect(await ed.saveDraft()).toBe(false)
    expect(ed.draftReplaced).toBe(message)
    expect(ed.dirty).toBe(true)
  })
})
