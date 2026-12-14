import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import OriginIcon from '../src/components/OriginIcon.vue'
import Icon from '../src/components/Icon.vue'

// The origin icon (specs/018 contracts/ui.md § 4): the text as tooltip and for screen readers, or
// decorative when the text stands next to it.

const ORIGIN = { icon: 'copy', text: 'Gebaseerd op Redden van Brandweer Noord' }

describe('OriginIcon', () => {
  it('shows the icon with the text as tooltip and accessible name', () => {
    const wrapper = mount(OriginIcon, { props: { origin: ORIGIN, size: 18 } })
    const icon = wrapper.findComponent(Icon)
    expect(icon.props('name')).toBe('copy')
    expect(Number(icon.props('size'))).toBe(18)
    const root = wrapper.get('.origin-icon')
    expect(root.attributes('role')).toBe('img')
    expect(root.attributes('aria-label')).toBe(ORIGIN.text)
    expect(root.attributes('title')).toBe(ORIGIN.text)
    expect(root.attributes('aria-hidden')).toBeUndefined()
  })

  it('is hidden for screen readers when decorative', () => {
    const wrapper = mount(OriginIcon, { props: { origin: ORIGIN, decorative: true } })
    const root = wrapper.get('.origin-icon')
    expect(root.attributes('aria-hidden')).toBe('true')
    expect(root.attributes('role')).toBeUndefined()
    expect(root.attributes('aria-label')).toBeUndefined()
    expect(root.attributes('title')).toBeUndefined()
    expect(Number(wrapper.findComponent(Icon).props('size'))).toBe(16)
  })
})
