import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import UploadRows from '../src/components/UploadRows.vue'
import { uploadsToShow } from '../src/lib/uploadStatus'
import { TEXT, useUploads } from '../src/stores/uploads'

// The rows of the progress window and of the video list of a video block (specs/023 contracts/ui.md § 7).

vi.mock('tus-js-client', async () => (await import('./tusMock')).tusModule())

const item = (state, extra = {}) => ({ id: 1, name: 'Zwembad', fileName: 'zwembad.mp4', bytesUploaded: 40, bytesTotal: 100, state, message: '', resumed: false, ...extra })
const mountRow = (state, extra) => mount(UploadRows, { props: { items: [item(state, extra)] } })
const row = (wrapper) => wrapper.get('[data-test="upload-row"]')

describe('one upload in the list', () => {
  it.each([
    ['queued', 'Wacht…', false, 'Verwijderen uit wachtrij', 'cancel'],
    ['uploading', '40%', '40', 'Annuleren', 'cancel'],
    ['retrying', 'Verbinding verbroken, opnieuw proberen…', '40', 'Annuleren', 'cancel'],
    ['verifying', 'Video wordt gecontroleerd…', '100', null, null],
    ['done', 'Toegevoegd aan de bibliotheek', false, 'Sluiten', 'dismiss'],
    ['rejected', 'Geen geldige video.', false, 'Sluiten', 'dismiss'],
    ['expired', TEXT.expired, false, 'Sluiten', 'dismiss'],
  ])('%s: text, bar and action', async (state, text, bar, label, action) => {
    const store = useUploads()
    const spy = action && vi.spyOn(store, action).mockImplementation(() => {})
    const wrapper = mountRow(state, { message: state === 'rejected' ? 'Geen geldige video.' : '' })
    expect(row(wrapper).attributes('data-state')).toBe(state)
    expect(row(wrapper).text()).toContain('Zwembad')
    expect(row(wrapper).text()).toContain(text)
    const progress = row(wrapper).find('[role="progressbar"]')
    expect(progress.exists()).toBe(bar !== false)
    if (bar) expect(progress.attributes()).toMatchObject({ 'aria-valuenow': bar, 'aria-label': 'Zwembad' })
    // The only button is the action: an upload cannot be chosen.
    expect(row(wrapper).findAll('button').map((b) => b.text())).toEqual(label ? [label] : [])
    if (action) {
      await row(wrapper).get('button').trigger('click')
      expect(spy).toHaveBeenCalledWith(1)
    }
  })

  it.each([['done', 'check'], ['rejected', 'alert'], ['expired', 'alert'], ['uploading', null]])('%s has an icon next to the text: %s', (state, icon) => {
    const icons = mountRow(state).findAllComponents({ name: 'Icon' }).map((i) => i.props('name'))
    expect(icons).toEqual(icon ? [icon] : [])
  })

  it('shows "Hervat" while a resumed upload is sent, and has no announcement of its own', () => {
    const wrapper = mountRow('uploading', { resumed: true })
    expect(row(wrapper).text()).toContain('Hervat')
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    expect(mountRow('done', { resumed: true }).text()).not.toContain('Hervat')
  })
})

describe('which uploads are in the list', () => {
  const done = item('done', { video: { id: 9 } })
  it('keeps a finished upload until its video is in the loaded list', () => {
    expect(uploadsToShow([done], [{ id: 3 }])).toEqual([done])
    expect(uploadsToShow([done], [{ id: 3 }, { id: 9 }])).toEqual([])
  })
  it('drops a finished upload whose video was removed again: it was done before the list was loaded', () => {
    expect(uploadsToShow([done], [{ id: 3 }], new Set([done.id]))).toEqual([])
  })
  it('keeps everything that is not finished', () => {
    const list = ['queued', 'uploading', 'rejected'].map((state, id) => item(state, { id }))
    expect(uploadsToShow(list, [], new Set([0, 1, 2]))).toEqual(list)
  })
})
