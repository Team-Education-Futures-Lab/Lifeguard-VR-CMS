import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { confirmAndDeleteCourse, deleteConfirmation } from '../src/lib/courseDelete'
import { ui } from '../src/lib/ui'

// One confirmation for deleting a course, in "Mijn cursussen" and in the editor (specs/018 US4,
// FR-015, data-model.md § Bevestiging bij verwijderen). The texts are those of specs/006, 009, 010 and 020.

vi.mock('../src/api/courses', () => ({ deleteCourse: vi.fn() }))
const { deleteCourse } = await import('../src/api/courses')

const ALL = 'De hele cursus “K1” wordt verwijderd, met alle blokken.'
const PUBLISHED = `${ALL} Deze cursus is gepubliceerd. Na verwijderen is hij niet meer te downloaden op de VR-brillen.`
const LIBRARY = 'Andere organisaties zien hem dan ook niet meer in de cursusbibliotheek.'
const body = (course) => deleteConfirmation({ name: 'K1', status: 'draft', visibility: 'private', receiverCount: 0, ...course }).body

describe('deleteConfirmation', () => {
  it('has the title, the button and danger of the current confirmation', () => {
    expect(deleteConfirmation({ name: 'K1', status: 'draft', visibility: 'private', receiverCount: 0 })).toEqual({
      title: 'Hele cursus verwijderen?',
      body: ALL,
      confirmLabel: 'Cursus verwijderen',
      danger: true,
    })
  })

  it('adds the sentence about the VR headsets for a published course', () => {
    expect(body({ status: 'published' })).toBe(PUBLISHED)
    expect(body({ status: 'published_changed' })).toBe(PUBLISHED)
    expect(body({ status: undefined })).toBe(ALL)
  })

  it('adds the sentence about the course library for a shared course', () => {
    expect(body({ status: 'published', visibility: 'public' })).toBe(`${PUBLISHED} ${LIBRARY}`)
    expect(body({ status: 'published_changed', visibility: 'selective' })).toBe(`${PUBLISHED} ${LIBRARY}`)
    expect(body({ status: 'published', visibility: undefined })).toBe(PUBLISHED)
  })

  it('leaves that sentence out for a course that is not published: nobody sees it yet (specs/020 FR-023)', () => {
    expect(body({ status: 'draft', visibility: 'public' })).toBe(ALL)
    expect(body({ status: undefined, visibility: 'public' })).toBe(ALL)
  })

  it('adds the sentence about the organisations that took it over', () => {
    expect(body({ receiverCount: 1 })).toBe(`${ALL} 1 organisatie heeft deze cursus overgenomen en houdt haar huidige versie.`)
    expect(body({ receiverCount: 2 })).toBe(`${ALL} 2 organisaties hebben deze cursus overgenomen en houden hun huidige versie.`)
  })

  it('puts all three sentences in this order', () => {
    expect(body({ status: 'published', visibility: 'public', receiverCount: 2 })).toBe(
      `${PUBLISHED} ${LIBRARY} 2 organisaties hebben deze cursus overgenomen en houden hun huidige versie.`,
    )
  })
})

describe('confirmAndDeleteCourse', () => {
  const course = { id: 12, name: 'K1', status: 'published', visibility: 'public', receiverCount: 1 }

  beforeEach(() => {
    ui.confirm = null
    ui.toasts.splice(0)
    deleteCourse.mockReset()
  })

  async function answer(value) {
    await flushPromises()
    expect(ui.confirm).toMatchObject(deleteConfirmation(course))
    ui.confirm.resolve(value)
  }

  it('deletes after "Cursus verwijderen" and says so', async () => {
    deleteCourse.mockResolvedValue(null)
    const result = confirmAndDeleteCourse(course)
    await answer(true)
    expect(await result).toBe(true)
    expect(deleteCourse).toHaveBeenCalledWith(12)
    expect(ui.toasts.map((toast) => toast.message)).toContainEqual('Cursus verwijderd')
  })

  it('does nothing after "Annuleren"', async () => {
    const result = confirmAndDeleteCourse(course)
    await answer(false)
    expect(await result).toBe(false)
    expect(deleteCourse).not.toHaveBeenCalled()
  })

  it('shows the message of the server when deleting fails', async () => {
    deleteCourse.mockRejectedValue(new Error('Deze cursus bestaat niet meer.'))
    const result = confirmAndDeleteCourse(course)
    await answer(true)
    expect(await result).toBe(false)
    expect(ui.toasts.map((toast) => toast.message)).toContainEqual('Deze cursus bestaat niet meer.')
  })
})
