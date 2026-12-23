import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import TakeOverButton from '../src/components/TakeOverButton.vue'

// One button that shows whether taking over is possible, busy or done (specs/024 contracts/ui.md § 2).

let wrapper
afterEach(() => wrapper?.unmount())
const mountButton = (props) => (wrapper = mount(TakeOverButton, { props, attachTo: document.body }))
const button = () => wrapper.get('[data-test="add-course"]')

describe('TakeOverButton', () => {
  it.each([
    ['idle', 'Toevoegen aan mijn organisatie'],
    ['busy', 'Bezig met toevoegen…'],
    ['done', 'Overgenomen'],
  ])('%s: "%s"', (state, text) => {
    mountButton({ state })
    expect(button().text()).toBe(text)
    expect(button().attributes('data-state')).toBe(state)
    expect(button().find('[data-test="take-over-check"]').exists()).toBe(state === 'done')
  })

  it('passes a click on only when idle, and is never really disabled', async () => {
    mountButton({ state: 'idle' })
    await button().trigger('click')
    expect(wrapper.emitted('take-over')).toHaveLength(1)
    expect(button().attributes('aria-disabled')).toBeUndefined()
    for (const state of ['busy', 'done']) {
      await wrapper.setProps({ state })
      await button().trigger('click')
      expect(button().attributes('aria-disabled')).toBe('true')
      expect(button().attributes('disabled')).toBeUndefined()
      expect(button().attributes('aria-busy')).toBe(state === 'busy' ? 'true' : undefined)
    }
    expect(wrapper.emitted('take-over')).toHaveLength(1)
  })

  it('stays the same element and keeps the focus', async () => {
    mountButton({ state: 'idle' })
    const element = button().element
    element.focus()
    await wrapper.setProps({ state: 'busy' })
    await wrapper.setProps({ state: 'done', celebrate: true })
    expect(button().element).toBe(element)
    expect(document.activeElement).toBe(element)
  })

  it('celebrates only when told to', async () => {
    mountButton({ state: 'done' })
    expect(button().classes()).not.toContain('celebrate')
    await wrapper.setProps({ celebrate: true })
    expect(button().classes()).toContain('celebrate')
  })
})
