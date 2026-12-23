import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../src/api/client'
import { deleteVideo, getVideo, listVideos, updateVideo } from '../src/api/videos'
import { ui } from '../src/lib/ui'
import { useUploads } from '../src/stores/uploads'
import VideosView from '../src/views/VideosView.vue'

vi.mock('tus-js-client', async () => (await import('./tusMock')).tusModule())
vi.mock('../src/api/videos', async () => (await import('./tusMock')).videosModule())
vi.mock('../src/lib/videoPreview', () => ({ createPreview: vi.fn(async () => null) }))

const OWN = { id: 3, name: 'Zwembad A', isOwn: true }
const OTHER = { id: 4, name: 'Brandweer Academie Noord', isOwn: false }

const VIDEOS = [
  {
    id: 2, name: 'Zwembad overzicht', description: 'Overzicht van het diepe bad.\nGeschikt als start.',
    durationSeconds: 95, fileSizeBytes: 3221225472, uploadedAt: '2026-10-22T09:14:03Z',
    thumbnailUrl: '/api/organisation/videos/2/thumbnail', owner: OWN, visibility: 'public', videoMode: '360',
  },
  {
    id: 1, name: 'Duikplank', description: null,
    durationSeconds: 3723, fileSizeBytes: 52428800, uploadedAt: '2026-10-20T08:00:00Z',
    thumbnailUrl: '/api/organisation/videos/1/thumbnail', owner: OWN, visibility: 'private', videoMode: 'flat',
  },
  {
    id: 7, name: 'Rookontwikkeling', description: 'Brand in de keuken',
    durationSeconds: 300, fileSizeBytes: 1048576000, uploadedAt: '2026-10-21T10:00:00Z',
    thumbnailUrl: '/api/organisation/videos/7/thumbnail', owner: OTHER, videoMode: 'flat',
  },
]

let pinia
let wrapper
afterEach(() => wrapper?.unmount())
beforeEach(() => {
  pinia = createPinia()
  setActivePinia(pinia)
  vi.mocked(listVideos).mockReset().mockResolvedValue(VIDEOS)
  vi.mocked(deleteVideo).mockReset().mockResolvedValue(null)
  vi.mocked(updateVideo).mockReset().mockImplementation(async (id, changes) => ({ ...VIDEOS.find((v) => v.id === id), ...changes }))
  vi.mocked(getVideo).mockReset().mockImplementation(async (id) => VIDEOS.find((v) => v.id === id))
  ui.toasts.length = 0
  ui.confirm = null
})

async function mountView() {
  wrapper = mount(VideosView, { global: { plugins: [pinia], stubs: { Teleport: true } }, attachTo: document.body })
  await flushPromises()
  return wrapper
}

const cardNames = (wrapper) => wrapper.findAll('[data-test="video"] [data-test="name"]').map((n) => n.text())
const cardOf = (wrapper, name) => wrapper.findAll('[data-test="video"]').find((c) => c.find('[data-test="name"]').text() === name)

describe('video library view', () => {
  it('is called "Videobibliotheek" (specs/016 FR-001)', async () => {
    await mountView()
    expect(wrapper.get('h1').text()).toBe('Videobibliotheek')
  })

  it('shows thumbnail, name, duration and size per video, sorted by name', async () => {
    await mountView()
    expect(cardNames(wrapper)).toEqual(['Duikplank', 'Rookontwikkeling', 'Zwembad overzicht'])
    const card = cardOf(wrapper, 'Zwembad overzicht')
    const img = card.find('img')
    expect(img.attributes('src')).toBe('/api/organisation/videos/2/thumbnail')
    expect(img.attributes('loading')).toBe('lazy')
    expect(card.text()).toContain('00:01:35')
    expect(card.text()).toContain('3,0 GB')
    expect(card.text()).not.toContain('22-10-2026')
    expect(cardOf(wrapper, 'Duikplank').text()).toContain('01:02:03')
    expect(cardOf(wrapper, 'Duikplank').text()).toContain('50,0 MB')
  })

  it('marks other organisations with a coloured pill and own videos with a neutral one (FR-009)', async () => {
    await mountView()
    const ownPill = cardOf(wrapper, 'Zwembad overzicht').find('[data-test="owner"]')
    expect(ownPill.text()).toBe('Eigen')
    expect(ownPill.classes()).toEqual(expect.arrayContaining(['pill', 'own']))
    expect(ownPill.element.tagName).toBe('SPAN')

    const other = cardOf(wrapper, 'Rookontwikkeling')
    const otherPill = other.find('[data-test="owner"]')
    expect(otherPill.text()).toBe('Brandweer Academie Noord')
    expect(otherPill.classes()).toEqual(expect.arrayContaining(['pill', 'other']))
    expect(otherPill.attributes('title')).toBe("Toon alleen video's van Brandweer Academie Noord")
  })

  it('has the drop zone before the videos, also in an empty library', async () => {
    const first = await mountView()
    const zone = first.get('[data-test="drop-zone"]').element
    expect(zone.compareDocumentPosition(first.get('[data-test="video"]').element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    first.unmount()
    vi.mocked(listVideos).mockResolvedValue([])
    await mountView()
    expect(wrapper.find('[data-test="drop-zone"]').exists()).toBe(true)
    expect(wrapper.text()).toContain("Er staan nog geen video's in de bibliotheek.")
    expect(wrapper.find('[data-test="toolbar"]').exists()).toBe(false)
    expect(wrapper.findAll('button').filter((b) => b.text() === 'Video toevoegen')).toHaveLength(0)
    // The file picker belongs to VideoUploader.vue.
    expect(wrapper.find('input[type="file"]').exists()).toBe(false)
  })

  it('reloads the list when an upload was added to the library', async () => {
    await mountView()
    expect(listVideos).toHaveBeenCalledTimes(1)
    useUploads().addedCount++
    await flushPromises()
    expect(listVideos).toHaveBeenCalledTimes(2)
  })

  it('has no play button', async () => {
    await mountView()
    expect(wrapper.text()).not.toMatch(/afspelen/i)
  })
})

describe('search, filter and sort (FR-023 – FR-026)', () => {
  it('has the toolbar with the default choices', async () => {
    await mountView()
    expect(wrapper.find('[data-test="search"]').attributes('placeholder')).toBe('Zoeken op naam, beschrijving of organisatie')
    expect(wrapper.find('[data-test="ownership-all"]').attributes('aria-pressed')).toBe('true')
    const options = wrapper.findAll('[data-test="sort"] option').map((o) => o.text())
    expect(options).toEqual([
      'Naam (A–Z)', 'Naam (Z–A)',
      'Langste eerst', 'Kortste eerst', 'Grootste eerst', 'Kleinste eerst',
    ])
    expect(wrapper.find('[data-test="sort"]').element.value).toBe('name-asc')
  })

  it('searches name, description and owner without asking the API', async () => {
    await mountView()
    await wrapper.find('[data-test="search"]').setValue('keuken')
    expect(cardNames(wrapper)).toEqual(['Rookontwikkeling'])
    await wrapper.find('[data-test="search"]').setValue('brandweer')
    expect(cardNames(wrapper)).toEqual(['Rookontwikkeling'])
    expect(listVideos).toHaveBeenCalledTimes(1)
  })

  it('filters and sorts together', async () => {
    await mountView()
    await wrapper.find('[data-test="ownership-own"]').trigger('click')
    await wrapper.find('[data-test="sort"]').setValue('longest')
    expect(cardNames(wrapper)).toEqual(['Duikplank', 'Zwembad overzicht'])
    await wrapper.find('[data-test="ownership-others"]').trigger('click')
    expect(cardNames(wrapper)).toEqual(['Rookontwikkeling'])
  })

  it('shows "Geen video\'s gevonden" and clears search and filter', async () => {
    await mountView()
    await wrapper.find('[data-test="ownership-others"]').trigger('click')
    await wrapper.find('[data-test="search"]').setValue('bestaat niet')
    expect(wrapper.find('[data-test="no-results"]').text()).toContain("Geen video's gevonden")

    await wrapper.findAll('button').find((b) => b.text() === 'Zoekterm en filter wissen').trigger('click')
    expect(wrapper.find('[data-test="search"]').element.value).toBe('')
    expect(cardNames(wrapper)).toHaveLength(3)
  })
})

describe('filter on an organisation (FR-025b)', () => {
  const MORE = [
    ...VIDEOS,
    {
      id: 9, name: 'Reddingsoefening', description: null, durationSeconds: 60, fileSizeBytes: 1000,
      uploadedAt: '2026-10-19T10:00:00Z', thumbnailUrl: '/api/organisation/videos/9/thumbnail',
      owner: { id: 5, name: 'Zwembad B', isOwn: false },
    },
    {
      id: 8, name: 'Brand in het trappenhuis', description: null, durationSeconds: 400, fileSizeBytes: 1000,
      uploadedAt: '2026-10-18T10:00:00Z', thumbnailUrl: '/api/organisation/videos/8/thumbnail', owner: OTHER,
    },
  ]
  const chip = (wrapper) => wrapper.find('[data-test="owner-filter"]')

  beforeEach(() => {
    vi.mocked(listVideos).mockResolvedValue(MORE)
  })

  it('filters on the organisation of a clicked pill', async () => {
    await mountView()
    expect(chip(wrapper).exists()).toBe(false)
    await cardOf(wrapper, 'Rookontwikkeling').find('[data-test="owner"]').trigger('click')

    expect(cardNames(wrapper)).toEqual(['Brand in het trappenhuis', 'Rookontwikkeling'])
    expect(chip(wrapper).text()).toContain('Organisatie: Brandweer Academie Noord')
    expect(chip(wrapper).attributes('aria-label')).toBe('Filter op Brandweer Academie Noord wissen')
    expect(getVideo).not.toHaveBeenCalled()
  })

  it('works together with search, sort and the own/others filter', async () => {
    await mountView()
    await cardOf(wrapper, 'Rookontwikkeling').find('[data-test="owner"]').trigger('click')
    await wrapper.find('[data-test="sort"]').setValue('longest')
    expect(cardNames(wrapper)).toEqual(['Brand in het trappenhuis', 'Rookontwikkeling'])
    await wrapper.find('[data-test="search"]').setValue('keuken')
    expect(cardNames(wrapper)).toEqual(['Rookontwikkeling'])
    await wrapper.find('[data-test="search"]').setValue('')
    await wrapper.find('[data-test="ownership-own"]').trigger('click')
    expect(wrapper.find('[data-test="no-results"]').exists()).toBe(true)
  })

  it('removes only the organisation filter when the chip is clicked', async () => {
    await mountView()
    await wrapper.find('[data-test="search"]').setValue('brand')
    await cardOf(wrapper, 'Rookontwikkeling').find('[data-test="owner"]').trigger('click')
    await chip(wrapper).trigger('click')

    expect(chip(wrapper).exists()).toBe(false)
    expect(wrapper.find('[data-test="search"]').element.value).toBe('brand')
    expect(cardNames(wrapper)).toEqual(['Brand in het trappenhuis', 'Rookontwikkeling'])
  })

  it('is cleared by "Zoekterm en filter wissen"', async () => {
    await mountView()
    await cardOf(wrapper, 'Reddingsoefening').find('[data-test="owner"]').trigger('click')
    await wrapper.find('[data-test="search"]').setValue('bestaat niet')
    await wrapper.findAll('button').find((b) => b.text() === 'Zoekterm en filter wissen').trigger('click')
    expect(chip(wrapper).exists()).toBe(false)
    expect(cardNames(wrapper)).toHaveLength(5)
  })

  it('does nothing when the neutral "Eigen" pill is clicked', async () => {
    await mountView()
    await cardOf(wrapper, 'Duikplank').find('[data-test="owner"]').trigger('click')
    expect(chip(wrapper).exists()).toBe(false)
    expect(cardNames(wrapper)).toHaveLength(5)
  })
})

describe('deleting a video', () => {
  it('asks for confirmation and does nothing when cancelled', async () => {
    await mountView()
    await cardOf(wrapper, 'Zwembad overzicht').find('[data-test="delete"]').trigger('click')
    expect(ui.confirm).toMatchObject({
      title: 'Video verwijderen?',
      body: '“Zwembad overzicht” verdwijnt uit de videobibliotheek.',
      confirmLabel: 'Verwijderen',
    })
    ui.confirm.resolve(false)
    await flushPromises()
    expect(deleteVideo).not.toHaveBeenCalled()
  })

  it('deletes after confirmation, shows a toast and does not load the list again', async () => {
    await mountView()
    await cardOf(wrapper, 'Zwembad overzicht').find('[data-test="delete"]').trigger('click')
    ui.confirm.resolve(true)
    await flushPromises()
    expect(deleteVideo).toHaveBeenCalledWith(2)
    expect(ui.toasts.map((t) => t.message)).toContain('Video verwijderd')
    expect(cardNames(wrapper)).toEqual(['Duikplank', 'Rookontwikkeling'])
    expect(listVideos).toHaveBeenCalledTimes(1)
  })

  it('moves the focus to the next card, else the one before it, else the drop zone', async () => {
    const mine = VIDEOS.map((v) => ({ ...v, owner: OWN, visibility: 'private' }))
    vi.mocked(listVideos).mockResolvedValue(mine)
    await mountView()
    async function remove(name) {
      const button = cardOf(wrapper, name).find('[data-test="delete"]')
      button.element.focus()
      await button.trigger('click')
      ui.confirm.resolve(true)
      await flushPromises()
    }
    await remove('Rookontwikkeling')
    expect(cardOf(wrapper, 'Zwembad overzicht').element.contains(document.activeElement)).toBe(true)
    await remove('Zwembad overzicht')
    expect(cardOf(wrapper, 'Duikplank').element.contains(document.activeElement)).toBe(true)
    await remove('Duikplank')
    expect(document.activeElement).toBe(wrapper.get('[data-test="choose-files"]').element)
  })
})

describe('changing a video on its card (specs/023 research R8)', () => {
  const field = (name) => wrapper.get(`[data-test="${name}-input"]`)
  async function start(name, text) {
    await cardOf(wrapper, name).get('[data-test="edit-name"]').trigger('click')
    await field('name').setValue(text)
  }
  async function leave() {
    await field('name').trigger('focusout')
    await flushPromises()
  }

  it('puts the answer in the list without loading it again, and keeps search and sort', async () => {
    await mountView()
    await wrapper.get('[data-test="search"]').setValue('d')
    await wrapper.get('[data-test="sort"]').setValue('name-desc')
    await start('Duikplank', 'Zwemduik')
    await leave()
    expect(updateVideo).toHaveBeenCalledWith(1, { name: 'Zwemduik' })
    expect(cardNames(wrapper)).toEqual(['Zwemduik', 'Zwembad overzicht', 'Rookontwikkeling'])
    expect(wrapper.get('[data-test="search"]').element.value).toBe('d')
    expect(listVideos).toHaveBeenCalledTimes(1)
  })

  it('leaves the focus in the field that opens', async () => {
    await mountView()
    const opener = cardOf(wrapper, 'Duikplank').get('[data-test="edit-name"]')
    opener.element.focus()
    await opener.trigger('click')
    await flushPromises()
    expect(document.activeElement).toBe(field('name').element)
  })

  it('takes only the changed field from the answer', async () => {
    await mountView()
    vi.mocked(updateVideo).mockResolvedValue({ ...VIDEOS[1], name: 'Plank', description: 'oud', visibility: 'public' })
    await start('Duikplank', 'Plank')
    await leave()
    const card = cardOf(wrapper, 'Plank')
    expect(card.text()).not.toContain('oud')
    expect(card.get('[data-test="availability-button"]').attributes('title')).toBe('Beschikbaarheid: Privé')
  })

  it('moves the card after saving, and the focus goes with it, without being marked (specs/026 FR-010, FR-011)', async () => {
    await mountView()
    await start('Duikplank', 'Zzz')
    await field('name').trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(cardNames(wrapper)).toEqual(['Rookontwikkeling', 'Zwembad overzicht', 'Zzz'])
    expect(document.activeElement).toBe(cardOf(wrapper, 'Zzz').get('[data-test="edit-name"]').element)
    expect(document.documentElement.hasAttribute('data-unmarked')).toBe(true)
  })

  it('keeps every card in its place and the typed text while a new upload comes in', async () => {
    await mountView()
    await start('Zwembad overzicht', 'Half get')
    vi.mocked(listVideos).mockResolvedValue([{ ...VIDEOS[1], id: 20, name: 'Aaa' }, ...VIDEOS])
    useUploads().addedCount++
    await flushPromises()
    expect(field('name').element.value).toBe('Half get')
    expect(wrapper.findAll('[data-test="video"]').at(-1).text()).toContain('Aaa')
    await field('name').trigger('keydown', { key: 'Escape' })
    expect(cardNames(wrapper)[0]).toBe('Aaa')
  })

  it('ignores a list that was asked before the change', async () => {
    await mountView()
    let answer
    vi.mocked(listVideos).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
    useUploads().addedCount++
    await start('Duikplank', 'Plank')
    await leave()
    vi.mocked(listVideos).mockResolvedValue(VIDEOS.map((v) => (v.id === 1 ? { ...v, name: 'Plank' } : v)))
    answer(VIDEOS)
    await flushPromises()
    expect(cardNames(wrapper)).toContain('Plank')
    expect(cardNames(wrapper)).not.toContain('Duikplank')
    expect(listVideos).toHaveBeenCalledTimes(3)
  })

  it('takes a video away that a colleague removed, and says so once', async () => {
    await mountView()
    vi.mocked(updateVideo).mockRejectedValue(new ApiError(404, 'not_found', 'Niet gevonden.'))
    await start('Duikplank', 'Plank')
    await leave()
    expect(cardNames(wrapper)).toEqual(['Rookontwikkeling', 'Zwembad overzicht'])
    expect(ui.toasts.map((t) => t.message)).toEqual(['Deze video is niet meer beschikbaar.'])
  })

  it('shows the new icon after changing the availability', async () => {
    await mountView()
    const card = () => cardOf(wrapper, 'Duikplank')
    await card().get('[data-test="availability-button"]').trigger('click')
    await card().get('[data-test="pick-public"]').trigger('click')
    await flushPromises()
    expect(card().get('[data-test="availability-button"]').attributes('title')).toBe('Beschikbaarheid: Publiek')
  })
})

describe('type of a video: 360° or flat (specs/012 FR-011)', () => {
  it('shows "360°" or "Plat" on every card', async () => {
    await mountView()
    expect(cardOf(wrapper, 'Zwembad overzicht').find('[data-test="video-mode"]').text()).toBe('360°')
    expect(cardOf(wrapper, 'Duikplank').find('[data-test="video-mode"]').text()).toBe('Plat')
    expect(cardOf(wrapper, 'Rookontwikkeling').find('[data-test="video-mode"]').text()).toBe('Plat')
  })

  it('filters on the type, together with the own/others filter, and clears it with the other filters', async () => {
    await mountView()
    expect(wrapper.findAll('[data-test="video-mode-filter"] option').map((o) => o.text())).toEqual(['Alle soorten', '360°', 'Plat'])
    await wrapper.find('[data-test="video-mode-filter"]').setValue('flat')
    expect(cardNames(wrapper).sort()).toEqual(['Duikplank', 'Rookontwikkeling'])
    await wrapper.find('[data-test="ownership-own"]').trigger('click')
    expect(cardNames(wrapper)).toEqual(['Duikplank'])
    await wrapper.find('[data-test="video-mode-filter"]').setValue('360')
    await wrapper.find('[data-test="ownership-others"]').trigger('click')
    expect(wrapper.find('[data-test="no-results"]').exists()).toBe(true)
    await wrapper.findAll('button').find((b) => b.text() === 'Zoekterm en filter wissen').trigger('click')
    expect(wrapper.find('[data-test="video-mode-filter"]').element.value).toBe('all')
    expect(cardNames(wrapper)).toHaveLength(3)
  })
})
