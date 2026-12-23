# Implementation Plan: Sidebar en blokken van de cursuseditor

**Branch**: `Development` (feature `022-editor-sidebar-blocks`) | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/022-editor-sidebar-blocks/spec.md`, met de technische wensen van de gebruiker:
bestaande techstack, componenten en stijlen, geen nieuwe UI-library, de uploadlogica van de videobibliotheek hergebruiken,
de canvaskleuren als kleur per type, en de datalogica alleen wijzigen waar de spec dat vraagt.

## Summary

De sidebar en de canvasblokken krijgen een duidelijker uiterlijk op het bestaande model.

1. **Bloktypes**: naam, kleur en icoon op één plek (R2, R10).
2. **Vraagblok**: goed groen, fout rood, met teken; het feedbackveld weg, de gegevens niet (R4, R5).
3. **Uploaden in het videoblok**: dezelfde store, hetzelfde venster en dezelfde stappen als de videobibliotheek (R6).
4. **"Gaat naar"-menu**: een eigen keuzelijst met iconen (R3).
5. **Canvas**: korter keuzemenu, plusje alleen waar nodig, blok kiezen met muis en toetsenbord (R7–R9).

Op de server veranderen alleen vier foutteksten. Er is geen migratie en geen nieuwe route. Details staan in
[research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (ES modules), Vue 3.5 en Express.js 5 (bestaande stack)

**Primary Dependencies**: Vue, Pinia, Vue Flow 1.45 en tus-js-client (bestaand). Geen nieuwe dependencies.

**Storage**: MariaDB 11.8. Geen wijziging.

**Testing**: Vitest en Vue Test Utils (frontend), Vitest (backend), Playwright (e2e)

**Target Platform**: Linux-VPS met Docker Compose; moderne desktopbrowsers vanaf 1024 px breed

**Project Type**: webapplicatie (frontend + backend)

**Performance Goals**: een ander goed antwoord of een andere verbinding is direct in sidebar en canvas te zien, zonder
serververzoek; geen herhaald opvragen van de videolijst tijdens een upload

**Constraints**: sidebar van 360 px (320 px tot 1100 px breed); hoogte van de canvasblokken blijft gelijk; bestaande
`data-test`-namen blijven waar het onderdeel blijft

**Scale/Scope**: ongeveer 20 bronbestanden in de frontend en 1 in de backend; 14 e2e-bestanden, hooguit 16 frontendtests, 3
backendtests en 2 e2e-plannen noemen geraakte onderdelen of teksten en moeten worden nagelopen

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Toets | Uitkomst |
|----------|-------|----------|
| I. Vaste technologiestack | Vue en CSS; geen nieuwe dependencies. | ✅ |
| II. Docker op één VPS | Geen wijziging aan containers of deploy. | ✅ |
| III. Video's via nginx | Uploaden gebruikt de bestaande route; afspelen wordt niet geraakt. | ✅ |
| IV. Geen geheimen in git | Niet geraakt. | ✅ |
| V. Zachte verwijdering | Niet geraakt; de waarschuwing bij een niet-beschikbare video blijft. | ✅ |
| VI. Taalconventies | Code in het Engels, schermteksten in het Nederlands. Engelse uitleg van Vue Flow verdwijnt. | ✅ |
| Bronnen en domeinregels | Geen datamodelwijziging, dus geen ERD-wijziging. Het contract met de Quest-app blijft gelijk. Tijdelijke afwijking van FR-15-VR, benoemd in de spec bij Bronnen. | ✅ |
| Ontwikkelworkflow | Spec Kit-flow, branch `Development`. | ✅ |

**Na Phase 1 (opnieuw getoetst)**: het ontwerp voegt geen routes, tabellen, containers of dependencies toe. De enige afwijking is
die van FR-15-VR; ze is expliciet benoemd, zoals de constitution vraagt.

## Project Structure

### Documentation (this feature)

```text
specs/022-editor-sidebar-blocks/
├── plan.md              # Dit bestand
├── research.md          # Huidige werking en keuzes (R1–R10)
├── data-model.md        # Gebruikte gegevens en uploadtoestanden; geen datamodelwijziging
├── quickstart.md        # Tests en handmatige controle
├── contracts/
│   └── ui.md            # Sidebar, menu's, uploads, canvas, teksten en data-test
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
frontend/src/
├── styles.css                        # --ok-soft
├── lib/
│   ├── blockTypes.js                 # nieuw: naam, icoon en kleur per type
│   ├── dialogFocus.js                # weet ook of er een venster open is
│   ├── uploadFlow.js                 # nieuw: bestand kiezen, instellingen, venster, starten
│   ├── uploadStatus.js               # nieuw: statustekst en percentage
│   └── completeness.js               # groepsnaam "Videoblokken zonder video"
├── components/
│   ├── BlockTypeIcon.vue             # nieuw
│   ├── Modal.vue                     # focus in het venster
│   └── UploadIndicator.vue           # gebruikt uploadStatus.js; werking gelijk
├── views/VideosView.vue              # gebruikt uploadFlow.js; werking gelijk
└── editor/
    ├── BlockSelect.vue               # nieuw: "Gaat naar"-menu
    ├── UploadRows.vue                # nieuw: uploads in de videolijst
    ├── Inspector.vue                 # kop met icoon, uploadvenster, ruimte onderaan
    ├── NodeEditForm.vue              # volgorde, antwoorden, geen feedbackveld, BlockSelect
    ├── VideoPicker.vue               # uploadknop, uploads, hervatmelding, stil opnieuw laden
    ├── ConnectMenu.vue               # alleen nieuwe blokken en weghalen
    ├── VideoNode.vue                 # type, plusje
    ├── QuestionNode.vue              # type, groene rand
    ├── CanvasEditor.vue              # knoppen, toetsen, klikgrens, namen van blokken
    ├── CourseEditor.vue              # toetsen bij een open venster
    └── IssueGroups.vue               # "Vraagblok: …"

backend/src/lib/courseDraft.js        # vier foutteksten

frontend/tests/, backend/tests/       # bijgewerkt en nieuw
e2e/helpers/course.js                 # beschrijving van het paneel
e2e/tests/022-editor-sidebar-blocks/  # nieuw
docs/backlog.md, docs/e2e plans/, frontend/README.md   # bij het afronden
```

`lib/course.js`, `lib/courseMapping.js`, `editor/context.js`, `stores/uploads.js` en `UploadDialog.vue` hoeven niet te veranderen.

**Structure Decision**: de bestaande webapplicatie. Gedeelde regels staan in `frontend/src/lib/`, wat alleen de editor gebruikt in
`editor/`.

## Volgorde van bouwen

1. **Basis**: `blockTypes.js`, `BlockTypeIcon`, `--ok-soft` en de toetsen bij een open venster (R7). Leg eerst met een test vast dat
   feedback bij het opslaan behouden blijft.
2. **US1**: antwoorden in sidebar en canvas, feedbackveld weg.
3. **US2**: eerst `uploadFlow.js` en `uploadStatus.js` uit de bestaande code halen, met de bestaande tests van de
   videobibliotheek ongewijzigd groen. Daarna de knop en de regels in de editor.
4. **US3**: namen, `BlockSelect` en de iconen op alle plekken.
5. **US4**: keuzemenu, plusje, klikgrens en toetsenbord op het canvas.
6. **US5**: "Startonderdeel" naar boven.
7. **Afronden**: bestaande tests, e2e-plannen, README, backlog, quickstart en alle tests.

US1, US2 en US5 raken alle drie de sidebar, maar zijn los te testen. US3 en US4 raken allebei `ConnectMenu.vue`; doe ze na elkaar.

## Risico's

- **Feedback wissen**: het opslaan stuurt alles in zijn geheel. Wie later het veld uit het model opruimt, wist gegevens. De test uit
  stap 1 moet dat tegenhouden.
- **Videobibliotheek verandert mee**: twee stukken code verhuizen daaruit. De bestaande tests moeten zonder inhoudelijke
  aanpassing blijven slagen.
- **Uploadknop rechtsonder**: die zweeft over de sidebar. Meet op 1024 px of "Verwijderen" en de onderste keuzelijst te bereiken
  blijven.
- **Klikgrens van 5 pixels**: controleer in een echte browser dat klikken, slepen en verbinden alle drie goed blijven werken, ook
  ingezoomd en uitgezoomd.
- **Veel rood in een vraagblok**: drie van de vier antwoorden zijn rood. Bekijk in de browser of een echte foutmelding nog opvalt.
- **Teksten in e2e-tests**: 14 bestanden zoeken op oude namen. Werk die in dezelfde stap bij als de tekst zelf.

## Complexity Tracking

Geen schendingen van de constitution; niets te verantwoorden.
