import { db } from '../../db/knex.js'
import { notFound } from '../../lib/errors.js'
import { versionContents } from '../courses/courseRepository.js'
import { questLiveVersions } from '../quest/questCatalog.js'

const LETTERS = ['A', 'B', 'C', 'D']

/**
 * The questions of the version a Quest plays (specs/017 FR-005, research R13). The course must be
 * visible to the Quest now (the one definition in questCatalog, specs/007 R3) and the version must
 * have been published and not be newer than the one the Quest sees; an older download is fine.
 * Anything else is "not found", as with downloading. Read once at the start, so the lesson does not
 * depend on the database or on changes to the course afterwards.
 *
 * Returns { courseId, versionNumber, courseName, questions: Map<stepId, Question> }.
 */
export async function loadClassroomContent(organisationId, courseId, versionNumber) {
  const visible = (await questLiveVersions(organisationId)).get(courseId)
  if (!visible || versionNumber > visible.versionNumber) throw notFound()

  const version = await db('CourseVersion')
    .where({ courseId, versionNumber })
    .whereNotNull('publishedAt')
    .first('id', 'name', 'versionNumber')
  if (!version) throw notFound()

  const { steps, answers } = (await versionContents([version.id])).get(version.id)
  const answersByStep = new Map()
  for (const answer of answers) {
    if (!answersByStep.has(answer.courseStepId)) answersByStep.set(answer.courseStepId, [])
    answersByStep.get(answer.courseStepId).push(answer)
  }

  const questions = new Map()
  for (const step of steps) {
    if (step.stepType !== 'question') continue
    const sorted = (answersByStep.get(step.id) ?? []).sort((x, y) => x.sortOrder - y.sortOrder)
    questions.set(step.id, {
      stepId: step.id,
      text: step.questionText,
      feedback: step.feedback ?? null,
      answers: sorted.slice(0, LETTERS.length).map((answer, i) => ({
        id: answer.id,
        text: answer.answerText,
        isCorrect: Boolean(answer.isCorrect),
        letter: LETTERS[i],
      })),
    })
  }
  return { courseId, versionNumber: version.versionNumber, courseName: version.name, questions }
}
