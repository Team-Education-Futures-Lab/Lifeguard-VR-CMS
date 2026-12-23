import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import QuickTooltip from '../src/components/QuickTooltip.vue'

// The quick explanation at a button (specs/027 US5, research R6): 100 ms after pointing, at once with
// the keyboard or a click. A title attribute cannot do that.

const wrappers = []
beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  while (wrappers.length) wrappers.pop().unmount()
  document.body.innerHTML = ''
  vi.useRealTimers()
})

function mountAt(text = 'Daarom.', id = 'tip') {
  const Host = defineComponent({
    setup() {
      const button = ref(null)
      return () => [h('button', { ref: button, 'aria-describedby': id }, 'Knop'), h(QuickTooltip, { target: button.value, id, text })]
    },
  })
  const wrapper = mount(Host, { attachTo: document.body })
  wrappers.push(wrapper)
  return { wrapper, button: wrapper.get('button'), tip: () => document.getElementById(id) }
}
const shown = (tip) => tip().style.display !== 'none'
async function wait(ms) {
  vi.advanceTimersByTime(ms)
  await nextTick()
}
const escape = (el = document.body) => {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
  el.dispatchEvent(event)
  return event
}

describe('QuickTooltip', () => {
  it('is always in the page for a screen reader, at the end of the body, but not visible', async () => {
    const { button, tip } = mountAt()
    await nextTick()
    expect(tip().parentElement).toBe(document.body)
    expect(tip().getAttribute('role')).toBe('tooltip')
    expect(tip().textContent).toBe('Daarom.')
    expect(button.attributes('aria-describedby')).toBe(tip().id)
    expect(shown(tip)).toBe(false)
  })

  it('shows 100 ms after pointing at the button, and not when the mouse only passes', async () => {
    const { button, tip } = mountAt()
    await nextTick()
    await button.trigger('mouseenter')
    await wait(99)
    expect(shown(tip)).toBe(false)
    await wait(1)
    expect(shown(tip)).toBe(true)
    await button.trigger('mouseleave')
    await wait(100)
    expect(shown(tip)).toBe(false)

    await button.trigger('mouseenter')
    await wait(50)
    await button.trigger('mouseleave')
    await wait(500)
    expect(shown(tip)).toBe(false)
  })

  it('stays while the mouse is on the explanation', async () => {
    const { button, tip } = mountAt()
    await nextTick()
    await button.trigger('mouseenter')
    await wait(100)
    await button.trigger('mouseleave')
    await wait(50)
    tip().dispatchEvent(new MouseEvent('mouseenter'))
    await wait(500)
    expect(shown(tip)).toBe(true)
    tip().dispatchEvent(new MouseEvent('mouseleave'))
    await wait(100)
    expect(shown(tip)).toBe(false)
  })

  it('shows at once with the focus, stays as long as the button has it, and goes with it', async () => {
    const { button, tip } = mountAt()
    await nextTick()
    button.element.focus()
    await nextTick()
    expect(shown(tip)).toBe(true)
    await button.trigger('mouseenter')
    await button.trigger('mouseleave')
    await wait(500)
    expect(shown(tip)).toBe(true)
    button.element.blur()
    await nextTick()
    expect(shown(tip)).toBe(false)
  })

  it('shows at once on a click or tap, and goes with one next to it', async () => {
    const { button, tip } = mountAt()
    await nextTick()
    await button.trigger('click')
    expect(shown(tip)).toBe(true)
    await button.trigger('click')
    expect(shown(tip)).toBe(true)
    tip().dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    await nextTick()
    expect(shown(tip)).toBe(true)
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    await nextTick()
    expect(shown(tip)).toBe(false)
  })

  it('Escape closes only the explanation, wherever the focus is; the next Escape goes on', async () => {
    const { button, tip } = mountAt()
    const around = vi.fn()
    window.addEventListener('keydown', around)
    await nextTick()
    await button.trigger('mouseenter')
    await wait(100)
    expect(escape().defaultPrevented).toBe(true)
    await nextTick()
    expect(shown(tip)).toBe(false)
    expect(around).not.toHaveBeenCalled()
    escape()
    expect(around).toHaveBeenCalledOnce()
    window.removeEventListener('keydown', around)
  })

  it('shows one at a time', async () => {
    const one = mountAt('Een.', 'one')
    const two = mountAt('Twee.', 'two')
    await nextTick()
    await one.button.trigger('click')
    await two.button.trigger('click')
    expect(shown(one.tip)).toBe(false)
    expect(shown(two.tip)).toBe(true)
  })

  it('stays inside the window, and goes above the button without room below it', async () => {
    const { button, tip } = mountAt()
    await nextTick()
    const place = async (rect) => {
      button.element.getBoundingClientRect = () => ({ width: 80, height: 30, ...rect, right: rect.left + 80, bottom: rect.top + 30 })
      window.dispatchEvent(new Event('scroll'))
      await nextTick()
      return [parseFloat(tip().style.left), parseFloat(tip().style.top)]
    }
    Object.defineProperty(tip(), 'offsetWidth', { value: 260 })
    Object.defineProperty(tip(), 'offsetHeight', { value: 50 })
    await button.trigger('click')
    expect(await place({ left: 100, top: 200 })).toEqual([100, 236])
    expect(await place({ left: window.innerWidth - 90, top: 200 })).toEqual([window.innerWidth - 268, 236])
    expect(await place({ left: 2, top: 200 })).toEqual([8, 236])
    expect(await place({ left: 100, top: window.innerHeight - 40 })).toEqual([100, window.innerHeight - 96])
  })

  it('leaves nothing behind when the button goes', async () => {
    const { wrapper, button, tip } = mountAt()
    await nextTick()
    await button.trigger('mouseenter')
    wrapper.unmount()
    wrappers.pop()
    await wait(500)
    expect(tip()).toBe(null)
    expect(escape().defaultPrevented).toBe(false)
  })
})
