import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DropZone from '../src/components/DropZone.vue'
import { useUploads } from '../src/stores/uploads'
import { fakeFile } from './tusMock'

// Dropping files on the video library (specs/023 research R3, contracts/ui.md § 3).

vi.mock('tus-js-client', async () => (await import('./tusMock')).tusModule())
vi.mock('../src/api/videos', async () => (await import('./tusMock')).videosModule())

let wrapper
let offer
beforeEach(() => {
  offer = vi.spyOn(useUploads(), 'offerFiles').mockResolvedValue()
  wrapper = mount(DropZone, { attachTo: document.body })
})
afterEach(() => {
  wrapper.unmount()
  document.body.innerHTML = ''
})

const zone = () => wrapper.get('[data-test="drop-zone"]')
async function drag(type, target, { files = [fakeFile('a.mp4')], items, types = ['Files'], relatedTarget = null } = {}) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  event.dataTransfer = { types, files, items, dropEffect: 'copy' }
  event.relatedTarget = relatedTarget
  target.dispatchEvent(event)
  await wrapper.vm.$nextTick()
  return event
}

describe('the drop zone', () => {
  it('has the texts, and a button instead of dragging', async () => {
    expect(zone().attributes('data-state')).toBe('idle')
    for (const text of ["Sleep video's hierheen", "Je kunt meerdere video's tegelijk toevoegen.", 'MP4, maximaal 10 GB per video']) {
      expect(zone().text()).toContain(text)
    }
    const choose = vi.spyOn(useUploads(), 'chooseFiles').mockImplementation(() => {})
    await wrapper.get('[data-test="choose-files"]').trigger('click')
    expect(choose).toHaveBeenCalledOnce()
  })

  it('shows that files are above the page, and above the zone', async () => {
    const above = await drag('dragover', document.body)
    expect(zone().attributes('data-state')).toBe('dragging')
    expect(above.dataTransfer.dropEffect).toBe('none')
    const over = await drag('dragover', zone().element)
    expect(zone().attributes('data-state')).toBe('over')
    expect(over.dataTransfer.dropEffect).toBe('copy')
    expect(zone().text()).toContain('Laat los om toe te voegen')
    await drag('dragleave', zone().element, { relatedTarget: document.body })
    expect(zone().attributes('data-state')).toBe('over')
    await drag('dragleave', document.body)
    expect(zone().attributes('data-state')).toBe('idle')
  })

  it('offers what is dropped on it', async () => {
    const files = [fakeFile('a.mp4'), fakeFile('b.mov')]
    const event = await drag('drop', zone().element, { files })
    expect(event.defaultPrevented).toBe(true)
    expect(offer).toHaveBeenCalledWith(files, { folders: [] })
    expect(zone().attributes('data-state')).toBe('idle')
  })

  it('recognises a folder', async () => {
    const file = fakeFile('a.mp4')
    const items = [
      { kind: 'file', webkitGetAsEntry: () => ({ isDirectory: false }), getAsFile: () => file },
      { kind: 'file', webkitGetAsEntry: () => ({ isDirectory: true, name: 'Vakantie' }), getAsFile: () => fakeFile('Vakantie') },
    ]
    await drag('drop', zone().element, { items })
    expect(offer).toHaveBeenCalledWith([file], { folders: ['Vakantie'] })
  })

  it('adds nothing next to the zone, and keeps the browser from opening the file', async () => {
    const event = await drag('drop', document.body)
    expect(event.defaultPrevented).toBe(true)
    expect(offer).not.toHaveBeenCalled()
  })

  it('ignores dragged text', async () => {
    const event = await drag('dragover', zone().element, { types: ['text/plain'] })
    expect(event.defaultPrevented).toBe(false)
    expect(zone().attributes('data-state')).toBe('idle')
  })

  it('does nothing while a window is open, but still keeps the file from opening', async () => {
    document.body.insertAdjacentHTML('beforeend', '<div aria-modal="true"></div>')
    await drag('dragover', zone().element)
    expect(zone().attributes('data-state')).toBe('idle')
    const event = await drag('drop', zone().element)
    expect(event.defaultPrevented).toBe(true)
    expect(offer).not.toHaveBeenCalled()
  })

  it('stops listening when the page is left', async () => {
    const element = zone().element
    wrapper.unmount()
    document.body.append(element)
    expect((await drag('drop', element)).defaultPrevented).toBe(false)
    expect(offer).not.toHaveBeenCalled()
  })
})
