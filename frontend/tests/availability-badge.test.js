import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import AvailabilityBadge from '../src/components/AvailabilityBadge.vue'
import { AVAILABILITY_STATUS } from '../src/lib/availability'

// The name, colour and icon of an availability in one place (specs/020 FR-014, FR-020, FR-030).

describe('AVAILABILITY_STATUS', () => {
  it('has the name and colour of every status, each with its own icon', () => {
    expect(AVAILABILITY_STATUS.private).toMatchObject({ label: 'Privé', color: '#3f434a' })
    expect(AVAILABILITY_STATUS.selective).toMatchObject({ label: 'Selectief', color: '#1e4570' })
    expect(AVAILABILITY_STATUS.public).toMatchObject({ label: 'Publiek', color: '#24533a' })
    const icons = Object.values(AVAILABILITY_STATUS).map((status) => status.icon)
    expect(icons.every(Boolean)).toBe(true)
    expect(new Set(icons).size).toBe(3)
  })
})

describe('AvailabilityBadge', () => {
  it('shows the icon and the name', () => {
    const wrapper = mount(AvailabilityBadge, { props: { visibility: 'selective' } })
    expect(wrapper.text()).toBe('Selectief')
    expect(wrapper.get('.availability-icon').attributes('aria-hidden')).toBe('true')
    expect(wrapper.attributes('role')).toBeUndefined()
  })

  it('with iconOnly has the name as tooltip and accessible name', () => {
    const wrapper = mount(AvailabilityBadge, { props: { visibility: 'public', iconOnly: true } })
    expect(wrapper.text()).toBe('')
    expect(wrapper.find('.availability-icon').exists()).toBe(true)
    expect(wrapper.attributes()).toMatchObject({ role: 'img', title: 'Publiek', 'aria-label': 'Publiek' })
  })

  it('with decorative has no name of its own: the control around it says it (specs/021 R6)', () => {
    const wrapper = mount(AvailabilityBadge, { props: { visibility: 'public', iconOnly: true, decorative: true } })
    expect(wrapper.attributes('aria-hidden')).toBe('true')
    for (const name of ['role', 'title', 'aria-label']) expect(wrapper.attributes(name)).toBeUndefined()
  })
})
