// Taking a shared course over (specs/024 research R1, R4). The store keeps the lists, the count and
// the label right, also when the window that asked for it is closed meanwhile.
import { addReference } from '../api/courseReferences'
import { useCourseReferences } from '../stores/courseReferences'

const NO_CONNECTION = 'Overnemen is niet gelukt. Controleer je internetverbinding en probeer het opnieuw.'
const FAILED = 'Overnemen is niet gelukt. Probeer het later opnieuw.'

/**
 * Never rejects. `outcome` is 'done', 'already' (a colleague was first), 'unavailable' (no longer
 * shared) or 'failed' with a `message` for the user; '' for a lost session, which has its own page.
 */
export async function takeOver(courseId) {
  const references = useCourseReferences()
  try {
    references.add(await addReference(courseId))
    return { outcome: 'done' }
  } catch (error) {
    if (error.code === 'course_already_added') {
      await references.load()
      return { outcome: 'already' }
    }
    if (error.status === 404) return { outcome: 'unavailable' }
    if (error.status === 401) return { outcome: 'failed', message: '' }
    // Without a status there was no answer at all.
    return { outcome: 'failed', message: error.status ? FAILED : NO_CONNECTION }
  }
}
