// One confirmation for deleting an own course or an own copy, in "Mijn cursussen" and in the editor
// (specs/018 FR-015, data-model.md § Bevestiging bij verwijderen). The server deletes softly and
// keeps the version of organisations that took the course over (FR-12, constitution V).
import { deleteCourse } from '../api/courses'
import { confirmDialog, toast } from './ui'
import { receiversSentence } from './courseReference'

/** The dialog for this course: { title, body, confirmLabel, danger }. */
export function deleteConfirmation({ name, status, visibility, receiverCount }) {
  const live = Boolean(status) && status !== 'draft'
  return {
    // Not the selected step but everything (specs/020 US3).
    title: 'Hele cursus verwijderen?',
    // A published course also goes off the VR headsets (specs/006 FR-021).
    // A shared course also leaves the course library (specs/009 FR-025), when it was in there: the
    // availability can be chosen before publishing (specs/020 FR-023).
    body:
      `De hele cursus “${name}” wordt verwijderd, met alle blokken.` +
      (live ? ' Deze cursus is gepubliceerd. Na verwijderen is hij niet meer te downloaden op de VR-brillen.' : '') +
      (live && visibility && visibility !== 'private' ? ' Andere organisaties zien hem dan ook niet meer in de cursusbibliotheek.' : '') +
      // Organisations that took it over keep their version (specs/010 FR-019).
      (receiverCount ? ` ${receiversSentence(receiverCount)}` : ''),
    confirmLabel: 'Cursus verwijderen',
    danger: true,
  }
}

/**
 * Asks, deletes and says "Cursus verwijderd". `beforeDelete` runs after the confirmation. True when the course was deleted; false after
 * "Annuleren" or an error (the message of the server is shown).
 */
export async function confirmAndDeleteCourse(course, { beforeDelete } = {}) {
  if (!(await confirmDialog(deleteConfirmation(course)))) return false
  await beforeDelete?.()
  try {
    await deleteCourse(course.id)
  } catch (error) {
    toast(error.message)
    return false
  }
  toast('Cursus verwijderd')
  return true
}
