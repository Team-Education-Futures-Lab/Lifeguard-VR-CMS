// Errors that the error handler turns into the JSON error format from contracts/api.md.
// `message` is shown to the customer and is therefore Dutch; `code` is English.
export class AppError extends Error {
  constructor(status, code, message, fields) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

export const validationError = (fields) =>
  new AppError(400, 'validation_failed', 'Controleer de ingevulde gegevens.', fields)

export const notFound = () => new AppError(404, 'not_found', 'Niet gevonden.')

export const conflict = (fields) =>
  new AppError(409, 'conflict', 'Deze gegevens zijn al in gebruik.', fields)

/** A save from a draft that was published meanwhile (specs/006 research R14). */
export const draftReplaced = () =>
  new AppError(409, 'draft_replaced', 'Deze cursus is intussen gepubliceerd. Laad de pagina opnieuw om verder te werken.')

/** A course that is not complete cannot be published (specs/006 FR-006); `issues` lists why. */
export function courseIncomplete(issues) {
  const error = new AppError(422, 'course_incomplete', 'De cursus is nog niet klaar om te publiceren.')
  error.issues = issues
  return error
}

/** Sharing a course with restricted videos needs the owner's confirmation (specs/009 FR-009, FR-012). */
export function sharedVideosWarning(videos) {
  const error = new AppError(409, 'shared_videos_warning', "Deze cursus bevat video's die niet Publiek zijn.")
  error.videos = videos
  return error
}

/**
 * Restricting a video that other organisations use in a course needs a confirmation (specs/026
 * contracts/api.md). Only the number: the owner never learns which organisations or courses (FR-005).
 */
export function videoInUseWarning(organisationCount) {
  const error = new AppError(
    409,
    'video_in_use_warning',
    organisationCount === 1
      ? '1 organisatie gebruikt deze video in een cursus en kan hem daarna niet meer zien.'
      : `${organisationCount} organisaties gebruiken deze video in een cursus en kunnen hem daarna niet meer zien.`,
  )
  error.organisationCount = organisationCount
  return error
}

/** The organisation already took over this course (specs/010 FR-005). */
export const courseAlreadyAdded = () =>
  new AppError(409, 'course_already_added', 'Deze cursus staat al bij jullie cursussen.')

/** "Nieuwe versie gebruiken" without a newer version to choose (specs/010 FR-014); `reference` is the current state. */
export function noNewerVersion(reference) {
  const error = new AppError(409, 'no_newer_version', 'Er is geen nieuwere versie om te gebruiken.')
  error.reference = reference
  return error
}

/** "Aanpassen" a second time (double click, second tab; specs/011 FR-006); `courseId` is the copy. */
export function courseAlreadyCopied(courseId) {
  const error = new AppError(409, 'course_already_copied', 'Deze cursus is al aangepast. De aangepaste cursus staat bij je cursussen.')
  error.courseId = courseId
  return error
}

export const notAuthenticated = () =>
  new AppError(401, 'not_authenticated', 'Je bent niet ingelogd.')

export const sessionExpired = () =>
  new AppError(401, 'session_expired', 'Je sessie is verlopen. Log opnieuw in.')

export const forbidden = () =>
  new AppError(403, 'forbidden', 'Je hebt geen toegang tot deze pagina.')

export const invalidCredentials = (message) => new AppError(401, 'invalid_credentials', message)

/** A quest link code that belongs to no active organisation (specs/007 FR-002, research R7). */
export const invalidLinkCode = () =>
  new AppError(401, 'invalid_link_code', 'Deze koppelcode klopt niet. Controleer de code in het CMS.')

/** No, an unknown or a renewed link code in the Authorization header (specs/007 FR-004). */
export const relinkRequired = () =>
  new AppError(401, 'relink_required', 'Deze Quest is niet meer gekoppeld. Koppel opnieuw met de koppelcode.')

// Classroom lessons (specs/017 contracts/api.md, contracts/quest-api-classroom.md).

/** The session no longer exists (ended, expired, server restarted); the Quest plays on alone. */
export const classSessionEnded = () =>
  new AppError(410, 'class_session_ended', 'Deze klassikale les is afgelopen.')

export const classSessionNotStarted = () =>
  new AppError(409, 'class_session_not_started', 'De docent heeft de les nog niet gestart.')

export const classSessionAlreadyStarted = () =>
  new AppError(409, 'class_session_already_started', 'De les is al gestart.')

export const questionNotOpen = () =>
  new AppError(409, 'question_not_open', 'Er is nu geen vraag open.')

export const alreadyVoted = () =>
  new AppError(409, 'already_voted', 'Je hebt al gestemd.')

export const invalidQuestion = () =>
  new AppError(422, 'invalid_question', 'Deze vraag hoort niet bij de cursus.')

export const invalidAnswer = () =>
  new AppError(422, 'invalid_answer', 'Dit antwoord hoort niet bij de vraag.')

export const tooManyClassSessions = () =>
  new AppError(429, 'too_many_class_sessions', 'Er lopen al te veel klassikale lessen. Probeer het later opnieuw.')

/** Unknown, ended or wrongly shaped code: one message, so a guess never learns whether a code exists. */
export const classSessionNotFound = () =>
  new AppError(404, 'class_session_not_found', 'Deze les bestaat niet of is afgelopen. Controleer de code.')

export const classSessionFull = () =>
  new AppError(409, 'class_session_full', 'Deze les is vol.')

export const tooManyAttempts = () =>
  new AppError(429, 'too_many_attempts', 'Te veel pogingen. Probeer het over een minuut opnieuw.')

export const notJoined = () =>
  new AppError(401, 'not_joined', 'Je doet niet mee aan deze les. Typ de code opnieuw in.')
