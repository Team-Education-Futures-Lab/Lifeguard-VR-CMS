import { describe, expect, it } from 'vitest'
import { publishState } from '../src/lib/publication'

// The state of the publish button (specs/021 data-model.md § Toestand van de publiceerknop).

const OFF = { state: 'off', status: 'Niet gepubliceerd', action: 'Publiceren', background: '#18191c', color: '#fff' }
const OUTDATED = { state: 'outdated', status: 'Niet bijgewerkt', action: 'Bijwerken', background: '#f2a81d', color: '#241800' }
const CURRENT = { state: 'current', status: 'Alles bijgewerkt', action: 'Gepubliceerd', background: '#135a63', color: '#fff' }

describe('publishState', () => {
  it.each([
    ['draft', false, OFF],
    ['draft', true, OFF],
    ['published_changed', false, OUTDATED],
    ['published_changed', true, OUTDATED],
    ['published', true, OUTDATED],
    ['published', false, CURRENT],
  ])('%s with unsaved changes %s', (status, dirty, expected) => {
    expect(publishState({ status, dirty })).toEqual(expected)
  })
})
