# Specification Quality Checklist: Verbeteringen na de handmatige controle, deel 2

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-23
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Notes

- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan`
- De vragen over FR-026 ("Overgenomen van") en FR-007 (nieuwe taken) zijn beantwoord bij `/speckit-clarify` op 2026-12-23. Er zijn
  geen open vragen meer.
- Bestandsnamen in US8 zijn het onderwerp van de eis (documenten), geen uitwerking.
- De bevindingen uit de code zijn op 2026-12-23 gecontroleerd en kloppen. Voor het plan:
  - 5.21: de vergelijking op de server laat posities weg (`backend/src/lib/courseContent.js`). In de editor tellen ze mee in
    `snapBlocks` (`frontend/src/lib/history.js`), en daarmee in `dirty`, dat naar `publishState` gaat. `snapBlocks` is ook de basis
    voor "Opslaan", "Ongedaan maken" en de vraag bij weggaan; die moeten posities blijven meetellen (FR-012).
  - Bestaande kopie: `hasCopy` zit alleen in `getLibraryCourse`, niet in `listLibraryCourses`
    (`backend/src/modules/courseLibrary/courseLibraryService.js`). De lijst laadt met een vast aantal queries; dat moet zo blijven.
    De lijst wordt één keer per bezoek aan de pagina geladen, dus na het verwijderen van een kopie klopt ze niet vanzelf (FR-019).
  - 6.10: de uitleg is een `title` in `frontend/src/components/AvailabilityMenu.vue`, gedeeld door de kaart en de editor.
  - Takenlijst: een nieuw blok krijgt bij het opslaan een andere sleutel, waardoor het formulier in de zijbalk opnieuw begint en ook
    de meldingen andere sleutels krijgen (FR-006).
