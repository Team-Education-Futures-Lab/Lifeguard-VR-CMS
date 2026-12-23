import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import QuestLinkQr from '../src/components/QuestLinkQr.vue'
import { confirmDialog, toast } from '../src/lib/ui'
import QuestLinkView from '../src/views/QuestLinkView.vue'
import { jsonResponse } from './helpers'

// "Quest koppelen" with the QR code and the explanation (specs/013, specs/025 contracts/ui.md § 2).

vi.mock('../src/lib/ui', () => ({ confirmDialog: vi.fn(), toast: vi.fn() }))

const CODE = 'QZ7K2M9X'
const LINK_URL = '/api/organisation/quest-link'
const RENEW_URL = '/api/organisation/quest-link/renew'
const serverError = () => jsonResponse(500, { error: { code: 'internal_error', message: 'Er ging iets mis.' } })

function mockApi({ load = () => jsonResponse(200, { questLinkCode: CODE }), renew = () => jsonResponse(200, { questLinkCode: 'NEWC0DE1' }) } = {}) {
  globalThis.fetch.mockImplementation(async (url) => {
    if (url === LINK_URL) return load()
    if (url === RENEW_URL) return renew()
    return jsonResponse(404, { error: { code: 'not_found', message: 'Niet gevonden.' } })
  })
}

async function mountView() {
  const wrapper = mount(QuestLinkView)
  await flushPromises()
  return wrapper
}

const qr = (wrapper) => wrapper.findComponent(QuestLinkQr)
const shownCode = (wrapper) => wrapper.get('[aria-label="Koppelcode"]').text()

beforeEach(() => {
  confirmDialog.mockReset()
  toast.mockReset()
})

describe('the QR code with the code (US1)', () => {
  it('shows the code with a QR code of the same code', async () => {
    mockApi()
    const wrapper = await mountView()
    expect(shownCode(wrapper)).toBe(CODE)
    expect(qr(wrapper).exists()).toBe(true)
    expect(qr(wrapper).props('code')).toBe(CODE)
  })

  it('shows no QR code while the code is loading', async () => {
    let answer
    mockApi({ load: () => new Promise((resolve) => (answer = resolve)) })
    const wrapper = mount(QuestLinkView)
    await flushPromises()
    expect(qr(wrapper).exists()).toBe(false)
    // Its place is kept, so the parts below do not move when the code arrives (specs/025 R3).
    expect(wrapper.find('[data-test="quest-code-loading"]').exists()).toBe(true)
    answer(jsonResponse(200, { questLinkCode: CODE }))
    await flushPromises()
    expect(qr(wrapper).props('code')).toBe(CODE)
    expect(wrapper.find('[data-test="quest-code-loading"]').exists()).toBe(false)
  })

  it('shows no QR code when the code cannot be loaded', async () => {
    mockApi({ load: serverError })
    const wrapper = await mountView()
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    expect(qr(wrapper).exists()).toBe(false)
    expect(wrapper.find('[data-test="quest-code-loading"]').exists()).toBe(false)
  })

  it('has the QR code, the code, the explanation and the casting help in this order (specs/025 FR-001, FR-002)', async () => {
    mockApi()
    const html = (await mountView()).html()
    const places = ['data-test="quest-code"', 'quest-link-qr', 'aria-label="Koppelcode"', 'data-test="quest-explanation"', 'id="casten"'].map((part) => html.indexOf(part))
    expect(places.every((place) => place >= 0)).toBe(true)
    expect(places).toEqual([...places].sort((x, y) => x - y))
  })

  it('has no button to copy the code (specs/025 FR-010)', async () => {
    mockApi()
    const wrapper = await mountView()
    expect(wrapper.findAll('button').map((b) => b.text())).toEqual(['Nieuwe koppelcode maken'])
  })

  it('never says "CMS", also not in errors, the question and the message (specs/025 FR-009)', async () => {
    confirmDialog.mockResolvedValue(true)
    mockApi()
    let wrapper = await mountView()
    const texts = [wrapper.text()]
    await wrapper.get('[data-test="quest-code"] button').trigger('click')
    await flushPromises()
    texts.push(JSON.stringify(confirmDialog.mock.calls), JSON.stringify(toast.mock.calls))
    expect(toast).toHaveBeenCalledOnce()
    mockApi({ renew: serverError })
    await wrapper.get('[data-test="quest-code"] button').trigger('click')
    await flushPromises()
    texts.push(wrapper.text())
    mockApi({ load: serverError })
    wrapper = await mountView()
    texts.push(wrapper.text())
    for (const text of texts) expect(text).not.toContain('CMS')
  })
})

describe('the QR code follows a new code (US2)', () => {
  const renewButton = (wrapper) => wrapper.findAll('button').find((b) => b.text() === 'Nieuwe koppelcode maken')

  it('shows the new code and its QR code right away', async () => {
    confirmDialog.mockResolvedValue(true)
    mockApi()
    const wrapper = await mountView()
    await renewButton(wrapper).trigger('click')
    await flushPromises()
    expect(shownCode(wrapper)).toBe('NEWC0DE1')
    expect(qr(wrapper).props('code')).toBe('NEWC0DE1')
  })

  it('keeps the old QR code while the new code is being made', async () => {
    confirmDialog.mockResolvedValue(true)
    let answer
    mockApi({ renew: () => new Promise((resolve) => (answer = resolve)) })
    const wrapper = await mountView()
    await renewButton(wrapper).trigger('click')
    await flushPromises()
    expect(qr(wrapper).props('code')).toBe(CODE)
    answer(jsonResponse(200, { questLinkCode: 'NEWC0DE1' }))
    await flushPromises()
    expect(qr(wrapper).props('code')).toBe('NEWC0DE1')
  })

  it('keeps the old code and QR code when making a new code fails', async () => {
    confirmDialog.mockResolvedValue(true)
    mockApi({ renew: serverError })
    const wrapper = await mountView()
    await renewButton(wrapper).trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Het maken van een nieuwe code is niet gelukt. Probeer het opnieuw.')
    expect(shownCode(wrapper)).toBe(CODE)
    expect(qr(wrapper).props('code')).toBe(CODE)
  })

  it('changes nothing when the user cancels', async () => {
    confirmDialog.mockResolvedValue(false)
    mockApi()
    const wrapper = await mountView()
    await renewButton(wrapper).trigger('click')
    await flushPromises()
    expect(globalThis.fetch).not.toHaveBeenCalledWith(RENEW_URL, expect.anything())
    expect(qr(wrapper).props('code')).toBe(CODE)
  })
})

describe('the explanation (US3)', () => {
  it('explains what linking is and how it works', async () => {
    mockApi()
    const text = (await mountView()).text()
    expect(text).toContain('Wat is koppelen?')
    expect(text).toContain(
      'Als je een Quest koppelt, hoort de bril daarna bij jullie organisatie. De bril kan dan jullie cursussen downloaden.',
    )
    expect(text).toContain('Zo koppel je een Quest')
    expect(text).toContain('Scannen kan alleen op een Quest 3 of Quest 3S. De code intypen werkt altijd, ook op een Quest 2.')
  })

  it('starts with scanning; typing the code is the alternative (specs/025 FR-005, FR-007)', async () => {
    mockApi()
    const wrapper = await mountView()
    const steps = wrapper.findAll('[data-test="quest-explanation"] ol li').map((li) => li.text().replace(/\s+/g, ' '))
    expect(steps).toEqual([
      'Open op de bril de app LifeGuard VR, kies QR-code scannen en houd de bril voor dit scherm, tot de QR-code goed in beeld is.',
      'Lukt scannen niet? Typ dan de koppelcode in op de bril.',
    ])
    expect(wrapper.text()).not.toContain('hieronder')
  })

  it('marks the button name in bold', async () => {
    mockApi()
    const wrapper = await mountView()
    expect(wrapper.findAll('strong').map((s) => s.text())).toContain('QR-code scannen')
  })

  it('says at the code that it is not for logging in (specs/025 FR-008)', async () => {
    mockApi()
    const text = (await mountView()).get('[data-test="quest-code"]').text()
    expect(text).toContain('Met deze code log je niet in op deze website.')
    expect(text).not.toContain('Vul hem in op de Quest.')
  })

  it('keeps the explanation when the code cannot be loaded', async () => {
    mockApi({ load: serverError })
    expect((await mountView()).text()).toContain('Wat is koppelen?')
  })

  it('says nothing about the camera or permission', async () => {
    mockApi()
    const text = (await mountView()).text().toLowerCase()
    expect(text).not.toContain('camera')
    expect(text).not.toContain('toestemming')
  })
})
