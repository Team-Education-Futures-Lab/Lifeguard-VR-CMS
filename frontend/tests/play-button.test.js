import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h } from 'vue'
import PlayButton from '../src/components/PlayButton.vue'
import { closeVideo, player } from '../src/lib/videoPlayer'

// The play button (specs/019 contracts/ui.md § Afspeelknop, research R8).

const VIDEO = {
  id: 4,
  name: 'Strand',
  videoMode: '360',
  fileUrl: '/api/organisation/videos/4/file',
  owner: { id: 2, name: 'Zwemclub West', isOwn: false },
}

afterEach(() => {
  closeVideo()
  document.body.innerHTML = ''
})

describe('PlayButton', () => {
  it('has the tooltip, the name of the video and the size', () => {
    const wrapper = mount(PlayButton, { props: { video: VIDEO, size: 'small' } })
    const button = wrapper.get('[data-test="play-video"]')
    expect(button.attributes('title')).toBe('Afspelen')
    expect(button.attributes('aria-label')).toBe('Strand afspelen')
    expect(button.classes()).toContain('small')
    expect(mount(PlayButton, { props: { video: VIDEO } }).get('button').classes()).toContain('large')
  })

  it('opens the player with the video and the button as opener', async () => {
    const wrapper = mount(PlayButton, { props: { video: VIDEO }, attachTo: document.body })
    await wrapper.get('button').trigger('click')
    expect(player.current).toEqual({
      name: 'Strand',
      videoMode: '360',
      fileUrl: '/api/organisation/videos/4/file',
      origin: { kind: 'shared', icon: 'globe', text: 'Zwemclub West' },
    })
    expect(player.opener).toBe(wrapper.get('button').element)
  })

  it('gives the administrator the organisation without icon', async () => {
    const wrapper = mount(PlayButton, { props: { video: { ...VIDEO, owner: { id: 2, name: 'Zwemclub West', deleted: false } }, admin: true } })
    await wrapper.get('button').trigger('click')
    expect(player.current.origin).toEqual({ icon: null, text: 'Zwemclub West' })
  })

  it('stops click, pointerdown and mousedown from reaching the parent', async () => {
    const seen = []
    const Parent = {
      render: () =>
        h('div', { onClick: () => seen.push('click'), onPointerdown: () => seen.push('pointerdown'), onMousedown: () => seen.push('mousedown') }, [
          h(PlayButton, { video: VIDEO }),
        ]),
    }
    const wrapper = mount(Parent)
    const button = wrapper.get('button')
    await button.trigger('pointerdown')
    await button.trigger('mousedown')
    await button.trigger('click')
    expect(seen).toEqual([])
  })

  it('renders nothing without fileUrl', () => {
    const wrapper = mount(PlayButton, { props: { video: { ...VIDEO, fileUrl: undefined } } })
    expect(wrapper.find('button').exists()).toBe(false)
  })
})
