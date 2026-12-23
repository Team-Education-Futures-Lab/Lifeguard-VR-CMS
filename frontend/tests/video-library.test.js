import { describe, expect, it } from 'vitest'
import { DEFAULT_SORT, SORT_OPTIONS, filterVideos, libraryView, matchesVideoMode, normalizeForSearch, sortVideos } from '../src/lib/videoLibrary'

const own = { id: 1, name: 'Zwembad A', isOwn: true }
const other = { id: 2, name: 'Café de Kade', isOwn: false }

const video = (id, name, extra = {}) => ({
  id,
  name,
  description: null,
  durationSeconds: 60,
  fileSizeBytes: 1000,
  uploadedAt: '2026-10-20T10:00:00Z',
  owner: own,
  ...extra,
})

const VIDEOS = [
  video(1, 'Diepste punt', { description: 'Onder water', durationSeconds: 300, fileSizeBytes: 5000, uploadedAt: '2026-10-21T10:00:00Z' }),
  video(2, 'Ééndjes in het bad', { owner: other, durationSeconds: 30, fileSizeBytes: 9000, uploadedAt: '2026-10-23T10:00:00Z' }),
  video(3, 'zwemles', { description: 'Les voor beginners', durationSeconds: 120, uploadedAt: '2026-10-22T10:00:00Z' }),
  video(4, 'Badmeester', { owner: other, description: 'Toezicht', durationSeconds: 120, fileSizeBytes: 1000 }),
]
const ids = (list) => list.map((v) => v.id)

describe('normalizeForSearch', () => {
  it('ignores case and accents', () => {
    expect(normalizeForSearch('Café ÉÉN')).toBe('cafe een')
  })
})

describe('filterVideos (FR-023, FR-025)', () => {
  it('searches name, description and owner name, ignoring case and accents', () => {
    expect(ids(filterVideos(VIDEOS, { query: 'beginners' }))).toEqual([3])
    expect(ids(filterVideos(VIDEOS, { query: 'cafe' }))).toEqual([2, 4])
    expect(ids(filterVideos(VIDEOS, { query: 'ZWEMBAD a' }))).toEqual([1, 3])
    expect(ids(filterVideos(VIDEOS, { query: 'eendjes' }))).toEqual([2])
  })

  it('finds part of a word', () => {
    expect(ids(filterVideos(VIDEOS, { query: 'dieps' }))).toEqual([1])
  })

  it('filters on one owning organisation, together with the other filters (FR-025b)', () => {
    expect(ids(filterVideos(VIDEOS, { ownerId: other.id }))).toEqual([2, 4])
    expect(ids(filterVideos(VIDEOS, { ownerId: other.id, query: 'toezicht' }))).toEqual([4])
    expect(ids(filterVideos(VIDEOS, { ownerId: other.id, ownership: 'own' }))).toEqual([])
    expect(ids(filterVideos(VIDEOS, { ownerId: null }))).toEqual([1, 2, 3, 4])
    expect(ids(libraryView(VIDEOS, { ownerId: other.id, sort: 'name-asc' }))).toEqual([4, 2])
  })

  it('filters on own videos and videos of others', () => {
    expect(ids(filterVideos(VIDEOS, { ownership: 'own' }))).toEqual([1, 3])
    expect(ids(filterVideos(VIDEOS, { ownership: 'others' }))).toEqual([2, 4])
    expect(ids(filterVideos(VIDEOS, { ownership: 'all' }))).toEqual([1, 2, 3, 4])
  })
})

describe('sortVideos (FR-024)', () => {
  it('has no sorting on the upload date; the name is the default (specs/023 FR-040)', () => {
    expect(SORT_OPTIONS.map((o) => o.key)).toEqual(['name-asc', 'name-desc', 'longest', 'shortest', 'largest', 'smallest'])
    expect(DEFAULT_SORT).toBe('name-asc')
    expect(ids(libraryView(VIDEOS, {}))).toEqual([4, 1, 2, 3])
  })

  it('sorts on every field in both directions, then on id', () => {
    expect(ids(sortVideos(VIDEOS, { field: 'name', direction: 'asc' }))).toEqual([4, 1, 2, 3])
    expect(ids(sortVideos(VIDEOS, { field: 'name', direction: 'desc' }))).toEqual([3, 2, 1, 4])
    expect(ids(sortVideos(VIDEOS, { field: 'durationSeconds', direction: 'desc' }))).toEqual([1, 4, 3, 2])
    expect(ids(sortVideos(VIDEOS, { field: 'durationSeconds', direction: 'asc' }))).toEqual([2, 3, 4, 1])
    expect(ids(sortVideos(VIDEOS, { field: 'fileSizeBytes', direction: 'asc' }))).toEqual([3, 4, 1, 2])
  })

  it('does not change the original list', () => {
    const before = ids(VIDEOS)
    sortVideos(VIDEOS, { field: 'name', direction: 'asc' })
    expect(ids(VIDEOS)).toEqual(before)
  })
})

describe('libraryView', () => {
  it('combines search, filter and sort', () => {
    expect(ids(libraryView(VIDEOS, { query: 'b', ownership: 'others', sort: 'name-asc' }))).toEqual([4, 2])
  })

  it('handles 500 videos in well under 50 ms', () => {
    const many = Array.from({ length: 500 }, (_, i) =>
      video(i + 1, `Video ${i}`, { description: `Beschrijving ${i % 37}`, durationSeconds: (i * 7) % 600, owner: i % 3 ? own : other }),
    )
    const start = performance.now()
    const result = libraryView(many, { query: 'beschrijving 1', ownership: 'all', sort: 'name-asc' })
    expect(performance.now() - start).toBeLessThan(50)
    expect(result.length).toBeGreaterThan(0)
  })
})

describe('filter on type (specs/012 FR-011)', () => {
  const MIXED = [
    video(1, 'Bad', { videoMode: '360' }),
    video(2, 'Telefoon', { videoMode: 'flat', owner: other }),
    video(3, 'Duik', { videoMode: 'flat' }),
  ]
  it('keeps only videos of the chosen type, together with the other filters', () => {
    expect(ids(filterVideos(MIXED, { videoMode: 'all' }))).toEqual([1, 2, 3])
    expect(ids(filterVideos(MIXED, { videoMode: '360' }))).toEqual([1])
    expect(ids(filterVideos(MIXED, { videoMode: 'flat' }))).toEqual([2, 3])
    expect(ids(filterVideos(MIXED, { videoMode: 'flat', ownership: 'own' }))).toEqual([3])
    expect(ids(libraryView(MIXED, { query: 'tele', ownership: 'all', videoMode: 'flat' }))).toEqual([2])
  })
})

// Search also finds the type of video (specs/018 US3, FR-009 – FR-013, research R3).
describe('search on the type of video', () => {
  const TYPED = [
    video(11, 'Redding bij de pier', { videoMode: 'flat' }),
    video(12, 'Strand overzicht', { videoMode: '360' }),
    video(13, 'Plattegrond zwembad', { videoMode: '360' }),
    video(14, 'Duik 360', { videoMode: 'flat' }),
  ]
  const found = (query, filters = {}) => ids(filterVideos(TYPED, { query, ...filters }))

  it('finds flat videos with "plat", "platte", "pla" and capitals; a name with "plat" too', () => {
    expect(found('plat')).toEqual([11, 13, 14])
    expect(found('platte')).toEqual([11, 13, 14]) // "Plattegrond" has "platte" in its name
    expect(found('pla')).toEqual([11, 13, 14])
    expect(found('PLAT')).toEqual([11, 13, 14])
  })

  it('finds 360° videos with "360", "360°", "360 °", "360 graden" and "graden"; a name with "360" too', () => {
    expect(found('360')).toEqual([12, 13, 14])
    // "Duik 360" has "360" in its name, not "360°".
    expect(found('360°')).toEqual([12, 13])
    expect(found('360 °')).toEqual([12, 13])
    expect(found('360 graden')).toEqual([12, 13])
    expect(found('graden')).toEqual([12, 13])
  })

  it('needs both the search term and the filter', () => {
    expect(found('360', { videoMode: 'flat' })).toEqual([14])
    expect(found('plat', { videoMode: '360' })).toEqual([13])
  })

  it('matchesVideoMode compares without spaces, case or accents', () => {
    expect(matchesVideoMode('360', '360°')).toBe(true)
    expect(matchesVideoMode('360', '360 GRADEN')).toBe(true)
    expect(matchesVideoMode('flat', 'platte')).toBe(true)
    expect(matchesVideoMode('flat', '360')).toBe(false)
    expect(matchesVideoMode('360', 'plat')).toBe(false)
    expect(matchesVideoMode('360', '')).toBe(false)
    expect(matchesVideoMode(null, 'plat')).toBe(false)
  })
})
