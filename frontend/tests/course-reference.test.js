import { describe, expect, it } from 'vitest'
import {
  COPY_NOT_SHARED,
  HAS_COPY_HINT,
  basedOnText,
  copyConfirmation,
  losingReceiversQuestion,
  newVersionLabel,
  noticeCountLabel,
  receiversSentence,
  videoModeChangeText,
  withdrawnCardText,
  withdrawnText,
} from '../src/lib/courseReference'

// Texts for taken-over courses (specs/010 contracts/ui.md).

const ref = (changes) => ({ version: { versionNumber: 2 }, newVersion: null, notice: false, withdrawn: null, ...changes })

describe('withdrawnText', () => {
  it.each([
    ['unpublished', 'De eigenaar heeft deze cursus ingetrokken. Jullie houden versie 2.'],
    ['course_deleted', 'De eigenaar heeft deze cursus verwijderd. Jullie houden versie 2.'],
    ['no_access', 'De eigenaar deelt deze cursus niet meer met jullie. Jullie houden versie 2.'],
    ['owner_deleted', 'De eigenaar van deze cursus bestaat niet meer. Jullie houden versie 2.'],
  ])('%s', (withdrawn, text) => {
    expect(withdrawnText(ref({ withdrawn }))).toBe(text)
  })

  it('is empty when not withdrawn', () => {
    expect(withdrawnText(ref({}))).toBe('')
  })
})

// The card names no version (specs/024 FR-018); the window does.
describe('withdrawnCardText', () => {
  it('has the reason without a version number', () => {
    expect(withdrawnCardText(ref({ withdrawn: 'no_access' }))).toBe('De eigenaar deelt deze cursus niet meer met jullie. Jullie houden de huidige versie.')
    expect(withdrawnCardText(ref({}))).toBe('')
  })
})

describe('newVersionLabel', () => {
  it('is the notice, or the quiet text after keeping the version', () => {
    expect(newVersionLabel(ref({ newVersion: { versionNumber: 3 }, notice: true }))).toBe('Nieuwe versie beschikbaar')
    expect(newVersionLabel(ref({ newVersion: { versionNumber: 3 }, notice: false }))).toBe('Nieuwere versie beschikbaar')
    expect(newVersionLabel(ref({}))).toBe('')
  })
})

describe('sentences for the owner', () => {
  it('counts receivers in singular and plural', () => {
    expect(receiversSentence(0)).toBe('')
    expect(receiversSentence(1)).toBe('1 organisatie heeft deze cursus overgenomen en houdt haar huidige versie.')
    expect(receiversSentence(2)).toBe('2 organisaties hebben deze cursus overgenomen en houden hun huidige versie.')
    expect(losingReceiversQuestion(1)).toBe('1 organisatie heeft deze cursus overgenomen. Die houdt de huidige versie, maar krijgt geen nieuwe versies meer.')
    expect(losingReceiversQuestion(3)).toBe('3 organisaties hebben deze cursus overgenomen. Die houden hun huidige versie, maar krijgen geen nieuwe versies meer.')
  })

  it('labels the notice counter', () => {
    expect(noticeCountLabel(1)).toBe('1 cursus met een nieuwe versie')
    expect(noticeCountLabel(2)).toBe('2 cursussen met een nieuwe versie')
  })
})

describe('copy texts (specs/011)', () => {
  const reference = { name: 'Redden', owner: { name: 'Zwembad A' }, version: { versionNumber: 2 } }

  it('basedOnText', () => {
    expect(basedOnText({ courseName: 'Redden', ownerName: 'Zwembad A' })).toBe('Gebaseerd op Redden van Zwembad A')
    expect(basedOnText(null)).toBe('')
  })

  it('copyConfirmation is short and names the owner (specs/024 FR-009)', () => {
    expect(copyConfirmation(reference)).toEqual({
      title: 'Cursus aanpassen',
      body: 'Deze cursus is van Zwembad A. Wil je hem aanpassen, dan maak je een eigen kopie.',
      confirmLabel: 'Kopie maken',
    })
  })

  it('hint and sharing texts', () => {
    expect(HAS_COPY_HINT).toBe('Jullie hebben al een aangepaste kopie van deze cursus.')
    expect(COPY_NOT_SHARED).toBe('Een aangepaste cursus is alleen voor jouw organisatie en kan niet gedeeld worden.')
  })
})

describe('videoModeChangeText (specs/012 FR-016a)', () => {
  it('names a change of type of the new version, and nothing otherwise', () => {
    expect(videoModeChangeText(ref({ videoMode: '360', newVersion: { versionNumber: 3, videoMode: 'flat' } }))).toBe(
      "Let op: de nieuwe versie gebruikt platte video's in plaats van 360°-video's.",
    )
    expect(videoModeChangeText(ref({ videoMode: 'flat', newVersion: { versionNumber: 3, videoMode: '360' } }))).toBe(
      "Let op: de nieuwe versie gebruikt 360°-video's in plaats van platte video's.",
    )
    expect(videoModeChangeText(ref({ videoMode: '360', newVersion: { versionNumber: 3, videoMode: '360' } }))).toBe('')
    // A version without videos counts as 360°.
    expect(videoModeChangeText(ref({ videoMode: null, newVersion: { versionNumber: 3, videoMode: '360' } }))).toBe('')
    expect(videoModeChangeText(ref({ videoMode: 'flat' }))).toBe('')
  })
})
