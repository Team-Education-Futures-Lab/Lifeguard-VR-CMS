/** Error from the API, in the format of contracts/api.md. `message` is customer-facing (Dutch). */
export class ApiError extends Error {
  constructor(status, code, message, fields = {}, issues = [], videos = [], reference = null, organisationCount = 0) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
    // The messages of a refused publication (specs/006 contracts/api.md, course_incomplete).
    this.issues = issues
    // The videos the owner must confirm before sharing (specs/009 contracts/api.md, shared_videos_warning).
    this.videos = videos
    // The current state of a course reference (specs/010 contracts/api.md, no_newer_version).
    this.reference = reference
    // How many organisations use the video that is restricted (specs/026 contracts/api.md, video_in_use_warning).
    this.organisationCount = organisationCount
  }
}

// A 401 on these requests is an expected answer, not a lost session.
const QUIET_401 = [/^\/api\/auth\/(admin|organisation)\/login$/, /^\/api\/auth\/me$/]

let unauthorizedHandler = null

/** Registers what happens on a 401 elsewhere (the router sends the user to the right login page). */
export function onUnauthorized(handler) {
  unauthorizedHandler = handler
}

/** Reports a 401 that did not come through api(), e.g. from a tus upload request. */
export function notifyUnauthorized(error) {
  unauthorizedHandler?.(error)
}

/**
 * Calls the API. Only user actions call this: the frontend never polls in the background, so an
 * open but unused tab does not keep the session alive (contracts/ui.md).
 */
export async function api(path, { method = 'GET', body, formData } = {}) {
  const headers = { 'X-Requested-With': 'cms' }
  let payload
  if (formData) {
    payload = formData
  } else if (body !== undefined || method === 'POST') {
    // A POST always carries a body, at least {}. The webserver in front of the live CMS (LiteSpeed)
    // sometimes passes an empty HTTP/2 POST on with both Content-Length: 0 and Transfer-Encoding:
    // chunked, and our nginx refuses that with a 400 before the API sees it.
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body ?? {})
  }

  const res = await fetch(path, { method, headers, body: payload, credentials: 'same-origin' })
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (res.ok) return data

  const e = data?.error ?? {}
  const error = new ApiError(
    res.status,
    e.code ?? 'unknown_error',
    e.message ?? 'Er ging iets mis. Probeer het later opnieuw.',
    e.fields ?? {},
    e.issues ?? [],
    e.videos ?? [],
    e.reference ?? null,
    e.organisationCount ?? 0,
  )
  if (res.status === 401 && !QUIET_401.some((pattern) => pattern.test(path))) {
    unauthorizedHandler?.(error)
  }
  throw error
}
