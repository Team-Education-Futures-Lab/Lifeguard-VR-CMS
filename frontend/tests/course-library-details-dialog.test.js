import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import CourseLibraryDetailsDialog from '../src/components/CourseLibraryDetailsDialog.vue'
import Icon from '../src/components/Icon.vue'
import { ORIGIN_ICON } from '../src/lib/origin'

// The origin in the window of a course in the course library (specs/018 US5, FR-022, contracts/ui.md § 4).

const OWNER = { id: 4, name: 'Brandweer Noord', logoUrl: null }
const COURSE = {
  id: 40,
  name: 'Redden in open water',
  description: 'Over open water.',
  owner: OWNER,
  videoMode: 'flat',
  versionNumber: 2,
  publishedAt: '2026-11-20T09:12:00.000Z',
  stepCount: 3,
  videoCount: 1,
  thumbnailUrl: null,
  takenOver: false,
}

const mountDialog = () => mount(CourseLibraryDetailsDialog, { props: { course: COURSE }, global: { stubs: { teleport: true } } })

describe('the origin in the window of a shared course', () => {
  it('shows the globe with "Gedeeld door <organisatie>" on the first line, before the type', () => {
    const wrapper = mountDialog()
    const origin = wrapper.get('[data-test="library-origin"]')
    expect(origin.text().replace(/\s+/g, ' ')).toBe('Gedeeld door Brandweer Noord')
    const icon = origin.findComponent(Icon)
    expect(icon.props('name')).toBe(ORIGIN_ICON.shared)
    expect(icon.props('size')).toBe(18)
    const line = wrapper.get('p.owner').element
    expect(line.firstElementChild).toBe(origin.element)
    expect(line.querySelector('[data-test="video-mode"]')).not.toBe(null)
  })

  it('filters the library on the organisation when its name is clicked', async () => {
    const wrapper = mountDialog()
    const org = wrapper.get('[data-test="library-origin"] [data-test="owner"]')
    expect(org.attributes('title')).toBe('Toon alleen cursussen van Brandweer Noord')
    await org.trigger('click')
    expect(wrapper.emitted('filter-owner')).toEqual([[OWNER]])
  })
})
