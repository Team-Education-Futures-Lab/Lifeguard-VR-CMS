// One source for the origin icons (specs/018 data-model.md § Herkomst, research R6): whether a course
// is own, an own copy (specs/011), taken over (specs/010) or shared by another organisation
// (specs/016), and whether a video is own or of another organisation. The same icon everywhere; only
// the size may differ per place (FR-020).
import { basedOnText } from './courseReference'

export const ORIGIN_ICON = Object.freeze({ own: 'building', copy: 'copy', takenOver: 'link', shared: 'globe' })

/** The origin of a course in the editor: own, or an own copy with "Gebaseerd op …". */
export function courseOrigin(course) {
  if (course?.basedOn) return { kind: 'copy', icon: ORIGIN_ICON.copy, text: basedOnText(course.basedOn) }
  return { kind: 'own', icon: ORIGIN_ICON.own, text: 'Eigen' }
}

/** The origin of a video from its owner: own, or shared by another organisation (FR-025). */
export function videoOrigin(owner) {
  if (owner?.isOwn) return { kind: 'own', icon: ORIGIN_ICON.own, text: 'Eigen' }
  return { kind: 'shared', icon: ORIGIN_ICON.shared, text: owner?.name ?? '' }
}
