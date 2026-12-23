import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import AvailabilityBadge from '../src/components/AvailabilityBadge.vue'
import ActionLogView from '../src/views/admin/ActionLogView.vue'
import { jsonResponse } from './helpers'

async function mountLog(...allDetails) {
  const entries = allDetails.map((details, i) => ({
    id: i + 1, createdAt: '2026-12-04T10:00:00Z', administrator: 'beheer', action: 'videoUpdate', organisation: { name: 'Zwembad A' }, details,
  }))
  globalThis.fetch.mockImplementation(async () => jsonResponse(200, { entries, page: 1, total: entries.length, pageSize: 50 }))
  const wrapper = mount(ActionLogView)
  await flushPromises()
  return wrapper
}
const visibility = (from, to) => ({ visibility: { old: from, new: to } })

describe('the log of the administrator', () => {
  it('uses the names Publiek and Privé, also in lines from before (specs/023 FR-039)', async () => {
    const wrapper = await mountLog({ videoName: 'Bad', changes: visibility('public', 'private') })
    expect(wrapper.text()).toContain('“Bad”: beschikbaarheid: Publiek → Privé')
  })

  it('shows the badges of the old and the new availability, between the other changes (specs/026 FR-038)', async () => {
    const wrapper = await mountLog(
      { videoName: 'Bad', changes: visibility('private', 'public') },
      {
        videoName: 'Bad',
        changes: { ...visibility('public', 'selective'), name: { old: 'Oud', new: 'Bad' }, accessOrganisations: { old: [], new: ['Zwembad B'] } },
      },
      { videoName: 'Bad', changes: { description: true } },
    )
    const cells = wrapper.findAll('tbody tr').map((row) => row.findAll('td').at(-1))
    expect(cells.map((c) => c.findAllComponents(AvailabilityBadge).map((b) => b.props('visibility')))).toEqual([['private', 'public'], ['public', 'selective'], []])
    expect(cells.map((c) => c.text())).toEqual([
      '“Bad”: beschikbaarheid: Privé → Publiek',
      '“Bad”: naam: Oud → Bad, beschikbaarheid: Publiek → Selectief, organisaties: Zwembad B',
      '“Bad”: beschrijving gewijzigd',
    ])
  })
})
