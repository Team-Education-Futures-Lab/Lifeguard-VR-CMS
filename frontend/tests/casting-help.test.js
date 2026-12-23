import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CastingHelp from '../src/components/CastingHelp.vue'

// The explanation about casting on "Quest koppelen" (specs/017 FR-040, contracts/ui.md).

afterEach(() => {
  window.history.replaceState(null, '', '/')
  delete Element.prototype.scrollIntoView
})

const flat = (text) => text.replace(/\s+/g, ' ').trim()

describe('CastingHelp', () => {
  it('is closed by default and open with #casten', () => {
    window.history.replaceState(null, '', '/quest')
    expect(mount(CastingHelp).get('details').attributes('open')).toBeUndefined()
    window.history.replaceState(null, '', '/quest#casten')
    expect(mount(CastingHelp).get('details#casten').attributes('open')).toBeDefined()
  })

  it('comes into view with #casten only (specs/025 research R3)', () => {
    const scroll = (Element.prototype.scrollIntoView = vi.fn())
    window.history.replaceState(null, '', '/quest')
    mount(CastingHelp)
    expect(scroll).not.toHaveBeenCalled()
    window.history.replaceState(null, '', '/quest#casten')
    mount(CastingHelp)
    expect(scroll).toHaveBeenCalledOnce()
  })

  it('has the three parts and all sentences', () => {
    const text = flat(mount(CastingHelp).text())
    for (const sentence of [
      'Beeld van de Quest op het schoolscherm',
      'Wil de klas zien wat de speler in de bril ziet? Gebruik dan de castfunctie van de Quest. Daar hoef je op deze website niets voor in te stellen.',
      'Naar een tv of Chromecast',
      'Zorg dat de Quest en de tv of Chromecast op hetzelfde wifi-netwerk zitten.',
      'Druk op de Quest op de Meta-knop van de rechtercontroller om het menu te openen.',
      'Kies Casten (Cast) en kies de tv of Chromecast.',
      'Naar de laptop aan het digibord',
      'Open op de laptop in Chrome of Edge de castpagina van Meta en log in met hetzelfde Meta-account als de Quest.',
      'Kies op de Quest Casten en daarna Computer.',
      'Zet het venster op de laptop schermvullend.',
      'Lukt het niet?',
      'Schoolwifi blokkeert casten vaak. Zet dan de hotspot van een telefoon aan en verbind de Quest en de laptop allebei met die hotspot.',
      'Of sluit de Quest met een USB-kabel aan op de laptop en cast via de kabel.',
      'Voor de klassikale les zelf hebben de Quest, de laptop en de telefoons wel internet nodig.',
    ]) {
      expect(text).toContain(sentence)
    }
    expect(text).not.toMatch(/\b(API|SSE|CMS)\b/)
  })

  it('opens the cast page of Meta in a new tab', () => {
    const link = mount(CastingHelp).get('a')
    expect(link.attributes()).toMatchObject({
      href: 'https://www.oculus.com/casting',
      target: '_blank',
      rel: 'noopener noreferrer',
    })
  })
})
