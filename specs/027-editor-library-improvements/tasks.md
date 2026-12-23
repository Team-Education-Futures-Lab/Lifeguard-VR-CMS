---
description: "Takenlijst voor de feature Verbeteringen na de handmatige controle, deel 2"
---

# Tasks: Verbeteringen na de handmatige controle, deel 2

**Input**: Design documents from `/specs/027-editor-library-improvements/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md),
[contracts/api.md](contracts/api.md), [contracts/ui.md](contracts/ui.md), [quickstart.md](quickstart.md)

**Tests**: horen erbij, zoals in eerdere specs. Schrijf ze vóór de implementatie en controleer dat ze eerst falen. Vitest voor
gedrag en teksten, Playwright voor plek, maat, snelheid en hele handelingen.

**Conventies**: code, commentaar en `data-test`-namen in het Engels; schermteksten in het Nederlands, letterlijk uit
[contracts/ui.md](contracts/ui.md). "§" verwijst naar dat bestand, "R" naar [research.md](research.md).

**Kernregels**:

- **De hele testsuite draait pas na akkoord van de gebruiker** (FR-046, CLAUDE.md). Draai tot en met Phase 10 alleen de testbestanden die
  een taak noemt. Push niet vóór het akkoord in T047, want een push start de hele suite in CI.
- **Er verspringt niets** door de takenlijst, de overneemknop of de uitleg (FR-004, FR-029, R4).
- **De eigenaar van een cursus komt niets te weten over kopieën** (FR-020).
- **Alles werkt met alleen het toetsenbord** (FR-044): elke taak die een scherm wijzigt, houdt zich hieraan.
- Wat de spec niet noemt, blijft zoals het is. Een kopie via "Aanpassen" blijft meteen gepubliceerd (FR-045).
- Geen migratie, geen nieuwe routes en geen nieuwe dependencies.
- Eisen in oudere specs krijgen "gewijzigd door spec 027" bij het onderdeel dat ze verandert.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: kan parallel (andere bestanden, geen afhankelijkheden van open taken)
- **[Story]**: de user story van de taak (US1–US8)

---

## Phase 1: Setup

- [X] T001 Maak de omgeving klaar zonder de hele testsuite te draaien: start de testdatabase met `docker compose --profile test up -d db-test`, draai als proef `npm --prefix backend test -- courseLibrary` en `npm --prefix frontend test -- course-dirty`, en noteer de uitkomst onder deze taak in `specs/027-editor-library-improvements/tasks.md`. Noteer daar ook of T052 van spec 026 (de hele testsuite) al gedraaid is.
  - Uitkomst: testdatabase draait; `courseLibrary` 18 geslaagd, `course-dirty` 19 geslaagd. T052 van spec 026 staat nog open: de hele
    testsuite is daarna niet gedraaid.

---

## Phase 2: Foundational

Er is geen gedeelde basis nodig. US1 en US2 raken beide `context.js`, US1 en US7 `NodeEditForm.vue`, US3 en US4
`CourseLibraryDetailsDialog.vue`, en US4 en US6 `CourseMenu.vue`; bouw die na elkaar.

---

## Phase 3: User Story 1 - Taken oplossen zonder dat de zijbalk verspringt (Priority: P1) 🎯 MVP

**Goal**: de takenlijst staat vast zolang een blok open is; opgeloste taken krijgen een vinkje (FR-001 t/m FR-009).

**Independent Test**: open een leeg vraagblok, los de taken een voor een op en meet de plek van de velden eronder.

### Tests

- [X] T002 [P] [US1] Schrijf `frontend/tests/task-list.test.js` (eerst falend), met `lib/taskList.js` los en met de editor uit `context.js`:
  - Regels: een open taak heeft de actuele tekst (ook als de letter van een antwoord verandert), een opgeloste houdt haar laatste tekst; de volgorde blijft; een teruggekomen taak is weer open op dezelfde regel; een nieuwe taak komt er niet bij; de taak van een verwijderd antwoord telt als opgelost.
  - Vernieuwen: bij een ander blok, na sluiten en opnieuw openen, bij `open(id)` van het blok dat al open is, bij beide manieren waarop publiceren wordt geweigerd (eigen controle en `course_incomplete`), en als het gekozen blok verdwijnt en met "Opnieuw" terugkomt.
  - Niet vernieuwen: `select(id)` van het blok dat al open is, opslaan, opslaan van een nieuw blok (de id's krijgen hun nieuwe sleutel, `openBlock.key` blijft gelijk), "Ongedaan maken", en opslaan of publiceren dat door een storing mislukt.
- [X] T003 [P] [US1] Pas `frontend/tests/question-node.test.js` aan (eerst falend): `step-issues` heeft regels `step-task` met `data-done`; een opgeloste regel heeft een vinkje en de tekst "Opgelost: …" voor schermlezers; na "Opslaan" zijn open taken rood en opgeloste nooit (FR-009); alles opgelost: de lijst blijft staan; geen taken bij het openen: geen lijst.

### Implementation

- [X] T004 [US1] Maak `frontend/src/lib/taskList.js` (R1): de regels uit onthouden en huidige taken, en één functie die een taak-id zijn nieuwe sleutels geeft.
- [X] T005 [US1] Voeg `openBlock` (`{ key, tasks: [{ id, msg }] }`) toe aan `frontend/src/editor/context.js`, met alleen de momenten van vernieuwen uit R1 en [data-model.md](data-model.md). Gebruik de functie uit T004 ook voor `flaggedIssueIds`. De bovenbalk, de blokken en publiceren blijven `ed.issues` gebruiken (FR-007, FR-008). T002 slaagt.
- [X] T006 [US1] Toon de takenlijst volgens § 1 in `frontend/src/editor/NodeEditForm.vue`, met het teken in een vaste kolom, en geef het formulier in `frontend/src/editor/Inspector.vue` `openBlock.key` als `:key`, zodat het bij opslaan niet opnieuw begint. T003 slaagt; draai ook `course-dirty`, `issue-colours`, `course-check-parity`, `course-connections`, `canvas-hint` en `upload-in-editor`.
- [X] T007 [US1] Schrijf `e2e/tests/027-editor-library-improvements/task-list.spec.js`: los alle taken op van een vraagblok met vier lege antwoorden; de velden onder de lijst verschuiven 0 px (SC-001), ook als een taak terugkomt en bij de eerste keer opslaan van een nieuw blok; na een ander blok en terug staan er alleen open taken; een geweigerde publicatie vernieuwt de lijst. Draai ook `e2e/tests/005-course-step-branching/route-issues.spec.js`.
- [X] T008 [P] [US1] Markeer FR-022a in `specs/005-course-step-branching/spec.md` als gewijzigd door spec 027.

**Checkpoint**: de zijbalk staat stil.

---

## Phase 4: User Story 2 - Een blok verplaatsen zonder te hoeven bijwerken (Priority: P1)

**Goal**: alleen een inhoudelijke wijziging maakt de publiceerknop oranje (5.21, FR-010 t/m FR-013).

**Independent Test**: verplaats een blok in een bijgewerkte cursus, sla op, herlaad, en wijzig daarna een vraag.

### Tests

- [X] T009 [P] [US2] Breid `frontend/tests/course-dirty.test.js` uit (eerst falend): na een verplaatsing en na "Canvas ordenen" is `contentDirty` onwaar, en zijn `blocksDirty`, `dirty` en `canSave` waar; bij een wijziging van titel, beschrijving, video, vraag, antwoord, goed antwoord, verbinding, startonderdeel, en een nieuw of verwijderd blok is `contentDirty` waar, ook samen met een verplaatsing.
- [X] T010 [P] [US2] Breid `frontend/tests/publish-button.test.js` uit (eerst falend): een gepubliceerde cursus houdt "Alles bijgewerkt / Gepubliceerd" na een verplaatsing, en krijgt "Niet bijgewerkt / Bijwerken" na een inhoudelijke wijziging.

### Implementation

- [X] T011 [US2] Voeg `snapContent` toe aan `frontend/src/lib/history.js` en `contentDirty` aan `frontend/src/editor/context.js` (R2), en geef `contentDirty` door aan `publishState` in `frontend/src/editor/PublishButton.vue`. `snapBlocks` verandert niet. T009 en T010 slagen; draai ook `publish-state`.
- [X] T012 [US2] Schrijf `e2e/tests/027-editor-library-improvements/move-block.spec.js`: versleep een blok in een bijgewerkte cursus en kies "Canvas ordenen"; de knop blijft gelijk en "Opslaan" is te gebruiken; na opslaan en herladen staat het blok op de nieuwe plek en is de knop gelijk; "Ongedaan maken" en de vraag bij weggaan werken nog. Draai ook `e2e/tests/021-publish-title-menu/publish-button.spec.js`.
- [X] T013 [P] [US2] Markeer FR-004 in `specs/021-publish-title-menu/spec.md` als gewijzigd door spec 027.

**Checkpoint**: verplaatsen vraagt niet meer om bijwerken.

---

## Phase 5: User Story 3 - Zien dat je al een eigen kopie hebt (Priority: P1)

**Goal**: een opvallend label op de kaart en een duidelijke melding bij de overneemknop (FR-014 t/m FR-020).

**Independent Test**: neem een cursus over, kies "Aanpassen", bekijk de kaart en het venster, neem de cursus opnieuw over en verwijder
daarna de kopie.

### Tests

- [X] T014 [P] [US3] Breid de backendtests uit volgens [contracts/api.md](contracts/api.md) (eerst falend):
  - `backend/tests/integration/courseLibrary.test.js`: elke cursus van een ander heeft `hasCopy` in de lijst; waar bij één of meer niet verwijderde eigen kopieën, onwaar na het verwijderen van de laatste; lijst en details geven dezelfde waarde; bij een eigen cursus ontbreekt het veld.
  - `backend/tests/integration/courseLibraryIsolation.test.js`: een kopie van organisatie B is niet te zien voor de eigenaar en niet voor organisatie C.
  - `backend/tests/integration/courseLibraryPerformance.test.js`: 200 cursussen, een deel met een kopie, binnen 2 seconden, en evenveel query's bij 1 als bij 200 cursussen.
- [X] T015 [P] [US3] Pas `frontend/tests/course-library-details-dialog.test.js` aan (eerst falend): `has-copy-notice` met de tekst uit § 3 staat in het vaste deel onderaan, vóór `add-course`, dat ernaar verwijst met `aria-describedby`; een fout staat tussen de melding en de knop; na overnemen is de melding onzichtbaar en ook voor schermlezers weg, maar houdt ze haar plek; zonder kopie geen melding; `has-copy-hint` bestaat niet meer. Eén klik neemt over, zonder extra vraag (FR-017).
- [X] T016 [P] [US3] Breid `frontend/tests/course-library-view.test.js` uit (eerst falend): `has-copy-label` staat er alleen met een kopie en zonder overname, nooit samen met `already-taken-over`; na het verwijderen van een kopie, of als die al weg blijkt, wordt de lijst stil opnieuw opgehaald, en bij een fout blijft de oude lijst staan; na het verwijderen van de overgenomen cursus komt het label terug; een andere waarde bij het openen van een cursus past ook de kaart aan (FR-019).

### Implementation

- [X] T017 [US3] Geef `hasCopy` mee in `loadLibrary` in `backend/src/modules/courseLibrary/courseLibraryService.js`, met één query voor de hele lijst, en laat `getLibraryCourse` dezelfde waarde gebruiken. Houd de regel voor een eigen kopie op één plek in `backend/src/modules/courses/courseRepository.js`, ook voor `findOwnCopyOf` (R3). T014 slaagt; draai ook `courseReferenceCopy`.
- [X] T018 [US3] Zet de melding in `frontend/src/components/CourseLibraryDetailsDialog.vue` volgens § 3 en R4, met de tekst in `frontend/src/lib/courseReference.js` (`HAS_COPY_HINT` vervalt). T015 slaagt.
- [X] T019 [US3] Toon het label in `frontend/src/library/DiscoverTab.vue` volgens § 3, en houd `hasCopy` actueel in `frontend/src/views/CourseLibraryView.vue` en `frontend/src/library/TakenOverTab.vue` volgens R3. T016 slaagt.
- [X] T020 [US3] Schrijf `e2e/tests/027-editor-library-improvements/existing-copy.spec.js`: de hele weg van de Independent Test zonder verversen; de overneemknop staat na het overnemen op dezelfde plek (0 px); de melding is zichtbaar zonder te scrollen; het label is volledig te lezen; kaarten met en zonder label even hoog. Pas `has-copy-hint` aan in `e2e/tests/011-course-reference-copy/original-unchanged.spec.js` en draai het, samen met `e2e/tests/024-course-library-cards/take-over.spec.js`.
- [X] T021 [P] [US3] Markeer FR-021 in `specs/011-course-reference-copy/spec.md` en het nieuwe label bij FR-019 in `specs/024-course-library-cards/spec.md` als gewijzigd door spec 027, en verwijs in `specs/011-course-reference-copy/contracts/api.md` naar `hasCopy` in de lijst.

**Checkpoint**: alle P1-onderdelen zijn klaar.

---

## Phase 6: User Story 4 - In één oogopslag van wie een cursus is (Priority: P2)

**Goal**: overal alleen het icoon en de naam van de organisatie (FR-021 t/m FR-026).

**Independent Test**: bekijk een publieke cursus, een overgenomen cursus en een eigen kopie op de kaart, in het venster en in het titelmenu.

### Tests

- [X] T022 [P] [US4] Pas de tests van teksten en kaarten aan volgens § 4 (eerst falend): `frontend/tests/origin.test.js` (de drie teksten voor schermlezers), `frontend/tests/course-reference.test.js` (`basedOnText` vervalt), `frontend/tests/course-card.test.js` en `frontend/tests/course-library-view.test.js`. Controleer per soort de zichtbare naam, de tooltip met alleen de naam, de tekst voor schermlezers, dat klikken filtert, en dat er geen herkomst staat bij een onbekende naam.
- [X] T023 [P] [US4] Doe hetzelfde voor de vensters en het titelmenu (eerst falend): `frontend/tests/course-library-details-dialog.test.js`, `frontend/tests/taken-over-course-dialog.test.js` en `frontend/tests/course-menu.test.js`.

### Implementation

- [X] T024 [US4] Zet de drie teksten voor schermlezers in `frontend/src/lib/origin.js`, maak van `origin` alleen de naam en voeg `originMeaning` toe in `frontend/src/lib/courseCard.js`, en toon ze in `frontend/src/components/CourseCard.vue` (R5). Een te lange naam eindigt op "…"; icoon en 360°/Plat blijven zichtbaar.
- [X] T025 [US4] Gebruik dezelfde teksten in `frontend/src/components/CourseLibraryDetailsDialog.vue`, `frontend/src/components/TakenOverCourseDialog.vue` en `frontend/src/editor/CourseMenu.vue`, en verwijder `basedOnText` uit `frontend/src/lib/courseReference.js`. T022 en T023 slagen; draai ook `origin-icon`.
- [X] T026 [US4] Pas de e2e-tests aan die de oude teksten controleren en draai ze: `e2e/tests/009-course-sharing-library/course-library.spec.js`, `e2e/tests/010-course-reference-takeover/owner-deleted.spec.js` en `taken-over-course.spec.js`, `e2e/tests/011-course-reference-copy/copy-course.spec.js` en `copy-videos.spec.js`, `e2e/tests/015-course-overview-cards/course-cards.spec.js`, `e2e/tests/016-unified-course-library/discover.spec.js` en `e2e/tests/018-editor-library-polish/delete-from-editor.spec.js`. Zoek daarna in `frontend/src` en `e2e` naar "Gedeeld door", "Overgenomen van" en "Gebaseerd op": ze staan alleen nog in teksten voor schermlezers (SC-006).
- [X] T027 [P] [US4] Markeer als gewijzigd door spec 027: FR-006 in `specs/010-course-reference-takeover/spec.md`, FR-012 in `specs/011-course-reference-copy/spec.md`, FR-003 in `specs/015-course-overview-cards/spec.md`, FR-012 in `specs/016-unified-course-library/spec.md`, FR-021 en FR-023 in `specs/018-editor-library-polish/spec.md`, FR-022 in `specs/021-publish-title-menu/spec.md` en de herkomst in FR-019 in `specs/024-course-library-cards/spec.md`.

**Checkpoint**: de herkomst is overal kort.

---

## Phase 7: User Story 5 - Meteen lezen waarom een kopie op Privé staat (Priority: P2)

**Goal**: een snelle uitleg bij de vaste beschikbaarheid, ook met het toetsenbord (6.10, 6.11, FR-027 t/m FR-031).

**Independent Test**: wijs de knop aan op de kaart en in de bovenbalk van de editor, en ga er met Tab naartoe.

### Tests

- [X] T028 [P] [US5] Schrijf `frontend/tests/quick-tooltip.test.js` (eerst falend) volgens de tabel in R6 en § 5: 100 ms na aanwijzen, meteen bij focus en klik; blijft staan bij de muis op de uitleg en zolang de knop focus heeft; Escape sluit alleen de uitleg en gaat niet verder; klik ernaast sluit; één uitleg tegelijk; `role="tooltip"` met `aria-describedby`, ook als hij niet zichtbaar is; opgeruimd als de knop verdwijnt.
- [X] T029 [P] [US5] Pas `frontend/tests/availability-button.test.js`, `frontend/tests/course-availability.test.js` en `frontend/tests/availability-menu.test.js` aan (eerst falend): bij een kopie geen `title`, wel `quick-tooltip` met `COPY_NOT_SHARED`; klik, Enter en spatie openen geen menu; bij andere cursussen en bij video's blijft alles gelijk.

### Implementation

- [X] T030 [US5] Maak `frontend/src/components/QuickTooltip.vue` volgens R6: in `<body>`, `position: fixed`, onder de knop of erboven als daar geen plek is, minstens 8 px van de rand, en boven vensters en menu's. T028 slaagt.
- [X] T031 [US5] Gebruik hem in `frontend/src/components/AvailabilityMenu.vue` als er een `lockedReason` is, in plaats van `title`. T029 slaagt; draai ook `video-card` en `upload-dialog`.
- [X] T032 [US5] Schrijf `e2e/tests/027-editor-library-improvements/copy-tooltip.spec.js`, op de kaart en in de bovenbalk: binnen 0,2 seconde zichtbaar bij aanwijzen en bij Tab (meet in de browser, SC-007); volledig in beeld, ook bij de onderste kaart; niets verspringt; een klik of tik opent geen menu; Escape in de editor laat het open blok staan. Draai ook `e2e/tests/011-course-reference-copy/copy-is-own-course.spec.js`, en pas daar alleen de controle op `title` aan.
- [X] T033 [P] [US5] Markeer FR-019 in `specs/020-editor-topbar/spec.md` en FR-017 in `specs/024-course-library-cards/spec.md` als gewijzigd door spec 027.

**Checkpoint**: de uitleg staat er meteen.

---

## Phase 8: User Story 6 - Een rustige titel en een korter titelmenu (Priority: P3)

**Goal**: geen potlood bij de titel en geen beschikbaarheid in het titelmenu (5.25, FR-032 t/m FR-035).

**Independent Test**: wijs de titel aan, open het menu en wijzig de beschikbaarheid in de bovenbalk.

- [X] T034 [US6] Pas `frontend/tests/course-menu.test.js`, `frontend/tests/editor-bar-accessibility.test.js` en `frontend/tests/course-sharing-editor.test.js` aan volgens § 6 (eerst falend): geen `.pencil`; geen `availability-button` in `course-menu-panel` en precies één in de editor; titel, beschrijving, versie, herkomst en "Cursus verwijderen" blijven; de tooltip van de titel noemt de beschikbaarheid nog; na een vraag of waarschuwing over de beschikbaarheid gaat de focus terug naar de knop in de bovenbalk (R7).
- [X] T035 [US6] Haal het potlood, zijn ruimte en `AvailabilityButton` uit `frontend/src/editor/CourseMenu.vue`, en `fromMenu` met de code die alleen het titelmenu diende uit `frontend/src/editor/CourseEditor.vue`. Werk het commentaar bij in `frontend/src/editor/AvailabilityButton.vue`. T034 slaagt; draai ook `availability-button`, `publish-dialog` en `course-details-autosave`.
- [X] T036 [US6] Pas `e2e/tests/020-editor-topbar/availability.spec.js`, `e2e/tests/021-publish-title-menu/bar-layout.spec.js` en `e2e/tests/011-course-reference-copy/copy-is-own-course.spec.js` aan (geen beschikbaarheid in het titelmenu) en draai ze, samen met `e2e/tests/020-editor-topbar/bar-layout.spec.js`. Controleer in `availability.spec.js` dat de knop in de bovenbalk ook op 1024 px te bedienen is (FR-034).
- [X] T037 [P] [US6] Markeer FR-012, FR-015, FR-017 en FR-018 in `specs/021-publish-title-menu/spec.md` als gewijzigd door spec 027.

**Checkpoint**: de beschikbaarheid staat op één plek (SC-008).

---

## Phase 9: User Story 7 - Niet per ongeluk naar hetzelfde blok (Priority: P3)

**Goal**: het eigen blok staat onderaan in "Gaat naar", met uitleg (FR-036 t/m FR-038).

**Independent Test**: open "Gaat naar" in een vraagblok dat niet het laatste van de route is.

- [X] T038 [US7] Pas `frontend/tests/block-select.test.js` en `frontend/tests/course-connections.test.js` aan volgens § 7 (eerst falend): het eigen blok is de laatste `block-option` en de rest houdt zijn volgorde; tooltip "Dit is hetzelfde blok", en voor schermlezers de naam met die uitleg; het blok is te kiezen en daarna staat de volledige naam op de gesloten keuze; End en typen werken; bij "Daarna" van een videoblok staat het eigen blok er niet.
- [X] T039 [US7] Zet het eigen blok achteraan met `hint` in `frontend/src/editor/NodeEditForm.vue` en gebruik `hint` in `frontend/src/editor/BlockSelect.vue` (R8). T038 slaagt.
- [X] T040 [US7] Pas `e2e/tests/022-editor-sidebar-blocks/block-select.spec.js` aan (plek en tooltip van het eigen blok) en draai het, samen met `e2e/tests/005-course-step-branching/route-connect.spec.js` en `route-save.spec.js`.
- [X] T041 [P] [US7] Markeer FR-015 en FR-018 in `specs/022-editor-sidebar-blocks/spec.md` als gewijzigd door spec 027.

**Checkpoint**: alles wat te zien is, is gebouwd.

---

## Phase 10: User Story 8 - Administratie, deel 1: vóór het laten zien (Priority: P3)

**Goal**: de documenten passen bij de nieuwe werking, zonder iets te vroeg af te vinken (FR-039 t/m FR-043).

**Independent Test**: vergelijk het controledocument en de backlog met FR-039 t/m FR-043.

- [X] T042 [US8] Werk `docs/handmatige-controle-ui-specs.md` bij:
  - Nieuwe tekst bij 5.21, 5.23, 5.25, 5.30, 6.10 en 6.11, volgens FR-040.
  - 5.21, 5.25, 6.10 en 6.11 blijven open, met "wacht op goedkeuring van spec 027" in plaats van "Wordt aangepast in spec 027".
  - 5.23 en 5.30 blijven afgevinkt, met "Tekst gewijzigd door spec 027, nog te bevestigen" (FR-041).
  - Loop de andere controles na op potlood, titelmenu, herkomst en tooltip; pas alleen aan wat door deze spec niet meer klopt.
- [X] T043 [US8] Werk `docs/backlog.md` bij: spec 027 als "in opbouw" met een korte samenvatting; bij spec 021 (5.21, 5.25, 6.10, en de tekst van 5.23 en 5.30) en bij spec 024 (6.11) "wacht op goedkeuring van spec 027". Wat op spec 026 wacht, blijft staan (FR-042).

**Checkpoint**: klaar om na te lopen en te laten zien.

---

## Phase 11: Nalopen, laten zien en feedback

**De hele testsuite is hier nog niet gedraaid. Zeg dat erbij.**

- [X] T044 [P] Loop de gewijzigde bestanden in `frontend/src/` en `backend/src/` na op dode code, oud commentaar en teksten die niet in [contracts/ui.md](contracts/ui.md) staan.
- [X] T045 [P] Schrijf `e2e/tests/027-editor-library-improvements/keyboard.spec.js`: takenlijst, "Gaat naar", titelmenu, beschikbaarheid, filteren op een organisatie en opnieuw overnemen met alleen het toetsenbord (FR-044).
- [X] T046 Draai de vijf nieuwe bestanden samen met `npm --prefix e2e run test:local -- tests/027-editor-library-improvements`, na alle taken hierboven.
- [X] T047 Laat het resultaat zien: werk de omgeving bij met `docker compose up -d --build`, maak schermafbeeldingen van elk onderdeel op 1366 px, en geef de tabel uit stap 2 van [quickstart.md](quickstart.md). Sla de schermafbeeldingen over als de gebruiker het liever zelf bekijkt, zoals bij spec 026. Vraag feedback, ook over de teksten van het label en de melding, de lege plek na overnemen, en nieuwe taken die niet in de zijbalk staan. Noteer feedback als nieuwe taken onder "Feedback van de gebruiker" in `specs/027-editor-library-improvements/tasks.md`, draai alleen de tests van het geraakte onderdeel, en laat het opnieuw zien tot er geen feedback meer is. Vink deze taak pas dan af.

---

## Phase 12: Afronden, na akkoord van de gebruiker

- [X] T048 Draai alle tests: `npm test` en `npm run lint` in `frontend/` en `backend/`, en `npm run test:local` in `e2e/`. Noteer de uitkomst onder deze taak in `specs/027-editor-library-improvements/tasks.md`. Niet afvinken zolang er iets faalt.
  - Uitkomst 2026-12-23: backend 877 geslaagd, frontend 1060 geslaagd, lint schoon in beide. E2e: 270 van de 271 geslaagd in de hele ronde.
    De ene die faalde (`024/card-availability`, eigen kopie) verwachtte nog de oude tooltip; na aanpassing van die test is hij geslaagd,
    samen met alle e2e-tests van spec 023, 024 en 027.
- [X] T049 [US8] Vink in `docs/handmatige-controle-ui-specs.md` van 5.21, 5.25, 6.10 en 6.11 af wat de gebruiker heeft goedgekeurd, en haal bij 5.23 en 5.30 "nog te bevestigen" weg als de nieuwe werking is goedgekeurd. Werk daarna spec 021, 024 en 027 bij in `docs/backlog.md`. Laat staan wat op spec 026 wacht.

---

## Feedback van de gebruiker

De gebruiker heeft de quickstart doorlopen en alles goedgekeurd, met één wens:

- [X] T050 In de videobibliotheek de beschikbaarheid als volledige knop met tekst (FR-047), in `frontend/src/components/VideoCard.vue` en
  `frontend/src/views/VideosView.vue`. De minimale kaartbreedte groeit mee met het lettertype (ongeveer 265 px op
  Windows), zodat "Eigen" ernaast past; met een vaste breedte faalde de e2e-test in de CI, want Linux heeft een breder lettertype. Bij de beheerder blijft het
  icoon (`iconOnlyAvailability`), want daar bleven anders maar vier letters van de organisatie over.

---

## Dependencies & Execution Order

```text
T001 ── US1 (T002–T008) ── US2 (T009–T013) ─────────────┐
     └─ US3 (T014–T021) ── US4 (T022–T027) ─┬───────────┤
                                            │           │
     ┌─ US5 (T028–T033) ────────────────────┴─ US6 ─────┤
     │                                    (T034–T037)   │
     └─ US7 (T038–T041), na US1 ────────────────────────┴─ US8, deel 1 (T042, T043)
                                                              │
                 T044, T045 ── T046 ── T047 ── akkoord ── T048 ── T049
```

- **US1**: T002 → T004 → T005; T003 en T005 → T006 → T007. T008 kan altijd.
- **US2**: na US1, vanwege `context.js` en `course-dirty.test.js`. T009 en T010 → T011 → T012.
- **US3**: T014 → T017; T015 → T018 → T019 (met T016) → T020. De server en het scherm kunnen los van elkaar, T020 heeft beide nodig.
- **US4**: na US3, vanwege `CourseLibraryDetailsDialog.vue`. T022 en T023 → T024 → T025 → T026.
- **US5**: T028 → T030 → T031 (met T029) → T032.
- **US6**: na US4 (`CourseMenu.vue`) en US5 (`copy-is-own-course.spec.js`). T034 → T035 → T036.
- **US7**: na US1, vanwege `NodeEditForm.vue`. T038 → T039 → T040.
- **Zelfde spec-bestanden**: T021, T027 en T033 raken spec 024; T021 en T027 spec 011; T013, T027 en T037 spec 021. Werk daar niet tegelijk in.
- **T048 nooit vóór het akkoord in T047.**

## Parallel Example

```text
US1: T002 en T003 tegelijk
US2: T009 en T010 tegelijk
US3: T014, T015 en T016 tegelijk; daarna T017 naast T018
US4: T022 en T023 tegelijk
US5: T028 en T029 tegelijk
Tussen user stories: US3 (server en bibliotheek) naast US1 en US2 (editor)
```

## Implementation Strategy

1. **MVP**: T001 en US1. Dat lost het verspringen op, de grootste ergernis bij het maken van een cursus.
2. **US2** en **US3** maken de P1-onderdelen af. Daarna **US4**, **US5**, **US6** en **US7** in deze volgorde.
3. **US8, deel 1** komt als alles te zien is; afvinken gebeurt pas in T049.
4. Na elke user story slagen de tests die haar taken noemen. De hele suite volgt pas in T048.
