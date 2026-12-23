import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ActionLogView from '../src/views/admin/ActionLogView.vue'
import { jsonResponse } from './helpers'

describe('the log of the administrator', () => {
  it('uses the names Publiek and Privé, also in lines from before (specs/023 FR-039)', async () => {
    const entry = {
      id: 1, createdAt: '2026-12-04T10:00:00Z', administrator: 'beheer', action: 'videoUpdate', organisation: { name: 'Zwembad A' },
      details: { videoName: 'Bad', changes: { visibility: { old: 'public', new: 'private' } } },
    }
    globalThis.fetch.mockImplementation(async () => jsonResponse(200, { entries: [entry], page: 1, total: 1, pageSize: 50 }))
    const wrapper = mount(ActionLogView)
    await flushPromises()
    expect(wrapper.text()).toContain('“Bad”: beschikbaarheid: Publiek → Privé')
  })
})
