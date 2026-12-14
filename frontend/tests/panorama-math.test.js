import { describe, expect, it } from 'vitest'
import { clampView, dragView, INITIAL_VIEW, isClick, LIMITS, stepView, viewDirectionToUv, zoomView } from '../src/lib/panorama'

// The pure maths of looking around in a 360° video (specs/019 research R5).

describe('panorama maths', () => {
  it('starts forward, in the middle of the picture, at 75°', () => {
    expect(INITIAL_VIEW).toEqual({ yaw: 0, pitch: 0, fov: 75 })
    expect(LIMITS).toMatchObject({ minFov: 30, maxFov: 100, maxPitch: 89, step: 10, clickPx: 4 })
  })

  it('keeps a view inside its limits', () => {
    expect(clampView({ yaw: 370, pitch: 120, fov: 10 })).toEqual({ yaw: 10, pitch: 89, fov: 30 })
    expect(clampView({ yaw: -10, pitch: -120, fov: 200 })).toEqual({ yaw: 350, pitch: -89, fov: 100 })
  })

  it('follows the mouse when dragging, at fov / height degrees per pixel', () => {
    const left = dragView(INITIAL_VIEW, -100, 0, 600)
    expect(left.yaw).toBeCloseTo(12.5)
    expect(left.pitch).toBe(0)
    const down = dragView(INITIAL_VIEW, 0, 60, 600)
    expect(down.pitch).toBeCloseTo(7.5)
    expect(dragView(INITIAL_VIEW, 0, 100000, 600).pitch).toBe(89)
  })

  it('steps with the arrows, + and −, always within the limits', () => {
    expect(stepView(INITIAL_VIEW, 'ArrowRight')).toEqual({ yaw: 10, pitch: 0, fov: 75 })
    expect(stepView(INITIAL_VIEW, 'ArrowLeft')).toEqual({ yaw: 350, pitch: 0, fov: 75 })
    expect(stepView(INITIAL_VIEW, 'ArrowUp')).toEqual({ yaw: 0, pitch: 10, fov: 75 })
    expect(stepView(INITIAL_VIEW, 'ArrowDown')).toEqual({ yaw: 0, pitch: -10, fov: 75 })
    expect(stepView(INITIAL_VIEW, '+')).toEqual({ yaw: 0, pitch: 0, fov: 65 })
    expect(stepView(INITIAL_VIEW, '=')).toEqual({ yaw: 0, pitch: 0, fov: 65 })
    expect(stepView(INITIAL_VIEW, '-')).toEqual({ yaw: 0, pitch: 0, fov: 85 })
    expect(stepView({ yaw: 0, pitch: 85, fov: 30 }, 'ArrowUp').pitch).toBe(89)
    expect(stepView({ yaw: 0, pitch: 0, fov: 30 }, '+').fov).toBe(30)
    expect(stepView(INITIAL_VIEW, 'a')).toBeNull()
  })

  it('zooms 10° per wheel step', () => {
    expect(zoomView(INITIAL_VIEW, 100).fov).toBe(85)
    expect(zoomView(INITIAL_VIEW, -3).fov).toBe(65)
    expect(zoomView({ ...INITIAL_VIEW, fov: 100 }, 100).fov).toBe(100)
  })

  it('maps a direction to the equirectangular picture, forward in the middle', () => {
    expect(viewDirectionToUv(0, 0)).toEqual({ u: 0.5, v: 0.5 })
    const back = viewDirectionToUv(180, 0)
    expect([0, 1].some((edge) => Math.abs(back.u - edge) < 1e-9)).toBe(true)
    expect(viewDirectionToUv(90, 0).u).toBeCloseTo(0.75)
    expect(viewDirectionToUv(0, 89).v).toBeCloseTo(0, 1)
    expect(viewDirectionToUv(0, -89).v).toBeCloseTo(1, 1)
  })

  it('counts less than 4 pixels of movement as a click', () => {
    expect(isClick(0, 0)).toBe(true)
    expect(isClick(2, 2)).toBe(true)
    expect(isClick(4, 0)).toBe(false)
    expect(isClick(3, 3)).toBe(false)
  })
})
