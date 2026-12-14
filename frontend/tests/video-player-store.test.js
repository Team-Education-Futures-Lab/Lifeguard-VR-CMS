import { afterEach, describe, expect, it } from 'vitest'
import { closeVideo, isPlayerOpen, openVideo, originForOwner, player } from '../src/lib/videoPlayer'

// The one player of the CMS (specs/019 data-model.md § Spelerstoestand, research R6).

const video = (extra = {}) => ({
  name: 'Strand',
  videoMode: '360',
  fileUrl: '/api/organisation/videos/4/file',
  origin: { icon: 'building', text: 'Eigen' },
  ...extra,
})

afterEach(() => {
  closeVideo()
  document.body.innerHTML = ''
})

describe('videoPlayer store', () => {
  it('opens a video with its opener', () => {
    const button = document.createElement('button')
    openVideo(video({ thumbnailUrl: '/t', id: 4 }), button)
    expect(player.current).toEqual({
      name: 'Strand',
      videoMode: '360',
      fileUrl: '/api/organisation/videos/4/file',
      origin: { icon: 'building', text: 'Eigen' },
    })
    expect(player.opener).toBe(button)
    expect(isPlayerOpen()).toBe(true)
  })

  it('does nothing while a video is open (FR-008) or without a fileUrl', () => {
    openVideo(video())
    openVideo(video({ name: 'Ander' }))
    expect(player.current.name).toBe('Strand')
    closeVideo()
    openVideo(video({ fileUrl: undefined }))
    expect(player.current).toBeNull()
    expect(isPlayerOpen()).toBe(false)
  })

  it('closes and gives the focus back to the opener while it is still in the page', () => {
    const button = document.createElement('button')
    document.body.append(button)
    openVideo(video(), button)
    closeVideo()
    expect(player.current).toBeNull()
    expect(player.opener).toBeNull()
    expect(document.activeElement).toBe(button)
  })

  it('does not focus an opener that left the page', () => {
    const button = document.createElement('button')
    const focus = []
    button.addEventListener('focus', () => focus.push(true))
    openVideo(video(), button)
    closeVideo()
    expect(focus).toEqual([])
  })
})

describe('originForOwner', () => {
  it('uses videoOrigin for organisations', () => {
    expect(originForOwner({ id: 1, name: 'A', isOwn: true })).toEqual({ kind: 'own', icon: 'building', text: 'Eigen' })
    expect(originForOwner({ id: 2, name: 'Zwemclub West', isOwn: false })).toEqual({ kind: 'shared', icon: 'globe', text: 'Zwemclub West' })
  })

  it('gives only the name, without icon, to the administrator', () => {
    expect(originForOwner({ id: 2, name: 'Zwemclub West', deleted: false }, { admin: true })).toEqual({ icon: null, text: 'Zwemclub West' })
  })
})
