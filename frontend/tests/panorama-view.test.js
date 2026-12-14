import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import PanoramaView from '../src/components/PanoramaView.vue'
import { INITIAL_VIEW } from '../src/lib/panorama'

// The look-around view (specs/019 contracts/ui.md § Rondkijkweergave, research R5), with a stubbed
// WebGL context: jsdom has no WebGL.

let loseContext
let maxTextureSize

function fakeGl() {
  const noop = () => {}
  return {
    VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4, ARRAY_BUFFER: 5, STATIC_DRAW: 6,
    FLOAT: 7, TEXTURE_2D: 8, TEXTURE_MIN_FILTER: 9, TEXTURE_MAG_FILTER: 10, LINEAR: 11, TEXTURE_WRAP_S: 12,
    TEXTURE_WRAP_T: 13, CLAMP_TO_EDGE: 14, MAX_TEXTURE_SIZE: 15, COLOR_BUFFER_BIT: 16, TRIANGLES: 17, RGB: 18,
    UNSIGNED_BYTE: 19,
    createShader: () => ({}), shaderSource: noop, compileShader: noop, getShaderParameter: () => true,
    createProgram: () => ({}), attachShader: noop, linkProgram: noop, getProgramParameter: () => true, useProgram: noop,
    createBuffer: () => ({}), bindBuffer: noop, bufferData: noop, getAttribLocation: () => 0,
    enableVertexAttribArray: noop, vertexAttribPointer: noop, createTexture: () => ({}), bindTexture: noop,
    texParameteri: noop, getUniformLocation: (_p, name) => name, uniform1f: vi.fn(), viewport: noop, clearColor: noop,
    clear: noop, drawArrays: noop, texImage2D: noop,
    getParameter: (name) => (name === 15 ? maxTextureSize : 0),
    getExtension: (name) => (name === 'WEBGL_lose_context' ? { loseContext } : null),
  }
}

let video
let wrapper

beforeEach(() => {
  loseContext = vi.fn()
  maxTextureSize = 8192
  HTMLCanvasElement.prototype.getContext = vi.fn(() => fakeGl())
  video = document.createElement('video')
  video.requestVideoFrameCallback = vi.fn(() => 7)
  video.cancelVideoFrameCallback = vi.fn()
  document.body.append(video)
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  document.body.innerHTML = ''
})

function mountView() {
  wrapper = mount(PanoramaView, { props: { video }, attachTo: document.body })
  const canvas = wrapper.get('[data-test="player-panorama"]')
  Object.defineProperty(canvas.element, 'clientHeight', { configurable: true, value: 400 })
  return canvas
}

const view = () => wrapper.vm.view

describe('PanoramaView', () => {
  it('is a focusable application with the description of the controls', () => {
    const canvas = mountView()
    expect(canvas.attributes('tabindex')).toBe('0')
    expect(canvas.attributes('role')).toBe('application')
    expect(canvas.attributes('aria-label')).toBe(
      '360°-beeld. Sleep met de muis of gebruik de pijltjestoetsen om rond te kijken.',
    )
  })

  it('turns and zooms with the arrows, + and −', async () => {
    const canvas = mountView()
    await canvas.trigger('keydown', { key: 'ArrowRight' })
    await canvas.trigger('keydown', { key: 'ArrowUp' })
    await canvas.trigger('keydown', { key: '+' })
    expect(view()).toEqual({ yaw: 10, pitch: 10, fov: 65 })
    await canvas.trigger('keydown', { key: '-' })
    await canvas.trigger('keydown', { key: '-' })
    expect(view().fov).toBe(85)
  })

  it('zooms with the wheel without scrolling the page', () => {
    const canvas = mountView()
    const wheel = new WheelEvent('wheel', { deltaY: -100, cancelable: true })
    canvas.element.dispatchEvent(wheel)
    expect(wheel.defaultPrevented).toBe(true)
    expect(view().fov).toBe(65)
  })

  it('follows a drag without toggling, and toggles on a click', async () => {
    const canvas = mountView()
    await canvas.trigger('pointerdown', { clientX: 300, clientY: 200, button: 0, pointerId: 1 })
    await canvas.trigger('pointermove', { clientX: 100, clientY: 200, pointerId: 1 })
    await canvas.trigger('pointerup', { clientX: 100, clientY: 200, pointerId: 1 })
    expect(view().yaw).toBeCloseTo(37.5)
    expect(wrapper.emitted('toggle')).toBeUndefined()
    await canvas.trigger('pointerdown', { clientX: 100, clientY: 200, button: 0, pointerId: 1 })
    await canvas.trigger('pointerup', { clientX: 102, clientY: 201, pointerId: 1 })
    expect(wrapper.emitted('toggle')).toHaveLength(1)
  })

  it('toggles with Space', async () => {
    const canvas = mountView()
    await canvas.trigger('keydown', { key: ' ' })
    expect(wrapper.emitted('toggle')).toHaveLength(1)
  })

  it('looks forward again with resetView', async () => {
    const canvas = mountView()
    await canvas.trigger('keydown', { key: 'ArrowLeft' })
    await canvas.trigger('keydown', { key: '+' })
    wrapper.vm.resetView()
    expect(view()).toEqual(INITIAL_VIEW)
  })

  it('falls back without a WebGL context', () => {
    HTMLCanvasElement.prototype.getContext = vi.fn(() => null)
    mountView()
    expect(wrapper.emitted('fallback')).toHaveLength(1)
  })

  it('falls back when the video is wider than MAX_TEXTURE_SIZE', () => {
    maxTextureSize = 4096
    mountView()
    expect(wrapper.emitted('fallback')).toBeUndefined()
    Object.defineProperty(video, 'videoWidth', { configurable: true, value: 5760 })
    video.dispatchEvent(new Event('loadedmetadata'))
    expect(wrapper.emitted('fallback')).toHaveLength(1)
  })

  it('falls back when the context is lost', () => {
    const canvas = mountView()
    canvas.element.dispatchEvent(new Event('webglcontextlost', { cancelable: true }))
    expect(wrapper.emitted('fallback')).toHaveLength(1)
  })

  it('stops the frame callback and gives the context back on unmount', () => {
    mountView()
    expect(video.requestVideoFrameCallback).toHaveBeenCalled()
    wrapper.unmount()
    wrapper = null
    expect(video.cancelVideoFrameCallback).toHaveBeenCalledWith(7)
    expect(loseContext).toHaveBeenCalled()
  })
})
