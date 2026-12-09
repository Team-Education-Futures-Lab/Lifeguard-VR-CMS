import { mount } from '@vue/test-utils'
import qrcode from 'qrcode-generator'
import { describe, expect, it } from 'vitest'
import QrCode from '../src/components/QrCode.vue'

// The general QR code, here with the join link of a classroom lesson (specs/017 FR-020).

const URL = 'https://yonder.lifeguardvr.nl/join/482913'

describe('QrCode', () => {
  it('encodes a URL in byte mode', () => {
    const wrapper = mount(QrCode, { props: { text: URL, label: 'QR-code om mee te doen', modulePx: 8 } })
    const expected = qrcode(0, 'M')
    expected.addData(URL, 'Byte')
    expected.make()
    const size = expected.getModuleCount() + 8
    const svg = wrapper.get('svg')
    expect(svg.attributes('viewBox')).toBe(`0 0 ${size} ${size}`)
    expect(svg.attributes('width')).toBe(String(size * 8))
    expect(svg.attributes('aria-label')).toBe('QR-code om mee te doen')
    let dark = 0
    for (let r = 0; r < expected.getModuleCount(); r++) {
      for (let c = 0; c < expected.getModuleCount(); c++) if (expected.isDark(r, c)) dark += 1
    }
    expect(wrapper.findAll('rect[data-module]')).toHaveLength(dark)
  })

  it('shows the error text when the content does not fit the mode', () => {
    const wrapper = mount(QrCode, { props: { text: 'abc!', mode: 'Alphanumeric', label: 'x', errorText: 'Geen QR-code.' } })
    expect(wrapper.find('svg').exists()).toBe(false)
    expect(wrapper.text()).toBe('Geen QR-code.')
  })
})
