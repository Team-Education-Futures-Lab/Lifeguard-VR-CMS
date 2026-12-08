import { defineStore } from 'pinia'
import { ref } from 'vue'
import { DEFAULT_SORT, SORT_OPTIONS, STATUS_OPTIONS } from '../lib/courseLibrary'

/**
 * The last tab and the search and filters per tab of the course library, kept for the session:
 * in sessionStorage, per organisation, cleared on logout (specs/016 FR-022 – FR-024, research R6,
 * data-model.md § Onthouden keuze).
 */
export const TABS = Object.freeze(['mine', 'taken-over', 'discover'])
export const DEFAULT_TAB = 'mine'
const PREFIX = 'courseLibrary:'
const VIDEO_MODES = ['all', '360', 'flat']

export function defaultFilters() {
  return {
    mine: { query: '', videoMode: 'all', status: 'all' },
    'taken-over': { query: '', videoMode: 'all', owner: null },
    discover: { query: '', videoMode: 'all', owner: null, sort: DEFAULT_SORT },
  }
}

/** Removes what the course library remembered, for every organisation (on logout). */
export function clearCourseLibraryMemory() {
  try {
    for (const key of Object.keys(sessionStorage)) if (key.startsWith(PREFIX)) sessionStorage.removeItem(key)
  } catch {
    // No sessionStorage (private mode): nothing was kept.
  }
}

const isText = (value) => typeof value === 'string'
const isOwner = (value) => value === null || (value && Number.isInteger(value.id) && isText(value.name))

/** Only known values survive; anything else falls back to the default (data-model.md § Regels). */
function sanitise(saved) {
  const filters = defaultFilters()
  const tabs = saved?.tabs ?? {}
  for (const tab of TABS) {
    const from = tabs[tab] ?? {}
    const to = filters[tab]
    if (isText(from.query)) to.query = from.query
    if (VIDEO_MODES.includes(from.videoMode)) to.videoMode = from.videoMode
    if ('status' in to && STATUS_OPTIONS.some((o) => o.key === from.status)) to.status = from.status
    if ('owner' in to && from.owner !== undefined && isOwner(from.owner)) to.owner = from.owner ? { id: from.owner.id, name: from.owner.name } : null
    if ('sort' in to && SORT_OPTIONS.some((o) => o.key === from.sort)) to.sort = from.sort
  }
  return { lastTab: TABS.includes(saved?.lastTab) ? saved.lastTab : null, filters }
}

export const useCourseLibraryView = defineStore('courseLibraryView', () => {
  const organisationId = ref(null)
  const lastTab = ref(null)
  const filters = ref(defaultFilters())

  const key = () => `${PREFIX}${organisationId.value}`

  /** Reads what was kept for this organisation in this browser tab. */
  function load(id) {
    organisationId.value = id ?? null
    let saved = null
    try {
      const raw = sessionStorage.getItem(key())
      saved = raw ? JSON.parse(raw) : null
    } catch {
      saved = null
    }
    const clean = sanitise(saved)
    lastTab.value = clean.lastTab
    filters.value = clean.filters
  }

  function save() {
    if (organisationId.value === null) return
    try {
      sessionStorage.setItem(key(), JSON.stringify({ lastTab: lastTab.value, tabs: filters.value }))
    } catch {
      // Full or blocked storage: the choice is simply not kept.
    }
  }

  function setTab(tab) {
    if (!TABS.includes(tab)) return
    lastTab.value = tab
    save()
  }

  function setFilters(tab, value) {
    if (!TABS.includes(tab)) return
    filters.value = { ...filters.value, [tab]: { ...filters.value[tab], ...value } }
    save()
  }

  function reset() {
    clearCourseLibraryMemory()
    lastTab.value = null
    filters.value = defaultFilters()
  }

  return { organisationId, lastTab, filters, load, setTab, setFilters, reset }
})
