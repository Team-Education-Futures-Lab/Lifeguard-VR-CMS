import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import VideoPlayer from '../src/components/VideoPlayer.vue'
import { closeVideo, openVideo, player } from '../src/lib/videoPlayer'

// The video player of the CMS (specs/019 contracts/ui.md § Speler, FR-005 – FR-017, FR-026).
// jsdom has no media and no WebGL: play/pause/load and getContext are stubbed.

vi.mock('../src/lib/playerErrors', async (importOriginal) => ({
  ...(await importOriginal()),
  probeFile: vi.fn(),
}))
const { probeFile } = await import('../src/lib/playerErrors')

const FLAT = {
  name: 'Redding bij de pier',
  videoMode: 'flat',
  fileUrl: '/api/organisation/videos/4/file',
  origin: { icon: 'building', text: 'Eigen' },
}

let wrapper
let play
let pause
let load

beforeEach(() => {
  sessionStorage.clear()
  play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve())
  pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  load = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {})
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null)
})

afterEach(() => {
  closeVideo()
  wrapper?.unmount()
  wrapper = null
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

async function mountPlayer(video = FLAT) {
  wrapper = mount(VideoPlayer, { attachTo: document.body })
  openVideo(video, null)
  await flushPromises()
  await nextTick()
}

const $ = (test) => document.querySelector(`[data-test="${test}"]`)
const videoEl = () => document.querySelector('[data-test="video-player"] video')
const key = (target, k, options = {}) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...options })
  target.dispatchEvent(event)
  return event
}

describe('the window and the info line', () => {
  it('is a modal dialog named after the video, above the page', async () => {
    await mountPlayer()
    const dialog = $('video-player')
    expect(dialog.getAttribute('role')).toBe('dialog')
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(dialog.getAttribute('aria-label')).toBe('Redding bij de pier')
  })

  it('shows the name cut off with the full name as tooltip, the type and the origin', async () => {
    await mountPlayer()
    const name = $('player-name')
    expect(name.textContent.trim()).toBe('Redding bij de pier')
    expect(name.getAttribute('title')).toBe('Redding bij de pier')
    expect(name.classList.contains('truncate')).toBe(true)
    expect($('player-info').querySelector('[data-test="video-mode"]').textContent).toBe('Plat')
    const origin = $('player-origin')
    expect(origin.textContent.trim()).toBe('Eigen')
    expect(origin.querySelector('.origin-icon')).not.toBeNull()
    expect(origin.tagName).not.toBe('BUTTON')
    expect(origin.querySelector('button, a')).toBeNull()
  })

  it('shows the origin without icon when it has none (administrator)', async () => {
    await mountPlayer({ ...FLAT, origin: { icon: null, text: 'Zwemclub West' } })
    expect($('player-origin').textContent.trim()).toBe('Zwemclub West')
    expect($('player-origin').querySelector('.origin-icon')).toBeNull()
  })
})

describe('opening and the controls (US1)', () => {
  it('starts playing and focuses the play/pause button', async () => {
    await mountPlayer()
    expect(play).toHaveBeenCalled()
    expect(videoEl().getAttribute('src')).toBe(FLAT.fileUrl)
    expect(videoEl().hasAttribute('controls')).toBe(false)
    expect(document.activeElement).toBe($('player-toggle'))
  })

  it('switches the play/pause button between Pauzeren and Afspelen', async () => {
    await mountPlayer()
    videoEl().dispatchEvent(new Event('play'))
    await nextTick()
    expect($('player-toggle').getAttribute('aria-label')).toBe('Pauzeren')
    expect($('player-toggle').getAttribute('title')).toBe('Pauzeren')
    $('player-toggle').click()
    expect(pause).toHaveBeenCalled()
    videoEl().dispatchEvent(new Event('pause'))
    await nextTick()
    expect($('player-toggle').getAttribute('aria-label')).toBe('Afspelen')
    play.mockClear()
    $('player-toggle').click()
    expect(play).toHaveBeenCalled()
  })

  it('shows no message and Afspelen when the browser refuses to play (FR-005)', async () => {
    play.mockImplementation(() => Promise.reject(new DOMException('no', 'NotAllowedError')))
    await mountPlayer()
    expect($('player-message')).toBeNull()
    expect($('player-toggle').getAttribute('aria-label')).toBe('Afspelen')
  })

  it('shows the time and seeks with the time bar', async () => {
    await mountPlayer()
    const video = videoEl()
    Object.defineProperty(video, 'duration', { configurable: true, value: 296 })
    Object.defineProperty(video, 'currentTime', { configurable: true, writable: true, value: 83 })
    video.dispatchEvent(new Event('durationchange'))
    video.dispatchEvent(new Event('timeupdate'))
    await nextTick()
    expect($('player-time').textContent.trim()).toBe('1:23 / 4:56')
    const seek = $('player-seek')
    expect(seek.getAttribute('aria-label')).toBe('Tijd in de video')
    // Klikken of slepen spoelt precies, ook in een video van een paar seconden.
    expect(seek.getAttribute('step')).toBe('any')
    expect(seek.getAttribute('aria-valuetext')).toBe('1:23 van 4:56')
    seek.value = '150.5'
    seek.dispatchEvent(new Event('input'))
    expect(video.currentTime).toBe(150.5)
  })

  it('moves 5 seconds with the arrow keys on the time bar, within the video', async () => {
    await mountPlayer()
    const video = videoEl()
    Object.defineProperty(video, 'duration', { configurable: true, value: 296 })
    Object.defineProperty(video, 'currentTime', { configurable: true, writable: true, value: 83 })
    video.dispatchEvent(new Event('durationchange'))
    video.dispatchEvent(new Event('timeupdate'))
    await nextTick()
    const seek = $('player-seek')
    const right = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })
    seek.dispatchEvent(right)
    expect(right.defaultPrevented).toBe(true)
    expect(video.currentTime).toBe(88)
    seek.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }))
    expect(video.currentTime).toBe(83)
    video.currentTime = 2
    seek.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }))
    expect(video.currentTime).toBe(0)
    video.currentTime = 294
    seek.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    expect(video.currentTime).toBe(296)
  })

  it('mutes, changes the volume and remembers both for the next player', async () => {
    await mountPlayer()
    const mute = $('player-mute')
    expect(mute.getAttribute('aria-label')).toBe('Geluid uit')
    mute.click()
    await nextTick()
    expect(videoEl().muted).toBe(true)
    expect($('player-mute').getAttribute('aria-label')).toBe('Geluid aan')
    const volume = $('player-volume')
    expect(volume.getAttribute('aria-label')).toBe('Volume')
    volume.value = '40'
    volume.dispatchEvent(new Event('input'))
    expect(videoEl().volume).toBeCloseTo(0.4)
    expect(sessionStorage.getItem('videoPlayer.volume')).toBe('0.4')
    expect(sessionStorage.getItem('videoPlayer.muted')).toBe('true')

    closeVideo()
    await nextTick()
    openVideo(FLAT)
    await flushPromises()
    expect(videoEl().volume).toBeCloseTo(0.4)
    expect(videoEl().muted).toBe(true)
  })

  it('goes full screen on the player element', async () => {
    await mountPlayer()
    const requestFullscreen = vi.fn(() => Promise.resolve())
    $('video-player').requestFullscreen = requestFullscreen
    $('player-fullscreen').click()
    expect(requestFullscreen).toHaveBeenCalled()
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => $('video-player') })
    document.dispatchEvent(new Event('fullscreenchange'))
    await nextTick()
    expect($('player-fullscreen').getAttribute('aria-label')).toBe('Volledig scherm sluiten')
    delete document.fullscreenElement
  })

  it('has no look-around controls for a flat video', async () => {
    await mountPlayer()
    expect($('player-reset-view')).toBeNull()
    expect($('player-zoom-in')).toBeNull()
    expect($('player-zoom-out')).toBeNull()
    expect($('player-panorama')).toBeNull()
  })

  it('toggles with a click on the picture and with Space on it (FR-013)', async () => {
    await mountPlayer()
    videoEl().dispatchEvent(new Event('play'))
    await nextTick()
    pause.mockClear()
    videoEl().click()
    expect(pause).toHaveBeenCalledTimes(1)
    videoEl().dispatchEvent(new Event('pause'))
    await nextTick()
    play.mockClear()
    const event = key(videoEl(), ' ')
    expect(play).toHaveBeenCalledTimes(1)
    expect(event.defaultPrevented).toBe(true)
  })
})

describe('closing (FR-006, FR-007)', () => {
  it('stops sound and loading with the close button', async () => {
    await mountPlayer()
    const video = videoEl()
    expect($('player-close').getAttribute('aria-label')).toBe('Sluiten')
    $('player-close').click()
    await nextTick()
    expect(pause).toHaveBeenCalled()
    expect(video.hasAttribute('src')).toBe(false)
    expect(load).toHaveBeenCalled()
    expect(player.current).toBeNull()
    expect($('video-player')).toBeNull()
  })

  it('closes with Escape, and no key reaches the page', async () => {
    await mountPlayer()
    const onWindow = vi.fn()
    window.addEventListener('keydown', onWindow)
    key($('player-toggle'), 'Delete')
    key($('player-toggle'), 'z', { ctrlKey: true })
    key($('player-toggle'), 'Escape')
    await nextTick()
    window.removeEventListener('keydown', onWindow)
    expect(onWindow).not.toHaveBeenCalled()
    expect(player.current).toBeNull()
  })

  it('does not close on a click on the backdrop', async () => {
    await mountPlayer()
    const backdrop = document.querySelector('.player-backdrop')
    backdrop.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    backdrop.click()
    await nextTick()
    expect(player.current).not.toBeNull()
  })

  it('keeps the focus inside the player with Tab and Shift+Tab', async () => {
    await mountPlayer()
    const focusables = [...$('video-player').querySelectorAll('button:not([disabled]), input:not([disabled]), [tabindex="0"]')]
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    last.focus()
    const forward = key(last, 'Tab')
    expect(forward.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(first)
    const back = key(first, 'Tab', { shiftKey: true })
    expect(back.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(last)
  })

  it('gives the focus back to the play button that opened it', async () => {
    wrapper = mount(VideoPlayer, { attachTo: document.body })
    const opener = document.createElement('button')
    document.body.append(opener)
    openVideo(FLAT, opener)
    await flushPromises()
    key($('player-toggle'), 'Escape')
    await nextTick()
    expect(document.activeElement).toBe(opener)
  })
})

describe('messages in the picture (FR-026)', () => {
  async function failWith(probe, code = 4) {
    probeFile.mockResolvedValue(probe)
    await mountPlayer()
    Object.defineProperty(videoEl(), 'error', { configurable: true, value: { code } })
    videoEl().dispatchEvent(new Event('error'))
    await flushPromises()
  }

  it('says a video is not (or no longer) available after a 404', async () => {
    await failWith({ status: 404 })
    expect(probeFile).toHaveBeenCalledWith(FLAT.fileUrl)
    const message = $('player-message')
    expect(message.getAttribute('role')).toBe('alert')
    expect(message.textContent).toContain('Deze video is niet (meer) beschikbaar.')
    expect($('player-retry')).toBeNull()
  })

  it('says the browser cannot play it', async () => {
    await failWith({ status: 206 }, 4)
    expect($('player-message').textContent).toContain('Deze video kan in deze browser niet worden afgespeeld.')
  })

  it('offers Opnieuw after a loading error, and disables every control but closing', async () => {
    await failWith({ networkError: true })
    expect($('player-message').textContent).toContain(
      'De video kon niet worden geladen. Controleer je verbinding en probeer het opnieuw.',
    )
    expect($('player-retry').textContent.trim()).toBe('Opnieuw')
    for (const test of ['player-toggle', 'player-seek', 'player-mute', 'player-volume', 'player-fullscreen']) {
      expect($(test).disabled, test).toBe(true)
    }
    expect($('player-close').disabled).toBe(false)
  })

  it('Opnieuw loads again, returns to the last time and plays on when it was playing', async () => {
    probeFile.mockResolvedValue({ networkError: true })
    await mountPlayer()
    const video = videoEl()
    video.dispatchEvent(new Event('play'))
    Object.defineProperty(video, 'currentTime', { configurable: true, writable: true, value: 42 })
    video.dispatchEvent(new Event('timeupdate'))
    Object.defineProperty(video, 'error', { configurable: true, value: { code: 2 } })
    video.dispatchEvent(new Event('error'))
    await flushPromises()
    load.mockClear()
    play.mockClear()
    video.currentTime = 0
    $('player-retry').click()
    await nextTick()
    expect($('player-message')).toBeNull()
    expect(video.getAttribute('src')).toBe(FLAT.fileUrl)
    expect(load).toHaveBeenCalled()
    video.dispatchEvent(new Event('loadedmetadata'))
    expect(video.currentTime).toBe(42)
    expect(play).toHaveBeenCalled()
  })

  it('shows the loading indicator while waiting', async () => {
    await mountPlayer()
    videoEl().dispatchEvent(new Event('playing'))
    await nextTick()
    expect(document.querySelector('[aria-label="Laden…"]')).toBeNull()
    videoEl().dispatchEvent(new Event('waiting'))
    await nextTick()
    expect(document.querySelector('[aria-label="Laden…"]')).not.toBeNull()
  })
})

describe('a 360° video (US2)', () => {
  const VR = { ...FLAT, name: 'Strand overzicht', videoMode: '360' }

  function stubWebGl() {
    const gl = new Proxy(
      { getParameter: () => 8192, getShaderParameter: () => true, getProgramParameter: () => true, getExtension: () => ({ loseContext() {} }) },
      { get: (target, prop) => (prop in target ? target[prop] : typeof prop === 'string' && /^[A-Z_]+$/.test(prop) ? 1 : () => ({})) },
    )
    HTMLCanvasElement.prototype.getContext = vi.fn(() => gl)
  }

  it('shows the look-around view with Vooruit kijken, Uitzoomen and Inzoomen, and no flat switch (FR-014)', async () => {
    stubWebGl()
    await mountPlayer(VR)
    expect($('player-panorama')).not.toBeNull()
    expect($('player-reset-view').getAttribute('aria-label')).toBe('Vooruit kijken')
    expect($('player-zoom-out').getAttribute('aria-label')).toBe('Uitzoomen')
    expect($('player-zoom-in').getAttribute('aria-label')).toBe('Inzoomen')
    expect($('player-flat-fallback')).toBeNull()
    expect(document.querySelectorAll('[data-test="video-player"] button').length).toBe(7)
  })

  it('falls back to the flat picture with a notice, and the other controls keep working (FR-017)', async () => {
    HTMLCanvasElement.prototype.getContext = vi.fn(() => null)
    await mountPlayer(VR)
    expect($('player-panorama')).toBeNull()
    expect($('player-reset-view')).toBeNull()
    expect($('player-zoom-in')).toBeNull()
    expect($('player-zoom-out')).toBeNull()
    const notice = $('player-flat-fallback')
    expect(notice.getAttribute('role')).toBe('status')
    expect(notice.textContent.trim()).toBe('Rondkijken werkt niet in deze browser. Je ziet de hele video plat.')
    expect(videoEl().classList.contains('source')).toBe(false)
    $('player-mute').click()
    expect(videoEl().muted).toBe(true)
  })

  it('toggles from a click on the look-around view', async () => {
    stubWebGl()
    await mountPlayer(VR)
    play.mockClear()
    const canvas = $('player-panorama')
    canvas.dispatchEvent(new PointerEvent('pointerdown', { clientX: 10, clientY: 10, button: 0, bubbles: true }))
    canvas.dispatchEvent(new PointerEvent('pointerup', { clientX: 10, clientY: 10, bubbles: true }))
    expect(play).toHaveBeenCalledTimes(1)
  })
})
