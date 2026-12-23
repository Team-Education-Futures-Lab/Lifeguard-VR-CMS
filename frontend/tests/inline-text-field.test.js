import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import InlineTextField from '../src/components/InlineTextField.vue'
import { ui } from '../src/lib/ui'

// Changing a text on the card (specs/023 data-model.md § Tekst op de card, contracts/ui.md § 6;
// specs/026 contracts/ui.md § 2).

let wrapper
let save
beforeEach(() => {
  save = vi.fn().mockResolvedValue()
  ui.toasts.length = 0
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  wrapper?.unmount()
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' })) // nothing stays unmarked
  document.body.innerHTML = ''
})
function mountField(props = {}) {
  wrapper = mount(InlineTextField, {
    props: { field: 'name', value: 'Bad', max: 255, label: 'Naam van Bad', required: true, save, ...props },
    attachTo: document.body,
  })
}
const description = (props = {}) =>
  mountField({ field: 'description', value: 'Regel 1\nRegel 2', max: 1000, label: 'Beschrijving van Bad', required: false, multiline: true, placeholder: 'Beschrijving toevoegen', ...props })
const find = (name) => wrapper.find(`[data-test="${name}"]`)
const opener = () => wrapper.get('.opener')
const input = () => wrapper.find('textarea')
async function edit(text) {
  await opener().trigger('click')
  await flushPromises()
  if (text !== undefined) await input().setValue(text)
}
async function leave() {
  await input().trigger('focusout')
  await flushPromises()
}
const key = async (name, options = {}) => {
  await input().trigger('keydown', { key: name, ...options })
  await flushPromises()
}

describe('opening', () => {
  it('is a button with a name and no pencil, so click, Enter and space work', async () => {
    mountField()
    expect(opener().element.tagName).toBe('BUTTON')
    expect(opener().attributes()).toMatchObject({ 'aria-label': 'Naam van Bad aanpassen', title: 'Naam van Bad aanpassen', 'data-test': 'edit-name' })
    expect(opener().find('svg').exists()).toBe(false)
    await edit()
    expect(input().element.value).toBe('Bad')
    expect(document.activeElement).toBe(input().element)
    expect(wrapper.emitted('editing')).toEqual([[true]])
  })

  it('invites to add a missing description', () => {
    description({ value: '' })
    expect(find('description').text()).toBe('Beschrijving toevoegen')
    expect(opener().attributes('aria-label')).toBe('Beschrijving van Bad aanpassen')
  })
})

describe('saving', () => {
  it('saves when the field is left, and shows it for 2 seconds', async () => {
    vi.useFakeTimers()
    mountField()
    let done
    save.mockReturnValue(new Promise((resolve) => (done = resolve)))
    await edit('  Diep bad ')
    await leave()
    expect(save).toHaveBeenCalledWith('Diep bad')
    expect(find('name').text()).toBe('Diep bad')
    expect(find('save-state').text()).toBe('Opslaan…')
    await wrapper.setProps({ value: 'Diep bad' })
    done()
    await flushPromises()
    expect(find('save-state').text()).toBe('Opgeslagen')
    expect(find('save-state').attributes('role')).toBe('status')
    vi.advanceTimersByTime(2100)
    await flushPromises()
    expect(find('save-state').text()).toBe('')
  })

  it('saves a name with Enter and gives the focus back; not while composing a character', async () => {
    mountField()
    await edit('Diep bad')
    await key('Enter', { isComposing: true })
    expect(save).not.toHaveBeenCalled()
    await key('Enter')
    expect(save).toHaveBeenCalledOnce()
    expect(document.activeElement).toBe(opener().element)
  })

  it('gives a new line with Enter in a description', async () => {
    description()
    await edit()
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    input().element.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
    expect(input().exists()).toBe(true)
  })

  it('makes one line of a name pasted with line breaks', async () => {
    mountField()
    await edit('Diep\nbad')
    await leave()
    expect(save).toHaveBeenCalledWith('Diep bad')
  })

  it('saves an emptied description', async () => {
    description()
    await edit('  ')
    await leave()
    expect(save).toHaveBeenCalledWith('')
  })

  it('saves nothing without a change, or after Escape', async () => {
    mountField()
    await edit(' Bad ')
    await leave()
    await edit('Iets anders')
    await key('Escape')
    expect(save).not.toHaveBeenCalled()
    expect(find('name').text()).toBe('Bad')
    expect(find('save-state').text()).toBe('')
    expect(document.activeElement).toBe(opener().element)
    expect(wrapper.emitted('editing')).toEqual([[true], [false], [true], [false]])
  })

  it.each(['', '   '])('puts the old name back without a word when it is empty (%j)', async (empty) => {
    mountField()
    await edit(empty)
    await leave()
    await edit(empty)
    await key('Enter')
    expect(save).not.toHaveBeenCalled()
    expect(find('name').text()).toBe('Bad')
    expect(find('text-problem').exists()).toBe(false)
  })

  it('still explains it for a description that is required (a course)', async () => {
    description({ required: true })
    await edit('  ')
    await leave()
    expect(save).not.toHaveBeenCalled()
    expect(find('text-problem').text()).toBe('Vul een beschrijving in. De oude beschrijving is teruggezet.')
    expect(find('text-problem').attributes('role')).toBe('alert')
  })

  it.each([
    ['name', 255, 'De naam mag maximaal 255 tekens lang zijn; de rest is niet overgenomen.'],
    ['description', 1000, 'De beschrijving mag maximaal 1000 tekens lang zijn; de rest is niet overgenomen.'],
  ])('cuts off a %s that is too long, counted like the server', async (field, max, message) => {
    if (field === 'name') mountField()
    else description()
    await edit('😀'.repeat(max))
    expect(find('text-problem').exists()).toBe(false)
    await input().setValue('😀'.repeat(max + 5))
    expect([...input().element.value]).toHaveLength(max)
    expect(find('text-problem').text()).toBe(message)
  })

  it('saves two changes one after the other', async () => {
    mountField()
    const answers = []
    save.mockImplementation(() => new Promise((resolve) => answers.push(resolve)))
    await edit('Een')
    await leave()
    await edit('Twee')
    await leave()
    expect(save.mock.calls).toEqual([['Een']])
    expect(find('name').text()).toBe('Twee')
    answers[0]()
    await flushPromises()
    expect(save.mock.calls).toEqual([['Een'], ['Twee']])
    expect(find('save-state').text()).toBe('Opslaan…')
    answers[1]()
    await flushPromises()
    expect(find('save-state').text()).toBe('Opgeslagen')
  })

  it('keeps what is typed when a new value comes in', async () => {
    mountField()
    await edit('Half get')
    await wrapper.setProps({ value: 'Van een collega' })
    expect(input().element.value).toBe('Half get')
  })
})

// The focus stays on the card for Tab, but nothing on the page looks marked (specs/026 research R4).
describe('after Enter', () => {
  const unmarked = () => document.documentElement.hasAttribute('data-unmarked')
  const move = (clientX, clientY) => window.dispatchEvent(new MouseEvent('pointermove', { clientX, clientY }))
  const press = (name, options) => opener().trigger('keydown', { key: name, ...options })

  it.each([['a change', 'Diep bad'], ['no change', 'Bad'], ['an empty name', '']])('nothing is marked with %s, until a key', async (_what, text) => {
    mountField()
    await edit(text)
    await key('Enter')
    expect(document.activeElement).toBe(opener().element)
    expect(unmarked()).toBe(true)
    await press('Tab')
    expect(unmarked()).toBe(false)
  })

  it('stays so until the mouse really moves', async () => {
    mountField()
    await edit('Diep bad')
    await key('Enter')
    move(10, 10)
    move(10, 10) // the browser itself, after the card moved
    expect(unmarked()).toBe(true)
    move(11, 10)
    expect(unmarked()).toBe(false)
  })

  it('does not open the name again while Enter is held down', async () => {
    mountField()
    await edit('Diep bad')
    await key('Enter')
    const held = new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true })
    opener().element.dispatchEvent(held)
    expect(held.defaultPrevented).toBe(true)
    expect(unmarked()).toBe(true)
    const again = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    opener().element.dispatchEvent(again)
    expect(again.defaultPrevented).toBe(false)
  })

  it('marks as always after Escape or leaving the field', async () => {
    mountField()
    await edit('Diep bad')
    await key('Escape')
    expect(unmarked()).toBe(false)
    await edit('Diep bad')
    await leave()
    expect(unmarked()).toBe(false)
  })
})

describe('without a network (specs/026 research R6)', () => {
  const online = (yes) => vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(yes)
  const noAnswer = () => new TypeError('Failed to fetch')
  const GENERAL = 'Niet opgeslagen. Probeer het opnieuw.'
  const OFFLINE = 'Niet opgeslagen: er is geen internetverbinding. Probeer het opnieuw als je weer verbinding hebt.'

  it.each([
    ['offline and no answer', false, noAnswer(), OFFLINE],
    ['online and no answer', true, noAnswer(), GENERAL],
    ['an answer, whatever the browser says', false, Object.assign(new Error('500'), { status: 500 }), GENERAL],
  ])('%s', async (_what, isOnline, error, text) => {
    online(isOnline)
    mountField()
    save.mockRejectedValueOnce(error)
    await edit('Diep bad')
    await leave()
    expect(find('save-error').text()).toBe(text)
    expect(find('save-error').attributes('role')).toBe('alert')
    expect(input().element.value).toBe('Diep bad')
  })

  it('says it after leaving the page too', async () => {
    online(false)
    mountField()
    save.mockRejectedValue(noAnswer())
    await edit('Diep bad')
    wrapper.unmount()
    await flushPromises()
    expect(ui.toasts.map((t) => t.message)).toEqual(['Naam van Bad: niet opgeslagen, want er is geen internetverbinding.'])
  })
})

describe('a failure', () => {
  async function fail() {
    mountField()
    save.mockRejectedValueOnce(Object.assign(new Error('500'), { status: 500 }))
    await edit('Diep bad')
    await leave()
  }

  it('keeps the typed text with the message until it is tried again', async () => {
    await fail()
    expect(input().element.value).toBe('Diep bad')
    expect(find('save-error').text()).toBe('Niet opgeslagen. Probeer het opnieuw.')
    expect(find('save-error').attributes('role')).toBe('alert')
    await leave()
    expect(input().exists()).toBe(true)
    expect(save).toHaveBeenCalledOnce()
    await find('save-retry').trigger('click')
    await flushPromises()
    expect(save).toHaveBeenCalledTimes(2)
    expect(save).toHaveBeenLastCalledWith('Diep bad')
    expect(input().exists()).toBe(false)
    expect(find('save-state').text()).toBe('Opgeslagen')
  })

  it('puts the old text back with "Annuleren"', async () => {
    await fail()
    await find('save-cancel').trigger('click')
    expect(input().exists()).toBe(false)
    expect(find('name').text()).toBe('Bad')
    expect(find('save-error').exists()).toBe(false)
  })
})

describe('leaving the page', () => {
  it('still saves what was typed, and says so when that fails', async () => {
    mountField()
    save.mockRejectedValue(Object.assign(new Error('500'), { status: 500 }))
    await edit('Diep bad')
    wrapper.unmount()
    await flushPromises()
    expect(save).toHaveBeenCalledWith('Diep bad')
    expect(ui.toasts.map((t) => t.message)).toEqual(['Naam van Bad: niet opgeslagen. Probeer het opnieuw.'])
  })

  it('lets the browser warn only while something is not saved', async () => {
    mountField()
    const warned = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }))
    await edit()
    expect(warned()).toBe(false)
    await input().setValue('Diep bad')
    expect(warned()).toBe(true)
    await key('Escape')
    expect(warned()).toBe(false)
  })
})

describe('a text of another organisation', () => {
  const cutOff = (yes) => vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(yes ? 100 : 0)
  afterEach(() => vi.restoreAllMocks())

  it('is plain text when it fits', async () => {
    cutOff(false)
    mountField({ readonly: true })
    await flushPromises()
    expect(wrapper.find('button').exists()).toBe(false)
    expect(find('name').text()).toBe('Bad')
  })

  it('shows the whole text on a click, and closes with a click, Escape or leaving', async () => {
    cutOff(true)
    description({ readonly: true })
    await flushPromises()
    const full = find('show-full')
    expect(full.attributes()).toMatchObject({ title: 'Hele tekst tonen', 'aria-expanded': 'false' })
    for (const close of [() => find('show-full').trigger('click'), () => find('show-full').trigger('keydown', { key: 'Escape' }), () => find('show-full').trigger('focusout')]) {
      await find('show-full').trigger('click')
      expect(find('full-text').element.textContent).toBe('Regel 1\nRegel 2')
      await close()
      expect(find('full-text').exists()).toBe(false)
    }
    expect(input().exists()).toBe(false)
  })
})
