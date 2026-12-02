import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import QuestLinkQr from '../src/components/QuestLinkQr.vue'
import { confirmDialog } from '../src/lib/ui'
import QuestLinkView from '../src/views/QuestLinkView.vue'
import { jsonResponse } from './helpers'

// "Quest koppelen" with the QR code and the explanation (specs/013, contracts/ui.md).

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
})

describe('the QR code next to the code (US1)', () => {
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
    answer(jsonResponse(200, { questLinkCode: CODE }))
    await flushPromises()
    expect(qr(wrapper).props('code')).toBe(CODE)
  })

  it('shows no QR code when the code cannot be loaded', async () => {
    mockApi({ load: serverError })
    const wrapper = await mountView()
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    expect(qr(wrapper).exists()).toBe(false)
  })

  it('still copies the code', async () => {
    const writeText = vi.fn(async () => {})
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    mockApi()
    const wrapper = await mountView()
    const button = wrapper.findAll('button').find((b) => b.text() === 'Kopiëren')
    await button.trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith(CODE)
    expect(button.text()).toBe('Gekopieerd')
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
    expect(text).toContain('Zet de bril op en open de app LifeGuard VR.')
    expect(text).toContain('Kies QR-code scannen en houd de bril voor dit scherm, tot de QR-code goed in beeld is.')
    expect(text).toContain('Of typ de koppelcode hieronder in op de bril.')
    expect(text).toContain('Scannen kan alleen op een Quest 3 of Quest 3S. De code intypen werkt altijd, ook op een Quest 2.')
  })

  it('marks the button name in bold', async () => {
    mockApi()
    const wrapper = await mountView()
    expect(wrapper.findAll('strong').map((s) => s.text())).toContain('QR-code scannen')
  })

  it('replaces the old sentence on the code card', async () => {
    mockApi()
    const text = (await mountView()).text()
    expect(text).toContain('Dit is niet de code waarmee je inlogt in het CMS.')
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
