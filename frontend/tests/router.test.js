import { describe, expect, it } from 'vitest'
import { safeRedirect } from '../src/lib/redirect'
import { jsonResponse, mockSession, routerAt } from './helpers'

describe('route guards (contracts/ui.md)', () => {
  it.each(['/admin', '/admin/organisations/new'])('sends an organisation from %s to /admin/login', async (path) => {
    mockSession('organisation')
    const router = await routerAt(path)
    expect(router.currentRoute.value.path).toBe('/admin/login')
  })

  it.each([
    // '/' has no page of its own and goes to the course library first (specs/016 FR-004).
    ['/', '/course-library'],
    ['/videos', '/videos'],
  ])('sends a visitor without a session from %s to /login', async (path, redirect) => {
    mockSession('none')
    const router = await routerAt(path)
    expect(router.currentRoute.value.path).toBe('/login')
    expect(router.currentRoute.value.query.redirect).toBe(redirect)
  })

  it('sends a logged-in administrator from /admin/login to /admin', async () => {
    mockSession('admin')
    const router = await routerAt('/admin/login')
    expect(router.currentRoute.value.path).toBe('/admin')
  })

  it('sends a logged-in organisation from /login to /course-library', async () => {
    mockSession('organisation')
    const router = await routerAt('/login')
    expect(router.currentRoute.value.path).toBe('/course-library')
  })

  // specs/017: the classroom pages are behind the organisation login.
  it('opens /classroom and /classroom/:sessionId for an organisation only', async () => {
    mockSession('organisation', () => jsonResponse(200, { classSessions: [] }))
    expect((await routerAt('/classroom')).currentRoute.value.path).toBe('/classroom')
    const screen = await routerAt('/classroom/q1Zk8sV0bTn3pXy2aLm9Qw')
    expect(screen.currentRoute.value.params.sessionId).toBe('q1Zk8sV0bTn3pXy2aLm9Qw')
    mockSession('none')
    expect((await routerAt('/classroom')).currentRoute.value.path).toBe('/login')
  })

  // specs/016 FR-010, SC-004: old links to the page "Cursussen" keep working; the editor keeps its link.
  it('sends /courses to the tab "Mijn cursussen" and keeps /courses/:id for the editor', async () => {
    mockSession('organisation')
    const router = await routerAt('/courses')
    expect(router.currentRoute.value.fullPath).toBe('/course-library?tab=mine')
    const editor = await routerAt('/courses/5')
    expect(editor.currentRoute.value.path).toBe('/courses/5')
  })

  // specs/016 US2 scenario 2: a link to a tab survives logging in.
  it('keeps the tab of a link through the login page', async () => {
    mockSession('none')
    const router = await routerAt('/course-library?tab=taken-over')
    expect(router.currentRoute.value.path).toBe('/login')
    expect(router.currentRoute.value.query.redirect).toBe('/course-library?tab=taken-over')
  })

  it('sends an administrator from organisation screens to /login', async () => {
    mockSession('admin')
    const router = await routerAt('/settings/style')
    expect(router.currentRoute.value.path).toBe('/login')
  })

  it('shows the expired message when the session expired before navigating (FR-019a)', async () => {
    mockSession('organisation')
    const router = await routerAt('/')
    globalThis.fetch.mockImplementation(async () =>
      jsonResponse(401, { error: { code: 'session_expired', message: 'Je sessie is verlopen. Log opnieuw in.' } }),
    )
    await router.push('/settings/style')
    expect(router.currentRoute.value.path).toBe('/login')
    expect(router.currentRoute.value.query).toEqual({ redirect: '/settings/style', reason: 'expired' })
  })

  it('checks the session on every protected navigation', async () => {
    mockSession('organisation')
    const router = await routerAt('/')
    await router.push('/videos')
    await router.push('/settings/style')
    const meCalls = globalThis.fetch.mock.calls.filter(([url]) => url === '/api/auth/me')
    expect(meCalls).toHaveLength(3)
  })

  it('redirects the old /organisation route to /settings/style', async () => {
    mockSession('organisation')
    const router = await routerAt('/organisation')
    expect(router.currentRoute.value.path).toBe('/settings/style')
  })
})

describe('safeRedirect', () => {
  it('only allows paths inside the environment that was logged in to', () => {
    expect(safeRedirect('/videos', { admin: false })).toBe('/videos')
    expect(safeRedirect('/admin/log', { admin: true })).toBe('/admin/log')
    expect(safeRedirect('/admin', { admin: false })).toBeNull()
    expect(safeRedirect('/videos', { admin: true })).toBeNull()
    expect(safeRedirect('//evil.example', { admin: false })).toBeNull()
    expect(safeRedirect('https://evil.example', { admin: false })).toBeNull()
  })
})
