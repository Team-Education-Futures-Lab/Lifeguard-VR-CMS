import { config } from '../config/env.js'
import { notFound } from './errors.js'
import { getInternalUrl, getPath } from './videoStorage.js'

/**
 * Headers of a video file for the player in the CMS (specs/019 research R1): the browser may keep a
 * piece, but asks the API again on every request, and a shared cache never gets it.
 */
export const VIDEO_FILE = { contentType: 'video/mp4', cacheControl: 'private, max-age=0, must-revalidate' }

/**
 * Delivers a stored file after the caller has checked access (specs/002 research R8). In
 * production the API only sets X-Accel-Redirect and nginx sends the bytes (constitution III).
 * Without nginx (development and tests) the API sends the file itself; that branch is the
 * exception recorded in specs/002 plan.md (Complexity Tracking). A file that is no longer on disk
 * gives the same 404 as nginx does in production (specs/019 research R1).
 */
export function sendStoredFile(res, key, { contentType, cacheControl, useAccelRedirect = config.NODE_ENV === 'production' }) {
  res.set('Content-Type', contentType)
  res.set('Cache-Control', cacheControl)
  if (useAccelRedirect) {
    res.set('X-Accel-Redirect', getInternalUrl(key))
    res.status(200).end()
    return
  }
  return new Promise((resolve, reject) => {
    res.sendFile(getPath(key), (err) => {
      if (!err) return resolve()
      if (err.code !== 'ENOENT' || res.headersSent) return reject(err)
      // The error handler answers with JSON: drop the headers that were meant for the file.
      res.removeHeader('Content-Type')
      res.removeHeader('Cache-Control')
      reject(notFound())
    })
  })
}
