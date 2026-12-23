# Implementation Plan: Verbeteringen na de handmatige controle, deel 2

**Branch**: `Development` (feature `027-editor-library-improvements`) | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/027-editor-library-improvements/spec.md`

## Summary

1. **Takenlijst in de zijbalk**: de editor onthoudt de taken van het moment van openen; opgeloste taken krijgen een vinkje op dezelfde regel
   (R1).
2. **Publiceerknop**: een aparte vergelijking zonder posities bepaalt of de knop oranje wordt; opslaan en ongedaan maken veranderen niet (R2).
3. **Bestaande kopie**: de lijst met publieke cursussen krijgt `hasCopy`; een gevuld label op de kaart en een melding bij de overneemknop
   (R3, R4).
4. **Herkomst**: overal alleen het icoon en de naam; de betekenis blijft voor schermlezers (R5).
5. **Uitleg bij een kopie**: een eigen, snelle tooltip in plaats van het `title`-attribuut (R6).
6. **Titelknop en titelmenu**: potlood en beschikbaarheid eruit (R7).
7. **"Gaat naar"**: het eigen blok onderaan, met uitleg (R8).
8. **Administratie**: controledocument, backlog en de gewijzigde eisen in oudere specs.

Alleen onderdeel 3 raakt de server, met één extra veld in een bestaand antwoord. Er is geen migratie en geen nieuwe route. Details staan in
[research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (ES modules), Vue 3.5 en Express 5 (bestaande stack)

**Primary Dependencies**: Vue, Vue Router, Pinia, Vue Flow en Knex (bestaand). Geen nieuwe dependencies.

**Storage**: MariaDB 11.8. Geen schemawijziging; of er een kopie is, volgt uit `Course.parentCourseId`.

**Testing**: Vitest en Vue Test Utils (frontend), Vitest met een testdatabase (backend), Playwright (e2e, ook voor verspringen en snelheid)

**Target Platform**: Linux-VPS met Docker Compose; moderne browsers, de bibliotheek vanaf 375 px breed

**Project Type**: webapplicatie (frontend + backend)

**Performance Goals**: uitleg binnen 0,2 seconde; één extra query voor de hele lijst met publieke cursussen, die binnen de bestaande grens
van 2 seconden voor 200 cursussen blijft; typen in de editor wordt niet merkbaar trager

**Constraints**: 0 px verspringen door de takenlijst; de overneemknop blijft op zijn plek; niets over kopieën naar de eigenaar

**Scale/Scope**: ongeveer 21 bestaande en 2 nieuwe bronbestanden, 2 documenten en de eisen in 10 oudere specs

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Toets | Uitkomst |
|----------|-------|----------|
| I. Vaste technologiestack | Vue, Express en Knex. Geen nieuwe dependencies. | ✅ |
| II. Docker op één VPS | Geen wijziging aan containers of deploy. | ✅ |
| III. Video's via nginx | Niet geraakt. | ✅ |
| IV. Geen geheimen in git | Geen nieuwe instellingen. Tests gebruiken de bestaande testaccounts. | ✅ |
| V. Zachte verwijdering | Een verwijderde kopie telt niet mee; er wordt niets verwijderd. | ✅ |
| VI. Taalconventies | Code, velden en commentaar in het Engels; schermteksten en documenten in het Nederlands. | ✅ |
| Bronnen en domeinregels | Geen datamodelwijziging, dus geen ERD-wijziging. NFR-03 is de aanleiding. Gewijzigde eisen van oudere specs staan in de spec. | ✅ |
| Ontwikkelworkflow | Spec Kit-flow, branch `Development`. Werkwijze voor UI-specs uit CLAUDE.md. | ✅ |

**Na Phase 1 (opnieuw getoetst)**: het ontwerp voegt één veld toe aan een bestaand antwoord, en geen tabellen, routes, containers of
dependencies. Alles blijft ✅.

## Project Structure

### Documentation (this feature)

```text
specs/027-editor-library-improvements/
├── plan.md              # Dit bestand
├── research.md          # Nagekeken bevindingen en keuzes (R1–R9)
├── data-model.md        # Toestand op het scherm en hasCopy
├── quickstart.md        # Tests per onderdeel, laten zien, en daarna alles
├── contracts/
│   ├── api.md           # hasCopy in de lijst
│   └── ui.md            # Teksten, knoppen en data-test
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
# US1 Takenlijst in de zijbalk
frontend/src/lib/taskList.js                     # nieuw: regels uit onthouden en huidige taken
frontend/src/editor/context.js                   # openBlock, vernieuwen; ook US2
frontend/src/editor/Inspector.vue                # :key die opslaan overleeft
frontend/src/editor/NodeEditForm.vue             # de lijst; ook US7

# US2 Publiceerknop
frontend/src/lib/history.js                      # snapContent
frontend/src/editor/context.js                   # contentDirty
frontend/src/editor/PublishButton.vue

# US3 Bestaande kopie
backend/src/modules/courses/courseRepository.js          # één regel voor "eigen kopie van"
backend/src/modules/courseLibrary/courseLibraryService.js # hasCopy in loadLibrary
frontend/src/views/CourseLibraryView.vue                 # stil opnieuw ophalen
frontend/src/library/DiscoverTab.vue                     # label
frontend/src/library/TakenOverTab.vue                    # als een collega al een kopie maakte
frontend/src/components/CourseLibraryDetailsDialog.vue   # melding; ook US4
frontend/src/lib/courseReference.js                      # teksten; ook US4

# US4 Herkomst
frontend/src/lib/origin.js, courseCard.js
frontend/src/components/CourseCard.vue, TakenOverCourseDialog.vue
frontend/src/editor/CourseMenu.vue               # ook US6

# US5 Uitleg bij een kopie
frontend/src/components/QuickTooltip.vue         # nieuw
frontend/src/components/AvailabilityMenu.vue

# US6 Titelknop en titelmenu
frontend/src/editor/CourseMenu.vue, CourseEditor.vue
frontend/src/editor/AvailabilityButton.vue       # alleen commentaar

# US7 "Gaat naar"
frontend/src/editor/BlockSelect.vue, NodeEditForm.vue

# US8 Administratie
docs/handmatige-controle-ui-specs.md, docs/backlog.md

# Tests en oudere specs
frontend/tests/, backend/tests/integration/      # bijgewerkt en nieuw, zie research R9
e2e/tests/                                       # bijgewerkt
e2e/tests/027-editor-library-improvements/       # nieuw
specs/005, 010, 011, 015, 016, 018, 020, 021, 022, 024   # gewijzigde eisen, per onderdeel
```

**Structure Decision**: de bestaande webapplicatie. Vier bestanden horen bij twee onderdelen: `context.js` (US1, US2), `NodeEditForm.vue` (US1,
US7), `CourseLibraryDetailsDialog.vue` (US3, US4) en `CourseMenu.vue` (US4, US6). Die onderdelen worden na elkaar gebouwd.

## Volgorde van bouwen

1. **US1**: de takenlijst.
2. **US2**: ook in `context.js`.
3. **US3**: eerst de server met tests, dan de kaart en het venster.
4. **US4**: de herkomst.
5. **US5**: de snelle uitleg.
6. **US6**: na US4, want beide raken het titelmenu.
7. **US7**: na US1, in hetzelfde formulier.
8. **US8, deel 1**: nieuwe teksten in het controledocument, nog niet afgevinkt, en de backlog.
9. **Laten zien**: het resultaat en feedback, tot er geen feedback meer is.
10. **Na akkoord**: de hele testsuite en lint, dan **US8, deel 2**: afvinken wat is goedgekeurd.

De eisen in oudere specs worden aangepast bij het onderdeel dat ze verandert.

## Risico's

- **Spec 026 staat nog open**: goedkeuring en de hele testsuite moeten nog. Beide specs raken `CourseCard.vue` en de cursusbibliotheek.
  Rond 026 liefst eerst af.
- **Een nieuwe taak valt minder op**: ze staat niet in de zijbalk (keuze bij clarify). Beoordelen bij het laten zien.
- **Lege plek na overnemen**: waar de melding over de kopie stond, blijft ruimte tot het venster sluit, zodat de knop niet verspringt.
- **Het icoon alleen zegt minder**: gedeeld, overgenomen en kopie verschillen op de kaart alleen nog in icoon. Aanvaard in de spec.
- **Twee soorten tooltips**: de snelle en de gewone zien er anders uit. Alleen de uitleg bij een kopie wordt snel; de rest is buiten de spec.
- **CI**: een push start de hele testsuite. Push daarom pas na het akkoord.

## Complexity Tracking

Geen schendingen van de constitution; niets te verantwoorden.
