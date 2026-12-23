# Implementation Plan: Publiceerknop, titelmenu en terugknop in de cursuseditor

**Branch**: `Development` (feature `021-publish-title-menu`) | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/021-publish-title-menu/spec.md`

## Summary

Het deel van de topbar dat deel 1 liet staan, wordt vernieuwd.

1. **Publiceerknop**: status en actie in één knop met drie toestanden; slaat eerst op (R4, R5).
2. **Titelknop en titelmenu**: titel, beschrijving, beschikbaarheid, versie en verwijderen op één plek (R6).
3. **Automatisch opslaan** van titel en beschrijving, los van de blokken (R1–R3).
4. **Terugknop**: duidelijke knop, en een vraag met "Opslaan en terug" (R7).
5. **Indeling**: altijd één regel met vaste plekken (R8).

De enige wijziging op de server is een nieuw verzoek om alleen titel en beschrijving op te slaan. Er is geen migratie.
Details staan in [research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (ES modules), Vue 3.5 en Express.js 5 (bestaande stack)

**Primary Dependencies**: Vue, Vue Router, Pinia, Vue Flow en Vite (bestaand). Geen nieuwe dependencies.

**Storage**: MariaDB 11.8. Geen migratie.

**Testing**: Vitest en Vue Test Utils (frontend), Vitest (backend), Playwright (e2e, ook voor plek en hoogte)

**Target Platform**: Linux-VPS met Docker Compose; moderne desktopbrowsers vanaf 1024 px breed

**Project Type**: webapplicatie (frontend + backend)

**Performance Goals**: titel en beschrijving binnen 2 seconden na de laatste toetsaanslag opgeslagen; hooguit één
schrijfverzoek tegelijk per editor

**Constraints**: topbar één regel van 57 px; geen verschuiving van meer dan 1 px bij een andere titel of
publicatietoestand; bestaande `data-test`-namen blijven waar het onderdeel blijft

**Scale/Scope**: ongeveer 15 bronbestanden in de frontend en 2 in de backend; 19 e2e-bestanden, 9 frontendtests en 5
e2e-plannen noemen geraakte onderdelen of teksten en moeten worden nagelopen

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Toets | Uitkomst |
|----------|-------|----------|
| I. Vaste technologiestack | Vue, CSS en Express; geen nieuwe dependencies. | ✅ |
| II. Docker op één VPS | Geen wijziging aan containers of deploy. | ✅ |
| III. Video's via nginx | Niet geraakt. | ✅ |
| IV. Geen geheimen in git | Niet geraakt. | ✅ |
| V. Zachte verwijdering | Dezelfde verwijderroute; de regels voor verwijderde video's bij publiceren blijven. | ✅ |
| VI. Taalconventies | Code in het Engels, schermteksten in het Nederlands. | ✅ |
| Bronnen en domeinregels | Geen datamodelwijziging, dus geen ERD-wijziging. | ✅ |
| Ontwikkelworkflow | Spec Kit-flow, branch `Development`. | ✅ |

**Na Phase 1 (opnieuw getoetst)**: het ontwerp voegt één route toe, en geen tabellen, containers of dependencies. Geen
afwijkingen.

## Project Structure

### Documentation (this feature)

```text
specs/021-publish-title-menu/
├── plan.md              # Dit bestand
├── research.md          # Huidige werking en keuzes (R1–R9)
├── data-model.md        # Afgeleide toestanden; geen datamodelwijziging
├── quickstart.md        # Tests en handmatige controle
├── contracts/
│   ├── api.md           # PUT /courses/:id/details
│   └── ui.md            # Topbar, menu's, vensters, teksten en data-test
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
backend/
├── src/modules/courses/courseRoutes.js         # PUT /courses/:id/details
├── src/modules/courses/courseService.js        # saveDetails
├── src/lib/courseDraft.js                      # controle van draftVersionNumber delen, alleen als dat nodig is
└── tests/integration/courseDetails.test.js     # nieuw

frontend/src/
├── App.vue                                     # bevestigingsvenster: derde keuze, Escape, focus
├── api/courses.js                              # saveCourseDetails
├── lib/
│   ├── autosave.js                             # nieuw: wachttijd, volgorde, flush
│   ├── history.js                              # snapBlocks: alleen blokken
│   ├── publication.js                          # publishState met teksten en kleuren
│   └── ui.js                                   # extraLabel
├── components/
│   ├── AvailabilityBadge.vue                   # prop decorative
│   ├── DescriptionField.vue                    # prop placeholder
│   └── Icon.vue                                # potlood en pijl naar links
└── editor/
    ├── context.js                              # cursusgegevens los van blokken, publiceren na opslaan
    ├── CourseEditor.vue                        # indeling, terugknop, publiceerstroom; oude pop-up weg
    ├── PublishButton.vue                       # nieuw, vervangt PublishMenu.vue
    ├── PublishMenu.vue                         # weg
    ├── PublishDialog.vue                       # zonder keuze voor beschikbaarheid
    ├── UnpublishDialog.vue                     # nieuwe teksten
    ├── CourseMenu.vue                          # titelknop en titelmenu
    ├── AvailabilityButton.vue                  # Escape op het eigen element
    └── CourseAvailabilityDialog.vue            # alleen nog met een gekozen status

frontend/tests/                                 # bijgewerkt en nieuw
e2e/helpers/sharing.js                          # publiceren en delen via de nieuwe knoppen
e2e/tests/021-publish-title-menu/               # nieuw
docs/backlog.md, docs/e2e plans/                # bij het afronden
```

`PublicationStatus.vue`, `lib/origin.js` en `OriginIcon.vue` blijven, want de bibliotheken gebruiken ze.

**Structure Decision**: de bestaande webapplicatie. Pure regels staan in `frontend/src/lib/`, en wat alleen de editor gebruikt in
`editor/`.

## Volgorde van bouwen

1. **Basis**: cursusgegevens en blokken splitsen (R2), het bevestigingsvenster (R7) en de iconen.
2. **US2**: eerst de backend, dan `autosave.js`, dan titelmenu met de twee velden. De oude pop-up verdwijnt hier.
3. **US1**: `publishState`, de publiceerknop, de publiceerstroom en de vensters. Deze stap gebruikt het opslaan uit stap 2.
4. **US3**: beschikbaarheid, versie, herkomst en verwijderen in het titelmenu; pas daarna de prullenbak weg.
5. **US4**: terugknop en de vraag bij het verlaten.
6. **US5**: vaste indeling en meting op vier breedtes.
7. **Afronden**: oude teksten, bestaande tests, e2e-plannen, backlog en alle tests.

## Risico's

- **Deel 1 is nog niet gecommit**: dit werk raakt dezelfde bestanden. Commit deel 1 eerst, zodat beide apart te bekijken zijn.
- **Gelijktijdig opslaan**: automatisch opslaan, "Opslaan" en publiceren raken hetzelfde concept. De ene rij uit R3 is
  het belangrijkste om te testen, met trage en mislukte antwoorden.
- **Ruimte op 1024 px**: rond 160 px voor de titel is krap (R8). Meet dit vroeg met een proefindeling.
- **"Bijwerken" zonder bevestiging**: een misklik zet meteen een nieuwe versie op de bril. Dat is een bewuste keuze (Clarifications);
  terugdraaien kan door de oude inhoud te herstellen en opnieuw bij te werken.
- **Ctrl+Z in tekstvelden**: `DescriptionField` zet de waarde zelf terug in het veld. Controleer in een echte browser dat de
  eigen geschiedenis van het veld dan blijft werken.
- **Gedeeld bevestigingsvenster**: de aanpassing geldt voor het hele CMS. Bestaande aanroepen moeten hetzelfde antwoord krijgen.

## Complexity Tracking

Geen schendingen van de constitution; niets te verantwoorden.
