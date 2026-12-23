/**
 * Whether a request failed because there is no network (specs/026 research R6). Only when it is sure:
 * the server gave no answer, and the browser itself says it is offline. No answer while online can
 * just as well be the server.
 */
export const isOffline = (error) => error?.status === undefined && navigator.onLine === false
