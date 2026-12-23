// One source for the origin icons (specs/018 data-model.md § Herkomst, research R6): whether a course
// is own, an own copy (specs/011), taken over (specs/010) or shared by another organisation
// (specs/016), and whether a video is own or of another organisation. The same icon everywhere; only
// the size may differ per place (FR-020).

export const ORIGIN_ICON = Object.freeze({ own: 'building', copy: 'copy', takenOver: 'link', shared: 'globe' })

/**
 * What the icon says before the name of the organisation. The page shows only the icon and the name
 * (specs/027 US4), so these words are for screen readers.
 */
export const ORIGIN_MEANING = Object.freeze({
  copy: 'Gebaseerd op een cursus van',
  takenOver: 'Overgenomen van',
  shared: 'Gedeeld door',
})

/** The name for screen readers of an organisation that filters the courses when it is clicked. */
export const ownerFilterLabel = (meaning, name) => `${meaning} ${name}. Alleen cursussen van deze organisatie tonen.`

/** The origin of a video from its owner: own, or shared by another organisation (FR-025). */
export function videoOrigin(owner) {
  if (owner?.isOwn) return { kind: 'own', icon: ORIGIN_ICON.own, text: 'Eigen' }
  return { kind: 'shared', icon: ORIGIN_ICON.shared, text: owner?.name ?? '' }
}
