import { describe, expect, it } from 'vitest'
import {
  DEFAULT_STATE,
  adminLibraryView,
  availabilityText,
  filterAdminVideos,
  hasFilters,
  ownerOptions,
  sortAdminVideos,
  usageText,
} from '../src/lib/adminVideoFilters'

// Search, filters and sorting of the administrator's video overview (specs/014 FR-005, FR-006, FR-020).

const a = { id: 1, name: 'Zwembad A', deleted: false }
const b = { id: 2, name: 'Café de Kade', deleted: false }
const gone = { id: 3, name: 'Bad Weg', deleted: true }

const video = (id, name, extra = {}) => ({
  id,
  name,
  description: null,
  videoMode: '360',
  durationSeconds: 60,
  fileSizeBytes: 1000,
  uploadedAt: '2026-10-20T10:00:00Z',
  deletedAt: null,
  owner: a,
  visibility: 'private',
  accessOrganisations: [],
  courseCount: 0,
  ...extra,
})

const VIDEOS = [
  video(1, 'Diepste punt', { description: 'Onder water', durationSeconds: 300, courseCount: 3, uploadedAt: '2026-10-21T10:00:00Z' }),
  video(2, 'Ééndjes', { owner: b, videoMode: 'flat', fileSizeBytes: 9000, uploadedAt: '2026-10-23T10:00:00Z' }),
  video(3, 'zwemles', { owner: gone, courseCount: 1, uploadedAt: '2026-10-22T10:00:00Z' }),
]
const DELETED = [
  video(10, 'Weg 1', { deletedAt: '2026-12-01T10:00:00Z', courseCount: 2 }),
  video(11, 'Weg 2', { owner: b, deletedAt: '2026-12-03T10:00:00Z', courseCount: 0 }),
]
const ids = (list) => list.map((v) => v.id)
const state = (extra) => ({ ...DEFAULT_STATE, ...extra })

describe('filterAdminVideos (FR-005)', () => {
  it('searches name, description and owner, part of a word, ignoring case and accents', () => {
    expect(ids(filterAdminVideos(VIDEOS, { query: 'WATER' }))).toEqual([1])
    expect(ids(filterAdminVideos(VIDEOS, { query: 'cafe' }))).toEqual([2])
    expect(ids(filterAdminVideos(VIDEOS, { query: 'eendj' }))).toEqual([2])
    expect(ids(filterAdminVideos(VIDEOS, { query: 'zwem' }))).toEqual([1, 3])
  })

  it('filters on owner, type and "Niet in gebruik", together', () => {
    expect(ids(filterAdminVideos(VIDEOS, { ownerId: 3 }))).toEqual([3])
    expect(ids(filterAdminVideos(VIDEOS, { videoMode: 'flat' }))).toEqual([2])
    expect(ids(filterAdminVideos(VIDEOS, { usage: 'unused' }))).toEqual([2])
    expect(ids(filterAdminVideos(VIDEOS, { usage: 'unused', videoMode: '360' }))).toEqual([])
    expect(ids(filterAdminVideos(VIDEOS, { query: 'zwem', ownerId: 1 }))).toEqual([1])
  })

  it('ignores the usage filter for deleted videos', () => {
    expect(ids(filterAdminVideos(DELETED, { usage: 'unused', deletedHeld: true }))).toEqual([10, 11])
  })
})

describe('sortAdminVideos', () => {
  it('sorts newest first by default and on every option', () => {
    expect(ids(sortAdminVideos(VIDEOS))).toEqual([2, 3, 1])
    expect(ids(sortAdminVideos(VIDEOS, 'oldest'))).toEqual([1, 3, 2])
    expect(ids(sortAdminVideos(VIDEOS, 'name-asc'))).toEqual([1, 2, 3])
    expect(ids(sortAdminVideos(VIDEOS, 'owner-asc'))).toEqual([3, 2, 1])
    expect(ids(sortAdminVideos(VIDEOS, 'longest'))).toEqual([1, 3, 2])
    expect(ids(sortAdminVideos(VIDEOS, 'largest'))).toEqual([2, 3, 1])
    expect(ids(sortAdminVideos(VIDEOS, 'most-used'))).toEqual([1, 3, 2])
    expect(ids(sortAdminVideos(VIDEOS, 'least-used'))).toEqual([2, 3, 1])
  })

  it('sorts deleted videos on the deletion date', () => {
    expect(ids(sortAdminVideos(DELETED, 'newest', { deletedHeld: true }))).toEqual([11, 10])
  })
})

describe('adminLibraryView', () => {
  it('shows the active list, or with the switch the deleted videos still on the server', () => {
    const lists = { videos: VIDEOS, deletedHeldVideos: DELETED }
    expect(ids(adminLibraryView(lists, state()))).toEqual([2, 3, 1])
    expect(ids(adminLibraryView(lists, state({ deletedHeld: true })))).toEqual([11, 10])
    expect(ids(adminLibraryView(lists, state({ deletedHeld: true, ownerId: 1, usage: 'unused' })))).toEqual([10])
    expect(adminLibraryView(lists, state({ query: 'niets' }))).toEqual([])
  })

  it('knows when filters are set (FR-006)', () => {
    expect(hasFilters(state())).toBe(false)
    expect(hasFilters(state({ query: ' x ' }))).toBe(true)
    expect(hasFilters(state({ deletedHeld: true }))).toBe(true)
    expect(hasFilters(state({ sort: 'oldest' }))).toBe(false)
  })
})

describe('texts', () => {
  it('lists owners by name, deleted ones marked', () => {
    expect(ownerOptions([...VIDEOS, ...DELETED])).toEqual([
      { id: 3, label: 'Bad Weg (verwijderd)' },
      { id: 2, label: 'Café de Kade' },
      { id: 1, label: 'Zwembad A' },
    ])
  })

  it('describes usage and availability', () => {
    expect([0, 1, 3].map((n) => usageText(n))).toEqual(['Niet in gebruik', 'In 1 cursus', 'In 3 cursussen'])
    expect(usageText(0, 0)).toBe('Niet in gebruik')
    expect(usageText(1, 0)).toBe('In 1 cursus (concept)')
    expect(usageText(2, 2)).toBe('In 2 cursussen (gepubliceerd)')
    expect(usageText(2, 1)).toBe('In 2 cursussen (1 gepubliceerd)')
    expect(availabilityText(video(1, 'x', { visibility: 'public' }))).toBe('Algemeen beschikbaar')
    expect(availabilityText(video(1, 'x', { visibility: 'selective', accessOrganisations: [b] }))).toBe('Selectief beschikbaar (1 organisatie)')
    expect(availabilityText(video(1, 'x', { visibility: 'selective', accessOrganisations: [a, b] }))).toBe('Selectief beschikbaar (2 organisaties)')
    expect(availabilityText(video(1, 'x'))).toBe('Alleen eigen organisatie')
  })
})
