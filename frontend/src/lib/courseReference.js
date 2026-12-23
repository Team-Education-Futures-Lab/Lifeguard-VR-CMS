// Customer-facing texts for courses taken over from the course library (specs/010 contracts/ui.md).
// The word "verwijzing" never appears in the interface (FR-023).

const WITHDRAWN = {
  unpublished: 'De eigenaar heeft deze cursus ingetrokken.',
  course_deleted: 'De eigenaar heeft deze cursus verwijderd.',
  no_access: 'De eigenaar deelt deze cursus niet meer met jullie.',
  owner_deleted: 'De eigenaar van deze cursus bestaat niet meer.',
}

/** Why no new versions come anymore, with the version the receiver keeps; '' when not withdrawn. */
export function withdrawnText(reference) {
  const reason = WITHDRAWN[reference?.withdrawn]
  return reason ? `${reason} Jullie houden versie ${reference.version.versionNumber}.` : ''
}

/** The same on a card, which names no version (specs/024 FR-018). */
export function withdrawnCardText(reference) {
  const reason = WITHDRAWN[reference?.withdrawn]
  return reason ? `${reason} Jullie houden de huidige versie.` : ''
}

/** The notice, or the quiet text after "Huidige versie houden"; '' without a newer version. */
export function newVersionLabel(reference) {
  if (!reference?.newVersion) return ''
  return reference.notice ? 'Nieuwe versie beschikbaar' : 'Nieuwere versie beschikbaar'
}

/**
 * When the newer version uses the other type of video (specs/012 FR-016a): one sentence for the
 * notice and "Nieuwe versie gebruiken"; '' when the type stays the same. Without videos counts as 360°.
 */
export function videoModeChangeText(reference) {
  if (!reference?.newVersion) return ''
  const from = reference.videoMode === 'flat' ? 'flat' : '360'
  const to = reference.newVersion.videoMode === 'flat' ? 'flat' : '360'
  if (from === to) return ''
  return to === 'flat'
    ? "Let op: de nieuwe versie gebruikt platte video's in plaats van 360°-video's."
    : "Let op: de nieuwe versie gebruikt 360°-video's in plaats van platte video's."
}

/** For the owner: how many organisations took the course over (FR-019); '' for none. */
export function receiversSentence(count) {
  if (!count) return ''
  return count === 1
    ? '1 organisatie heeft deze cursus overgenomen en houdt haar huidige versie.'
    : `${count} organisaties hebben deze cursus overgenomen en houden hun huidige versie.`
}

/** The question before restricting: the receivers that lose access (FR-019, specs/026 FR-054). */
export function losingReceiversQuestion(count) {
  return count === 1
    ? '1 organisatie heeft deze cursus overgenomen. Die houdt de huidige versie, maar krijgt geen nieuwe versies meer.'
    : `${count} organisaties hebben deze cursus overgenomen. Die houden hun huidige versie, maar krijgen geen nieuwe versies meer.`
}

/** "Aanpassen" (specs/011, short since specs/024 FR-009): the confirmDialog options. */
export function copyConfirmation(reference) {
  return {
    title: 'Cursus aanpassen',
    body: `Deze cursus is van ${reference.owner.name}. Wil je hem aanpassen, dan maak je een eigen kopie.`,
    confirmLabel: 'Kopie maken',
  }
}

/** "Gebaseerd op …" of a copy (specs/011 FR-012); '' for any other course. */
export function basedOnText(basedOn) {
  return basedOn ? `Gebaseerd op ${basedOn.courseName} van ${basedOn.ownerName}` : ''
}

/** In the course library: the organisation already has an own copy (specs/011 FR-021). */
export const HAS_COPY_HINT = 'Jullie hebben al een aangepaste kopie van deze cursus.'

/** In the publish dialog of a copy (specs/011 FR-013). */
export const COPY_NOT_SHARED = 'Een aangepaste cursus is alleen voor jouw organisatie en kan niet gedeeld worden.'

/** Toasts around "Aanpassen" (specs/011 contracts/ui.md). */
export const COPY_DONE = 'Je eigen kopie is klaar. Je kunt hem nu aanpassen.'
export const COPY_NO_CONNECTION = 'Kopie maken is niet gelukt. Controleer je internetverbinding en probeer het opnieuw.'
export const COPY_GONE = 'Deze cursus staat niet meer bij jouw cursussen.'

/** The label of the notice counter in the navigation. */
export function noticeCountLabel(count) {
  return count === 1 ? '1 cursus met een nieuwe versie' : `${count} cursussen met een nieuwe versie`
}
