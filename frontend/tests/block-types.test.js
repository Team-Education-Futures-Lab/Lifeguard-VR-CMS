import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import BlockTypeIcon from '../src/components/BlockTypeIcon.vue'
import { BLOCK_TYPES, blockName } from '../src/lib/blockTypes'

// One name, colour and icon per block type (specs/022 FR-001, FR-019, research R2).

describe('the block types', () => {
  it('have a name, a name for a new block, an icon and the colours of the canvas', () => {
    expect(BLOCK_TYPES.video).toEqual({ label: 'Videoblok', newLabel: 'Nieuw videoblok', icon: 'film', color: 'var(--brand)', ink: 'var(--brand-ink)' })
    expect(BLOCK_TYPES.question).toEqual({ label: 'Vraagblok', newLabel: 'Nieuw vraagblok', icon: 'question', color: 'var(--brand-2)', ink: 'var(--brand-2-ink)' })
  })

  it('name a block with its type and its content', () => {
    expect(blockName({ type: 'video', videoId: 3 }, { 3: { name: 'Zwembad' } })).toBe('Videoblok: Zwembad')
    expect(blockName({ type: 'question', question: 'Wat doe je?' })).toBe('Vraagblok: Wat doe je?')
    expect(blockName({ type: 'video', videoId: null })).toBe('Videoblok: Kies een video')
  })
})

describe('BlockTypeIcon', () => {
  it.each(['video', 'question'])('shows the icon of a %s block in its colour, hidden for screen readers', (type) => {
    const wrapper = mount(BlockTypeIcon, { props: { type } })
    expect(wrapper.attributes('data-block-type')).toBe(type)
    expect(wrapper.attributes('aria-hidden')).toBe('true')
    expect(wrapper.attributes('style')).toContain(BLOCK_TYPES[type].color)
    expect(wrapper.attributes('style')).toContain(BLOCK_TYPES[type].ink)
    expect(wrapper.findComponent({ name: 'Icon' }).props('name')).toBe(BLOCK_TYPES[type].icon)
  })
})
