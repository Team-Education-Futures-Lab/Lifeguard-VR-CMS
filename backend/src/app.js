import cookieParser from 'cookie-parser'
import express from 'express'
import { config } from './config/env.js'
import { csrf } from './middleware/csrf.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import { requireAdmin } from './middleware/requireAdmin.js'
import { requireOrganisation } from './middleware/requireOrganisation.js'
import { session } from './middleware/session.js'
import { actionLogRoutes } from './modules/actionLog/actionLogRoutes.js'
import { adminVideoRoutes } from './modules/adminVideos/adminVideoRoutes.js'
import { authRoutes } from './modules/auth/authRoutes.js'
import { courseLibraryRoutes } from './modules/courseLibrary/courseLibraryRoutes.js'
import { courseReferenceRoutes } from './modules/courseReferences/courseReferenceRoutes.js'
import { courseRoutes } from './modules/courses/courseRoutes.js'
import { organisationDirectoryRoutes } from './modules/organisationDirectory/organisationDirectoryRoutes.js'
import { organisationSelfRoutes } from './modules/organisationSelf/organisationSelfRoutes.js'
import { adminOrganisationRoutes } from './modules/organisations/adminOrganisationRoutes.js'
import { questRoutes } from './modules/quest/questRoutes.js'
import { styleRoutes } from './modules/style/styleRoutes.js'
import { videoRoutes } from './modules/videos/videoRoutes.js'
import { videoUploadRoutes } from './modules/videos/videoUploadRoutes.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')

  // Development only: in production nginx serves /media/logos from the logos folder (constitution III).
  if (config.NODE_ENV !== 'production') {
    app.use(
      '/media/logos',
      express.static(config.LOGOS_DIR, {
        setHeaders: (res) => {
          res.set('X-Content-Type-Options', 'nosniff')
          res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox")
        },
      }),
    )
  }

  // Outside the session middleware, so a health check never extends a session.
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))

  // The Quest API (specs/007) comes before cookieParser, csrf and session: it uses no cookies,
  // no session and no CSRF header, only the quest link code as Bearer (research R1, R6).
  app.use('/api/quest/v1', express.json({ limit: '10kb' }), questRoutes)

  // A saved course draft can hold 200 steps with long texts (specs/004 research R8). Parsed here
  // first; the general parser below then skips the already-read body.
  app.use('/api/organisation/courses', express.json({ limit: '1mb' }))
  app.use('/api', express.json({ limit: '100kb' }), cookieParser(), csrf, session)

  app.use('/api/auth', authRoutes)

  app.use('/api/admin', requireAdmin)
  app.use('/api/admin/organisations', adminOrganisationRoutes)
  app.use('/api/admin/action-log', actionLogRoutes)
  app.use('/api/admin/videos', adminVideoRoutes)

  // Every route under /api/organisation MUST take the organisation id from
  // getOrganisationId(req), never from params, query or body (FR-022, research R8).
  // express.json only reads application/json, so tus chunks (application/offset+octet-stream)
  // reach the tus server untouched.
  app.use('/api/organisation', requireOrganisation, organisationSelfRoutes, organisationDirectoryRoutes, styleRoutes, videoRoutes, videoUploadRoutes, courseRoutes, courseLibraryRoutes, courseReferenceRoutes)

  app.use('/api', notFoundHandler)
  app.use(errorHandler)
  return app
}
