---
description: "Takenlijst voor de feature Videobibliotheek: slepen, uploaden en aanpassen op de card"
---

# Tasks: Videobibliotheek: slepen, uploaden en aanpassen op de card

**Input**: Design documents from `/specs/023-video-library-cards/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md),
[contracts/ui.md](contracts/ui.md), [quickstart.md](quickstart.md)

**Tests**: horen erbij, zoals in spec 020 tot en met 022; het plan noemt ze per laag. Schrijf ze vóór de implementatie en
controleer dat ze eerst falen, behalve waar de taak zegt dat ze bestaand gedrag vastleggen. Vitest voor gedrag en teksten,
Playwright voor slepen, plek, focus en hele handelingen.

**Conventies**: code en `data-test`-namen in het Engels; schermteksten in het Nederlands, letterlijk uit
[contracts/ui.md](contracts/ui.md).

**Kernregels**:

- **Eén uploader**: er is nooit meer dan één bestandskiezer en één venster "Video toevoegen" in de pagina (FR-023).
- **Rechten blijven op de server**: `backend/src/modules/videos/videoRepository.js` en `videoUploadGuard.js` veranderen niet.
- **Nooit beperken zonder te weten wie toegang verliest**: laadt de lijst met organisaties niet, dan wordt er niets bewaard (R6).
- **Tests met oude teksten** werk je bij in dezelfde taak als de tekst zelf.
- Geen nieuwe dependencies, API-routes of migratie.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: kan parallel (andere bestanden, geen afhankelijkheden)
- **[Story]**: de user story van de taak (US1–US4)

---

## Phase 1: Setup

- [X] T001 Leg de startlijn vast: draai `npm test` in `backend/` en `frontend/` tegelijk, daarna `npm run test:local` in `e2e/`, en noteer de aantallen geslaagd en gefaald onder deze taak in `specs/023-video-library-cards/tasks.md`.
  - Startlijn 2026-12-23: frontend 80 bestanden, 804 geslaagd; backend 108 bestanden, 850 geslaagd; e2e 204 geslaagd. Niets gefaald.

---

## Phase 2: Foundational (blokkeert alle user stories)

**Doel**: overal dezelfde namen uit één lijst (R10, FR-039) en de beschikbaarheidsonderdelen van de editor algemeen bruikbaar (R6).

- [X] T002 [P] Pas de tests met oude namen aan (eerst falend) volgens [contracts/ui.md](contracts/ui.md) §8: `frontend/tests/admin-video-filters.test.js`, `frontend/tests/admin-video-dialog.test.js`, `frontend/tests/admin-videos-view.test.js`, `frontend/tests/course-library-view.test.js`, `frontend/tests/course-sharing-editor.test.js`, `frontend/tests/upload-dialog.test.js`, `frontend/tests/videos-view.test.js` en `frontend/tests/video-details-dialog.test.js`. Voeg `frontend/tests/action-log-view.test.js` toe: een bestaande regel met `public` → `private` toont "beschikbaarheid: Publiek → Privé".
- [X] T003 [P] Pas `backend/tests/integration/coursePublishAvailability.test.js`, `courseLibrary.test.js`, `courseVideos.test.js` en `videoVisibility.test.js` in dezelfde map aan waar ze een van de drie serverteksten noemen (eerst falend), en wijzig daarna die teksten volgens §8 in `backend/src/lib/errors.js`, `backend/src/lib/videoChoices.js` en `backend/src/modules/videos/videoService.js`.
- [X] T004 Haal alle namen uit `AVAILABILITY_STATUS` in `frontend/src/lib/availability.js`: pas `frontend/src/components/AvailabilityPicker.vue` (geen eigen namen, ook niet voor video's), `frontend/src/components/AdminVideoDialog.vue`, `frontend/src/lib/adminVideoFilters.js`, `frontend/src/views/admin/ActionLogView.vue`, `frontend/src/library/MyCoursesTab.vue`, `frontend/src/components/SharedVideosWarningDialog.vue`, `frontend/src/views/VideosView.vue` en `frontend/src/components/VideoDetailsDialog.vue` aan (die laatste vervalt pas in T033), en verwijder `AVAILABILITY_LABEL` uit `frontend/src/lib/publication.js`. T002 slaagt.
- [X] T005 [P] Schrijf `frontend/tests/availability-menu.test.js` (eerst falend) volgens [contracts/ui.md](contracts/ui.md) §5: volgorde Privé, Selectief, Publiek met icoon en kleur; `iconOnly` heeft tooltip en toegankelijke naam; `selectiveDisabled` zet Selectief uit met "Er zijn nog geen andere organisaties."; pijltjes, Enter en Escape werken, Escape sluit alleen het menu en geeft de focus terug.
- [X] T006 Maak `frontend/src/components/AvailabilityMenu.vue` uit de knop en het menu van `frontend/src/editor/AvailabilityButton.vue`; die laatste houdt alleen over wat bij een cursus hoort (kopie niet delen, bezig met publiceren). T005 slaagt en `frontend/tests/availability-button.test.js` slaagt zonder andere verwachtingen.
- [X] T007 [P] Schrijf `frontend/tests/availability-dialog.test.js` (eerst falend) voor `subject="video"`: ruimer maken bewaart direct; Selectief toont de organisaties met "Jouw eigen organisatie houdt altijd toegang." en bewaart pas met minstens één organisatie; verliest iemand toegang, dan eerst de waarschuwing met icoon en juiste aantal, en "Annuleren" bewaart niets; Selectief zonder overgebleven organisaties toont "Niemand anders ziet deze video nu."; een mislukking geeft een melding; `404` geeft `gone` zonder tweede melding.
- [X] T008 Verplaats `frontend/src/editor/CourseAvailabilityDialog.vue` naar `frontend/src/components/AvailabilityDialog.vue` met `subject` ('video' of 'course'), `gone` en de opvallende waarschuwing uit §5 (`--todo`, `--todo-soft`, icoon). Pas de uitleg bij Selectief voor video's aan in `frontend/src/components/AvailabilityPicker.vue` en de import in `frontend/src/editor/CourseEditor.vue`. T007 slaagt en de cursustests in `frontend/tests/course-sharing-editor.test.js` blijven slagen.
- [X] T009 Werk de oude namen bij in `e2e/helpers/sharing.js`, `e2e/tests/009-course-sharing-library/` (`course-library.spec.js`, `restricted-videos.spec.js`, `share-on-publish.spec.js`), `e2e/tests/011-course-reference-copy/copy-videos.spec.js`, `e2e/tests/004-course-steps-draft/` (`course-unavailable-video.spec.js`, `course-video-picker.spec.js`), `e2e/tests/003-central-video-library/` (`video-upload-availability.spec.js`, `video-visibility.spec.js`) en `e2e/tests/014-admin-video-overview/admin-video-edit-delete.spec.js`.

**Checkpoint**: de cursuseditor werkt zoals eerst en overal staan de nieuwe namen. Alle tests zijn groen.

---

## Phase 3: User Story 1 - Video's slepen en stap voor stap toevoegen (Priority: P1) 🎯 MVP

**Goal**: slepen of kiezen opent hetzelfde venster, met een stap per video (FR-001 t/m FR-014).

**Independent Test**: sleep drie geldige video's en één niet-ondersteund bestand naar het sleepvlak en voeg de video's toe. Herhaal dit met de knop en alleen het toetsenbord.

- [X] T010 [P] [US1] Schrijf `frontend/tests/video-uploader.test.js` en breid `frontend/tests/uploads-store.test.js` uit (eerst falend) volgens R1 en R4: `chooseFiles` opent de bestandskiezer; `offerFiles` splitst een selectie in geschikte bestanden en `refusals` met bestandsnaam en reden (ander type, map); alleen geweigerde bestanden openen geen venster; een volgende keuze of "Sluiten" maakt `refusals` leeg; laden de uploadinstellingen niet, dan volgt "Uploaden lukt nu niet. Probeer het later opnieuw."
- [X] T011 [P] [US1] Herschrijf `frontend/tests/upload-dialog.test.js` (eerst falend) volgens [contracts/ui.md](contracts/ui.md) §4: één video tegelijk; "1 van 3", na "Uploaden" meteen "2 van 3", na de prullenbak "1 van 2", geen teller bij één video; `upload` geeft precies één video door; na de laatste volgt `close`; begin op Privé, ook als `defaultVisibility` anders is; Selectief vraagt minstens één organisatie; "Uploaden" is uit tijdens controle en bij een ongeldige video, met de reden; `event.detail > 1` en herhaalde Enter starten geen tweede video; "Annuleren" heet "Sluiten" na de eerste upload; ingevulde gegevens van een andere stap lopen niet door elkaar; de focus staat na elke stap in "Naam", of op de prullenbak bij een ongeldige video.
- [X] T012 [P] [US1] Schrijf `frontend/tests/file-drop.test.js` (eerst falend) volgens R3: `dragging` en `over` gaan aan en uit; buiten het vlak loslaten doet niets en wordt tegengehouden; de muis buiten het venster beëindigt het slepen; tekst slepen wordt genegeerd; met een open venster (`modalOpen()`) gebeurt er niets; bestanden en mappen komen door naar `offerFiles`; na afbreken van de pagina zijn de luisteraars weg.
- [X] T013 [US1] Breid `frontend/src/stores/uploads.js` uit met `registerUploader`, `chooseFiles`, `offerFiles` en `refusals` ([data-model.md](data-model.md) § Upload). Laat `registerFilePicker` en `openFilePicker` staan tot T015, zodat uploaden tussendoor blijft werken.
- [X] T014 [US1] Maak van `frontend/src/components/UploadDialog.vue` een venster met een stap per video volgens §4 en R2: velden in de volgorde naam, beschikbaarheid, beschrijving; `AvailabilityMenu` en bij Selectief `AvailabilityPicker` met `organisations-only`; rode prullenbak `remove-entry`; meldvak voor de stap. Alle bestanden worden bij het openen gecontroleerd. T011 slaagt.
- [X] T015 [US1] Maak `frontend/src/components/UploadRefusals.vue` en `frontend/src/components/VideoUploader.vue` (bestandskiezer, venster, elke video via `uploads.addFiles([entry])`) en zet `VideoUploader` één keer in `frontend/src/components/OrganisationLayout.vue`. Verwijder in dezelfde taak de eigen aansluiting in `frontend/src/views/VideosView.vue` en `frontend/src/editor/Inspector.vue`, laat `frontend/src/editor/VideoPicker.vue` en het rondje in `frontend/src/components/UploadIndicator.vue` `uploads.chooseFiles()` aanroepen, en verwijder `frontend/src/lib/uploadFlow.js`, `registerFilePicker` en `openFilePicker`. Zet `UploadRefusals` meteen bij de uploadknop in `VideoPicker.vue`, zodat een geweigerd bestand ook in de editor uitleg geeft (FR-005); leg dat vast in `upload-in-editor.test.js`. Pas `frontend/tests/upload-in-editor.test.js`, `video-picker.test.js`, `videos-view.test.js` en `organisation-layout.test.js` in `frontend/tests/` aan. T010 slaagt.
- [X] T016 [US1] Maak `frontend/src/lib/fileDrop.js` en `frontend/src/components/DropZone.vue` met de toestanden en teksten uit §3 en `UploadRefusals` onder de knop. T012 slaagt.
- [X] T017 [US1] Zet `DropZone` in `frontend/src/views/VideosView.vue` volgens §2: `page-wide`, rechts en vast in beeld, onder 1000 px boven de cards, in de code vóór de cards, ook in een lege bibliotheek. Verwijder de twee knoppen "Video toevoegen" en geef thumbnails `draggable="false"`.
- [X] T018 [US1] Pas `uploadVideos` en `startHalfUpload` in `e2e/helpers/video-upload.js` aan de stappen aan (`pick-…` in plaats van `visibility-…`), en werk `video-upload.spec.js`, `video-upload-validation.spec.js` en `video-resume.spec.js` in `e2e/tests/002-video-library/`, `e2e/tests/003-central-video-library/video-upload-availability.spec.js`, `e2e/tests/012-flat-video-mode/flat-video-upload.spec.js` en `e2e/tests/022-editor-sidebar-blocks/upload-in-editor.spec.js` bij.
- [X] T019 [US1] Schrijf `e2e/tests/023-video-library-cards/add-videos.spec.js`: drie video's en `clip.mov` loslaten op het vlak geeft "1 van 3" en de uitleg; loslaten ernaast doet niets; alles toevoegen lukt; dubbelklikken op "Uploaden" start één video; hetzelfde lukt met alleen het toetsenbord vanaf "Bestanden kiezen"; het keuzemenu valt op 1024 en 800 px niet buiten beeld.

**Checkpoint**: toevoegen werkt in de bibliotheek én de editor met hetzelfde venster. Laat dit aan de gebruiker zien.

---

## Phase 4: User Story 2 - Zien hoe het met uploads gaat (Priority: P1)

**Goal**: de voortgang blijft open tot de gebruiker sluit of alles 5 seconden gelukt is, en toont waarom iets mislukt (FR-015 t/m FR-021).

**Independent Test**: upload twee geldige video's en meet wanneer het voortgangsvenster sluit. Herhaal dit met een video die de server weigert.

- [X] T020 [P] [US2] Herschrijf `frontend/tests/upload-indicator.test.js` met nepklok (eerst falend) volgens [data-model.md](data-model.md) § Voortgangsvenster: opent bij toevoegen op elke pagina; is na 4,9 seconden nog open en na 5 dicht met een lege lijst; een nieuwe upload stopt het aftellen; een mislukte houdt het open; sluiten stopt geen upload; na sluiten opent het bij een mislukking, maar niet als een wachtende upload vanzelf begint; een geannuleerde upload telt niet als mislukt; het meldvak noemt toestanden en geen procenten.
- [X] T021 [P] [US2] Breid `frontend/tests/uploads-store.test.js` en `frontend/tests/uploads-resume.test.js` uit (eerst falend): `addedByUserCount` per toevoeging, `failedCount` bij `rejected` en `expired` (ook bij weigeren vóór het versturen), `clearDone` haalt alleen gelukte regels weg.
- [X] T022 [P] [US2] Pas `frontend/tests/upload-rows.test.js` aan (eerst falend) volgens [contracts/ui.md](contracts/ui.md) §7: gelijke regels voor beide lijsten, vinkje of waarschuwingsicoon naast de tekst, label "Hervat", en geen eigen meldvak.
- [X] T023 [US2] Voeg `addedByUserCount`, `failedCount` en `clearDone` toe aan `frontend/src/stores/uploads.js` en verwijder `noticeCount`, `rejections` en `dismissRejection`. T021 slaagt.
- [X] T024 [US2] Verplaats `frontend/src/editor/UploadRows.vue` naar `frontend/src/components/UploadRows.vue` volgens §7 en gebruik het in `frontend/src/editor/VideoPicker.vue`. T022 slaagt.
- [X] T025 [US2] Bouw `frontend/src/components/UploadIndicator.vue` om volgens R5 en §7: één toestand open of dicht, `UploadRows`, `close-panel`, 5 seconden, vast meldvak, en focus naar het rondje als het venster sluit terwijl de focus erin staat. Verwijder `frontend/src/components/UploadRejectedDialog.vue`, het gebruik in `frontend/src/components/OrganisationLayout.vue` en `frontend/tests/upload-rejected-dialog.test.js`. T020 slaagt.
- [X] T026 [US2] Schrijf `e2e/tests/023-video-library-cards/upload-progress.spec.js`: sluit niet eerder dan 5 seconden na de laatste gelukte upload; een nagebootste weigering van de server blijft staan met de reden, zonder losse melding; na sluiten opent het venster weer bij een mislukking; een mislukking tijdens stap 2 laat het venster "Video toevoegen" en de ingevulde tekst staan, en de voortgang bedekt dat venster niet. Pas `e2e/tests/002-video-library/video-upload-validation.spec.js` aan waar het de losse melding verwacht.

**Checkpoint**: US1 en US2 samen lossen de uploadproblemen uit de usabilitytest op.

---

## Phase 5: User Story 3 - Een video aanpassen op de card (Priority: P1)

**Goal**: titel, beschrijving en beschikbaarheid aanpassen op de card, zonder videovenster (FR-027 t/m FR-044).

**Independent Test**: wijzig van een eigen video de titel, beschrijving en beschikbaarheid, ververs de pagina en controleer de waarden. Bekijk daarna een video van een andere organisatie.

- [X] T027 [P] [US3] Schrijf `frontend/tests/inline-text-field.test.js` (eerst falend) voor elke regel van [data-model.md](data-model.md) § Tekst op de card en de teksten uit [contracts/ui.md](contracts/ui.md) §6: klik, Enter en spatie openen; verlaten bewaart; Enter bewaart een titel en geeft in de beschrijving een nieuwe regel; Escape zet terug; geen wijziging bewaart niets; leeg of alleen spaties zet de oude titel terug met uitleg; te lange tekst wordt afgekapt met melding, geteld per Unicode-teken; bij een fout blijft de tekst staan met "Opnieuw proberen" en "Annuleren"; twee wijzigingen gaan na elkaar; een nieuwe `value` tijdens het typen verandert de tekst niet; bij verlaten van de pagina wordt nog bewaard; `readonly` toont een afgekapte tekst volledig via `show-full`; een schermlezer hoort "Opgeslagen" (`role="status"`) en een fout (`role="alert"`) (FR-048).
- [X] T028 [P] [US3] Schrijf `frontend/tests/video-card.test.js` (eerst falend) volgens §6: eigen video met potlood, icoon en rode "Verwijderen"; video van een ander zonder die drie; geen datum; duur, grootte, soort en eigenaar wel; elk veld stuurt alleen zichzelf naar `save`; een keuze haalt eerst de actuele gegevens en organisaties op; laden die niet, dan "Aanpassen lukt nu niet. Probeer het later opnieuw." en geen verzoek; dezelfde keuze doet niets; `404` geeft `gone`; elk icoon heeft een tooltip en een naam met de titel van de video.
- [X] T029 [P] [US3] Pas `frontend/tests/video-library.test.js` aan (eerst falend): `SORT_OPTIONS` zonder `newest` en `oldest`, standaard `name-asc`. Pas `frontend/tests/videos-view.test.js` aan (eerst falend) volgens R8: na een wijziging geen nieuwe `listVideos`; de volgorde staat stil tijdens aanpassen en klopt erna; een voltooide upload wist getypte tekst niet; een lijst van vóór een wijziging wordt genegeerd; zoekterm en filters blijven staan; na verwijderen gaat de focus naar de volgende card, anders de vorige, anders "Bestanden kiezen".
- [X] T030 [US3] Maak `frontend/src/components/InlineTextField.vue` volgens R7, met `createAutosave` uit `frontend/src/lib/autosave.js` (alleen `flush`) en `frontend/src/lib/textLength.js`. Grenzen: naam "1–255 tekens na weghalen van spaties aan de randen", beschrijving "0 tot `descriptionMaxLength` tekens (standaard 1000)". Het veld ligt over de card en groeit mee. Het meldvak voor de status staat er altijd, zodat schermlezers een wijziging horen. Tijdens onbewaarde tekst waarschuwt de browser bij sluiten. T027 slaagt.
- [X] T031 [US3] Maak `frontend/src/components/VideoCard.vue` volgens §6 en R9, met `InlineTextField`, `AvailabilityMenu` (`iconOnly`) en `AvailabilityDialog` (`subject="video"`). Vaste hoogte per regel, ook zonder beschrijving en bij video's van anderen. De card kent de pagina niet. T028 slaagt.
- [X] T032 [US3] Verwijder de sorteringen op datum uit `frontend/src/lib/videoLibrary.js` en gebruik `VideoCard` in `frontend/src/views/VideosView.vue` volgens R8: lijst zelf bijwerken, stilstaande volgorde, focus en verwijderen. T029 slaagt.
- [X] T033 [US3] Verwijder `frontend/src/components/VideoDetailsDialog.vue` en `frontend/tests/video-details-dialog.test.js`, en elke verwijzing ernaar in `frontend/src/views/VideosView.vue`. Controleer dat elk nog geldend geval uit die test in T027, T028 of T029 zit.
- [X] T034 [US3] Werk `e2e/tests/002-video-library/video-delete-isolation.spec.js` en `video-edit.spec.js`, `video-library-search.spec.js` en `video-visibility.spec.js` in `e2e/tests/003-central-video-library/` bij: aanpassen op de card, geen videovenster, geen sortering op datum.
- [X] T035 [US3] Schrijf `e2e/tests/023-video-library-cards/video-card.spec.js`: titel, beschrijving en beschikbaarheid staan er na verversen nog; beperken vraagt eerst bevestiging; cards in een rij zijn even hoog met titels van 1 en 255 tekens en met en zonder beschrijving, ook tijdens aanpassen; de focus gaat mee als een card na een nieuwe titel verhuist; alles lukt met alleen het toetsenbord; een andere organisatie kan niets aanpassen, ook niet rechtstreeks via de API (`403`, of `404` als de video onzichtbaar is).

**Checkpoint**: aanpassen kan zonder venster. Laat de card aan de gebruiker zien.

---

## Phase 6: User Story 4 - Hetzelfde uploaden vanuit de cursuseditor (Priority: P2)

**Goal**: uploaden in de editor is aantoonbaar gelijk en zit niet in de weg (FR-022 t/m FR-026).

**Independent Test**: voer in de videobibliotheek en in de cursuseditor dezelfde uploads uit (geldig, ongeldig, mislukt) en vergelijk venster, voortgang en meldingen.

- [X] T036 [P] [US4] Breid `frontend/tests/upload-in-editor.test.js` uit: er is geen sleepvlak; een blok dat bij de eerste keer bewaren opnieuw wordt opgebouwd, sluit het venster niet; een lopende upload staat in de lijst en is niet te kiezen; na afloop is de video zonder verversen te kiezen.
- [X] T037 [US4] Laat het voortgangsvenster in de editor links van de open sidebar staan (sidebar 360 px, tot 1100 px breed 320 px) in `frontend/src/components/UploadIndicator.vue` en `frontend/src/components/OrganisationLayout.vue`. Onder 820 px, waar de sidebar onderaan staat, blijft "Verwijderen" bereikbaar. T036 slaagt.
- [X] T038 [US4] Schrijf `e2e/tests/023-video-library-cards/same-upload.spec.js`: één geldig en vier ongeldige bestanden (`clip.mov`, `corrupt.mp4`, `h265-512x256.mp4`, `too-large-6144x3072.mp4`) geven in de bibliotheek en de editor dezelfde stappen en teksten; niet-opgeslagen wijzigingen in de cursus blijven staan; op 1024 px bedekt de voortgang de videolijst en "Verwijderen" niet.

**Checkpoint**: alle user stories werken.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T039 [P] Schrijf `frontend/tests/video-library-accessibility.test.js`: elk icoon zonder tekst heeft een tooltip en een naam (FR-046); elk bedienbaar element in sleepvlak, venster, card en voortgang is met Tab te bereiken (FR-045); beschikbaarheid, fouten en voortgang zijn ook zonder kleur te herkennen (FR-049).
- [X] T040 [P] Zet verwijzingen naar spec 023 bij het gedrag dat hier verandert in `specs/002-video-library/contracts/ui.md`, `specs/003-central-video-library/contracts/ui.md`, `specs/009-course-sharing-library/contracts/ui.md`, `specs/014-admin-video-overview/contracts/ui.md` en `specs/022-editor-sidebar-blocks/contracts/ui.md`, voor zover die bestanden bestaan.
- [X] T041 [P] Werk `docs/backlog.md` bij (gebouwd met spec 023; cursuscard met dezelfde onderdelen; usabilitytest voor SC-001 t/m SC-003; `docs/requirements.docx` noemt nog de oude namen en sorteren op uploaddatum, bij te werken door de gebruiker), en ook `docs/usability-testomgeving.md`, `docs/e2e plans/e2e-plan-spec-002.md`, `docs/e2e plans/e2e-plan-spec-003.md`, `docs/e2e plans/e2e-plan-spec-009.md` en `frontend/README.md`. Pas in `README.md` en `.env.example` de uitleg van `VIDEO_DEFAULT_VISIBILITY` aan: het venster begint altijd op Privé; de instelling geldt alleen voor een upload zonder meegestuurde keuze.
- [X] T042 Zoek in `frontend/src`, `frontend/tests`, `backend/src` en `e2e/` naar de oude namen (beide opdrachten in `specs/023-video-library-cards/quickstart.md`), `noticeCount`, `rejections`, `registerFilePicker`, `uploadFlow`, `VideoDetailsDialog` en `CourseAvailabilityDialog`. Verwijder wat over is en werk commentaar bij dat het oude gedrag beschrijft (SC-010).
- [X] T043 Draai lint en tests van `frontend/` en `backend/` tegelijk, daarna alle e2e-tests, en vergelijk met T001. Noteer het resultaat onder deze taak in `specs/023-video-library-cards/tasks.md`.
  - Stand 2026-12-23: frontend 86 bestanden, 883 geslaagd; e2e 223 geslaagd; backend 849 van 850 geslaagd; lint schoon.
  - De ene gefaalde backendtest is de snelheidstest in `courseReferencePerformance.test.js`. Die draaide naast de e2e-ronde; los gedraaid slaagt hij.
  - Gevonden en hersteld: de filterknoppen staken op 375 px buiten beeld; het menu op smalle schermen sloot soms vanzelf na het laden (oude fout, buiten spec 023); de e2e-test voor `/admin` zonder sessie wachtte niet op het uitloggen.
- [ ] T044 Loop de handmatige controle uit `specs/023-video-library-cards/quickstart.md` na in een echte browser, ook op 1024 en 800 px. Sleep echte bestanden in Chrome, Edge en Firefox. Noteer afwijkingen, en wat niet gecontroleerd kon worden, onder deze taak in `specs/023-video-library-cards/tasks.md`.
  - Bekeken met schermafdrukken op 1280, 1024 en 800 px. Echte bestanden gesleept in Chromium, Edge en Chrome (via Playwright).
  - Hersteld: focus sprong terug naar de knop bij het openen van een tekst; uploadrondje lag op 800 px over een zoomknop; stipje vóór de uploadstatus; uitgerekt voorbeeld van een platte video.
  - Na opmerkingen van de gebruiker: kaarten weer met wit vlak, rand en schaduw; sleepvlak groter, lager en verder naar rechts. Bekeken op 1920, 1536, 1280, 1024 en 800 px.
  - Uitkomst van de controle met de hand (2026-12-23, [handmatige-controle-ui-specs.md](../../docs/handmatige-controle-ui-specs.md)): 1 t/m 8,
    14, 15 en 18 t/m 20 zijn goed, ook slepen met de hand in Chrome. De tekst van 18 is daarna door spec 026 gewijzigd en nog niet bevestigd.
  - Wacht op goedkeuring van spec 026: 11, 12, 13, 16, 17, 21 en 22 (daar 4.10, 4.11, 4.13, 4.15, 4.16, 4.8 en 6.18). Daarom staat deze
    taak nog open.
  - Niet gedaan: 23 (alleen het toetsenbord), 24 (schermlezer), 25 (1024 en 800 px, met de hand) en slepen in Firefox en Edge met de hand.
    Alleen automatisch getest: 9 en 10.

---

## Dependencies & Execution Order

- **Setup**: T001 vóór elke wijziging.
- **Foundational** (T002–T009): blokkeert alle stories. T002 → T004; T005 → T006; T007 → T008; T004 → T008; T009 na T004 en T008. T003 staat los.
- **US1**: T010, T011 en T012 → T013 → T014 → T015 → T016 → T017 → T018 → T019.
- **US2**: na US1, want beide wijzigen de store. T020, T021 en T022 → T023 → T024 → T025 → T026.
- **US3**: T027–T031 na Foundational, los van US1 en US2; de rest na US1. T027, T028 en T029 → T030 → T031 → T032 → T033 → T034 → T035. T032 na T017, want beide wijzigen `VideosView.vue`. T035 gebruikt de e2e-helper uit T018.
- **US4**: na US1 en US2. T036 → T037 → T038.
- **Afronden**: als laatste. T042 → T043 → T044.

```text
Setup → Foundational → US1 ─┬→ US2 → US4 ─┬→ Afronden
                            └→ US3 ───────┘
```

Deze bestanden komen in meerdere taken terug; laat die na elkaar lopen:

- `frontend/src/stores/uploads.js`: T013, T015, T023
- `frontend/src/views/VideosView.vue`: T004, T015, T017, T032, T033
- `frontend/src/components/UploadIndicator.vue`: T015, T025, T037
- `frontend/src/components/OrganisationLayout.vue`: T015, T025, T037
- `frontend/src/editor/VideoPicker.vue`: T015, T024
- `frontend/src/components/AvailabilityPicker.vue`: T004, T008
- `frontend/tests/uploads-store.test.js`: T010, T021
- `frontend/tests/upload-dialog.test.js`: T002, T011
- `frontend/tests/videos-view.test.js`: T002, T015, T029
- `frontend/tests/upload-in-editor.test.js`: T015, T036

## Parallel Example

- **Foundational**: T002, T003, T005 en T007.
- **US1**: T010, T011 en T012.
- **US2**: T020, T021 en T022.
- **US3**: T027, T028 en T029. InlineTextField en VideoCard (T030, T031) kunnen naast US2 lopen.
- **US4**: geen.
- **Afronden**: T039, T040 en T041.

## Implementation Strategy

- **MVP**: Setup, Foundational en US1. Daarmee werken slepen, meerdere video's en het nieuwe venster, meteen op beide plekken.
- **Daarna US2**: klein, en lost het verdwijnen van de voortgang op.
- **Dan US3**: het grootste deel. Tot T033 blijft het oude videovenster bestaan, zodat aanpassen altijd kan.
- **US4 als laatste**: het delen zelf gebeurt al in US1 en US2; hier komen de plek en het bewijs dat alles gelijk is.
- **Stap voor stap**: stop na elke fase bij het checkpoint, draai de tests van die story en laat het zien.
