# Implementation Plan: Cursusbibliotheek: duidelijk overnemen en beschikbaarheid op de card

**Branch**: `Development` (feature `024-course-library-cards`) | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/024-course-library-cards/spec.md`

## Summary

1. **Overnemen** start direct. Eén knop toont bezig, gelukt (groen, korte animatie) of mislukt met uitleg (R1–R4).
2. **Aanpassen** van een overgenomen cursus toont de korte melding met "Kopie maken" (R8).
3. **Beschikbaarheid** staat als knop op de card van eigen cursussen, met het menu en de vragen uit de cursuseditor (R5).
4. **Card**: versie, datum en "bewerkt" verdwijnen; labels en aantallen staan apart (R6, R7).

Alleen de frontend verandert: geen migratie, geen nieuwe route en geen wijziging op de server. Details staan in
[research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (ES modules), Vue 3.5 (bestaande stack)

**Primary Dependencies**: Vue, Pinia en Vue Router (bestaand). Geen nieuwe dependencies.

**Storage**: MariaDB 11.8. Geen wijziging.

**Testing**: Vitest en Vue Test Utils (frontend), Playwright (e2e). De backendtests blijven ongewijzigd.

**Target Platform**: Linux-VPS met Docker Compose; moderne browsers, ook op 375 px breed

**Project Type**: webapplicatie (frontend + backend)

**Performance Goals**: de knop reageert direct op een klik; de animatie duurt hooguit 600 ms; een wijziging op een card laadt de lijst
niet opnieuw

**Constraints**: rechten blijven op de server afgedwongen; cards in een rij even hoog; geen beweging bij "minder beweging"

**Scale/Scope**: 15 bronbestanden in de frontend, waarvan 3 nieuw; ongeveer 6 bestaande testbestanden en 12 e2e-bestanden noemen
geraakte teksten of onderdelen

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Toets | Uitkomst |
|----------|-------|----------|
| I. Vaste technologiestack | Vue en CSS. Geen nieuwe dependencies. | ✅ |
| II. Docker op één VPS | Geen wijziging aan containers of deploy. | ✅ |
| III. Video's via nginx | Niet geraakt. | ✅ |
| IV. Geen geheimen in git | Niet geraakt. | ✅ |
| V. Zachte verwijdering | Niet geraakt. | ✅ |
| VI. Taalconventies | Code in het Engels, schermteksten in het Nederlands. | ✅ |
| Bronnen en domeinregels | Geen datamodelwijziging, dus geen ERD-wijziging. FR-12 blijft gelden: overnemen, en een kopie bij aanpassen. FR-11 (zien welke versie op de Quest staat) blijft gelden via de editor en het cursusvenster. De gewijzigde eisen van oudere specs staan in de spec. | ✅ |
| Ontwikkelworkflow | Spec Kit-flow, branch `Development`. | ✅ |

**Na Phase 1 (opnieuw getoetst)**: het ontwerp voegt geen routes, tabellen, containers of dependencies toe. Alles blijft ✅.

## Project Structure

### Documentation (this feature)

```text
specs/024-course-library-cards/
├── plan.md              # Dit bestand
├── research.md          # Huidige werking en keuzes (R1–R8)
├── data-model.md        # Gebruikte gegevens en toestanden; geen datamodelwijziging
├── quickstart.md        # Tests en handmatige controle
├── contracts/
│   └── ui.md            # Venster, knop, card, teksten en data-test
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
frontend/src/
├── lib/
│   ├── takeOver.js                     # nieuw: overnemen met uitkomst en foutteksten
│   ├── courseReference.js              # korte melding, teksten zonder versienummer, addConfirmationBody weg
│   └── publication.js                  # statusLabel zonder detail
├── components/
│   ├── TakeOverButton.vue              # nieuw: knop met toestanden en animatie
│   ├── CourseAvailability.vue          # nieuw: beschikbaarheid van één cursus wijzigen
│   ├── CourseLibraryDetailsDialog.vue  # voet met de knop en de uitleg
│   ├── TakenOverCourseDialog.vue       # fout bij "Kopie maken"
│   ├── AvailabilityDialog.vue          # `gone` ook voor een cursus
│   ├── CourseCard.vue                  # beschikbaarheid, labels en aantallen apart
│   └── PublicationStatus.vue           # alleen de titel van de status
├── library/
│   ├── MyCoursesTab.vue                # beschikbaarheid op de card
│   ├── TakenOverTab.vue                # versieregel weg
│   └── DiscoverTab.vue                 # versieregel weg, uitkomst van overnemen
├── views/CourseLibraryView.vue         # gewijzigde beschikbaarheid in de lijst
└── editor/CourseEditor.vue             # reageert op `gone`

frontend/tests/                         # bijgewerkt en nieuw
e2e/helpers/references.js               # "Kopie maken"
e2e/tests/006, 009, 010, 011, 012, 016  # geraakte teksten
e2e/tests/024-course-library-cards/     # nieuw
docs/backlog.md                         # bij het afronden
```

**Structure Decision**: de bestaande webapplicatie. De nieuwe onderdelen staan in `components/` en `lib/`, omdat ze niet aan één
tabblad vastzitten.

## Volgorde van bouwen

1. **US1**: `takeOver.js`, `TakeOverButton`, het cursusvenster en `DiscoverTab`.
2. **US2**: `gone` in `AvailabilityDialog`, `CourseAvailability`, de plek op `CourseCard` en `MyCoursesTab`.
3. **US3**: de korte melding en de fout bij "Kopie maken". Pas de e2e-helper in dezelfde stap aan.
4. **US4**: versieregels en "bewerkt" weg, labels en aantallen apart.
5. **Afronden**: overige tests, backlog, quickstart, alle tests.

US1 en US3 staan los van de rest. US2 en US4 wijzigen allebei `CourseCard` en `MyCoursesTab`; bouw ze na elkaar.

## Risico's

- **Verkeerde klik opent de editor**: het menu ligt boven op een klikbare card. Test ook klikken tussen de keuzes en in de vensters.
- **Menu valt weg**: de statuskolom knipt af wat uitsteekt. jsdom toont dit niet; controleer in een echte browser, ook bij de
  onderste card.
- **Fout gaat verloren**: het venster kan dicht zijn als het antwoord komt. Leg dit vast met een test (R1).
- **Hoogte van de card**: 164 px is gemeten met het langste label op 901 en 1280 px en past.
- **Informatie verdwijnt**: het verschil tussen het soort video van het concept en van de Quest (feature 012) staat niet meer op de
  card (R7). Dat is besloten; de e2e-test van 012 controleert het nu nog en moet mee veranderen.

## Complexity Tracking

Geen schendingen van de constitution; niets te verantwoorden.
