// Search, filter and sort of the course library, in the browser on the full list (specs/009
// FR-019, research R7), like the video library. Pure functions, so they are easy to test.
import { matchesVideoMode, normalizeForSearch } from './videoLibrary'
import { effectiveVideoMode } from './videoMode'

// Filter on type, as in the video library (specs/012 FR-013).
export { VIDEO_MODE_OPTIONS } from './videoLibrary'

// Status of an own course, for the filter in "Mijn cursussen" (specs/016 FR-017, research R7). The
// same rule as statusLabel in lib/publication.js.
export const STATUS_OPTIONS = [
  { key: 'all', label: 'Alle statussen' },
  { key: 'draft', label: 'Concept' },
  { key: 'published', label: 'Gepubliceerd' },
  { key: 'changed', label: 'Gepubliceerd met wijzigingen' },
]

/** 'published', 'changed' or 'draft' (also after unpublishing). */
export function statusKey(course) {
  if (course.status === 'published') return 'published'
  if (course.status === 'published_changed') return 'changed'
  return 'draft'
}

export const SORT_OPTIONS = [
  { key: 'newest', label: 'Nieuwste publicatie eerst', field: 'publishedAt', direction: 'desc' },
  { key: 'oldest', label: 'Oudste publicatie eerst', field: 'publishedAt', direction: 'asc' },
  { key: 'name-asc', label: 'Naam (A–Z)', field: 'name', direction: 'asc' },
  { key: 'name-desc', label: 'Naam (Z–A)', field: 'name', direction: 'desc' },
]

export const DEFAULT_SORT = 'newest'

/**
 * Courses whose name, description or (with `searchOwner`) owner contains the query, and that match
 * the filters. Works for the three tabs of the course library (specs/016 research R7): own courses
 * have no owner, so the owner filters do not apply to them.
 */
export function filterCourses(courses, { query = '', ownerId = null, videoMode = 'all', status = 'all' } = {}, { searchOwner = true } = {}) {
  const needle = normalizeForSearch(query.trim())
  return courses.filter((course) => {
    const mode = effectiveVideoMode(course.videoMode)
    if (videoMode !== 'all' && mode !== videoMode) return false
    if (status !== 'all' && statusKey(course) !== status) return false
    if (ownerId !== null && course.owner?.id !== ownerId) return false
    if (!needle) return true
    const texts = [course.name, course.description]
    if (searchOwner && course.owner) texts.push(course.owner.name)
    // The type too, with the same rule as the filter (specs/018 FR-012).
    return texts.some((text) => normalizeForSearch(text).includes(needle)) || matchesVideoMode(mode, query)
  })
}

/** True when a search term or a filter is set. */
export function isFiltering({ query = '', ownerId = null, videoMode = 'all', status = 'all' } = {}) {
  return query.trim() !== '' || ownerId !== null || videoMode !== 'all' || status !== 'all'
}

const collator = new Intl.Collator('nl', { sensitivity: 'base', numeric: true })

const COMPARE = {
  name: (a, b) => collator.compare(a.name, b.name),
  publishedAt: (a, b) => Date.parse(a.publishedAt) - Date.parse(b.publishedAt),
}

/** A sorted copy; equal values are ordered by id, so the order is always the same. */
export function sortCourses(courses, { field = 'publishedAt', direction = 'desc' } = {}) {
  const compare = COMPARE[field] ?? COMPARE.publishedAt
  const sign = direction === 'asc' ? 1 : -1
  return [...courses].sort((a, b) => sign * (compare(a, b) || a.id - b.id))
}

/** The library as shown: filtered, then sorted with the chosen option. */
export function libraryView(courses, { query = '', ownerId = null, videoMode = 'all', sort = DEFAULT_SORT } = {}) {
  const option = SORT_OPTIONS.find((o) => o.key === sort) ?? SORT_OPTIONS[0]
  return sortCourses(filterCourses(courses, { query, ownerId, videoMode }), option)
}
