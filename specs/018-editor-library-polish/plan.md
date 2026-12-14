# Implementation Plan: Kleine verbeteringen in de cursus-editor en de bibliotheken

**Branch**: `Development` (feature `018-editor-library-polish`) | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/018-editor-library-polish/spec.md`

## Summary

Vijf kleine punten rond de cursus-editor en de video- en cursusbibliotheek, alleen in de frontend:

1. **Lange videonaam** blijft binnen zijn vak: afkappen met "…" (één of twee regels), volledige naam als
   tooltip; oorzaak is de min-content-breedte van een lange naam in de videokeuze en op het canvas (R1).
2. **Kop verspringt niet**: de melding na opslaan staat niet meer in de rij maar als label onder de knop
   Opslaan; knop Opslaan, controlestatus en de knop van het publicatiemenu krijgen een vaste breedte met
   gestapelde labels (R2).
3. **Zoeken op soort**: "plat", "platte", "360", "360°", "360 graden" vinden video's en cursussen van die
   soort, op alle vijf plekken met een zoekveld (R3).
4. **Verwijderen vanuit de editor**: in een nieuw menu bij de naam, met één gedeelde bevestiging voor de
   editor en "Mijn cursussen"; daarna terug naar "Mijn cursussen" (R4, R5).
5. **Herkomsticonen**: één bron (`lib/origin.js`, `OriginIcon.vue`) voor cursussen en video's; in de kop
   van de editor, in de twee vensters, groter op de kaart, en bij video's in de videobibliotheek, het
   videovenster en de videokeuze (R6).

Geen wijziging aan de server, de database, de Quest-API of het beheer. Zie [research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (ES modules); Vue 3 (bestaande stack)

**Primary Dependencies**: frontend: Vue 3, Vite, Vue Router, Pinia (bestaand). Er komen geen nieuwe
dependencies bij.

**Storage**: MariaDB 11.8, ongewijzigd. Geen migratie; het ERD verandert niet.

**Testing**:
- frontend: Vitest en Vue Test Utils (`frontend/tests`);
- e2e: Playwright (`npm run test:local`); nieuwe tests in `e2e/tests/018-editor-library-polish/`; de
  layoutbugs (punt 1 en 2) alleen in e2e, omdat jsdom geen layout berekent (R7);
- backend: geen wijzigingen, de bestaande tests moeten blijven slagen.

**Target Platform**: een Linux-VPS met Docker Compose; moderne desktopbrowsers. De editor vanaf 1024 px
breed (spec, Assumptions).

**Project Type**: webapplicatie (frontend + backend); deze feature raakt alleen de frontend

**Performance Goals**:
- Zoeken blijft direct bij typen, in de browser op de volledige lijst (zoals nu).
- Geen extra verzoeken naar de server, behalve het bestaande `DELETE` bij verwijderen.

**Constraints**:
- Geen extra knop in de kop van de editor (FR-014, SC-006).
- Bestaande teksten blijven gelijk (FR-008, spec Assumptions); de enige nieuwe teksten zijn de
  menu-items "Naam en beschrijving…" en "Cursus verwijderen…" en "Gedeeld door <organisatie>" in het
  venster van een gedeelde cursus (dezelfde tekst als op de kaart).
- Bevestiging bij verwijderen woord voor woord gelijk op beide plekken (FR-015, SC-005).

**Scale/Scope**:
- Nieuw: `frontend/src/lib/origin.js`, `frontend/src/lib/courseDelete.js`,
  `frontend/src/components/OriginIcon.vue`, `frontend/src/editor/CourseMenu.vue`.
- Aangepast:
  - `frontend/src/styles.css` (`.truncate`, `.truncate-2`, `.stack-labels`);
  - `frontend/src/editor/CourseEditor.vue` (kop: CourseMenu, melding onder Opslaan, Opslaan met vaste
    breedte, verwijderen, `leaving`-vlag);
  - `frontend/src/editor/CompletenessStatus.vue` en `PublishMenu.vue` (vaste breedte);
  - `frontend/src/editor/VideoPicker.vue` (afkappen, video-icoon), `VideoNode.vue`, `NodeEditForm.vue`,
    `RouteTree.vue`, `ConnectMenu.vue` (afkappen);
  - `frontend/src/lib/videoLibrary.js` en `lib/courseLibrary.js` (zoeken op soort);
  - `frontend/src/lib/courseCard.js` (`ORIGIN_ICON` uit `origin.js`);
  - `frontend/src/components/CourseCard.vue` (icoon 18 px), `OwnerPill.vue` (icoon),
    `CourseLibraryDetailsDialog.vue` en `TakenOverCourseDialog.vue` (herkomst bovenaan);
  - `frontend/src/library/MyCoursesTab.vue` (gedeelde bevestiging).
- Docs: `docs/backlog.md` bij het afronden (FR-027); `specs/015` en `specs/016` contracts/ui.md krijgen
  een verwijzing naar de nieuwe icoongrootte en de gedeelde bevestiging.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Toets | Uitkomst |
|----------|-------|----------|
| I. Vaste technologiestack | Alleen Vue-code en CSS; geen nieuwe dependencies. | ✅ |
| II. Docker op één VPS | Geen wijziging aan containers of deploy. | ✅ |
| III. Video's via nginx | Geen wijziging aan video's of hun toegang; zoeken en iconen gebruiken metadata die de pagina al heeft. | ✅ |
| IV. Geen geheimen in git | Niet geraakt. | ✅ |
| V. Zachte verwijdering | Verwijderen vanuit de editor gebruikt dezelfde server-route als "Mijn cursussen", die `deletedAt` zet; ontvangers houden hun versie (FR-016). | ✅ |
| VI. Taalconventies | Code, bestanden, klassen, `data-test` en commentaar in het Engels (`origin.js`, `courseDelete.js`, `CourseMenu.vue`, `OriginIcon.vue`); teksten voor de gebruiker en de docs in het Nederlands. | ✅ |
| Bronnen en domeinregels | Geen datamodelwijziging, dus geen ERD-wijziging. Volgt FR-12 (verwijderen), FR-19 (soort video) en NFR-03. | ✅ |
| Ontwikkelworkflow | Spec Kit-flow, branch `Development`. | ✅ |

**Na Phase 1 (opnieuw getoetst)**: het ontwerp (data-model.md, contracts/ui.md) voegt geen server-, data-
of containerwijziging toe en volgt dezelfde verwijderroute. Geen afwijkingen; Complexity Tracking blijft
leeg.

## Project Structure

### Documentation (this feature)

```text
specs/018-editor-library-polish/
├── plan.md              # Dit bestand
├── research.md          # Phase 0: oorzaken van de bugs en ontwerpkeuzes (R1–R7)
├── data-model.md        # Phase 1: geen datamodelwijziging; afgeleide waarden in de frontend
├── quickstart.md        # Phase 1: handmatige controle en tests
├── contracts/
│   └── ui.md            # Phase 1: kop, menu bij de naam, iconen, zoeken, bevestiging
├── checklists/
│   └── requirements.md  # Kwaliteitschecklist van de spec
└── tasks.md             # Phase 2 (/speckit-tasks; niet door /speckit-plan)
```

### Source Code (repository root)

```text
frontend/
├── src/
│   ├── styles.css                         # + .truncate, .truncate-2, .stack-labels
│   ├── lib/
│   │   ├── origin.js                      # nieuw: ORIGIN_ICON, courseOrigin, videoOrigin
│   │   ├── courseDelete.js                # nieuw: deleteConfirmation, confirmAndDeleteCourse
│   │   ├── courseCard.js                  # ORIGIN_ICON uit origin.js
│   │   ├── videoLibrary.js                # + matchesVideoMode in filterVideos
│   │   └── courseLibrary.js               # filterCourses: soort zoeken, effectiveVideoMode
│   ├── components/
│   │   ├── OriginIcon.vue                 # nieuw
│   │   ├── CourseCard.vue                 # icoon 18 px
│   │   ├── OwnerPill.vue                  # + icoon
│   │   ├── CourseLibraryDetailsDialog.vue # herkomst bovenaan (wereldbol, "Gedeeld door")
│   │   └── TakenOverCourseDialog.vue      # herkomst bovenaan (link)
│   ├── editor/
│   │   ├── CourseMenu.vue                 # nieuw: menu bij de naam
│   │   ├── CourseEditor.vue               # kop, melding, verwijderen
│   │   ├── CompletenessStatus.vue         # vaste breedte
│   │   ├── PublishMenu.vue                # vaste breedte van de knop
│   │   ├── VideoPicker.vue                # afkappen + video-icoon
│   │   ├── VideoNode.vue, NodeEditForm.vue, RouteTree.vue, ConnectMenu.vue  # afkappen
│   └── library/
│       └── MyCoursesTab.vue               # gedeelde bevestiging
└── tests/                                 # unit-tests (R7)

e2e/tests/018-editor-library-polish/       # nieuw: lange naam, kop, zoeken, verwijderen
e2e/tests/011-course-reference-copy/       # aangepast: "Gebaseerd op" in menu/tooltip
docs/backlog.md                            # bij het afronden (FR-027)
```

**Structure Decision**: de bestaande webapplicatie; alleen `frontend/` en `e2e/` veranderen, plus de
documentatie. Nieuwe pure functies in `frontend/src/lib/` (makkelijk te testen), nieuwe onderdelen naast
de bestaande in `components/` en `editor/`.

## Volgorde van bouwen

Elke user story is los te bouwen en te testen; de aanbevolen volgorde beperkt conflicten in de kop:

1. **US1 Lange videonaam** (P1): eerst reproduceren (R1), dan `.truncate`/`.truncate-2` en de plekken.
2. **US2 Kop** (P1): eerst meten (e2e `header-stable`), dan melding en vaste breedtes (R2).
3. **US3 Zoeken** (P2): `matchesVideoMode`, los van de rest.
4. **US5/US6 Iconen** (P3): `origin.js` en `OriginIcon.vue` eerst, want US4 gebruikt ze in het menu.
5. **US4 Verwijderen** (P2): `courseDelete.js`, dan `CourseMenu.vue` met herkomst en verwijderen; de
   kop opnieuw meten met de e2e-test van US2.
6. Afronden: `docs/backlog.md` (FR-027), contracts van 015/016 bijwerken, alle tests.

## Complexity Tracking

Geen schendingen van de constitution; niets te verantwoorden.
