import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import BlockSelect from '../src/editor/BlockSelect.vue'

// The "Gaat naar" menu (specs/022 US3, contracts/ui.md § 4).

const LONG = 'Verdrinkingsgevaar bij het speeleiland - recreatiebad (kijkrichting links)'
const OPTIONS = [
  { id: 'v1', type: 'video', label: 'Zwembad' },
  { id: 'q1', type: 'question', label: 'Wat doe je?' },
  { id: 'v2', type: 'video', label: LONG },
]

let wrapper
let outside
beforeEach(() => {
  outside = vi.fn()
  window.addEventListener('keydown', outside)
})
afterEach(() => {
  window.removeEventListener('keydown', outside)
  wrapper.unmount()
  vi.useRealTimers()
})

function open(value = null) {
  wrapper = mount(BlockSelect, { attachTo: document.body, props: { value, options: OPTIONS, name: 'Na antwoord A', testId: 'target' } })
  return wrapper
}
const button = () => wrapper.get('[data-test="target"]')
const rows = () => wrapper.findAll('[data-test="block-option"]')
const isOpen = () => wrapper.find('[role="listbox"]').exists()
const focused = () => document.activeElement.dataset.value
async function press(key) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  document.activeElement.dispatchEvent(event)
  await nextTick()
  await nextTick()
  return event
}
async function openWithKey(value) {
  open(value)
  button().element.focus()
  await press('ArrowDown')
}

describe('the button', () => {
  it('says what is chosen, with the type and the full name', async () => {
    open('v2')
    expect(button().attributes()).toMatchObject({ 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-label': `Na antwoord A: Videoblok: ${LONG}`, title: LONG })
    expect(button().find('[data-block-type="video"]').exists()).toBe(true)
    await button().trigger('click')
    expect(button().attributes('aria-expanded')).toBe('true')
  })

  it('says "Geen volgend onderdeel" without a choice', () => {
    open()
    expect(button().text()).toBe('Geen volgend onderdeel')
    expect(button().attributes('aria-label')).toBe('Na antwoord A: Geen volgend onderdeel')
    expect(button().find('[data-block-type]').exists()).toBe(false)
    expect(button().classes()).toContain('unset')
  })
})

describe('the list', () => {
  it('starts with "Geen volgend onderdeel" and shows icon, name and full name per block', async () => {
    open('q1')
    await button().trigger('click')
    expect(rows().map((r) => r.attributes('data-value'))).toEqual(['', 'v1', 'q1', 'v2'])
    expect(rows().map((r) => r.text())).toEqual(['Geen volgend onderdeel', 'Zwembad', 'Wat doe je?', LONG])
    expect(rows().map((r) => r.find('[data-block-type]').exists() && r.get('[data-block-type]').attributes('data-block-type'))).toEqual([false, 'video', 'question', 'video'])
    expect(rows()[3].attributes()).toMatchObject({ role: 'option', title: LONG, 'aria-label': `Videoblok: ${LONG}`, 'aria-selected': 'false' })
    expect(rows()[2].attributes('aria-selected')).toBe('true')
    expect(wrapper.find('input').exists()).toBe(false)
  })

  it('has the hint of an option as its tooltip, and after its name for a screen reader (specs/027 US7)', async () => {
    wrapper = mount(BlockSelect, {
      attachTo: document.body,
      props: { value: 'q1', options: [OPTIONS[0], { ...OPTIONS[1], hint: 'Dit is hetzelfde blok' }], name: 'Na antwoord A', testId: 'target' },
    })
    expect(button().attributes()).toMatchObject({ title: 'Wat doe je?', 'aria-label': 'Na antwoord A: Vraagblok: Wat doe je?' })
    await button().trigger('click')
    expect(rows()[1].attributes().title).toBe('Zwembad')
    expect(rows()[2].text()).toBe('Wat doe je?')
    expect(rows()[2].attributes()).toMatchObject({ title: 'Dit is hetzelfde blok', 'aria-label': 'Vraagblok: Wat doe je?. Dit is hetzelfde blok' })
    await press('Home')
    await press('End')
    expect(focused()).toBe('q1')
    await press('Home')
    await press('w')
    expect(focused()).toBe('q1')
  })

  it('chooses with a click, also "Geen volgend onderdeel"', async () => {
    open('q1')
    await button().trigger('click')
    await rows()[1].trigger('click')
    await button().trigger('click')
    await rows()[0].trigger('click')
    expect(wrapper.emitted('change')).toEqual([['v1'], [null]])
    expect(isOpen()).toBe(false)
  })

  it('closes with a click next to it, without a change', async () => {
    open('q1')
    await button().trigger('click')
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    await nextTick()
    expect(isOpen()).toBe(false)
    expect(wrapper.emitted('change')).toBeUndefined()
  })
})

describe('the keyboard', () => {
  it('opens on the chosen row and moves with arrows, Home and End', async () => {
    await openWithKey('q1')
    expect(focused()).toBe('q1')
    await press('ArrowDown')
    expect(focused()).toBe('v2')
    await press('ArrowDown')
    expect(focused()).toBe('v2')
    await press('Home')
    expect(focused()).toBe('')
    await press('ArrowUp')
    expect(focused()).toBe('')
    await press('End')
    expect(focused()).toBe('v2')
  })

  it.each(['Enter', ' '])('chooses with "%s" and goes back to the button', async (key) => {
    await openWithKey('q1')
    await press('ArrowUp')
    await press(key)
    expect(wrapper.emitted('change')).toEqual([['v1']])
    expect(isOpen()).toBe(false)
    expect(document.activeElement).toBe(button().element)
  })

  it('closes with Escape, which does not reach the canvas', async () => {
    await openWithKey('q1')
    outside.mockClear()
    await press('Escape')
    expect(isOpen()).toBe(false)
    expect(document.activeElement).toBe(button().element)
    expect(outside).not.toHaveBeenCalled()
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('closes with Tab, which then goes on from the button', async () => {
    await openWithKey('q1')
    const event = await press('Tab')
    expect(event.defaultPrevented).toBe(false)
    expect(isOpen()).toBe(false)
    expect(document.activeElement).toBe(button().element)
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('jumps to a name by typing its first letters', async () => {
    vi.useFakeTimers()
    await openWithKey(null)
    await press('w')
    expect(focused()).toBe('q1')
    vi.advanceTimersByTime(1000)
    await press('V')
    await press('e')
    expect(focused()).toBe('v2')
  })
})
