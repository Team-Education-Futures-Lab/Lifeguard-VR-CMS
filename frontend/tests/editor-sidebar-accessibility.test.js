import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { listVideos } from '../src/api/videos'
import { useUploads } from '../src/stores/uploads'
import { mountCanvas } from './canvasHarness'
import { docs, s } from './editorHarness'
import { fakeFile } from './tusMock'

// Names, keyboard and no colour alone in the panel and on the canvas (specs/022 FR-009, FR-020, FR-030 – FR-032).

vi.mock('tus-js-client', async () => (await import('./tusMock')).tusModule())
vi.mock('../src/api/videos', async () => (await import('./tusMock')).videosModule())

let wrapper
afterEach(() => wrapper?.unmount())

const VIDEOS = [{ id: 1, name: 'Bad', description: null, durationSeconds: 30, thumbnailUrl: '/t/1', videoMode: '360', owner: { id: 1, name: 'Eigen', isOwn: true } }]

async function open(type) {
  vi.mocked(listVideos).mockResolvedValue(VIDEOS)
  const question = docs.question({ isStart: true })
  question.answers.push({ id: 5001, answerText: 'Bellen', isCorrect: false, nextStepId: null })
  const video = docs.video({ videoId: null, video: null })
  const harness = mountCanvas(docs.doc(question, video))
  wrapper = harness.wrapper
  harness.ed.select(s(type === 'video' ? video.id : question.id))
  await flushPromises()
  if (type === 'video') {
    await useUploads().addFiles([fakeFile('nieuw.mp4')])
    await flushPromises()
  }
}

describe.each(['question', 'video'])('the panel of a %s block, with the canvas', (type) => {
  it('gives every button with only an icon a name', async () => {
    await open(type)
    const unnamed = wrapper.findAll('button').filter((b) => !b.text() && !b.attributes('aria-label'))
    expect(unnamed.map((b) => b.html())).toEqual([])
    // An icon button also explains itself when pointed at; "Sluiten" is as it was.
    const iconOnly = wrapper.findAll('aside.panel button').filter((b) => !b.text() && b.attributes('aria-label') !== 'Sluiten')
    expect(iconOnly.length).toBeGreaterThan(0)
    expect(iconOnly.every((b) => b.attributes('title'))).toBe(true)
  })

  it('lets every control be reached with Tab', async () => {
    await open(type)
    const controls = [...wrapper.get('aside.panel').element.querySelectorAll('button, input:not([hidden]), textarea, select')]
    expect(controls.length).toBeGreaterThan(4)
    expect(controls.filter((el) => el.tabIndex < 0)).toEqual([])
    // Nothing else reacts to a click without being a real control.
    expect(wrapper.findAll('aside.panel [role="button"]')).toEqual([])
  })
})

describe('without colour', () => {
  it('right and wrong differ in mark and radio, and the block type is in words', async () => {
    await open('question')
    const rows = wrapper.findAll('[data-test="answer-row"]')
    expect(rows.map((r) => r.get('[data-test="answer-mark"]').findComponent({ name: 'Icon' }).props('name'))).toEqual(['check', 'x', 'x'])
    expect(rows.map((r) => r.get('input[type="radio"]').element.checked)).toEqual([true, false, false])
    expect(wrapper.get('aside.panel h2').text()).toBe('Vraagblok')
    await wrapper.get('[data-test="target"]').trigger('click')
    const names = wrapper.findAll('[data-test="block-option"]').map((o) => o.attributes('aria-label'))
    expect(names).toEqual(['Geen volgend onderdeel', 'Videoblok: Kies een video', 'Vraagblok: Wat doe je?. Dit is hetzelfde blok']) // specs/027 US7
  })
})
