import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import AvailabilityMenu from '../src/components/AvailabilityMenu.vue'
import { AVAILABILITY_STATUS } from '../src/lib/availability'

// The shared availability button with its menu (specs/023 contracts/ui.md § 5).

let wrapper
afterEach(() => wrapper?.unmount())
const mountMenu = (props = {}) => (wrapper = mount(AvailabilityMenu, { props: { visibility: 'private', ...props }, attachTo: document.body }))
const button = () => wrapper.get('[data-test="availability-button"]')
const menu = () => wrapper.find('[data-test="availability-menu"]')
const item = (value) => wrapper.get(`[data-test="pick-${value}"]`)
async function open() {
  await button().trigger('click')
  await nextTick()
}

describe('AvailabilityMenu', () => {
  it('lists Privé, Selectief and Publiek with their icon and colour, and says what was picked', async () => {
    mountMenu()
    await open()
    const items = menu().findAll('[role="menuitemradio"]')
    expect(items.map((i) => i.text())).toEqual(['Privé', 'Selectief', 'Publiek'])
    for (const [value, { color, icon }] of Object.entries(AVAILABILITY_STATUS)) {
      expect(item(value).element.style.backgroundColor).toBe(Object.assign(document.createElement('i').style, { color }).color)
      expect(item(value).get('.availability-icon').attributes('style')).toContain(icon.slice(0, 40))
    }
    await item('public').trigger('click')
    expect(wrapper.emitted('pick')).toEqual([['public']])
    expect(menu().exists()).toBe(false)
  })

  it('has a tooltip and an accessible name when only the icon is shown', () => {
    mountMenu({ iconOnly: true, visibility: 'selective', label: 'Beschikbaarheid van Bad: Selectief, wijzigen' })
    expect(button().text()).toBe('')
    expect(button().attributes()).toMatchObject({ title: 'Beschikbaarheid: Selectief', 'aria-label': 'Beschikbaarheid van Bad: Selectief, wijzigen' })
  })

  it('has the quick tooltip only when it cannot be changed', () => {
    mountMenu()
    expect(document.querySelector('[data-test="quick-tooltip"]')).toBe(null)
    expect(button().attributes('aria-describedby')).toBeUndefined()
    wrapper.unmount()
    mountMenu({ lockedReason: 'Daarom.' })
    expect(document.querySelector('[data-test="quick-tooltip"]').textContent.trim()).toBe('Daarom.')
    expect(button().attributes('title')).toBeUndefined()
  })

  it('switches "Selectief" off when there are no other organisations, and says why', async () => {
    mountMenu({ selectiveDisabled: true })
    await open()
    expect(item('selective').attributes('aria-disabled')).toBe('true')
    expect(menu().text()).toContain('Er zijn nog geen andere organisaties.')
    await item('selective').trigger('click')
    expect(wrapper.emitted('pick')).toBeUndefined()
  })

  it('works with the arrows; Escape closes only the menu and gives the focus back', async () => {
    mountMenu()
    const outside = vi.fn()
    window.addEventListener('keydown', outside)
    await open()
    expect(document.activeElement).toBe(item('private').element)
    await menu().trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(item('selective').element)
    outside.mockClear()
    await menu().trigger('keydown', { key: 'Escape' })
    expect(menu().exists()).toBe(false)
    expect(document.activeElement).toBe(button().element)
    expect(outside).not.toHaveBeenCalled()
    window.removeEventListener('keydown', outside)
  })

  it('closes when the focus leaves it', async () => {
    mountMenu()
    const next = document.body.appendChild(document.createElement('button'))
    await open()
    next.focus()
    await nextTick()
    expect(menu().exists()).toBe(false)
    next.remove()
  })
})
