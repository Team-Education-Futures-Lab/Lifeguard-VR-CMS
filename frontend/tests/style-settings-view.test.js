import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { ui } from '../src/lib/ui'
import { useStyle } from '../src/stores/style'
import StyleSettingsView from '../src/views/StyleSettingsView.vue'
import { jsonResponse } from './helpers'

// "Huisstijl": two fixed buttons to restore, and nothing that moves (specs/026 US6, contracts/ui.md § 6).

const colour = (value, isDefault) => ({ value, isDefault })
const OWN = {
  primaryColour: colour('#112233', false),
  secondaryColour: colour('#445566', false),
  logo: { url: '/api/organisation/style/logo?v=1', isDefault: false },
}
const DEFAULT = {
  primaryColour: colour('#0E4194', true),
  secondaryColour: colour('#009FE3', true),
  logo: { url: '/default-logo.png', isDefault: true },
}

let requests
let answer
beforeEach(() => {
  requests = []
  ui.toasts.splice(0)
  ui.confirm = null
  // Answers like the server: a colour that is null becomes the default.
  answer = (method, url, body) => {
    const style = useStyle().style
    if (url.endsWith('/logo')) return jsonResponse(200, { ...style, logo: method === 'DELETE' ? DEFAULT.logo : OWN.logo })
    const saved = Object.fromEntries(Object.entries(body).map(([key, value]) => [key, value === null ? DEFAULT[key] : colour(value.toUpperCase(), false)]))
    return jsonResponse(200, { ...style, ...saved })
  }
  globalThis.fetch.mockImplementation(async (url, { method = 'GET', body } = {}) => {
    const data = typeof body === 'string' ? JSON.parse(body) : body
    requests.push([method, url, data])
    return answer(method, url, data)
  })
})

function mountView(style = OWN) {
  useStyle().style = style
  return mount(StyleSettingsView)
}
const get = (wrapper, name) => wrapper.get(`[data-test="${name}"]`)
const colours = (wrapper) => ['#c-primary-hex', '#c-secondary-hex'].map((id) => wrapper.get(id).element.value)
const enabled = (wrapper, name) => get(wrapper, name).attributes('disabled') === undefined
async function click(wrapper, name) {
  await get(wrapper, name).trigger('click')
  await flushPromises()
}
const toasts = () => ui.toasts.map((t) => t.message)
const refuse = (message, fields = {}) => {
  answer = () => jsonResponse(400, { error: { code: 'validation_failed', message, fields } })
}

describe('the buttons to restore', () => {
  it('are always there, and the old ones are gone', () => {
    for (const style of [OWN, DEFAULT]) {
      const wrapper = mountView(style)
      expect(get(wrapper, 'reset-colours').text()).toBe('Standaardkleuren gebruiken')
      expect(get(wrapper, 'reset-logo').text()).toBe('Terug naar NRZ-logo')
      for (const old of ['Standaardkleur gebruiken', 'Logo verwijderen', 'Terug naar standaard']) {
        expect(wrapper.findAll('button').map((b) => b.text())).not.toContain(old)
      }
    }
  })

  it('are off when there is nothing to restore', () => {
    const own = mountView(OWN)
    expect([enabled(own, 'reset-colours'), enabled(own, 'reset-logo')]).toEqual([true, true])
    const standard = mountView(DEFAULT)
    expect([enabled(standard, 'reset-colours'), enabled(standard, 'reset-logo')]).toEqual([false, false])
    const one = mountView({ ...DEFAULT, secondaryColour: OWN.secondaryColour })
    expect(enabled(one, 'reset-colours')).toBe(true)
  })

  it.each(['#ABCDEF', '#12'])('restores a colour that was only typed: %s', async (typed) => {
    const wrapper = mountView(DEFAULT)
    await wrapper.get('#c-primary-hex').setValue(typed)
    expect(enabled(wrapper, 'reset-colours')).toBe(true)
    await click(wrapper, 'reset-colours')
    expect(colours(wrapper)).toEqual(['#0E4194', '#009FE3'])
    expect(enabled(wrapper, 'reset-colours')).toBe(false)
  })
})

describe('"Standaardkleuren gebruiken"', () => {
  it('restores both colours in one request, without a question, and keeps the logo', async () => {
    const wrapper = mountView()
    await click(wrapper, 'reset-colours')
    expect(requests).toEqual([['PUT', '/api/organisation/style', { primaryColour: null, secondaryColour: null }]])
    expect(ui.confirm).toBeNull()
    expect(colours(wrapper)).toEqual(['#0E4194', '#009FE3'])
    expect(useStyle().style.logo).toEqual(OWN.logo)
    expect(toasts()).toEqual(['Standaardkleuren hersteld'])
  })
})

describe('the logo', () => {
  it('"Terug naar NRZ-logo" leaves the colours alone, also those not saved yet', async () => {
    const wrapper = mountView()
    await wrapper.get('#c-primary-hex').setValue('#ABCDEF')
    await click(wrapper, 'reset-logo')
    expect(requests).toEqual([['DELETE', '/api/organisation/style/logo', undefined]])
    expect(ui.confirm).toBeNull()
    expect(colours(wrapper)).toEqual(['#ABCDEF', '#445566'])
    expect(useStyle().style.primaryColour).toEqual(OWN.primaryColour)
    expect(enabled(wrapper, 'reset-logo')).toBe(false)
    expect(toasts()).toEqual(['NRZ-logo hersteld'])
  })
})

describe('an error', () => {
  it('is in the place of the explanation of the colours until the next attempt', async () => {
    const wrapper = mountView()
    const EXPLANATION = 'Zonder eigen kleuren gebruikt het CMS de standaardkleuren.'
    expect(get(wrapper, 'colour-text').text()).toBe(EXPLANATION)
    await wrapper.get('#c-primary-hex').setValue('#12')
    await wrapper.findAll('button').find((b) => b.text() === 'Kleuren opslaan').trigger('click')
    expect(get(wrapper, 'colour-text').get('[role="alert"]').text()).toBe('Gebruik een kleur in de vorm #RRGGBB.')
    expect(wrapper.text()).not.toContain(EXPLANATION)
    expect(requests).toEqual([])
    await click(wrapper, 'reset-colours')
    expect(get(wrapper, 'colour-text').text()).toBe(EXPLANATION)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('is in the place of the explanation of the logo', async () => {
    const wrapper = mountView()
    refuse('Er ging iets mis.')
    await click(wrapper, 'reset-logo')
    expect(get(wrapper, 'logo-text').get('[role="alert"]').text()).toBe('Er ging iets mis.')
    expect(toasts()).toEqual([])
    expect(enabled(wrapper, 'reset-logo')).toBe(true)
  })
})
