import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import Modal from '../src/components/Modal.vue'

// Keyboard use of every window built on Modal.vue, such as the upload window (specs/022 FR-031, R7).

let wrapper
afterEach(() => {
  wrapper?.unmount()
  document.body.innerHTML = ''
})

const Page = {
  components: { Modal },
  data: () => ({ open: false }),
  template: `<div><button id="opener" @click="open = true">Open</button>
    <Modal v-if="open" title="Venster" @close="open = false"><input id="field" /><template #foot><button id="last">OK</button></template></Modal></div>`,
}

const tab = (el, shiftKey = false) => {
  const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true })
  el.dispatchEvent(event)
  return event
}

describe('the focus of a window', () => {
  it('goes in, stays in and comes back', async () => {
    wrapper = mount(Page, { attachTo: document.body })
    const opener = document.getElementById('opener')
    opener.focus()
    opener.click()
    await nextTick()
    const dialog = document.querySelector('[role="dialog"]')
    const close = dialog.querySelector('[aria-label="Sluiten"]')
    expect(dialog.contains(document.activeElement)).toBe(true)

    document.getElementById('last').focus()
    expect(tab(document.activeElement).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(close)
    expect(tab(close, true).defaultPrevented).toBe(true)
    expect(document.activeElement.id).toBe('last')

    close.click()
    await nextTick()
    expect(document.activeElement).toBe(opener)
  })
})
