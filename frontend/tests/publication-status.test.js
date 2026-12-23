import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import PublicationStatus from '../src/components/PublicationStatus.vue'
import { formatPublishedAt, statusLabel } from '../src/lib/publication'

// The publication status as text (specs/006 FR-018, FR-019, contracts/ui.md § Status, research R13).

const TZ = { timeZone: 'Europe/Amsterdam' }

describe('formatPublishedAt', () => {
  it('writes date and time in Dutch', () => {
    expect(formatPublishedAt('2026-11-23T13:05:00.000Z', TZ)).toBe('23 november 2026 om 14:05')
  })
})

describe('statusLabel', () => {
  // Without version, date or type on the Quests (specs/024 FR-018).
  it.each([
    ['draft', { title: 'Concept', dot: '' }],
    ['published', { title: 'Gepubliceerd', dot: 'live' }],
    ['published_changed', { title: 'Gepubliceerd · wijzigingen nog niet gepubliceerd', dot: 'changed' }],
  ])('%s', (status, label) => {
    expect(statusLabel(status)).toEqual(label)
  })
})

describe('PublicationStatus', () => {
  it('shows the status as text, with the API value as data-status and the text as tooltip', () => {
    const wrapper = mount(PublicationStatus, { props: { status: 'published_changed' } })
    const root = wrapper.get('[data-test="publication-status"]')
    expect(root.attributes('data-status')).toBe('published_changed')
    expect(root.text()).toBe('Gepubliceerd · wijzigingen nog niet gepubliceerd')
    expect(root.attributes('title')).toBe('Gepubliceerd · wijzigingen nog niet gepubliceerd')
  })
})
