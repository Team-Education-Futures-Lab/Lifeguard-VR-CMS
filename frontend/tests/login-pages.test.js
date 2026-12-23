import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import AdminLoginView from '../src/views/AdminLoginView.vue'
import LoginView from '../src/views/LoginView.vue'
import { useAuth } from '../src/stores/auth'
import { jsonResponse, mockSession, routerAt } from './helpers'

// The two login pages link to each other, and an organisation starts at its courses (backlog,
// manual test of 2026-11-27: no start page with three buttons anymore).

async function mountAt(component, path) {
  mockSession('none')
  const router = await routerAt(path)
  const wrapper = mount(component, { global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, router }
}

describe('login pages', () => {
  it.each([
    [LoginView, '/login'],
    [AdminLoginView, '/admin/login'],
  ])('shows the full NRZ logo (specs/015 FR-019)', async (component, path) => {
    const { wrapper } = await mountAt(component, path)
    const logo = wrapper.get('[data-test="auth-logo"]')
    expect(logo.attributes('src')).toBe('/default-logo-full.png')
    expect(logo.attributes('alt')).toBe('Nationale Raad Zwemveiligheid')
  })

  it('the organisation login links to the administrator login', async () => {
    const { wrapper, router } = await mountAt(LoginView, '/login')
    const link = wrapper.get('[data-test="admin-login-link"]')
    expect(link.text()).toBe('Beheerder? Log hier in')
    expect(link.findComponent({ name: 'Icon' }).props('name')).toBe('admin')
    // A clear button, but quieter than "Inloggen" (specs/025 FR-019).
    expect(link.classes()).toContain('btn')
    expect(wrapper.findAll('.btn-primary').map((b) => b.text())).toEqual(['Inloggen'])
    await link.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/admin/login')
  })

  it('the administrator login has the same button back (specs/025 FR-018)', async () => {
    const { wrapper, router } = await mountAt(AdminLoginView, '/admin/login')
    const link = wrapper.get('[data-test="organisation-login-link"]')
    expect(link.text()).toBe('Organisatie? Log hier in')
    expect(link.findComponent({ name: 'Icon' }).props('name')).toBe('building')
    expect(link.classes()).toContain('btn')
    expect(wrapper.findAll('.btn-primary').map((b) => b.text())).toEqual(['Inloggen'])
    await link.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/login')
  })

  it('the eye button shows and hides the password', async () => {
    const { wrapper } = await mountAt(LoginView, '/login')
    const input = wrapper.get('#login-password')
    const toggle = wrapper.get('[data-test="password-toggle"]')
    expect(input.attributes('type')).toBe('password')
    expect(toggle.attributes('aria-label')).toBe('Wachtwoord tonen')
    await toggle.trigger('click')
    expect(input.attributes('type')).toBe('text')
    expect(toggle.attributes('aria-label')).toBe('Wachtwoord verbergen')
    await toggle.trigger('click')
    expect(input.attributes('type')).toBe('password')
  })

  it('an organisation goes to the course library after logging in', async () => {
    const { wrapper, router } = await mountAt(LoginView, '/login')
    globalThis.fetch.mockImplementation(async (url) =>
      url === '/api/auth/organisation/login'
        ? new Response(null, { status: 204 })
        : url === '/api/auth/me'
          ? jsonResponse(200, { role: 'organisation', organisation: { id: 1, name: 'Zwembad A' } })
          : jsonResponse(200, {}),
    )
    await wrapper.get('#login-code').setValue('ZWEMBAD-A')
    await wrapper.get('#login-password').setValue('wachtwoord-123')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/course-library')
  })
})

// Both blocks have the same parts; the hint and the message are below them, so nothing moves (specs/026 contracts/ui.md § 5).
describe.each([
  ['the organisation login', LoginView, '/login', 'Wachtwoord vergeten? Neem contact op met de beheerder.'],
  ['the administrator login', AdminLoginView, '/admin/login', ''],
])('%s stands still', (_name, component, path, hint) => {
  const message = (wrapper) => wrapper.get('[data-test="auth-message"]')
  const refuse = () =>
    globalThis.fetch.mockImplementation(async () => jsonResponse(401, { error: { code: 'invalid_credentials', message: 'Onjuist.' } }))

  it('has the parts in the same order', async () => {
    const { wrapper } = await mountAt(component, path)
    const parts = [...wrapper.get('form').element.children].map((el) => el.dataset.test ?? el.className ?? el.tagName)
    expect(parts).toEqual(['auth-logo', '', 'field', 'field', 'btn btn-primary', path === '/login' ? 'admin-login-link' : 'organisation-login-link'])
    expect(message(wrapper).text()).toBe('')
    expect(message(wrapper).find('p').exists()).toBe(false)
    const below = [...wrapper.get('.auth-below').element.children].map((el) => el.dataset.test)
    expect(below).toEqual(hint ? ['auth-hint', 'auth-message'] : ['auth-message'])
    if (hint) expect(wrapper.get('[data-test="auth-hint"]').text()).toBe(hint)
  })

  it('says only that the session expired, nothing after logging out', async () => {
    const expired = await mountAt(component, `${path}?reason=expired`)
    expect(message(expired.wrapper).get('[role="status"]').text()).toBe('Je sessie is verlopen. Log opnieuw in.')
    const loggedOut = await mountAt(component, `${path}?reason=logout`)
    expect(message(loggedOut.wrapper).text()).toBe('')
  })

  it('shows an error in the place of that message', async () => {
    const { wrapper } = await mountAt(component, `${path}?reason=expired`)
    refuse()
    for (const input of wrapper.findAll('input')) await input.setValue('x')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(message(wrapper).get('[role="alert"]').text()).toBe('Onjuist.')
    expect(message(wrapper).find('[role="status"]').exists()).toBe(false)
    expect(wrapper.get('.btn-primary').attributes('disabled')).toBeUndefined()
  })
})

describe('logging out', () => {
  it.each([['admin', '/admin/login'], ['organisation', '/login']])('of %s goes to the login page without a reason', async (role, path) => {
    mockSession('none')
    const auth = useAuth()
    auth.role = role
    expect(await auth.logout()).toEqual({ path })
  })
})

describe('the start route', () => {
  it('sends a logged-in organisation from / to /course-library', async () => {
    mockSession('organisation')
    const router = await routerAt('/')
    expect(router.currentRoute.value.path).toBe('/course-library')
  })
})
