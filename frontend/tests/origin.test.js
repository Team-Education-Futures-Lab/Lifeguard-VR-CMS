import { describe, expect, it } from 'vitest'
import { ORIGIN_ICON, courseOrigin, videoOrigin } from '../src/lib/origin'
import { ORIGIN_ICON as CARD_ORIGIN_ICON } from '../src/lib/courseCard'
import { basedOnText } from '../src/lib/courseReference'

// One source for the origin icons of courses and videos (specs/018 data-model.md § Herkomst, research R6).

describe('origin', () => {
  it('has one icon per kind of origin', () => {
    expect(ORIGIN_ICON).toEqual({ own: 'building', copy: 'copy', takenOver: 'link', shared: 'globe' })
    expect(CARD_ORIGIN_ICON).toBe(ORIGIN_ICON)
  })

  it('gives "Eigen" with the building for an own course', () => {
    expect(courseOrigin({ basedOn: null })).toEqual({ kind: 'own', icon: 'building', text: 'Eigen' })
    expect(courseOrigin({})).toEqual({ kind: 'own', icon: 'building', text: 'Eigen' })
  })

  it('gives "Gebaseerd op …" with the copy icon for an own copy', () => {
    const basedOn = { courseName: 'Redden', ownerName: 'Brandweer Noord' }
    expect(courseOrigin({ basedOn })).toEqual({ kind: 'copy', icon: 'copy', text: basedOnText(basedOn) })
    expect(courseOrigin({ basedOn }).text).toBe('Gebaseerd op Redden van Brandweer Noord')
  })

  it('gives the building for an own video and the globe for a video of another organisation', () => {
    expect(videoOrigin({ isOwn: true, name: 'Eigen club' })).toEqual({ kind: 'own', icon: 'building', text: 'Eigen' })
    expect(videoOrigin({ isOwn: false, name: 'Zwemclub West' })).toEqual({ kind: 'shared', icon: 'globe', text: 'Zwemclub West' })
  })
})
