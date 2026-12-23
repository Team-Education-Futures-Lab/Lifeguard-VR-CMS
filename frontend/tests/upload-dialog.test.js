import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { DOMWrapper, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import UploadDialog from '../src/components/UploadDialog.vue'
import { listOtherOrganisations } from '../src/api/videos'
import { videoMessage } from '../src/lib/videoMessages'
import { ORGANISATIONS, SETTINGS } from './tusMock'

// The window "Video toevoegen", one video at a time (specs/023 contracts/ui.md § 4).

vi.mock('../src/lib/videoPreview', () => ({ createPreview: vi.fn(async () => null) }))
vi.mock('../src/api/videos', async () => (await import('./tusMock')).videosModule())

const FIXTURES = path.resolve(process.cwd(), '../backend/tests/fixtures/videos')
const fixtureFile = async (name) => new File([await readFile(path.join(FIXTURES, name))], name, { type: 'video/mp4' })
const VALID = 'valid-512x256.mp4'
const SILENT = 'valid-silent-1024x512.mp4'
const TOO_LARGE = 'too-large-6144x3072.mp4'

let wrapper
afterEach(() => wrapper?.unmount())
const page = new DOMWrapper(document.body)
const find = (name) => page.find(`[data-test="${name}"]`)

async function open(names, settings = SETTINGS, { wait = true } = {}) {
  const files = await Promise.all(names.map(fixtureFile))
  wrapper = mount(UploadDialog, { props: { files, settings }, attachTo: document.body })
  await flushPromises()
  if (wait) await checked()
}
const checked = () =>
  vi.waitFor(async () => {
    await flushPromises()
    expect(find('checking').exists()).toBe(false)
  })
async function submit() {
  await page.get('form').trigger('submit')
  await flushPromises()
}
async function click(name) {
  await find(name).trigger('click')
  await flushPromises()
}
async function pick(value) {
  await click('availability-button')
  await click(`pick-${value}`)
}
const off = () => find('upload-start').attributes('disabled') !== undefined
const fileName = () => find('entry').get('.file').text()
const sent = () => (wrapper.emitted('upload') ?? []).map(([video]) => video)

describe('one video at a time', () => {
  it('counts the videos, starts one at a time and closes after the last', async () => {
    await open([VALID, SILENT, 'corrupt.mp4'])
    expect(page.get('[role="dialog"]').attributes('aria-label')).toBe('Video toevoegen')
    expect(page.findAll('[data-test="entry"]')).toHaveLength(1)
    expect(find('step').text()).toBe('1 van 3')
    await submit()
    expect(sent().map((v) => v.file.name)).toEqual([VALID])
    expect(find('step').text()).toBe('2 van 3')
    expect(fileName()).toContain(SILENT)
    await submit()
    expect(find('step').text()).toBe('3 van 3')
    expect(wrapper.emitted('close')).toBeUndefined()
    await submit()
    expect(sent()).toHaveLength(3)
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('has no counter for one video', async () => {
    await open([VALID])
    expect(find('step').exists()).toBe(false)
  })

  it('takes a video out with the red bin, and counts the rest', async () => {
    await open([VALID, SILENT, 'corrupt.mp4'])
    expect(find('remove-entry').attributes()).toMatchObject({ title: 'Uit de lijst halen', 'aria-label': `${VALID} uit de lijst halen` })
    await click('remove-entry')
    expect(find('step').text()).toBe('1 van 2')
    expect(fileName()).toContain(SILENT)
    await click('remove-entry')
    expect(find('step').exists()).toBe(false)
    await click('remove-entry')
    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(sent()).toEqual([])
  })

  it('keeps what was filled in with its own video', async () => {
    await open([VALID, SILENT])
    await find('entry-name').setValue('Zwembad overzicht')
    await find('description').setValue('Regel 1\nRegel 2')
    await pick('public')
    await submit()
    expect(find('entry-name').element.value).toBe('valid-silent-1024x512')
    expect(find('description').element.value).toBe('')
    expect(find('availability-button').text()).toContain('Privé')
    await submit()
    expect(sent().map(({ file, ...rest }) => rest)).toEqual([
      { name: 'Zwembad overzicht', description: 'Regel 1\nRegel 2', visibility: 'public', accessOrganisationIds: [] },
      { name: 'valid-silent-1024x512', description: '', visibility: 'private', accessOrganisationIds: [] },
    ])
  })

  it('does not start the next video with a double click or with Enter held down', async () => {
    await open([VALID, SILENT])
    const second = new MouseEvent('click', { detail: 2, bubbles: true, cancelable: true })
    find('upload-start').element.dispatchEvent(second)
    expect(second.defaultPrevented).toBe(true)
    for (const name of ['upload-start', 'entry-name']) {
      const held = new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true })
      find(name).element.dispatchEvent(held)
      expect(held.defaultPrevented).toBe(true)
    }
    await flushPromises()
    expect(sent()).toEqual([])
  })

  // specs/026 contracts/ui.md § 3
  it('has only the cross to close it, and what was started goes on', async () => {
    await open([VALID, SILENT])
    await submit()
    expect(page.findAll('.modal-foot button').map((b) => b.text())).toEqual(['Uploaden'])
    await page.get('.modal-head [aria-label="Sluiten"]').trigger('click')
    expect(sent()).toHaveLength(1)
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('skips only the invalid video with the bin, and goes on with the next one', async () => {
    await open([VALID, TOO_LARGE, SILENT])
    await submit()
    expect(off()).toBe(true)
    await click('remove-entry')
    expect(wrapper.emitted('close')).toBeUndefined()
    expect(fileName()).toContain(SILENT)
    expect(document.activeElement).toBe(find('entry-name').element)
    await submit()
    expect(sent().map((v) => v.file.name)).toEqual([VALID, SILENT])
  })

  it('does not take out the next video with the second click of a double click', async () => {
    await open([TOO_LARGE, VALID, SILENT])
    for (const detail of [1, 2]) {
      find('remove-entry').element.dispatchEvent(new MouseEvent('click', { detail, bubbles: true }))
      await flushPromises()
    }
    expect(fileName()).toContain(VALID)
    expect(wrapper.emitted('close')).toBeUndefined()
  })

  it('stays open when that second click lands next to the window, which just became lower', async () => {
    await open([TOO_LARGE, VALID])
    const backdrop = document.querySelector('.backdrop')
    backdrop.dispatchEvent(new MouseEvent('mousedown', { detail: 2, bubbles: true }))
    expect(wrapper.emitted('close')).toBeUndefined()
    backdrop.dispatchEvent(new MouseEvent('mousedown', { detail: 1, bubbles: true }))
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('starts each step in "Naam", or at the bin of an invalid video, and tells which video it is', async () => {
    await open([VALID, SILENT, TOO_LARGE])
    expect(document.activeElement).toBe(find('entry-name').element)
    await submit()
    expect(document.activeElement).toBe(find('entry-name').element)
    expect(find('step-status').text()).toBe(`Video 2 van 3: ${SILENT}`)
    await submit()
    expect(document.activeElement).toBe(find('remove-entry').element)
  })

  it('moves the focus to the bin when the first video turns out to be invalid', async () => {
    await open([TOO_LARGE])
    expect(document.activeElement).toBe(find('remove-entry').element)
  })

  it('closes only the menu with Escape, then the window', async () => {
    await open([VALID])
    await click('availability-button')
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await flushPromises()
    expect(find('availability-menu').exists()).toBe(false)
    expect(wrapper.emitted('close')).toBeUndefined()
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(wrapper.emitted('close')).toHaveLength(1)
  })
})

describe('checks before uploading (specs/002 FR-013)', () => {
  it('is off while the video is checked, and says so', async () => {
    await open([VALID], SETTINGS, { wait: false })
    if (find('checking').exists()) {
      expect(find('checking').text()).toBe('Bestand wordt gecontroleerd…')
      expect(off()).toBe(true)
    }
    await checked()
    expect(off()).toBe(false)
  })

  it.each([
    ['h265-512x256.mp4', 'video_unsupported_codec'],
    [TOO_LARGE, 'video_resolution_too_high'],
  ])('shows the problem with %s and keeps "Uploaden" off', async (name, code) => {
    await open([name])
    expect(find('problem').text()).toBe(videoMessage(code, SETTINGS))
    expect(find('entry').classes()).toContain('invalid')
    expect(off()).toBe(true)
    await submit()
    expect(sent()).toEqual([])
  })

  it('goes on with the next video after an invalid one', async () => {
    await open([TOO_LARGE, VALID])
    await click('remove-entry')
    expect(off()).toBe(false)
  })

  it('lets a file through that the browser cannot read (FR-013b) and says the type follows later', async () => {
    await open(['corrupt.mp4'])
    expect(find('problem').exists()).toBe(false)
    expect(off()).toBe(false)
    expect(find('video-mode-info').text()).toBe('Het soort video (360° of plat) wordt na het uploaden bepaald.')
  })

  // specs/012 FR-003: the type is shown before the upload and cannot be chosen.
  it.each([
    [VALID, '360°-video — In de VR-bril kijk je er helemaal omheen.'],
    ['not-360-640x360.mp4', 'Platte video — In de VR-bril zie je hem op een scherm, zoals een gewone video.'],
    ['portrait-360x640.mp4', 'Platte video — In de VR-bril zie je hem op een scherm, zoals een gewone video.'],
  ])('shows the type of %s before the upload', async (name, text) => {
    await open([name])
    expect(find('video-mode-info').text().replace(/\s+/g, ' ')).toBe(text)
  })
})

describe('availability', () => {
  it('starts at Privé, whatever the default of the server is', async () => {
    await open([VALID], { ...SETTINGS, defaultVisibility: 'public' })
    await submit()
    expect(sent()[0].visibility).toBe('private')
  })

  it('asks for at least one organisation with Selectief', async () => {
    await open([VALID])
    await pick('selective')
    expect(page.text()).toContain('Jouw eigen organisatie houdt altijd toegang.')
    expect(find('no-organisation').text()).toContain('Kies minstens één organisatie')
    expect(off()).toBe(true)
    await find(`organisation-${ORGANISATIONS[1].id}`).setValue(true)
    expect(off()).toBe(false)
    await submit()
    expect(sent()[0]).toMatchObject({ visibility: 'selective', accessOrganisationIds: [ORGANISATIONS[1].id] })
  })

  it('switches Selectief off when there are no other organisations', async () => {
    vi.mocked(listOtherOrganisations).mockResolvedValueOnce([])
    await open([VALID])
    await click('availability-button')
    expect(find('pick-selective').attributes('aria-disabled')).toBe('true')
    expect(page.text()).toContain('Er zijn nog geen andere organisaties.')
  })
})

describe('description (specs/003 FR-020, FR-021)', () => {
  it('has a counter and cuts pasted text to 1000 characters counted like the server', async () => {
    await open([VALID])
    expect(find('description-counter').text()).toBe('1000 tekens over')
    await find('description').setValue('😀' + 'a'.repeat(1000))
    expect(find('description-counter').text()).toBe('0 tekens over')
    await submit()
    expect([...sent()[0].description]).toHaveLength(1000)
  })
})
