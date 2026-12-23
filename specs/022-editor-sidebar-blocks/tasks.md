---
description: "Takenlijst voor de feature Sidebar en blokken van de cursuseditor"
---

# Tasks: Sidebar en blokken van de cursuseditor

**Input**: Design documents from `/specs/022-editor-sidebar-blocks/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md),
[contracts/ui.md](contracts/ui.md), [quickstart.md](quickstart.md)

**Tests**: horen erbij, zoals in spec 020 en 021; het plan noemt ze per laag. Schrijf ze vóór de implementatie en controleer
dat ze eerst falen, behalve waar de taak zegt dat ze bestaand gedrag vastleggen. Vitest voor gedrag en teksten,
Playwright voor slepen, plek en hele handelingen.

**Conventies**: code, klassen en `data-test`-namen in het Engels; schermteksten in het Nederlands, letterlijk uit
[contracts/ui.md](contracts/ui.md).

**Kernregels**:

- **Feedback nooit wissen**: `frontend/src/lib/courseMapping.js` blijft `feedback` lezen en meesturen (R5).
- **Videobibliotheek blijft gelijk**: code mag eruit verhuizen, het gedrag niet veranderen. De tests in
  `frontend/tests/videos-view.test.js`, `upload-indicator.test.js`, `upload-dialog.test.js` en `uploads-store.test.js`
  blijven zonder andere verwachtingen slagen. Uitzondering: de focus in vensters (T043).
- **Niet aanpassen**: `frontend/src/lib/course.js`, `frontend/src/editor/context.js`, `frontend/src/stores/uploads.js` en
  `frontend/src/components/UploadDialog.vue`. Blijkt dat toch nodig, noteer dan waarom onder de taak.
- Geen nieuwe dependencies, API-routes of migratie.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: kan parallel (andere bestanden, geen afhankelijkheden)
- **[Story]**: de user story van de taak (US1–US5)

---

## Phase 1: Setup

- [X] T001 Leg de startlijn vast: draai `npm test` in `backend/` en `frontend/` tegelijk, daarna `npm run test:local` in `e2e/`, en noteer de aantallen geslaagd en gefaald onder deze taak in `specs/022-editor-sidebar-blocks/tasks.md`.
  - Startlijn (2026-12-23): frontend 737 geslaagd, backend 850 geslaagd, e2e 185 geslaagd; 0 gefaald.

---

## Phase 2: Foundational (blokkeert alle user stories)

**Doel**: bloktypes op één plek (R2), feedback bewaakt (R5) toetsen die niet door een open venster heen werken en de focus in vensters (R7).

- [X] T002 [P] Leg in `frontend/tests/course-mapping.test.js` vast (bestaand gedrag, slaagt meteen) dat een vraagblok met opgeslagen feedback na laden, een ander goed antwoord kiezen en opslaan dezelfde feedback in `toPayload` heeft. Zet in de test een regel commentaar waarom: weglaten wist de gegevens op de server.
- [X] T003 [P] Schrijf `frontend/tests/block-types.test.js` (eerst falend) voor de tabel in [research.md](research.md) R2: naam, naam voor een nieuw blok, icoon en kleurvariabelen per type, en `blockName(node, stepVideos)` die "Videoblok: …" of "Vraagblok: …" geeft met `nodeLabel`. `BlockTypeIcon` toont het juiste icoon, gebruikt de kleuren van het type en is verborgen voor schermlezers.
- [X] T004 Maak `frontend/src/lib/blockTypes.js` en `frontend/src/components/BlockTypeIcon.vue`, en voeg `--ok-soft` toe naast `--ok` in `frontend/src/styles.css`. T003 slaagt.
- [X] T005 [P] Schrijf `frontend/tests/editor-keys.test.js` (eerst falend) volgens R7: met een element met `aria-modal="true"` open doen Escape, Delete, Backspace en Ctrl+Z niets met blokken en selectie, ook als de focus op een knop staat; met de focus op een knop in `aside.panel` doen Delete en Backspace niets en sluit Escape de sidebar wel; zonder venster en met de focus op het canvas werkt alles zoals nu.
- [X] T006 Pas `onKey` aan in `frontend/src/editor/CanvasEditor.vue` en `frontend/src/editor/CourseEditor.vue`, met één gedeelde functie `modalOpen()` in `frontend/src/lib/dialogFocus.js`. T005 slaagt.
- [X] T042 [P] Schrijf `frontend/tests/modal-focus.test.js` (eerst falend): bij openen staat de focus in het venster, Tab en Shift+Tab blijven erbinnen en bij sluiten gaat de focus terug naar de knop die het opende.
- [X] T043 Gebruik `useDialogFocus` in `frontend/src/components/Modal.vue`. T042 slaagt, en in "Nieuwe cursus" (`frontend/src/views/CourseLibraryView.vue`) begint de focus nog steeds in het naamveld.

**Checkpoint**: de editor ziet er nog hetzelfde uit; alle frontendtests zijn groen.

---

## Phase 3: User Story 1 - Zien en kiezen welk antwoord goed is (Priority: P1) 🎯 MVP

**Goal**: het goede antwoord groen en de foute rood, met teken, in sidebar en canvas; geen feedbackveld (FR-007 t/m FR-012).

**Independent Test**: maak een vraagblok met vier antwoorden, kies een ander goed antwoord en vergelijk de sidebar met het canvas.

- [X] T007 [P] [US1] Pas `frontend/tests/question-node.test.js` aan (eerst falend) volgens [contracts/ui.md](contracts/ui.md) §3 en §6. Sidebar: elke `answer-row` heeft `data-correct`, een vinkje of kruisje dat geen knop is, en de radio met de bestaande naam en de nieuwe tooltip; klikken op de radio van C maakt alleen C goed, in sidebar en canvas tegelijk; klikken en typen in de tekst van een ander antwoord verandert dat niet; het goede antwoord verwijderen maakt een ander antwoord goed; er is geen `[data-test="feedback"]`; "Antwoord A verwijderen" heeft een prullenbakicoon. Canvas: alleen de regel van het goede antwoord heeft `data-correct="true"` en het vinkje.
- [X] T008 [P] [US1] Schrijf `e2e/tests/022-editor-sidebar-blocks/correct-answer.spec.js` (eerst falend): een ander goed antwoord is meteen in sidebar en canvas te zien en staat er na opslaan en herladen nog; hetzelfde lukt met alleen het toetsenbord; feedback die via de API is opgeslagen, staat na wijzigen en opslaan in de editor nog ongewijzigd in het conceptdocument van de API.
- [X] T009 [US1] Pas de antwoorden aan in `frontend/src/editor/NodeEditForm.vue` volgens [contracts/ui.md](contracts/ui.md) §3: gekleurde regel om radio, teken, tekstveld, verwijderknop en keuzelijst heen, een wit tekstveld, en een invoerfout met eigen rand en melding die op de rode regel opvalt. Verwijder het feedbackveld met de uitleg en de stijl `.feedback-hint`.
- [X] T010 [US1] Geef in `frontend/src/editor/QuestionNode.vue` de regel van het goede antwoord een groene rand en de andere een even dikke doorzichtige rand, zodat er niets verschuift. T007 slaagt.
- [X] T011 [US1] Pas `e2e/tests/004-course-steps-draft/course-steps.spec.js` aan: het feedbackveld wordt niet meer ingevuld of gecontroleerd. T008 slaagt.

**Checkpoint**: US1 werkt los. Laat het vraagblok aan de gebruiker zien, met aandacht voor de hoeveelheid rood.

---

## Phase 4: User Story 2 - Een video uploaden zonder de editor te verlaten (Priority: P1)

**Goal**: uploaden vanuit het videoblok met de code van de videobibliotheek (FR-021 t/m FR-026).

**Independent Test**: open een videoblok, upload een geldige en een geweigerde video, werk intussen aan een ander blok en kies daarna
de nieuwe video.

### Gedeelde uploadcode

- [X] T012 [P] [US2] Verplaats `percent` en `statusText` uit `frontend/src/components/UploadIndicator.vue` naar `frontend/src/lib/uploadStatus.js` en gebruik ze daar. `frontend/tests/upload-indicator.test.js` slaagt zonder aanpassing.
- [X] T013 [P] [US2] Verplaats het kiezen van bestanden, `ensureSettings`, `chosenFiles` en `startUploads` uit `frontend/src/views/VideosView.vue` naar `useUploadFlow()` in `frontend/src/lib/uploadFlow.js`, met een optionele `onSettingsError`. De videobibliotheek geeft die niet mee en houdt haar gedrag. `frontend/tests/videos-view.test.js` en `frontend/tests/uploads-resume.test.js` slagen zonder andere verwachtingen.

### In het videoblok

- [X] T014 [P] [US2] Schrijf `frontend/tests/upload-rows.test.js` (eerst falend) voor elke toestand in [data-model.md](data-model.md) § Upload: tekst, voortgangsbalk met waarde en naam, de juiste actie (`cancel` of `dismiss` van de store) en geen keuzeknop. Een upload met `done` staat er alleen zolang de video niet in de meegegeven lijst zit. Alleen een andere toestand wordt voorgelezen, niet elk percentage.
- [X] T015 [US2] Maak `frontend/src/editor/UploadRows.vue` met `upload-row` en `data-state`, met `uploadStatus.js` en de store uit `frontend/src/stores/uploads.js`. T014 slaagt.
- [X] T016 [US2] Breid `frontend/tests/video-picker.test.js` uit (eerst falend, met Pinia) volgens [contracts/ui.md](contracts/ui.md) §5: de knop `upload-video` heeft tooltip en naam "Video uploaden" en is er ook zonder video's, tijdens het laden en na een laadfout; na het kiezen van bestanden opent het bestaande uploadvenster; een onderbroken upload toont de melding, en "Verwijderen" haalt hem weg; uploads staan boven de video's, ook bij een zoekterm zonder resultaat; als `addedCount` stijgt, komt de nieuwe video erbij terwijl zoekterm, focus en lijst blijven; de video wordt niet vanzelf gekozen; een video van het verkeerde soort is niet te kiezen; de meldingen bij een laadfout en bij een fout in de uploadinstellingen kloppen.
- [X] T017 [US2] Roep `useUploadFlow()` aan in `frontend/src/editor/Inspector.vue`, zet daar `UploadDialog` en de bestandskiezer, en geef `chooseFiles` via `provide` door aan `frontend/src/editor/VideoPicker.vue`. Bouw daar de knop en `UploadRows`. Toon `ResumeNotice` boven de lijst en roep `loadInterrupted()` één keer aan als de sidebar opent. Eerste keer laden en stil opnieuw laden zijn twee gevallen; bij het tweede blijft de oude lijst staan. Vervang de tekst "Upload ze bij Video's". T016 slaagt.
- [X] T018 [US2] Geef de sidebar in `frontend/src/editor/Inspector.vue` onderaan ruimte, zodat de ronde uploadknop uit `frontend/src/components/UploadIndicator.vue` "Verwijderen" en de onderste keuzelijst niet bedekt.
- [X] T019 [US2] Schrijf `e2e/tests/022-editor-sidebar-blocks/upload-in-editor.spec.js` met `holdUploads` en `videoFixture` uit `e2e/helpers/video-upload.js`: uploaden vanuit een leeg videoblok, voortgang in de lijst en niet te kiezen, van blok wisselen en terug, na afloop kiezen zonder verversen; niet-opgeslagen wijzigingen blijven; Escape in het uploadvenster laat blok en sidebar staan; een nagebootste weigering van de server staat met oorzaak in de lijst tot "Sluiten"; de video staat ook in de videobibliotheek; op 1024 px is "Verwijderen" te klikken met een lopende upload. Voeg ook een nieuw videoblok toe, klik op "Opslaan" met een vertraagd antwoord en open intussen het uploadvenster: na het antwoord staat het er nog, met de ingevulde naam.

**Checkpoint**: US2 werkt los en de videobibliotheek is niet veranderd.

---

## Phase 5: User Story 3 - Blokken herkennen en verbinden (Priority: P2)

**Goal**: overal dezelfde naam, kleur en icoon, en een duidelijk "Gaat naar"-menu (FR-001, FR-002, FR-013 t/m FR-020).

**Independent Test**: maak een cursus met beide bloktypes en een lange videonaam, en stel alle verbindingen in via het "Gaat naar"-menu.

### Namen, kleuren en iconen

- [X] T020 [P] [US3] Pas de vier meldingen in `backend/src/lib/courseDraft.js` aan volgens [contracts/ui.md](contracts/ui.md) §7, met de verwachtingen in `backend/tests/unit/courseDraft.test.js`, `backend/tests/integration/courseSave.test.js` en `backend/tests/integration/courseConnections.test.js` (eerst falend).
- [X] T021 [P] [US3] Pas de frontendtests aan (eerst falend) op de namen uit [contracts/ui.md](contracts/ui.md) §7 en `BlockTypeIcon` op elke plek: `frontend/tests/canvas-tools.test.js`, `frontend/tests/node-badges.test.js`, `frontend/tests/course-connections.test.js` (keuzemenu), `frontend/tests/publish-dialog.test.js`, `frontend/tests/editor-round-one.test.js` en `frontend/tests/long-video-names.test.js`, waar die de oude namen noemen.
- [X] T022 [US3] Voer de namen en iconen door in `frontend/src/editor/Inspector.vue`, `CanvasEditor.vue` (`add-video`, `add-question`), `ConnectMenu.vue`, `VideoNode.vue`, `QuestionNode.vue` en `IssueGroups.vue` in dezelfde map, en in `frontend/src/lib/completeness.js`. Het label van het videoblok ligt over de miniatuur, zodat het blok even hoog blijft. T021 slaagt.
- [X] T023 [US3] Zet de e2e-tests om naar de nieuwe namen: `e2e/helpers/course.js` en de bestanden in `e2e/tests/` die `'Video'`, `'Vraag'`, "Video-onderdeel", "Nieuw video-onderdeel" of "Nieuwe vraag" als knop, menukeuze of kop gebruiken (mappen 004, 005, 006, 018, 020 en 021). "Nieuwe vraag" als tekst in een leeg vraagblok blijft.

### "Gaat naar"-menu

- [X] T024 [P] [US3] Schrijf `frontend/tests/block-select.test.js` (eerst falend) voor elke rij in [contracts/ui.md](contracts/ui.md) §4: eerste regel "Geen volgend onderdeel"; icoon, naam, `title` en toegankelijke naam per regel; geen videoduur of zoekveld; alle toetsen, waarbij Escape niet bij het venster aankomt; letters typen springt naar een naam; klik ernaast sluit zonder wijziging.
- [X] T025 [US3] Maak `frontend/src/editor/BlockSelect.vue` met `blockTypes.js` en `BlockTypeIcon`. Knop en regels zijn "minstens 40 px hoog", de lijst "hoogstens 320 px hoog"; de lijst scrolt bij openen in beeld. T024 slaagt.
- [X] T026 [US3] Vervang beide `<select>`s in `frontend/src/editor/NodeEditForm.vue` door `BlockSelect`, met het zichtbare label "Gaat naar" bij een antwoord en "Daarna" bij een video, en met `data-test` `target` en `next`. Welke blokken erin staan en hun volgorde blijven gelijk. Zet de tests bij `"Daarna" en "Gaat naar…"` in `frontend/tests/course-connections.test.js` en waar nodig `frontend/tests/question-node.test.js` om van `setValue` naar klikken.
- [X] T027 [US3] Schrijf `e2e/tests/022-editor-sidebar-blocks/block-select.spec.js`: verbinden en "Geen volgend onderdeel" zijn meteen op het canvas te zien; een lange naam wordt afgekapt met "…" en is als `title` volledig; elke regel is minstens 40 px hoog; het menu bij het onderste antwoord is op 1024 px helemaal te bereiken; alles met het toetsenbord. Pas de combobox "Daarna" in `e2e/tests/005-course-step-branching/route-connect.spec.js` aan.

**Checkpoint**: nergens in de editor staat nog "Video-onderdeel" of "Vraag" als bloknaam.

---

## Phase 6: User Story 4 - Rustig uitbreiden op het canvas (Priority: P2)

**Goal**: kort keuzemenu, plusje alleen waar nodig, en een blok kiezen dat altijd lukt (FR-006, FR-027 t/m FR-029, FR-031).

**Independent Test**: maak vanaf een videoblok een nieuw blok via een lege plek, verbind daarna rechtstreeks met een bestaand blok en kijk
wanneer het plusje verdwijnt.

- [X] T028 [P] [US4] Pas de tests van het keuzemenu in `frontend/tests/course-connections.test.js` aan (eerst falend): alleen `new-video` en `new-question`, en `remove-connection` als het punt verbonden is; geen `existing` of `search`, ook niet bij meer dan 8 blokken; pijlen wisselen van keuze; Escape sluit zonder wijziging.
- [X] T029 [P] [US4] Schrijf `frontend/tests/canvas-blocks.test.js` (eerst falend): `plus` staat er alleen bij `next === null` en volgt verbinden, weghalen en ongedaan maken, terwijl het verbindingspunt blijft bestaan; Enter en spatie op een blok openen de sidebar; elk blok heeft de naam uit `blockName`; Vue Flow krijgt `node-drag-threshold` 5 (gedeeld door de zoom), `disable-keyboard-a11y` en geen verbindingen die met Tab bereikbaar zijn.
- [X] T030 [US4] Haal in `frontend/src/editor/ConnectMenu.vue` de bestaande blokken, het zoekveld en `choose` weg, en `chooseFromMenu` uit `frontend/src/editor/CanvasEditor.vue`. T028 slaagt.
- [X] T031 [US4] Toon in `frontend/src/editor/VideoNode.vue` de cirkel alleen zonder uitgaande verbinding, en bouw R8 in `frontend/src/editor/CanvasEditor.vue`. T029 slaagt.
- [X] T032 [US4] Zet de e2e-tests in `e2e/tests/005-course-step-branching/` (`route-connect.spec.js`, `route-save.spec.js`) die een bestaand blok via het keuzemenu kiezen om naar het "Gaat naar"-menu in de sidebar.
- [X] T033 [US4] Schrijf `e2e/tests/022-editor-sidebar-blocks/canvas.spec.js` met echte muisbewegingen: slepen naar een lege plek geeft het korte menu en maakt een verbonden blok; slepen naar een bestaand blok verbindt zonder menu; vanaf een verbonden videoblok opnieuw slepen vervangt de lijn; klikken met 3 px beweging opent de sidebar van dat blok, ook als een ander blok open was; verder slepen verplaatst het blok; op zoom 0,5 en 1,5 werkt dit ook.

**Checkpoint**: verbinden kan met de muis op het canvas en met het toetsenbord in de sidebar.

---

## Phase 7: User Story 5 - Het startonderdeel vinden (Priority: P3)

**Goal**: "Startonderdeel" bovenaan (FR-003 t/m FR-005).

**Independent Test**: open een lang vraagblok en zet het vinkje aan zonder te scrollen.

- [X] T034 [US5] Breid `frontend/tests/question-node.test.js` uit (eerst falend): `start` staat direct na `step-issues`, en zonder melding als eerste, bij beide bloktypes; aanzetten maakt alleen dit blok het startonderdeel; `remove-step` staat onderaan.
- [X] T035 [US5] Verplaats het vinkje in `frontend/src/editor/NodeEditForm.vue` met dezelfde stijl. "Verwijderen" blijft rechtsonder achter de lijn. T034 slaagt.

---

## Phase 8: Afronden

- [X] T036 [P] Schrijf `frontend/tests/editor-sidebar-accessibility.test.js`: elke knop met alleen een icoon in de sidebar, de videolijst en het canvas heeft een naam (FR-030); elk bedienbaar element is met Tab te bereiken (FR-031); goed, fout en bloktype zijn ook zonder kleur te herkennen (FR-009, FR-020).
- [X] T037 [P] Zet verwijzingen naar spec 022 in `specs/004-course-steps-draft/contracts/ui.md`, `specs/005-course-step-branching/contracts/ui.md` en `specs/018-editor-library-polish/contracts/ui.md`, bij het gedrag dat hier verandert.
- [X] T038 [P] Werk `docs/backlog.md` bij onder "UI-refactor van de cursus-editor" (gebouwd met spec 022; een usabilitytest voor SC-001 t/m SC-004 is nog nodig) en onder "Feedback per antwoord in plaats van per vraag" (het veld is weg, de gegevens niet). Zet daar ook dat FR-15-VR tot die tijd niet volledig is ingevuld, en dat afstemming met de stakeholder nog open staat. Pas `docs/e2e plans/e2e-plan-spec-004.md`, `docs/e2e plans/e2e-plan-spec-005.md` en `frontend/README.md` aan.
- [X] T039 Zoek in `frontend/src`, `frontend/tests`, `backend/src` en `e2e/` naar "ideo-onderdeel", "raag-onderdeel", "Bestaand onderdeel", `chooseFromMenu` en `feedback-hint`. Verwijder wat over is en werk commentaar bij dat het oude gedrag beschrijft.
- [X] T040 Draai lint en tests van `frontend/` en `backend/` tegelijk, daarna alle e2e-tests, en vergelijk met T001. Noteer het resultaat onder deze taak in `specs/022-editor-sidebar-blocks/tasks.md`.
  - Resultaat (2026-12-23): backend 850 van 850 en e2e 203 van 203 geslaagd (185 bestaand, 18 nieuw), frontend 801 geslaagd en 3 gefaald; lint van beide zonder meldingen.
  - De 3 gefaalde tests staan in `frontend/tests/course-menu.test.js` ("shows the icon of …"). Ze horen bij een losse wijziging in `frontend/src/editor/CourseMenu.vue` (het beschikbaarheidsicoon in de titelknop is weg), niet bij deze feature. Later die dag bevestigd als bedoeld; de tests zijn aangepast.
- [X] T041 Loop de handmatige controle uit `specs/022-editor-sidebar-blocks/quickstart.md` na in een echte browser, ook met een rode en een groene huisstijl en op 1024 px. Noteer afwijkingen onder deze taak in `specs/022-editor-sidebar-blocks/tasks.md`.
  - Nagelopen in Chromium met Playwright: stap 1–3 en 5–19 van de quickstart, met beelden in de standaard-, een rode en een groene huisstijl; de rode en groene op 1024 px. Stap 4 is alleen op de gegevens gecontroleerd (de feedback staat na opslaan nog in de API), niet in de klassikale les zelf. Van stap 17 is het uploaden met alleen het toetsenbord niet apart in de browser gedaan.
  - Gevonden en opgelost: de klikmarge van 5 px hing af van de zoom (op 50% was die 2,5 px); de zoom wordt nu verrekend.

---

## Dependencies & Execution Order

- **Setup**: T001 vóór elke wijziging.
- **Foundational** (T002–T006, T042 en T043): blokkeert alle stories. T003 → T004, T005 → T006 en T042 → T043. T042 en T043
  zijn later toegevoegd, vandaar de nummers; ze horen in fase 2.
- **US1**: T007 en T008 → T009 → T010 → T011.
- **US2**: T012 en T013 → T014 → T015 → T016 → T017 → T018 → T019. Los van US1.
- **US3**: T020 staat los. T021 → T022 → T023, en T024 → T025 → T026 → T027.
- **US4**: na US3, want T032 gebruikt het nieuwe menu en beide stories wijzigen `ConnectMenu.vue`.
- **US5**: los van de andere stories.
- **Afronden**: als laatste.

```text
Setup → Foundational ─┬→ US1 ───────┐
                      ├→ US2 ───────┼→ Afronden
                      ├→ US3 → US4 ─┤
                      └→ US5 ───────┘
```

Deze bestanden komen in meerdere stories terug; laat die taken na elkaar lopen:

- `frontend/src/editor/NodeEditForm.vue`: T009, T026, T035
- `frontend/src/editor/CanvasEditor.vue`: T006, T022, T030, T031
- `frontend/src/editor/Inspector.vue`: T017, T018, T022
- `frontend/src/editor/QuestionNode.vue`: T010, T022
- `frontend/src/editor/VideoNode.vue`: T022, T031
- `frontend/tests/question-node.test.js`: T007, T026, T034
- `frontend/tests/course-connections.test.js`: T021, T026, T028

## Parallel Example

- **Foundational**: T002, T003, T005 en T042.
- **US1**: T007 en T008.
- **US2**: T012 en T013; T014 na T012.
- **US3**: T020, T021 en T024.
- **US4**: T028 en T029.
- **US5**: geen; alleen parallel met US2.
- **Afronden**: T036, T037 en T038.

## Implementation Strategy

- **MVP**: Setup, Foundational en US1. Daarmee is te zien welk antwoord goed is, het grootste probleem uit de test.
- **Daarna US2**: het uploaden; dit is los te laten zien.
- **Dan US3 en US4 samen**: tussen die twee staan bestaande blokken nog in het keuzemenu op het canvas; dat werkt, maar is niet het eindbeeld.
- **US5 kan eerder**: het zijn twee kleine taken, bijvoorbeeld direct na US1.
- **Stap voor stap**: stop na elke fase bij het checkpoint, draai de tests van die story en laat het zien.
