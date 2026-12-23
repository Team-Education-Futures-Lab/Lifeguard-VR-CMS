# Implementation Plan: Duidelijke topbar in de cursuseditor

**Branch**: `Development` (feature `020-editor-topbar`) | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/020-editor-topbar/spec.md`

## Summary

Het deel van de topbar rechts van de publiceerknop wordt opnieuw ingedeeld. De publiceerknop en alles links
daarvan veranderen niet (R1).

1. **Opslaan**: "Opslaan", altijd groen (R7).
2. **Beschikbaarheid**: een eigen knop met icoon, tekst en kleur, ook te wijzigen vóór het publiceren (R3–R5).
3. **Verwijderen**: prullenbak links, na de beschikbaarheidsknop, met teksten over de hele cursus.
4. **Indeling**: undo, redo, "nog te doen" en opslaan tegen de rechterkant (R6).
5. **Canvas**: "Canvas ordenen" bij de zoomknoppen; alleen nog de weergave "Canvas + paneel" (R8, R9).

De enige wijziging op de server is dat de beschikbaarheid ook mag wijzigen als de cursus niet live is.
Details staan in [research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (ES modules), Vue 3.5 en Express.js (bestaande stack)

**Primary Dependencies**: Vue, Vue Router, Pinia, Vue Flow en Vite (bestaand). Geen nieuwe dependencies.

**Storage**: MariaDB 11.8. Geen migratie; `Course.visibility` staat al standaard op `private`.

**Testing**: Vitest en Vue Test Utils (frontend), Vitest (backend), Playwright (e2e, ook voor plek en hoogte)

**Target Platform**: Linux-VPS met Docker Compose; moderne desktopbrowsers vanaf 1024 px breed

**Project Type**: webapplicatie (frontend + backend)

**Performance Goals**: geen extra verzoeken

**Constraints**: topbar niet hoger dan nu; geen verschuiving van meer dan 1 px bij opslaan,
"nog te doen" en beschikbaarheid; publiceerknop en alles links daarvan ongewijzigd; bestaande sneltoetsen en
`data-test`-namen blijven waar het onderdeel blijft

**Scale/Scope**: ongeveer 10 bronbestanden in de frontend en 3 in de backend; minstens 18 e2e-bestanden noemen
een weergave en moeten worden nagelopen

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Toets | Uitkomst |
|----------|-------|----------|
| I. Vaste technologiestack | Vue, CSS en Express; geen nieuwe dependencies. | ✅ |
| II. Docker op één VPS | Geen wijziging aan containers of deploy. | ✅ |
| III. Video's via nginx | Niet geraakt. | ✅ |
| IV. Geen geheimen in git | Niet geraakt. | ✅ |
| V. Zachte verwijdering | Dezelfde verwijderroute; alleen teksten veranderen. | ✅ |
| VI. Taalconventies | Code in het Engels, schermteksten in het Nederlands. De drie iconen krijgen Engelse bestandsnamen. | ✅ |
| Bronnen en domeinregels | Geen datamodelwijziging, dus geen ERD-wijziging. | ✅ |
| Ontwikkelworkflow | Spec Kit-flow, branch `Development`. | ✅ |

**Na Phase 1 (opnieuw getoetst)**: het ontwerp voegt geen tabellen, containers of dependencies toe. Geen
afwijkingen.

## Project Structure

### Documentation (this feature)

```text
specs/020-editor-topbar/
├── plan.md              # Dit bestand
├── research.md          # Huidige werking en keuzes (R1–R10)
├── data-model.md        # Afgeleide statussen; geen datamodelwijziging
├── quickstart.md        # Tests en handmatige controle
├── contracts/
│   ├── api.md           # Beschikbaarheid vóór het publiceren
│   └── ui.md            # Topbar, vensters, teksten en data-test
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
backend/
├── src/modules/courses/courseService.js        # changeAvailability zonder live-eis
├── src/modules/courses/courseRoutes.js         # commentaar
├── src/lib/errors.js                           # courseNotLive weg
└── tests/integration/courseAvailabilityChange.test.js

frontend/src/
├── styles.css                                  # .btn-save
├── assets/availability/                        # private.svg, selective.svg, public.svg (van de gebruiker)
├── lib/
│   ├── availability.js                         # nieuw: naam, icoon en kleur per status
│   ├── courseDelete.js                         # nieuwe teksten
│   └── editorPreference.js                     # weg
├── components/
│   ├── AvailabilityBadge.vue                   # nieuw, herbruikbaar
│   └── AvailabilityPicker.vue                  # namen en uitleg voor cursussen
└── editor/
    ├── CourseEditor.vue                        # indeling rechts van de publiceerknop, opslaan
    ├── context.js                              # één weergave
    ├── AvailabilityButton.vue                  # nieuw
    ├── CourseAvailabilityDialog.vue            # ook vóór publiceren
    ├── CompletenessStatus.vue                  # vinkje of rode cirkel
    ├── CanvasEditor.vue                        # "Canvas ordenen", alleen het paneel
    └── OverviewList.vue, RouteTree.vue, NodeModal.vue   # weg

frontend/tests/                                 # bijgewerkt en nieuw
e2e/helpers/course.js                           # openCourse zonder weergavekeuze
e2e/tests/020-editor-topbar/                    # nieuw
docs/backlog.md, docs/usability-testomgeving.md # bij het afronden
```

**Structure Decision**: de bestaande webapplicatie. Pure regels staan in `frontend/src/lib/`. De herbruikbare
badge staat in `components/`, en wat alleen de editor gebruikt in `editor/`.

## Volgorde van bouwen

1. **Basis**: één weergave (R8) met de e2e-helper.
2. **US1**: opslaan; de kopregel in de "nog te doen"-lijst verdwijnt hier ook, want die noemt de oude knop.
3. **US2**: eerst de backend, dan `availability.js` en `AvailabilityBadge`, dan de knop en het venster.
4. **US3**: verwijderen, met de zin over andere organisaties die van R3 afhangt.
5. **US5 en US6**: indicator en "Canvas ordenen".
6. **US4**: de definitieve indeling en meting. Meet de huidige hoogte vóór stap 1, als vergelijking.
7. **Afronden**: oude teksten, e2e-plannen, backlog en alle tests.

## Risico's

- **Aangeleverde iconen**: ze staan in `frontend/src/assets/iconen/` onder Nederlandse namen, met PNG's en
  voorbeeldknoppen die deze feature niet gebruikt. Alleen de drie SVG's en de licentie gaan mee naar
  `assets/availability/`.
- **Twee regels blijft mogelijk**: met een lange titel en status kan de topbar op smallere schermen nog over
  twee regels lopen, zoals nu. De meting vergelijkt daarom met de situatie vóór deze feature.
- **Tests van "Canvas" en "Lijst"**: tests die alleen die weergaven dekken, vervallen. Wat ze nog meer
  controleren, moet via het paneel getest blijven.

## Complexity Tracking

Geen schendingen van de constitution; niets te verantwoorden.
