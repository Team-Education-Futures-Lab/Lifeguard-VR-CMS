# Implementation Plan: Kleine verbeteringen na de gebruikerstest

**Branch**: `Development` (feature `025-usability-improvements`) | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/025-usability-improvements/spec.md`

## Summary

1. **Quest koppelen**: twee kolommen, scannen als eerste stap, geen "Kopiëren" en geen "CMS" (R1–R3).
2. **Nieuwe cursus**: de server maakt geen voorbeeld meer aan; het lege canvas toont een hint (R4–R6).
3. **Inlogscherm**: een tip en een duidelijke knop voor beheerders (R7).
4. **Organisatie**: een oogje bij het wachtwoord en een opvallend vak over het doorgeven (R8, R9).

Alleen onderdeel 2 raakt de server. Er is geen migratie en geen nieuwe route. Details staan in [research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (ES modules), Vue 3.5 en Express (bestaande stack)

**Primary Dependencies**: Vue, Vue Router, Vue Flow en Knex (bestaand). Geen nieuwe dependencies.

**Storage**: MariaDB 11.8. Geen schemawijziging; een nieuwe cursus krijgt geen onderdelen meer.

**Testing**: Vitest en Vue Test Utils (frontend), Vitest (backend), Playwright (e2e)

**Target Platform**: Linux-VPS met Docker Compose; moderne browsers, ook op 375 px breed

**Project Type**: webapplicatie (frontend + backend)

**Performance Goals**: geen nieuwe; er komen geen verzoeken bij

**Constraints**: QR-code blijft 348 px; alles van "Quest koppelen" past in 1366 × 650; de onderdelen blijven los van elkaar

**Scale/Scope**: 7 bestaande en 2 nieuwe bronbestanden

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Toets | Uitkomst |
|----------|-------|----------|
| I. Vaste technologiestack | Vue, Express en CSS. Geen nieuwe dependencies. | ✅ |
| II. Docker op één VPS | Geen wijziging aan containers of deploy. | ✅ |
| III. Video's via nginx | Niet geraakt. | ✅ |
| IV. Geen geheimen in git | Opgeslagen wachtwoorden blijven gehasht en worden nooit opgehaald; het oogje toont alleen net ingetypte tekst. | ✅ |
| V. Zachte verwijdering | Niet geraakt. | ✅ |
| VI. Taalconventies | Code in het Engels, schermteksten in het Nederlands. | ✅ |
| Bronnen en domeinregels | Geen datamodelwijziging, dus geen ERD-wijziging. NFR-03 (eenvoudige taal) is de aanleiding. Gewijzigde eisen van oudere specs staan in de spec. | ✅ |
| Ontwikkelworkflow | Spec Kit-flow, branch `Development`. | ✅ |

**Na Phase 1 (opnieuw getoetst)**: het ontwerp voegt geen routes, tabellen, containers of dependencies toe. Alles blijft ✅.

## Project Structure

### Documentation (this feature)

```text
specs/025-usability-improvements/
├── plan.md              # Dit bestand
├── research.md          # Huidige werking en keuzes (R1–R9)
├── data-model.md        # Inhoud van een nieuwe cursus en toestand op het scherm
├── quickstart.md        # Tests en handmatige controle per onderdeel
├── contracts/
│   └── ui.md            # Indeling, teksten en data-test
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
# US1 Quest koppelen
frontend/src/views/QuestLinkView.vue            # twee kolommen, nieuwe uitleg, kopiëren weg
frontend/src/components/CastingHelp.vue         # "CMS" weg, zelf in beeld scrollen

# US2 Nieuwe cursus
backend/src/modules/courses/courseRepository.js # insertCourse zonder voorbeeld
frontend/src/editor/CanvasEditor.vue            # hint op het lege canvas

# US3 Inlogscherm
frontend/src/views/LoginView.vue                # tip en knop
frontend/src/components/Icon.vue                # icoon `admin`

# US4 Organisatie
frontend/src/components/PasswordInput.vue       # nieuw: veld met oogje
frontend/src/components/HandoverWarning.vue     # nieuw: vak met de waarschuwing
frontend/src/views/admin/OrganisationFormView.vue

# Tests en documentatie
frontend/tests/                                 # bijgewerkt en nieuw
backend/tests/integration/courseCrud.test.js, courseCopyVideos.test.js
e2e/helpers/course.js                           # voorbeeld als testinhoud (R6)
e2e/tests/004, 005                              # begin van een nieuwe cursus
e2e/tests/025-usability-improvements/           # nieuw, één bestand per onderdeel
specs/005, 013, 017                             # gewijzigde eisen, per onderdeel
```

**Structure Decision**: de bestaande webapplicatie. Geen bronbestand hoort bij twee onderdelen, dus elk onderdeel kan apart
gebouwd, getest en opgeleverd worden.

## Volgorde van bouwen

De volgorde is vrij. Voorstel, op prioriteit:

1. **US1**: `QuestLinkView` en `CastingHelp`, met de e2e-test voor de hoogte.
2. **US2**: eerst de e2e-helper (R6), dan de server en de hint.
3. **US3**: het icoon, de tip en de knop.
4. **US4**: `PasswordInput`, `HandoverWarning` en het formulier.
5. **Afronden**: alle tests en de quickstart.

De eisen in oudere specs worden aangepast bij het onderdeel dat ze verandert.

## Risico's

- **Past niet op een laptop**: er is berekend 24 px speling, en 36 px met minder ruimte boven de titel. Een ander lettertype
  kan dat opeten; de e2e-test op 1366 × 650 bewaakt het.
- **Veel tests rekenen op het voorbeeld**: pas de e2e-helper en de server in dezelfde stap aan, anders falen ongeveer 30
  bestanden tegelijk. Draai voor US2 de hele e2e-suite.
- **Oude cursussen met het voorbeeld**: blijven bestaan. Testers kunnen het voorbeeld dus nog tegenkomen in een oude cursus.
- **Zichtbaar wachtwoord**: iemand kan meekijken. Daarom begint het veld altijd verborgen.

## Complexity Tracking

Geen schendingen van de constitution; niets te verantwoorden.
