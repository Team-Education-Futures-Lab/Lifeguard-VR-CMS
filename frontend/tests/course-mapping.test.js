import { describe, expect, it } from 'vitest'
import { applyKeyChanges, keyChanges, savedKeys, toEditor, toPayload } from '../src/lib/courseMapping'
import { setCorrect } from '../src/lib/course'

// API draft document ↔ editor model (specs/004 research R9, R10; specs/005 research R1).

const doc = {
  id: 12,
  name: 'Redding',
  description: 'Diep bad',
  status: 'draft',
  updatedAt: '2026-10-26T10:15:00.000Z',
  steps: [
    {
      id: 101,
      stepType: 'video',
      isStart: true,
      positionX: 0,
      positionY: 0,
      videoId: 17,
      video: { id: 17, name: 'Zwembad', durationSeconds: 95, thumbnailUrl: '/api/organisation/courses/12/steps/101/videos/17/thumbnail', available: false },
      nextStepId: 103,
    },
    { id: 102, stepType: 'video', isStart: false, positionX: 300, positionY: 0, videoId: null, video: null, nextStepId: null },
    {
      id: 103,
      stepType: 'question',
      isStart: false,
      positionX: 0,
      positionY: 260,
      questionText: 'Wat doe je eerst?',
      feedback: null,
      answers: [
        { id: 501, answerText: 'Alarmeren', isCorrect: true, nextStepId: 102 },
        { id: 502, answerText: '', isCorrect: false, nextStepId: 103 },
      ],
    },
  ],
}

describe('toEditor', () => {
  it('builds the editor model with step and answer keys and connections', () => {
    const { course } = toEditor(doc)
    expect(course).toEqual({
      id: 12,
      name: 'Redding',
      description: 'Diep bad',
      startId: 's101',
      nodes: [
        { id: 's101', type: 'video', x: 0, y: 0, videoId: 17, next: 's103' },
        { id: 's102', type: 'video', x: 300, y: 0, videoId: null, next: null },
        {
          id: 's103',
          type: 'question',
          x: 0,
          y: 260,
          question: 'Wat doe je eerst?',
          feedback: '',
          answers: [
            { id: 'a501', text: 'Alarmeren', correct: true, target: 's102' },
            { id: 'a502', text: '', correct: false, target: 's103' },
          ],
        },
      ],
    })
  })

  it('keeps video details apart, also for a video that is no longer available', () => {
    expect(toEditor(doc).stepVideos).toEqual({
      17: { name: 'Zwembad', durationSeconds: 95, thumbnailUrl: '/api/organisation/courses/12/steps/101/videos/17/thumbnail', available: false, keptByLiveVersion: false, keptFromOriginal: false, videoMode: null },
    })
  })

  it('keeps keptFromOriginal of a video (specs/011 FR-014)', () => {
    const steps = doc.steps.map((step) => (step.video ? { ...step, video: { ...step.video, keptFromOriginal: true } } : step))
    expect(toEditor({ ...doc, steps }).stepVideos[17].keptFromOriginal).toBe(true)
  })

  it('keeps keptByLiveVersion of a video (specs/006 FR-013)', () => {
    const steps = doc.steps.map((step) => (step.video ? { ...step, video: { ...step.video, keptByLiveVersion: true } } : step))
    expect(toEditor({ ...doc, steps }).stepVideos[17].keptByLiveVersion).toBe(true)
  })

  it('returns the draft number and the publication status (specs/006 research R8, R14)', () => {
    const publication = { versionNumber: 2, publishedAt: '2026-11-23T13:05:00.000Z', hasUnavailableVideo: false }
    const result = toEditor({ ...doc, draftVersionNumber: 3, status: 'published_changed', publication, lastPublishedVersionNumber: 2 })
    expect(result.draftVersionNumber).toBe(3)
    expect(result.status).toBe('published_changed')
    expect(result.publication).toEqual(publication)
    expect(result.lastPublishedVersionNumber).toBe(2)
  })

  it('treats a document without publication fields as a draft', () => {
    const result = toEditor(doc)
    expect(result.status).toBe('draft')
    expect(result.publication).toBeNull()
    expect(result.lastPublishedVersionNumber).toBeNull()
  })

  it('has no start step when none is marked', () => {
    expect(toEditor({ ...doc, steps: [] }).course.startId).toBeNull()
  })
})

describe('toPayload', () => {
  it('sends the number of the loaded draft (specs/006 research R14)', () => {
    expect(toPayload(toEditor(doc).course, savedKeys(doc), 4).draftVersionNumber).toBe(4)
  })

  it('sends every step with its key and connections as keys (specs/005 research R1)', () => {
    const payload = toPayload(toEditor(doc).course, savedKeys(doc))
    expect(payload).toEqual({
      name: 'Redding',
      description: 'Diep bad',
      steps: [
        { key: 's101', id: 101, stepType: 'video', isStart: true, positionX: 0, positionY: 0, videoId: 17, nextStepKey: 's103' },
        { key: 's102', id: 102, stepType: 'video', isStart: false, positionX: 300, positionY: 0, videoId: null, nextStepKey: null },
        {
          key: 's103',
          id: 103,
          stepType: 'question',
          isStart: false,
          positionX: 0,
          positionY: 260,
          questionText: 'Wat doe je eerst?',
          feedback: null,
          answers: [
            { id: 501, answerText: 'Alarmeren', isCorrect: true, nextStepKey: 's102' },
            { id: 502, answerText: '', isCorrect: false, nextStepKey: 's103' },
          ],
        },
      ],
    })
  })

  it('sends temporary keys and unknown saved keys without an id, but still as key', () => {
    const { course } = toEditor(doc)
    course.nodes.push({ id: 'n_abc', type: 'video', x: 1.4, y: 2.6, videoId: null, next: 's102' })
    course.nodes[2].answers.push({ id: 'a_tmp', text: 'Nieuw', correct: false, target: 'n_abc' })
    // s101 was removed and saved, then restored with undo: no longer a saved key.
    const saved = savedKeys(doc)
    saved.delete('s101')
    const payload = toPayload(course, saved)
    expect(payload.steps[0]).not.toHaveProperty('id')
    expect(payload.steps[0].key).toBe('s101')
    expect(payload.steps[3]).toEqual({ key: 'n_abc', stepType: 'video', isStart: false, positionX: 1, positionY: 3, videoId: null, nextStepKey: 's102' })
    expect(payload.steps[2].answers[2]).toEqual({ answerText: 'Nieuw', isCorrect: false, nextStepKey: 'n_abc' })
  })

  // The editor has no feedback field any more (specs/022 FR-008), but "Opslaan" sends every block as a
  // whole: leaving feedback out would clear it on the server.
  it('keeps stored feedback when another part of the question changes', () => {
    const stored = JSON.parse(JSON.stringify(doc))
    const question = stored.steps.find((step) => step.stepType === 'question')
    question.feedback = 'Eerst alarmeren.'
    const { course } = toEditor(stored)
    const node = course.nodes.find((n) => n.type === 'question')
    setCorrect(node, node.answers[1].id)
    const sent = toPayload(course, savedKeys(stored)).steps.find((step) => step.stepType === 'question')
    expect(sent.feedback).toBe('Eerst alarmeren.')
    expect(sent.answers.map((a) => a.isCorrect)[1]).toBe(true)
  })

  it('sends empty feedback as null and filled feedback as text', () => {
    const { course } = toEditor(doc)
    expect(toPayload(course, savedKeys(doc)).steps[2].feedback).toBeNull()
    course.nodes[2].feedback = 'Eerst alarmeren.'
    expect(toPayload(course, savedKeys(doc)).steps[2].feedback).toBe('Eerst alarmeren.')
  })

  it('round-trips: what is sent comes back as the same editor model', () => {
    const { course } = toEditor(doc)
    const payload = toPayload(course, savedKeys(doc))
    const idOfKey = (key) => (key ? Number(key.slice(1)) : null)
    const echoed = {
      ...doc,
      steps: payload.steps.map((s) => {
        const step = { ...s, id: s.id, nextStepId: idOfKey(s.nextStepKey), video: doc.steps.find((d) => d.id === s.id).video }
        delete step.key
        delete step.nextStepKey
        if (s.stepType === 'question') {
          delete step.nextStepId
          delete step.video
          step.answers = s.answers.map(({ nextStepKey, ...a }) => ({ ...a, nextStepId: idOfKey(nextStepKey) }))
        }
        return step
      }),
    }
    expect(toEditor(echoed).course).toEqual(course)
  })
})

describe('keys after saving', () => {
  it('maps new nodes to the new steps in request order, and renames connections too', () => {
    const course = {
      id: 12,
      name: 'R',
      description: 'D',
      startId: 'n_new',
      nodes: [
        {
          id: 'n_new',
          type: 'question',
          x: 0,
          y: 0,
          question: '',
          feedback: '',
          answers: [
            { id: 'a_1', text: '', correct: true, target: 'n_other' },
            { id: 'a_2', text: '', correct: false, target: 's101' },
          ],
        },
        { id: 's101', type: 'video', x: 0, y: 0, videoId: 17, next: 'n_new' },
        { id: 'n_other', type: 'video', x: 0, y: 0, videoId: null, next: null },
      ],
    }
    const result = {
      steps: [
        { id: 101, stepType: 'video' },
        { id: 104, stepType: 'question', answers: [{ id: 601 }, { id: 602 }] },
        { id: 105, stepType: 'video' },
      ],
    }
    const changes = keyChanges(course, result, new Set(['s101']))
    expect(changes).toEqual({ n_new: 's104', a_1: 'a601', a_2: 'a602', s101: 's101', n_other: 's105' })
    applyKeyChanges(course, changes)
    expect(course.startId).toBe('s104')
    expect(course.nodes.map((n) => n.id)).toEqual(['s104', 's101', 's105'])
    expect(course.nodes[0].answers.map((a) => [a.id, a.target])).toEqual([
      ['a601', 's105'],
      ['a602', 's101'],
    ])
    expect(course.nodes[1].next).toBe('s104')
  })
})
