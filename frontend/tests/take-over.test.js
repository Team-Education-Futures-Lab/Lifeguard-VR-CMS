import { beforeEach, describe, expect, it } from 'vitest'
import { takeOver } from '../src/lib/takeOver'
import { useCourseReferences } from '../src/stores/courseReferences'
import { jsonResponse } from './helpers'

// Taking a shared course over (specs/024 research R1, R4): one request, and an outcome for the window.

const REFERENCE = { courseId: 41, name: 'Duiken', notice: false }
const URL = '/api/organisation/course-references'
const refuse = (status, code) => jsonResponse(status, { error: { code, message: 'Van de server.' } })

let calls
function mockApi(post, references = []) {
  calls = []
  globalThis.fetch.mockImplementation(async (url, options = {}) => {
    calls.push({ url, method: options.method ?? 'GET', body: options.body && JSON.parse(options.body) })
    return options.method === 'POST' ? post() : jsonResponse(200, { references })
  })
}
const ids = () => useCourseReferences().references.map((r) => r.courseId)

describe('takeOver', () => {
  beforeEach(() => useCourseReferences().reset())

  it('adds the course to the store when it worked', async () => {
    mockApi(() => jsonResponse(201, REFERENCE))
    expect(await takeOver(41)).toEqual({ outcome: 'done' })
    expect(calls).toEqual([{ url: URL, method: 'POST', body: { courseId: 41 } }])
    expect(ids()).toEqual([41])
  })

  it('loads the store again when a colleague was first', async () => {
    mockApi(() => refuse(409, 'course_already_added'), [REFERENCE])
    expect(await takeOver(41)).toEqual({ outcome: 'already' })
    expect(ids()).toEqual([41])
  })

  it('says that the course is no longer available', async () => {
    mockApi(() => refuse(404, 'not_found'))
    expect(await takeOver(41)).toEqual({ outcome: 'unavailable' })
    expect(ids()).toEqual([])
  })

  it('explains a lost connection in Dutch', async () => {
    mockApi(() => Promise.reject(new TypeError('Failed to fetch')))
    expect(await takeOver(41)).toEqual({
      outcome: 'failed',
      message: 'Overnemen is niet gelukt. Controleer je internetverbinding en probeer het opnieuw.',
    })
    expect(ids()).toEqual([])
  })

  it('explains any other error', async () => {
    mockApi(() => refuse(500, 'internal_error'))
    expect(await takeOver(41)).toEqual({ outcome: 'failed', message: 'Overnemen is niet gelukt. Probeer het later opnieuw.' })
  })

  it('has no text for a lost session: the login page takes over', async () => {
    mockApi(() => refuse(401, 'unauthenticated'))
    expect(await takeOver(41)).toEqual({ outcome: 'failed', message: '' })
  })
})
