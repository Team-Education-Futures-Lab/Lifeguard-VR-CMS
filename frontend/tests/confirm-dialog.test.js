import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../src/App.vue'
import Modal from '../src/components/Modal.vue'
import { confirmDialog, ui } from '../src/lib/ui'

// The shared confirmation (specs/021 research R7, contracts/ui.md § 6): an optional third choice,
// Escape, and the focus.

let wrapper
let opener
beforeEach(() => {
  ui.confirm = null
  opener = document.body.appendChild(document.createElement('button'))
  opener.focus()
  wrapper = mount(App, { attachTo: document.body, global: { stubs: { RouterView: true } } })
})
afterEach(() => {
  wrapper.unmount()
  opener.remove()
})

async function ask(options = {}) {
  const answer = confirmDialog({ title: 'Zeker weten?', body: 'Uitleg', confirmLabel: 'Ja', ...options })
  await flushPromises()
  return answer
}
/** Starts the question without waiting for the answer. */
async function open(options) {
  const box = {}
  box.answer = ask(options)
  await flushPromises()
  return box
}
const button = (name) => wrapper.find(`[data-test="confirm-${name}"]`)
const press = (key, init = {}) => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))

describe('the answers', () => {
  it('gives true or false, without a third button', async () => {
    let box = await open()
    expect(button('extra').exists()).toBe(false)
    await button('ok').trigger('click')
    expect(await box.answer).toBe(true)
    box = await open()
    await button('cancel').trigger('click')
    expect(await box.answer).toBe(false)
  })

  it('gives "extra" for the third choice', async () => {
    const box = await open({ extraLabel: 'Niet opslaan' })
    expect(button('extra').text()).toBe('Niet opslaan')
    await button('extra').trigger('click')
    expect(await box.answer).toBe('extra')
  })

  it('Escape and a click next to the window cancel', async () => {
    let box = await open()
    press('Escape')
    expect(await box.answer).toBe(false)
    box = await open()
    await wrapper.get('.confirm-backdrop').trigger('mousedown')
    expect(await box.answer).toBe(false)
  })

  it('Escape leaves a window underneath open', async () => {
    const modal = mount(Modal, { props: { title: 'Eronder' }, attachTo: document.body })
    const box = await open()
    press('Escape')
    expect(await box.answer).toBe(false)
    expect(modal.emitted('close')).toBeUndefined()
    modal.unmount()
  })
})

describe('the keyboard', () => {
  it('starts on "Annuleren" and gives the focus back', async () => {
    const box = await open()
    expect(document.activeElement).toBe(button('cancel').element)
    press('Escape')
    await box.answer
    await flushPromises()
    expect(document.activeElement).toBe(opener)
  })

  it('keeps Tab inside the window', async () => {
    await open({ extraLabel: 'Niet opslaan' })
    press('Tab', { shiftKey: true })
    expect(document.activeElement).toBe(button('ok').element)
    press('Tab')
    expect(document.activeElement).toBe(button('cancel').element)
  })

  it('has an accessible name', async () => {
    await open()
    expect(wrapper.get('[role="alertdialog"]').attributes('aria-label')).toBe('Zeker weten?')
  })
})

