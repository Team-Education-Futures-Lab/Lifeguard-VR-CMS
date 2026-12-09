import { beforeEach, describe, expect, it } from 'vitest'
import { useAuth } from '../src/stores/auth'
import { jsonResponse } from './helpers'
import { clearCourseLibraryMemory, defaultFilters, useCourseLibraryView } from '../src/stores/courseLibraryView'

// What the course library keeps for the session (specs/016 FR-022 – FR-024, data-model.md § Onthouden keuze).

beforeEach(() => sessionStorage.clear())

describe('the memory of the course library', () => {
  it('starts with no tab and the default filters', () => {
    const memory = useCourseLibraryView()
    memory.load(3)
    expect(memory.lastTab).toBeNull()
    expect(memory.filters).toEqual(defaultFilters())
  })

  it('keeps the tab and the filters per organisation in sessionStorage', () => {
    const memory = useCourseLibraryView()
    memory.load(3)
    memory.setTab('discover')
    memory.setFilters('discover', { query: 'redden', owner: { id: 4, name: 'Brandweer Noord' } })
    expect(JSON.parse(sessionStorage.getItem('courseLibrary:3')).lastTab).toBe('discover')

    memory.load(7)
    expect(memory.lastTab).toBeNull()
    expect(memory.filters.discover.query).toBe('')

    memory.load(3)
    expect(memory.lastTab).toBe('discover')
    expect(memory.filters.discover).toMatchObject({ query: 'redden', owner: { id: 4, name: 'Brandweer Noord' } })
    expect(memory.filters.mine).toEqual(defaultFilters().mine)
  })

  it('keeps nothing without an organisation', () => {
    const memory = useCourseLibraryView()
    memory.load(null)
    memory.setTab('discover')
    expect(sessionStorage.length).toBe(0)
  })

  it('ignores unknown tabs and drops unknown or broken values', () => {
    sessionStorage.setItem(
      'courseLibrary:3',
      JSON.stringify({
        lastTab: 'elders',
        tabs: {
          mine: { query: 5, videoMode: 'vr', status: 'published', owner: { id: 4, name: 'X' } },
          discover: { sort: 'onzin', owner: { id: 'vier', name: 'X' }, videoMode: '360' },
        },
      }),
    )
    const memory = useCourseLibraryView()
    memory.load(3)
    expect(memory.lastTab).toBeNull()
    expect(memory.filters.mine).toEqual({ query: '', videoMode: 'all', status: 'published' })
    expect(memory.filters.discover).toEqual({ ...defaultFilters().discover, videoMode: '360' })
    memory.setTab('elders')
    expect(memory.lastTab).toBeNull()
  })

  it('is cleared for every organisation, and by reset', () => {
    sessionStorage.setItem('courseLibrary:3', '{}')
    sessionStorage.setItem('courseLibrary:7', '{}')
    sessionStorage.setItem('other', 'x')
    clearCourseLibraryMemory()
    expect(Object.keys(sessionStorage)).toEqual(['other'])

    const memory = useCourseLibraryView()
    memory.load(3)
    memory.setTab('taken-over')
    memory.reset()
    expect(memory.lastTab).toBeNull()
    expect(sessionStorage.getItem('courseLibrary:3')).toBeNull()
  })
})

describe('logging out and in', () => {
  it('forgets the course library on logout, also when the call fails, and on an organisation login', async () => {
    sessionStorage.setItem('courseLibrary:3', '{}')
    globalThis.fetch.mockResolvedValue(jsonResponse(500, { error: { code: 'internal_error', message: 'Er ging iets mis.' } }))
    await useAuth().logout().catch(() => {})
    expect(sessionStorage.getItem('courseLibrary:3')).toBeNull()

    sessionStorage.setItem('courseLibrary:3', '{}')
    globalThis.fetch.mockImplementation(async (url) =>
      url === '/api/auth/me' ? jsonResponse(200, { role: 'organisation', organisation: { id: 3, name: 'Zwembad A' } }) : jsonResponse(204),
    )
    await useAuth().loginOrganisation('ZWEMBAD-A', 'geheim')
    expect(sessionStorage.getItem('courseLibrary:3')).toBeNull()
  })
})
