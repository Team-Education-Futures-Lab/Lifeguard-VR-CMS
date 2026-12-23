import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import OrganisationFormView from '../src/views/admin/OrganisationFormView.vue'
import { jsonResponse, routerAt } from './helpers'

// The form for a new and an existing organisation (specs/025 US4, contracts/ui.md § 5).

const WARNING = 'Geef de organisatiecode en het wachtwoord zelf door aan de organisatie.'
const refused = (fields) => jsonResponse(400, { error: { code: 'validation_failed', message: 'Controleer de velden.', fields } })

/** Mounts the form; `answer(url, options)` may answer a request that changes something. */
async function mountForm(id, answer = () => null) {
  globalThis.fetch.mockImplementation(async (url, options = {}) => {
    if (url === '/api/auth/me') return jsonResponse(200, { role: 'admin', username: 'beheer' })
    if (url.includes('code-suggestion')) return jsonResponse(200, { loginCode: 'ZWEMBAD-A' })
    return answer(url, options) ?? jsonResponse(200, { id: 7, name: 'Zwembad A', loginCode: 'ZWEMBAD-A' })
  })
  const router = await routerAt(id ? `/admin/organisations/${id}` : '/admin/organisations/new')
  const wrapper = mount(OrganisationFormView, { props: id ? { id } : {}, global: { plugins: [router] } })
  await flushPromises()
  return wrapper
}
const changes = () => globalThis.fetch.mock.calls.filter(([, o]) => o?.method && o.method !== 'GET').map(([url, o]) => [o.method, url, JSON.parse(o.body)])
/** The text of the button right after each warning. */
const afterWarnings = (wrapper) =>
  wrapper.findAll('[data-test="handover-warning"]').map((w) => {
    const next = w.element.nextElementSibling
    return (next.matches('button') ? next : next.querySelector('button')).textContent.trim()
  })

describe('a new organisation', () => {
  it('has the warning right above "Aanmaken", and says it only there', async () => {
    const wrapper = await mountForm()
    expect(afterWarnings(wrapper)).toEqual(['Aanmaken'])
    const warning = wrapper.get('[data-test="handover-warning"]')
    expect(warning.text()).toBe(WARNING)
    expect(warning.findComponent({ name: 'Icon' }).props('name')).toBe('alert')
    expect(wrapper.text().match(/zelf door/g)).toHaveLength(1)
    expect(wrapper.text()).toContain('Minimaal 10 tekens.')
  })

  it('keeps the password and shows it after a refusal', async () => {
    const wrapper = await mountForm(null, () => refused({ password: 'Het wachtwoord moet minimaal 10 tekens lang zijn.' }))
    await wrapper.get('#org-name').setValue('Zwembad A')
    await wrapper.get('#org-code').setValue('ZWEMBAD-A')
    await wrapper.get('#org-password').setValue('kort')
    await wrapper.get('[data-test="password-toggle"]').trigger('click')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(changes()).toEqual([['POST', '/api/admin/organisations', { name: 'Zwembad A', loginCode: 'ZWEMBAD-A', password: 'kort' }]])
    const input = wrapper.get('#org-password')
    expect(input.element.value).toBe('kort')
    expect(input.attributes('type')).toBe('text')
    expect(input.classes()).toContain('invalid')
    expect(wrapper.text()).toContain('Het wachtwoord moet minimaal 10 tekens lang zijn.')
  })
})

describe('an existing organisation', () => {
  it('has the warning only above "Wachtwoord instellen" (specs/026 FR-041)', async () => {
    expect(afterWarnings(await mountForm('7'))).toEqual(['Wachtwoord instellen'])
  })

  it('never shows the stored password', async () => {
    const wrapper = await mountForm('7')
    await wrapper.get('[data-test="password-toggle"]').trigger('click')
    expect(wrapper.get('#org-new-password').element.value).toBe('')
  })

  it('empties and hides the field after setting a new password', async () => {
    const wrapper = await mountForm('7', (url) => (url.endsWith('/password') ? jsonResponse(204) : null))
    await wrapper.get('#org-new-password').setValue('nieuw-wachtwoord-1')
    await wrapper.get('[data-test="password-toggle"]').trigger('click')
    await wrapper.findAll('form')[1].trigger('submit')
    await flushPromises()
    expect(changes()).toEqual([['PUT', '/api/admin/organisations/7/password', { password: 'nieuw-wachtwoord-1' }]])
    const input = wrapper.get('#org-new-password')
    expect(input.element.value).toBe('')
    expect(input.attributes('type')).toBe('password')
  })
})
