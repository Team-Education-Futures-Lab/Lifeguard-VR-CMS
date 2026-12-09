import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/db/knex.js'
import { loadClassroomContent } from '../../src/modules/classroom/classroomContent.js'
import { createOrganisationRow, createStepRow, createVideoRow, resetDatabase } from '../helpers/testApp.js'
import { publishedCourse } from '../helpers/quest.js'

// The questions of the version the Quest plays (specs/017 FR-005, research R13).

let a
let b
let video

beforeEach(async () => {
  await resetDatabase()
  a = await createOrganisationRow({ name: 'Zwembad A', loginCode: 'ZWEMBAD-A' })
  b = await createOrganisationRow({ name: 'Zwembad B', loginCode: 'ZWEMBAD-B' })
  video = await createVideoRow({ organisationId: a.id })
})

async function notFoundCode(promise) {
  try {
    await promise
  } catch (err) {
    return err.code
  }
  return null
}

describe('loadClassroomContent', () => {
  it('loads the questions of the live version', async () => {
    const course = await publishedCourse({ organisationId: a.id, name: 'Redden', versions: [{ first: video.id }] })
    const content = await loadClassroomContent(a.id, course.courseId, 1)
    expect(content).toMatchObject({ courseId: course.courseId, versionNumber: 1, courseName: 'Redden' })
    const q = course.routes[0].q
    expect([...content.questions.keys()]).toEqual([q.id])
    expect(content.questions.get(q.id)).toEqual({
      stepId: q.id,
      text: 'Wat doe je eerst?',
      feedback: 'Goed gedaan',
      answers: [
        { id: q.answerIds[0], text: 'Alarmeren', isCorrect: true, letter: 'A' },
        { id: q.answerIds[1], text: 'Springen', isCorrect: false, letter: 'B' },
      ],
    })
  })

  it('orders the answers by sortOrder and gives letters A-D', async () => {
    const course = await publishedCourse({ organisationId: a.id, versions: [{ first: video.id }] })
    const versionId = course.versionIds[0]
    const extra = await createStepRow({
      versionId,
      stepType: 'question',
      questionText: 'Vier antwoorden',
      answers: [
        { answerText: 'een', isCorrect: false },
        { answerText: 'twee', isCorrect: false },
        { answerText: 'drie', isCorrect: true },
        { answerText: 'vier', isCorrect: false },
      ],
    })
    // Reverse the sortOrder in the database to prove the ordering.
    for (const [i, id] of extra.answerIds.entries()) await db('Answer').where({ id }).update({ sortOrder: 3 - i })
    const content = await loadClassroomContent(a.id, course.courseId, 1)
    expect(content.questions.get(extra.id).answers.map((x) => `${x.letter}:${x.text}`)).toEqual(['A:vier', 'B:drie', 'C:twee', 'D:een'])
  })

  it('accepts an older published version', async () => {
    const course = await publishedCourse({ organisationId: a.id, versions: [{ first: video.id, questionText: 'Oud' }, { first: video.id, questionText: 'Nieuw' }] })
    const old = await loadClassroomContent(a.id, course.courseId, 1)
    expect([...old.questions.values()][0].text).toBe('Oud')
  })

  it('is not found for a newer version, a draft, another organisation or an unknown course', async () => {
    const course = await publishedCourse({ organisationId: a.id, versions: [{ first: video.id }] })
    // The draft has number 2.
    expect(await notFoundCode(loadClassroomContent(a.id, course.courseId, 2))).toBe('not_found')
    expect(await notFoundCode(loadClassroomContent(a.id, course.courseId, 3))).toBe('not_found')
    expect(await notFoundCode(loadClassroomContent(b.id, course.courseId, 1))).toBe('not_found')
    expect(await notFoundCode(loadClassroomContent(a.id, 999999, 1))).toBe('not_found')
  })

  it('is not found for an unpublished course', async () => {
    const course = await publishedCourse({ organisationId: a.id, versions: [{ first: video.id, unpublishedAt: new Date() }] })
    expect(await notFoundCode(loadClassroomContent(a.id, course.courseId, 1))).toBe('not_found')
  })
})
