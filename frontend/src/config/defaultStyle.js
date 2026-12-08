// Default house style (research R9). Keep these values equal to backend/src/config/defaultStyle.js.
export const defaultStyle = Object.freeze({
  primaryColour: '#0E4194',
  secondaryColour: '#009FE3',
  // NRZ house style (specs/015 research R10, R11). The NRZ shield, for small places and as the
  // default logo the API returns. Served from frontend/public/, so the URL has no build hash.
  logoUrl: '/default-logo.png',
  // The full NRZ logo with its text, only on the login pages (specs/015 research R10).
  fullLogoUrl: '/default-logo-full.png',
})
