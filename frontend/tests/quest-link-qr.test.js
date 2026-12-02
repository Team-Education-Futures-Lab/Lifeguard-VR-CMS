import { mount } from '@vue/test-utils'
import qrcode from 'qrcode-generator'
import { afterEach, describe, expect, it, vi } from 'vitest'
import QuestLinkQr from '../src/components/QuestLinkQr.vue'

// The QR code of the quest link code (specs/013 FR-002..FR-006, contracts/qr-content.md, contracts/ui.md).

const CODE = 'QZ7K2M9X'

function expectedDarkModules(content) {
  const qr = qrcode(0, 'M')
  qr.addData(content, 'Alphanumeric')
  qr.make()
  const cells = []
  for (let r = 0; r < qr.getModuleCount(); r++) {
    for (let c = 0; c < qr.getModuleCount(); c++) {
      if (qr.isDark(r, c)) cells.push(`${c + 4},${r + 4}`)
    }
  }
  return { count: qr.getModuleCount(), cells: cells.sort() }
}

function drawnDarkModules(wrapper) {
  return wrapper
    .findAll('rect[data-module]')
    .map((r) => `${r.attributes('x')},${r.attributes('y')}`)
    .sort()
}

afterEach(() => vi.restoreAllMocks())

describe('QuestLinkQr', () => {
  it('draws a square, readable svg with an accessible name', () => {
    const svg = mount(QuestLinkQr, { props: { code: CODE } }).get('svg')
    expect(svg.attributes('viewBox')).toBe('0 0 29 29')
    expect(svg.attributes('width')).toBe('348')
    expect(svg.attributes('height')).toBe('348')
    expect(svg.attributes('role')).toBe('img')
    expect(svg.attributes('aria-label')).toBe('QR-code van de koppelcode')
    expect(svg.attributes('shape-rendering')).toBe('crispEdges')
  })

  it('is black on a white background with a quiet zone of four modules', () => {
    const wrapper = mount(QuestLinkQr, { props: { code: CODE } })
    const background = wrapper.get('rect[data-background]')
    expect(background.attributes()).toMatchObject({ x: '0', y: '0', width: '29', height: '29', fill: '#fff' })
    const modules = wrapper.findAll('rect[data-module]')
    expect(modules.length).toBeGreaterThan(0)
    for (const m of modules) {
      expect(m.attributes('fill')).toBe('#000')
      expect(Number(m.attributes('x'))).toBeGreaterThanOrEqual(4)
      expect(Number(m.attributes('x'))).toBeLessThanOrEqual(24)
      expect(Number(m.attributes('y'))).toBeGreaterThanOrEqual(4)
      expect(Number(m.attributes('y'))).toBeLessThanOrEqual(24)
    }
  })

  it('encodes exactly LIFEGUARDVR: + the code as a version 1 code', () => {
    const expected = expectedDarkModules(`LIFEGUARDVR:${CODE}`)
    expect(expected.count).toBe(21)
    expect(drawnDarkModules(mount(QuestLinkQr, { props: { code: CODE } }))).toEqual(expected.cells)
  })

  it('follows a new code', async () => {
    const wrapper = mount(QuestLinkQr, { props: { code: CODE } })
    await wrapper.setProps({ code: 'ABCDEFGH' })
    expect(drawnDarkModules(wrapper)).toEqual(expectedDarkModules('LIFEGUARDVR:ABCDEFGH').cells)
  })

  it('shows a message instead of a QR code when it cannot be made, without logging the code', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(QuestLinkQr, { props: { code: 'abc!' } })
    expect(wrapper.find('svg').exists()).toBe(false)
    expect(wrapper.text()).toBe('De QR-code kan niet getoond worden. Typ de code in op de Quest.')
    const logged = [...error.mock.calls, ...warn.mock.calls].flat().map(String).join(' ')
    expect(logged).not.toContain('abc!')
  })

  it('makes the QR code without the network, an image or a data URL', () => {
    const wrapper = mount(QuestLinkQr, { props: { code: CODE } })
    expect(globalThis.fetch).not.toHaveBeenCalled()
    const html = wrapper.html()
    expect(html).not.toContain('<img')
    expect(html).not.toContain('data:')
    expect(html).not.toMatch(/https?:/)
  })
})
