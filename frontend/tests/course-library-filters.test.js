import { describe, expect, it } from 'vitest'
import { filterCourses, isFiltering, statusKey } from '../src/lib/courseLibrary'

// One filter function for the three tabs of the course library (specs/016 FR-015 – FR-019, research R7).

const ids = (list) => list.map((course) => course.id)

describe('filterCourses on own courses', () => {
  const own = [
    { id: 1, name: 'Redden', description: 'Stroming', status: 'draft', videoMode: '360' },
    { id: 2, name: 'Duiken', description: null, status: 'published', videoMode: 'flat' },
    { id: 3, name: 'Brand', description: 'Keuken', status: 'published_changed', videoMode: null },
  ]
  it('searches name and description without case', () => {
    expect(ids(filterCourses(own, { query: 'REDD' }, { searchOwner: false }))).toEqual([1])
    expect(ids(filterCourses(own, { query: 'keuk' }, { searchOwner: false }))).toEqual([3])
  })
  it('filters on status: Concept, Gepubliceerd (without changes) and Gepubliceerd met wijzigingen', () => {
    expect(ids(filterCourses(own, { status: 'draft' }))).toEqual([1])
    expect(ids(filterCourses(own, { status: 'published' }))).toEqual([2])
    expect(ids(filterCourses(own, { status: 'changed' }))).toEqual([3])
    expect(ids(filterCourses(own, { status: 'all' }))).toEqual([1, 2, 3])
  })
  it('filters on type; a course without videos counts as 360°', () => {
    expect(ids(filterCourses(own, { videoMode: 'flat' }))).toEqual([2])
    expect(ids(filterCourses(own, { videoMode: '360' }))).toEqual([1, 3])
  })
})

describe('filterCourses on courses of others', () => {
  const north = { id: 4, name: 'Brandweer Noord' }
  const south = { id: 5, name: 'Zwemclub Zuid' }
  const others = [
    { id: 1, name: 'Redden', description: null, owner: north },
    { id: 2, name: 'Duiken', description: null, owner: south },
  ]
  it('searches the owner only with searchOwner', () => {
    expect(ids(filterCourses(others, { query: 'zuid' }))).toEqual([2])
    expect(ids(filterCourses(others, { query: 'zuid' }, { searchOwner: false }))).toEqual([])
  })
  it('filters on one owner', () => {
    expect(ids(filterCourses(others, { ownerId: north.id }))).toEqual([1])
  })
})

describe('statusKey and isFiltering', () => {
  it('maps the publication status', () => {
    expect(statusKey({ status: 'published' })).toBe('published')
    expect(statusKey({ status: 'published_changed' })).toBe('changed')
    expect(statusKey({ status: 'draft' })).toBe('draft')
    expect(statusKey({})).toBe('draft')
  })
  it('is true with a search term or any filter', () => {
    expect(isFiltering({})).toBe(false)
    expect(isFiltering({ query: '  ' })).toBe(false)
    expect(isFiltering({ query: 'a' })).toBe(true)
    expect(isFiltering({ status: 'draft' })).toBe(true)
    expect(isFiltering({ ownerId: 3 })).toBe(true)
    expect(isFiltering({ videoMode: 'flat' })).toBe(true)
  })
})

// Search also finds the type of video, with the same rule as the filter (specs/018 US3, FR-012).
describe('filterCourses: search on the type of video', () => {
  const courses = [
    { id: 1, name: 'Redding bij de pier', description: null, videoMode: 'flat', owner: { id: 4, name: 'Noord' } },
    { id: 2, name: 'Strand overzicht', description: null, videoMode: '360', owner: { id: 4, name: 'Noord' } },
    { id: 3, name: 'Alleen vragen', description: null, videoMode: null, owner: { id: 4, name: 'Noord' } },
    { id: 4, name: 'Duik 360', description: null, videoMode: 'flat', owner: { id: 5, name: 'Zuid' } },
  ]
  it('finds flat courses with "plat" and "platte", also in "Mijn cursussen"', () => {
    expect(ids(filterCourses(courses, { query: 'plat' }))).toEqual([1, 4])
    expect(ids(filterCourses(courses, { query: 'platte' }, { searchOwner: false }))).toEqual([1, 4])
  })
  it('finds 360° courses with "360", "360°" and "360 graden"; a course without videos counts as 360°', () => {
    expect(ids(filterCourses(courses, { query: '360' }))).toEqual([2, 3, 4])
    expect(ids(filterCourses(courses, { query: '360°' }))).toEqual([2, 3])
    expect(ids(filterCourses(courses, { query: '360 graden' }))).toEqual([2, 3])
    expect(ids(filterCourses(courses, { videoMode: '360' }))).toEqual([2, 3])
  })
  it('needs both the search term and the filter', () => {
    expect(ids(filterCourses(courses, { query: '360', videoMode: 'flat' }))).toEqual([4])
  })
})
