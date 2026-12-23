// The publication status of a course as text (specs/006 FR-018, FR-019, contracts/ui.md § Status).
// The status comes from the API: draft, published or published_changed.

/** "23 november 2026 om 14:05", in the time zone of the browser (research R13). */
export function formatPublishedAt(iso, { timeZone } = {}) {
  return new Intl.DateTimeFormat('nl-NL', { dateStyle: 'long', timeStyle: 'short', timeZone }).format(new Date(iso))
}

const STATUS_LABELS = {
  published: { title: 'Gepubliceerd', dot: 'live' },
  published_changed: { title: 'Gepubliceerd · wijzigingen nog niet gepubliceerd', dot: 'changed' },
}

/**
 * The title of a status and the CSS class of its dot (styles.css: grey for a draft, green for live).
 * Also after unpublishing: just "Concept" (verbeterronde V6). No version or date (specs/024 FR-018).
 */
export const statusLabel = (status) => STATUS_LABELS[status] ?? { title: 'Concept', dot: '' }

/**
 * The states of the publish button in the editor: the small text, the action and the colours in one
 * place (specs/021 data-model.md). White on the dark ones, #241800 on the yellow one: at least 7:1.
 */
export const PUBLISH_STATES = {
  off: { status: 'Niet gepubliceerd', action: 'Publiceren', background: '#18191c', color: '#fff' },
  outdated: { status: 'Niet bijgewerkt', action: 'Bijwerken', background: '#f2a81d', color: '#241800' },
  current: { status: 'Alles bijgewerkt', action: 'Gepubliceerd', background: '#135a63', color: '#fff' },
}

/** The state for this status of the server, with or without unsaved changes of the content in the editor. */
export function publishState({ status, dirty }) {
  let state = 'off'
  if (status === 'published_changed') state = 'outdated'
  else if (status === 'published') state = dirty ? 'outdated' : 'current'
  return { state, ...PUBLISH_STATES[state] }
}
