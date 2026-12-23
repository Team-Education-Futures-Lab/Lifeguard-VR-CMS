// The publication status of a course as text (specs/006 FR-018, FR-019, contracts/ui.md § Status).
// The status comes from the API: draft, published or published_changed.

/** "23 november 2026 om 14:05", in the time zone of the browser (research R13). */
export function formatPublishedAt(iso, { timeZone } = {}) {
  return new Intl.DateTimeFormat('nl-NL', { dateStyle: 'long', timeStyle: 'short', timeZone }).format(new Date(iso))
}

/**
 * The title and the detail line of a status, with the texts of contracts/ui.md, and the CSS class
 * of the status dot (styles.css: grey for a draft, green for live).
 */
const MODE_TEXT = { 360: '360°', flat: 'Plat' }

/**
 * `videoMode`/`liveVideoMode`: the type of the draft and of the live version (specs/012 FR-012).
 * When they differ, the detail says which type is on the Quests.
 */
export function statusLabel({ status, publication, videoMode = null, liveVideoMode = null }, options = {}) {
  const liveMode = liveVideoMode && videoMode && liveVideoMode !== videoMode ? ` · ${MODE_TEXT[liveVideoMode]}` : ''
  if (status === 'published' && publication) {
    return {
      title: 'Gepubliceerd',
      detail: `Versie ${publication.versionNumber} · ${formatPublishedAt(publication.publishedAt, options)}`,
      dot: 'live',
    }
  }
  if (status === 'published_changed' && publication) {
    return {
      title: 'Gepubliceerd · wijzigingen nog niet gepubliceerd',
      detail: `Op de Quest: versie ${publication.versionNumber} · ${formatPublishedAt(publication.publishedAt, options)}${liveMode}`,
      dot: 'changed',
    }
  }
  // Also after unpublishing: just "Concept" (verbeterronde V6).
  return { title: 'Concept', detail: '', dot: '' }
}

/**
 * The states of the publish button in the editor: the small text, the action and the colours in one
 * place (specs/021 data-model.md). White on the dark ones, #241800 on the yellow one: at least 7:1.
 */
export const PUBLISH_STATES = {
  off: { status: 'Niet gepubliceerd', action: 'Publiceren', background: '#18191c', color: '#fff' },
  outdated: { status: 'Niet bijgewerkt', action: 'Bijwerken', background: '#f2a81d', color: '#241800' },
  current: { status: 'Alles bijgewerkt', action: 'Gepubliceerd', background: '#135a63', color: '#fff' },
}

/** The state for this status of the server, with or without unsaved changes in the editor. */
export function publishState({ status, dirty }) {
  let state = 'off'
  if (status === 'published_changed') state = 'outdated'
  else if (status === 'published') state = dirty ? 'outdated' : 'current'
  return { state, ...PUBLISH_STATES[state] }
}

/** Who sees a course in the course library, as text (specs/009 contracts/ui.md § Status en overzicht). */
export const AVAILABILITY_LABEL = {
  public: 'Algemeen beschikbaar',
  selective: 'Selectief beschikbaar',
  private: 'Alleen eigen organisatie',
}
