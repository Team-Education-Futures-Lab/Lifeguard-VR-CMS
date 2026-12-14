import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import VideoPicker from '../src/editor/VideoPicker.vue'
import { closeVideo, player } from '../src/lib/videoPlayer'
import { docs, mountEditor } from './editorHarness'

// Searching in the video picker of the course editor, and long names that stay readable
// (specs/004 FR-014b, verbeterronde usability-test).

vi.mock('../src/api/videos', () => ({ listVideos: vi.fn() }))
const { listVideos } = await import('../src/api/videos')

const LONG_NAME = 'Verdrinkingsgevaar bij het speeleiland - recreatiebad (kijkrichting links)'
const library = [
  { id: 1, name: 'Kind onder water - peuterbad', description: null, durationSeconds: 30, thumbnailUrl: '/t/1', owner: { id: 1, name: 'Eigen org', isOwn: true } },
  { id: 2, name: LONG_NAME, description: 'Oefensituatie voor toezichthouders', durationSeconds: 40, thumbnailUrl: '/t/2', owner: { id: 2, name: 'Yonder sport en beweging', isOwn: false } },
  { id: 3, name: 'Café-scène bij het buitenbad', description: null, durationSeconds: 50, thumbnailUrl: '/t/3', owner: { id: 3, name: 'Zwembad veenendaal', isOwn: false } },
]

let harness

async function mountPicker() {
  harness = mountEditor(docs.doc(docs.video({ videoId: null, video: null })), {
    component: VideoPicker,
    props: (course) => ({ node: course.nodes[0] }),
  })
  await flushPromises()
  return harness.wrapper
}

const names = (wrapper) => wrapper.findAll('[data-test="video-option"] .name').map((n) => n.text())

beforeEach(() => listVideos.mockResolvedValue(library))
afterEach(() => harness?.wrapper.unmount())

describe('video picker search', () => {
  it('shows a search field and every video while the field is empty', async () => {
    const wrapper = await mountPicker()
    expect(wrapper.find('[data-test="video-search"]').exists()).toBe(true)
    expect(names(wrapper)).toHaveLength(3)
  })

  it('filters on name, description and owner, without case or accents', async () => {
    const wrapper = await mountPicker()
    const search = wrapper.find('[data-test="video-search"]')

    await search.setValue('PEUTERBAD')
    expect(names(wrapper)).toEqual(['Kind onder water - peuterbad'])

    await search.setValue('toezichthouders')
    expect(names(wrapper)).toEqual([LONG_NAME])

    await search.setValue('veenendaal')
    expect(names(wrapper)).toEqual(['Café-scène bij het buitenbad'])

    await search.setValue('cafe')
    expect(names(wrapper)).toEqual(['Café-scène bij het buitenbad'])
  })

  it('says so when nothing matches', async () => {
    const wrapper = await mountPicker()
    await wrapper.find('[data-test="video-search"]').setValue('glijbaan')
    expect(names(wrapper)).toEqual([])
    expect(wrapper.find('[data-test="video-search-empty"]').text()).toContain('glijbaan')
  })

  it('shows the full name, also as tooltip, and chooses the found video', async () => {
    const wrapper = await mountPicker()
    await wrapper.find('[data-test="video-search"]').setValue('speeleiland')
    const option = wrapper.find('[data-test="video-option"]')
    expect(option.find('.name').text()).toBe(LONG_NAME)
    expect(option.attributes('title')).toBe(LONG_NAME)

    await option.trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-test="video-search"]').exists()).toBe(false)
    expect(wrapper.find('.current .name').text()).toBe(LONG_NAME)
  })

  it('has no search field when the library is empty', async () => {
    listVideos.mockResolvedValue([])
    const wrapper = await mountPicker()
    expect(wrapper.find('[data-test="video-search"]').exists()).toBe(false)
  })
})

// specs/012 FR-007: a course is never mixed. Videos of the other type are listed last, switched
// off, with a reason; the step a video is chosen for does not count (decision 3).
describe('video picker: 360° and flat videos', () => {
  const MIXED = [
    { id: 1, name: 'Bad 360', description: null, durationSeconds: 30, thumbnailUrl: '/t/1', videoMode: '360', owner: { id: 1, name: 'Eigen org', isOwn: true } },
    { id: 2, name: 'Telefoon plat', description: null, durationSeconds: 40, thumbnailUrl: '/t/2', videoMode: 'flat', owner: { id: 1, name: 'Eigen org', isOwn: true } },
    { id: 3, name: 'Gedeeld plat', description: null, durationSeconds: 50, thumbnailUrl: '/t/3', videoMode: 'flat', owner: { id: 2, name: 'Zwembad B', isOwn: false } },
  ]
  const withVideo = (videoMode) => docs.video({ videoId: 17, video: { id: 17, name: 'Al gekozen', durationSeconds: 60, thumbnailUrl: '/t/17', available: true, keptByLiveVersion: false, videoMode } })

  async function mountWith(doc, nodeIndex = 0) {
    harness = mountEditor(doc, { component: VideoPicker, props: (course) => ({ node: course.nodes[nodeIndex] }) })
    await flushPromises()
    return harness.wrapper
  }

  beforeEach(() => listVideos.mockResolvedValue(MIXED))

  it('offers every video, with its type and a hint, while the course has no videos', async () => {
    const wrapper = await mountWith(docs.doc(docs.video({ videoId: null, video: null })))
    expect(names(wrapper)).toEqual(['Bad 360', 'Telefoon plat', 'Gedeeld plat'])
    expect(wrapper.findAll('[data-test="video-option"] [data-test="video-mode"]').map((p) => p.text())).toEqual(['360°', 'Plat', 'Plat'])
    expect(wrapper.find('[data-test="video-mode-hint"]').text()).toBe("Je kunt 360°-video's of platte video's kiezen. Een cursus gebruikt één soort.")
    expect(wrapper.find('[data-test="video-option-off"]').exists()).toBe(false)
  })

  it('in a 360° course lists flat videos last, switched off, with the reason; also a shared one', async () => {
    const wrapper = await mountWith(docs.doc(docs.video({ videoId: null, video: null }), withVideo('360')))
    expect(names(wrapper)).toEqual(['Bad 360'])
    const off = wrapper.findAll('[data-test="video-option-off"]')
    expect(off.map((o) => o.find('.name').text())).toEqual(['Telefoon plat', 'Gedeeld plat'])
    expect(off[0].attributes('aria-disabled')).toBe('true')
    expect(off[0].find('[data-test="video-mode"]').text()).toBe('Plat')
    expect(off[0].attributes('title')).toBe("Platte video: deze cursus gebruikt 360°-video's.")
    await off[0].trigger('click')
    await flushPromises()
    expect(harness.ed.course.nodes[0].videoId).toBeNull()
  })

  it('in a flat course switches off the 360° videos', async () => {
    const wrapper = await mountWith(docs.doc(docs.video({ videoId: null, video: null }), withVideo('flat')))
    expect(names(wrapper)).toEqual(['Telefoon plat', 'Gedeeld plat'])
    expect(wrapper.find('[data-test="video-option-off"]').attributes('title')).toBe("360°-video: deze cursus gebruikt platte video's.")
  })

  it('offers both types when the only video of the course is being replaced (decision 3)', async () => {
    const wrapper = await mountWith(docs.doc(withVideo('360')))
    await wrapper.find('.current button').trigger('click')
    expect(names(wrapper)).toEqual(['Bad 360', 'Telefoon plat', 'Gedeeld plat'])
    expect(wrapper.find('[data-test="video-option-off"]').exists()).toBe(false)
  })

  it('offers every type again after the last video is taken out', async () => {
    const wrapper = await mountWith(docs.doc(docs.video({ videoId: null, video: null }), withVideo('360')))
    expect(wrapper.findAll('[data-test="video-option-off"]')).toHaveLength(2)
    harness.ed.course.nodes[1].videoId = null
    await flushPromises()
    expect(wrapper.find('[data-test="video-option-off"]').exists()).toBe(false)
  })
})

describe('the origin icon of each choice (specs/018 US6, FR-024)', () => {
  it('shows a building with "Eigen" or a globe with the name of the organisation', async () => {
    const wrapper = await mountPicker()
    const owners = wrapper.findAll('.opt .owner')
    expect(owners.map((o) => o.text())).toEqual(['Eigen', 'Yonder sport en beweging', 'Zwembad veenendaal'])
    expect(owners.map((o) => o.get('[data-test="owner-icon"]').findComponent({ name: 'Icon' }).props('name'))).toEqual(['building', 'globe', 'globe'])
  })
})

// specs/019 US4: watch a video before choosing it, also one that cannot be chosen.
describe('video picker: play before choosing (specs/019 US4)', () => {
  const withFiles = (videos) => videos.map((v) => ({ ...v, videoMode: v.videoMode ?? '360', fileUrl: `/api/organisation/videos/${v.id}/file` }))
  const MIXED = withFiles([
    { id: 1, name: 'Bad 360', description: null, durationSeconds: 30, thumbnailUrl: '/t/1', videoMode: '360', owner: { id: 1, name: 'Eigen org', isOwn: true } },
    { id: 2, name: 'Telefoon plat', description: null, durationSeconds: 40, thumbnailUrl: '/t/2', videoMode: 'flat', owner: { id: 2, name: 'Zwembad B', isOwn: false } },
  ])
  const withVideo = docs.video({ videoId: 17, video: { id: 17, name: 'Al gekozen', durationSeconds: 60, thumbnailUrl: '/t/17', available: true, keptByLiveVersion: false, videoMode: '360' } })

  beforeEach(() => listVideos.mockResolvedValue(MIXED))
  afterEach(() => closeVideo())

  async function mountWithCourse() {
    harness = mountEditor(docs.doc(docs.video({ videoId: null, video: null }), withVideo), {
      component: VideoPicker,
      props: (course) => ({ node: course.nodes[0] }),
    })
    await flushPromises()
    return harness.wrapper
  }

  it('has a play button next to (not inside) every option, also a switched-off one', async () => {
    const wrapper = await mountWithCourse()
    const items = wrapper.findAll('.options > li').filter((li) => li.find('.opt').exists())
    expect(items).toHaveLength(2)
    for (const li of items) {
      expect(li.find('[data-test="play-video"]').exists()).toBe(true)
      expect(li.get('.opt').find('[data-test="play-video"]').exists()).toBe(false)
    }
  })

  it('plays without choosing, keeps the search, and gives the focus back to the play button', async () => {
    const wrapper = await mountWithCourse()
    const nodeBefore = harness.ed.course.nodes[0].videoId
    await wrapper.find('[data-test="video-search"]').setValue('plat')
    const off = wrapper.findAll('.options > li').find((li) => li.find('[data-test="video-option-off"]').exists())
    const play = off.get('[data-test="play-video"]')
    expect(play.attributes('aria-label')).toBe('Telefoon plat afspelen')
    document.body.append(wrapper.element)
    await play.trigger('click')
    expect(player.current).toMatchObject({
      name: 'Telefoon plat',
      videoMode: 'flat',
      fileUrl: '/api/organisation/videos/2/file',
      origin: { icon: 'globe', text: 'Zwembad B' },
    })
    expect(harness.ed.course.nodes[0].videoId).toBe(nodeBefore)
    closeVideo()
    expect(document.activeElement).toBe(play.element)
    expect(wrapper.find('[data-test="video-search"]').element.value).toBe('plat')
    expect(wrapper.find('.options').exists()).toBe(true)
  })

  it('still chooses with a click on the option itself', async () => {
    const wrapper = await mountWithCourse()
    await wrapper.get('[data-test="video-option"]').trigger('click')
    await flushPromises()
    expect(harness.ed.course.nodes[0].videoId).toBe(1)
    expect(player.current).toBeNull()
  })
})
