// Search, filter and sort of the administrator's video overview, in the browser on the full list
// (specs/014 contracts/ui.md § Zoeken, FR-005, FR-006, FR-020). Pure functions, easy to test.
import { normalizeForSearch } from './videoLibrary'

export const SORT_OPTIONS = [
  { key: 'newest', label: 'Nieuwste eerst', field: 'date', direction: 'desc' },
  { key: 'oldest', label: 'Oudste eerst', field: 'date', direction: 'asc' },
  { key: 'name-asc', label: 'Naam A–Z', field: 'name', direction: 'asc' },
  { key: 'name-desc', label: 'Naam Z–A', field: 'name', direction: 'desc' },
  { key: 'owner-asc', label: 'Eigenaar A–Z', field: 'owner', direction: 'asc' },
  { key: 'longest', label: 'Langste eerst', field: 'durationSeconds', direction: 'desc' },
  { key: 'shortest', label: 'Kortste eerst', field: 'durationSeconds', direction: 'asc' },
  { key: 'largest', label: 'Grootste eerst', field: 'fileSizeBytes', direction: 'desc' },
  { key: 'smallest', label: 'Kleinste eerst', field: 'fileSizeBytes', direction: 'asc' },
  { key: 'most-used', label: 'Meest gebruikt', field: 'courseCount', direction: 'desc' },
  { key: 'least-used', label: 'Minst gebruikt', field: 'courseCount', direction: 'asc' },
]
export const DEFAULT_SORT = 'newest'

export const VIDEO_MODE_OPTIONS = [
  { key: 'all', label: 'Alle' },
  { key: '360', label: '360°' },
  { key: 'flat', label: 'Plat' },
]

export const USAGE_OPTIONS = [
  { key: 'all', label: 'Alle' },
  { key: 'unused', label: 'Niet in gebruik' },
]

export const DEFAULT_STATE = Object.freeze({ query: '', ownerId: null, videoMode: 'all', usage: 'all', deletedHeld: false, sort: DEFAULT_SORT })

const collator = new Intl.Collator('nl', { sensitivity: 'base', numeric: true })

/** The owners that occur in the list, by name; a deleted one gets "(verwijderd)". */
export function ownerOptions(videos) {
  const owners = new Map()
  for (const video of videos) owners.set(video.owner.id, video.owner)
  return [...owners.values()]
    .sort((a, b) => collator.compare(a.name, b.name) || a.id - b.id)
    .map((owner) => ({ id: owner.id, label: owner.deleted ? `${owner.name} (verwijderd)` : owner.name }))
}

/** Videos that match the search and the filters. `usage` is ignored for deleted videos. */
export function filterAdminVideos(videos, { query = '', ownerId = null, videoMode = 'all', usage = 'all', deletedHeld = false } = {}) {
  const needle = normalizeForSearch(query.trim())
  return videos.filter((video) => {
    if (ownerId !== null && video.owner.id !== ownerId) return false
    if (videoMode !== 'all' && video.videoMode !== videoMode) return false
    if (!deletedHeld && usage === 'unused' && video.courseCount !== 0) return false
    if (!needle) return true
    return [video.name, video.description, video.owner.name].some((text) => normalizeForSearch(text).includes(needle))
  })
}

/** The date a list is sorted on: upload date, or the deletion date for deleted videos. */
const dateOf = (video, deletedHeld) => Date.parse(deletedHeld ? video.deletedAt : video.uploadedAt)

/** A sorted copy; equal values are ordered by id, so the order is always the same. */
export function sortAdminVideos(videos, sort = DEFAULT_SORT, { deletedHeld = false } = {}) {
  const option = SORT_OPTIONS.find((o) => o.key === sort) ?? SORT_OPTIONS[0]
  const compare = {
    date: (a, b) => dateOf(a, deletedHeld) - dateOf(b, deletedHeld),
    name: (a, b) => collator.compare(a.name, b.name),
    owner: (a, b) => collator.compare(a.owner.name, b.owner.name),
    durationSeconds: (a, b) => (a.durationSeconds ?? 0) - (b.durationSeconds ?? 0),
    fileSizeBytes: (a, b) => a.fileSizeBytes - b.fileSizeBytes,
    courseCount: (a, b) => a.courseCount - b.courseCount,
  }[option.field]
  const sign = option.direction === 'asc' ? 1 : -1
  return [...videos].sort((a, b) => sign * (compare(a, b) || a.id - b.id))
}

/** The overview as shown: the chosen list (active or deleted, still on the server), filtered and sorted. */
export function adminLibraryView({ videos = [], deletedHeldVideos = [] }, state = DEFAULT_STATE) {
  const source = state.deletedHeld ? deletedHeldVideos : videos
  return sortAdminVideos(filterAdminVideos(source, state), state.sort, { deletedHeld: state.deletedHeld })
}

/** Whether anything differs from the default view (for "Filters wissen"). */
export function hasFilters(state) {
  return Boolean(state.query.trim()) || state.ownerId !== null || state.videoMode !== 'all' || state.usage !== 'all' || state.deletedHeld
}

/**
 * "In 3 cursussen", "In 1 cursus" or "Niet in gebruik" (FR-003). With `published` (how many of
 * those courses have the video on the Quests) it adds "(gepubliceerd)", "(concept)" or
 * "(1 gepubliceerd)" (handmatige test 2026-12-04).
 */
export function usageText(count, published = null) {
  if (count === 0) return 'Niet in gebruik'
  const courses = count === 1 ? 'In 1 cursus' : `In ${count} cursussen`
  if (published === null) return courses
  if (published === 0) return `${courses} (concept)`
  if (published === count) return `${courses} (gepubliceerd)`
  return `${courses} (${published} gepubliceerd)`
}

/** The availability in the list (contracts/ui.md § Lijst). */
export function availabilityText(video) {
  if (video.visibility === 'public') return 'Algemeen beschikbaar'
  if (video.visibility === 'selective') {
    const n = video.accessOrganisations.length
    return `Selectief beschikbaar (${n} ${n === 1 ? 'organisatie' : 'organisaties'})`
  }
  return 'Alleen eigen organisatie'
}

/** The confirmation text before the administrator deletes a video (FR-010, contracts/ui.md § Verwijderen). */
export function deleteConfirmationText({ name, owner, courseCount }) {
  if (courseCount === 0) return `“${name}” van ${owner.name} verdwijnt uit de videobibliotheek van alle organisaties.`
  const used = courseCount === 1 ? 'in 1 cursus' : `in ${courseCount} cursussen`
  return (
    `“${name}” wordt gebruikt ${used}. Hij verdwijnt uit de videobibliotheek van alle organisaties. ` +
    'De cursussen die hem al gebruiken, gaan hetzelfde om met een verwijderde video als wanneer de eigenaar hem verwijdert.'
  )
}
