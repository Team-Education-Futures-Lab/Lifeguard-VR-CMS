export const uid = (prefix = 'id') =>
  `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`

export const clone = (v) => JSON.parse(JSON.stringify(v))

export const LETTERS = ['A', 'B', 'C', 'D']

export function formatDuration(sec = 0) {
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

const rtf = new Intl.RelativeTimeFormat('nl', { numeric: 'auto' })
export function timeAgo(ts) {
  if (!ts) return '—'
  const diff = (ts - Date.now()) / 1000
  const abs = Math.abs(diff)
  if (abs < 45) return 'zojuist'
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour')
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), 'day')
  return new Date(ts).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Relative luminance of a hex colour (WCAG 2). */
function luminance(hex) {
  const h = (hex || '#000').replace('#', '')
  const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const r = parseInt(n.slice(0, 2), 16) / 255
  const g = parseInt(n.slice(2, 4), 16) / 255
  const b = parseInt(n.slice(4, 6), 16) / 255
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

const DARK_INK = '#111418'
const LIGHT_INK = '#ffffff'
const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)

/**
 * Black or white text for a given hex background: whichever has the higher WCAG contrast
 * (specs/015 research R11). NRZ light blue #009FE3 gets dark text (about 6.2:1 instead of 3:1).
 */
export function inkFor(hex) {
  const background = luminance(hex)
  return contrast(background, luminance(DARK_INK)) > contrast(background, luminance(LIGHT_INK)) ? DARK_INK : LIGHT_INK
}

export function mulberry32(a) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
