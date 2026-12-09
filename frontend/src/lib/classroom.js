// Shared by the school screen and the phone page of a classroom lesson (specs/017 contracts/ui.md).
// No other imports, so the phone page stays light (research R8).

/** Colour, text colour and shape per answer letter: colour is never the only cue. */
export const ANSWER_STYLES = {
  A: { background: '#D62828', color: '#FFFFFF', shape: 'triangle', shapeName: 'driehoek' },
  B: { background: '#1D4ED8', color: '#FFFFFF', shape: 'diamond', shapeName: 'ruit' },
  C: { background: '#E9A800', color: '#1F1F1F', shape: 'circle', shapeName: 'cirkel' },
  D: { background: '#15803D', color: '#FFFFFF', shape: 'square', shapeName: 'vierkant' },
}

/** SVG path of each shape in a 24×24 box. */
export const SHAPE_PATHS = {
  triangle: 'M12 3 L22 21 L2 21 Z',
  diamond: 'M12 2 L22 12 L12 22 L2 12 Z',
  circle: 'M12 2 A10 10 0 1 1 11.99 2 Z',
  square: 'M3 3 H21 V21 H3 Z',
}

/** '482913' → '482 913' */
export function formatCode(code) {
  return typeof code === 'string' && code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : (code ?? '')
}

/**
 * Seconds left until `closesAt`, by the clock of the server (research R14): the difference between
 * the server time of the snapshot and the moment it arrived corrects a wrong clock on the device.
 */
export function remainingSeconds(closesAt, serverTime, receivedAt, now = Date.now()) {
  if (!closesAt || !serverTime) return 0
  const offset = Date.parse(serverTime) - receivedAt
  const ms = Date.parse(closesAt) - (now + offset)
  return Math.max(0, Math.ceil(ms / 1000))
}

/** 24 → '0:24' */
export function formatTimer(seconds) {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
