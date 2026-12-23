---
description: "Takenlijst voor de feature Publiceerknop, titelmenu en terugknop in de cursuseditor"
---

# Tasks: Publiceerknop, titelmenu en terugknop in de cursuseditor

**Input**: Design documents from `/specs/021-publish-title-menu/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/ui.md](contracts/ui.md), [contracts/api.md](contracts/api.md),
[quickstart.md](quickstart.md)

**Tests**: horen erbij, zoals in deel 1; het plan noemt ze per laag. Schrijf ze vóór de implementatie en controleer dat ze
eerst falen. Vitest voor gedrag en teksten, Playwright voor plek, hoogte en hele handelingen.

**Conventies**: code, klassen en `data-test`-namen in het Engels; schermteksten in het Nederlands, letterlijk uit
[contracts/ui.md](contracts/ui.md).

**Kernregels**:

- **Bibliotheken niet aanpassen**: `frontend/src/components/PublicationStatus.vue`, `statusLabel` en `AVAILABILITY_LABEL` in
  `frontend/src/lib/publication.js`, `frontend/src/lib/origin.js` en `OriginIcon.vue` blijven gelijk.
- **API**: alleen `PUT /courses/:id/details` komt erbij. Bestaande routes houden hun contract.
- Geen nieuwe dependencies en geen migratie.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: kan parallel (andere bestanden, geen afhankelijkheden)
- **[Story]**: de user story van de taak (US1–US5)

---

## Phase 1: Setup

- [X] T001 Controleer met `git status` of deel 1 (spec 020) gecommit is. Zo niet, vraag de gebruiker of dat eerst moet; commit niet zonder antwoord. Noteer de uitkomst onder deze taak in `specs/021-publish-title-menu/tasks.md`.
  - **Resultaat**: Deel 1 is niet gecommit. De gebruiker koos ervoor om direct te bouwen, zonder deel 1 eerst te committen.
- [X] T002 Leg de startlijn vast: draai `npm test` in `backend/` en `frontend/` tegelijk, daarna `npm run test:local` in `e2e/`, en noteer de aantallen geslaagd en gefaald onder deze taak in `specs/021-publish-title-menu/tasks.md`.
  - **Resultaat**: Startlijn: frontend 669 geslaagd; backend 837 geslaagd; e2e 175 van 176 geslaagd. De misser was `018-editor-library-polish/header-stable.spec.js` (US2, opslaan): die faalde ook op ongewijzigde code 1 van de 3 keer, waarschijnlijk door een lettertype dat laat laadt. T042 pakt dat aan.

---

## Phase 2: Foundational (blokkeert alle user stories)

**Doel**: titel en beschrijving los van de blokken (R2), en een bevestigingsvenster met Escape, focus en een derde keuze (R7).

- [X] T003 [P] Pas `frontend/tests/course-dirty.test.js` aan (eerst falend) volgens [data-model.md](data-model.md) § Editorstatus: een gewijzigd blok zet `blocksDirty` en `dirty`; een gewijzigde titel zet `detailsDirty` en `dirty`, niet `blocksDirty`; alleen spaties erbij of een leeg veld telt niet als wijziging; `canSave` is waar bij `blocksDirty`, of bij `detailsDirty` met `detailsState = 'failed'`; ongedaan maken en opnieuw veranderen titel en beschrijving nooit, en een nieuwe titel geeft geen stap in de geschiedenis (FR-029a); "Opslaan" met een leeg veld slaat de blokken op met de laatst opgeslagen titel en beschrijving.
- [X] T004 Vervang `snapCourse` in `frontend/src/lib/history.js` door `snapBlocks` (alleen `startId` en `nodes`); `apply` zet geen naam en beschrijving meer. Pas `frontend/src/editor/context.js` aan: `savedDetails`, `blocksDirty`, `detailsDirty`, `detailsState`, `dirty` en `canSave`. `saveDraft()` stuurt voor een leeg veld de laatst opgeslagen waarde; verwijder daarom de controle die nu bij een lege naam of beschrijving weigert en de pop-up opent (`missing`). Na het opslaan werkt hij `savedDetails` bij met het antwoord, zonder de tekst in het veld te overschrijven, en neemt hij alleen de publicatiestatus en videogegevens over, niet de beschikbaarheid (R3). "Opslaan" in `frontend/src/editor/CourseEditor.vue` volgt tijdelijk nog `ed.dirty`, tot T014. Pas de andere gebruikers van `snapCourse` in `frontend/tests/` aan. T003 slaagt.
- [X] T005 [P] Schrijf `frontend/tests/confirm-dialog.test.js` (eerst falend) volgens [contracts/ui.md](contracts/ui.md) §6: zonder `extraLabel` geeft `confirmDialog` `true` of `false`, zoals nu; met `extraLabel` staat er een derde knop die `'extra'` geeft; Escape en klikken naast het venster geven `false`; de focus staat bij openen op "Annuleren" en gaat bij sluiten terug; het venster heeft een toegankelijke naam; Tab blijft binnen het venster; Escape sluit een `Modal` eronder niet.
- [X] T006 Voeg `extraLabel` toe aan `confirmDialog` in `frontend/src/lib/ui.js` en pas het venster in `frontend/src/App.vue` aan, met `data-test` `confirm-cancel`, `confirm-extra` en `confirm-ok`. De Escape-luisteraar draait in de capture-fase en stopt de gebeurtenis (R7). T005 slaagt en de andere aanroepen van `confirmDialog` in `frontend/src` blijven werken.
- [X] T007 [P] Voeg `pencil` en `arrowleft` toe aan `frontend/src/components/Icon.vue`, in dezelfde lijnstijl op het raster van 24 px.

**Checkpoint**: de editor werkt zoals voorheen, behalve dat ongedaan maken de titel met rust laat; frontendtests zijn groen.

---

## Phase 3: User Story 2 - Titel en beschrijving direct aanpassen (Priority: P1) 🎯 MVP

**Goal**: titel en beschrijving in het titelmenu, vanzelf opgeslagen (FR-012 t/m FR-016, FR-023, FR-024, FR-026 t/m FR-029a).

**Independent Test**: wijzig titel en beschrijving via het menu, klik niet op "Opslaan", herlaad en controleer dat beide bewaard zijn.

US2 komt vóór US1, omdat publiceren eerst moet opslaan en daarvoor de volgorde uit deze fase gebruikt.

### Backend

- [X] T008 [P] [US2] Schrijf `backend/tests/integration/courseDetails.test.js` (eerst falend) voor elke rij in [contracts/api.md](contracts/api.md): `200` met getrimde waarden en het conceptdocument; `name` "verplicht, getrimd, 1–255 tekens" en `description` "verplicht, getrimd, 1–1000 tekens", anders `400` met `fields`; `400` zonder geldig `draftVersionNumber`; `409 draft_replaced` na publiceren; `404` voor een cursus van een ander of een verwijderde cursus; `401` zonder sessie. Controleer ook dat blokken, beschikbaarheid en de live versie gelijk blijven, dat meegestuurde `steps` genegeerd worden, dat `updatedAt` verandert, en dat de status `published_changed` wordt en weer `published` als de oude tekst terugkomt.
- [X] T009 [US2] Voeg `saveDetails` toe aan `backend/src/modules/courses/courseService.js` met `withDeadlockRetry`, `lockDraft`, `updateDraftFields` en `touchCourse`, en de route `PUT /courses/:id/details` aan `backend/src/modules/courses/courseRoutes.js`. Deel de controle van naam, beschrijving en `draftVersionNumber` met `validateDraft` in `backend/src/lib/courseDraft.js`. T008 slaagt.

### Automatisch opslaan

- [X] T010 [P] [US2] Schrijf `frontend/tests/autosave.test.js` (eerst falend, met nepklok) volgens R3: 800 ms na de laatste wijziging één verzoek; `flush()` stuurt meteen en wacht op het antwoord; er loopt nooit meer dan één verzoek tegelijk; tijdens een verzoek getypte tekst gaat in een volgend verzoek mee; na een fout is de toestand `failed`, komt er geen herhaling vanzelf en wel bij de volgende wijziging; `cancel()` haalt een gepland verzoek weg en wacht een lopend verzoek af.
- [X] T011 [US2] Maak `frontend/src/lib/autosave.js` zonder Vue-onderdelen. T010 slaagt.
- [X] T012 [P] [US2] Schrijf `frontend/tests/course-details-autosave.test.js` (eerst falend) op de editor, met een nieuwe actie `details` in `frontend/tests/publishHarness.js`: een nieuwe titel wordt opgeslagen en blokwijzigingen blijven niet-opgeslagen; is de beschrijving leeg, dan gaat de titel mee met de laatst opgeslagen beschrijving; "Opslaan" en automatisch opslaan wachten op elkaar en het laatst getypte wint; het antwoord werkt alleen `savedDetails` en de publicatiestatus bij, niet de blokken of beschikbaarheid; een laat antwoord op "Opslaan" zet een net gekozen beschikbaarheid niet terug (FR-018); `409 draft_replaced` opent het bestaande venster en stopt het automatisch opslaan; na een fout is "Opslaan" te gebruiken en slaat die de titel alsnog op.
- [X] T013 [US2] Voeg `saveCourseDetails(id, { draftVersionNumber, name, description })` toe aan `frontend/src/api/courses.js`. Koppel `autosave.js` in `frontend/src/editor/context.js` met `flushDetails()` en `cancelDetails()`, en laat `saveDraft()` in dezelfde rij lopen. Geef het verzoek door vanuit `frontend/src/editor/CourseEditor.vue` en maak bij het sluiten van de editor de wachttijd leeg. T012 slaagt.
- [X] T014 [US2] Laat "Opslaan" in `frontend/src/editor/CourseEditor.vue` `ed.canSave` volgen, zodat de knop tijdens gewoon typen in de titel niet verandert. Is het titelmenu dicht, toon dan "Opgeslagen" in `saved-flash` en een fout als toast (R9).

### Titelknop en titelmenu

- [X] T015 [P] [US2] Herschrijf `frontend/tests/course-menu.test.js` (eerst falend) volgens [contracts/ui.md](contracts/ui.md) §3 en §4, voor de titelknop, de velden, de opslagmelding en het sluiten: de velden zijn direct aan te passen, met teller en voorbeeldtekst "Voor wie is deze cursus, welk niveau en hoe lang duurt hij?"; een leeg veld geeft "Vul een titel in." of "Vul een beschrijving in." en krijgt bij sluiten de laatst opgeslagen waarde terug; Escape sluit en zet de focus terug op de titelknop; klik erbuiten en Tab voorbij het einde sluiten ook; sluiten slaat meteen op; de tooltip noemt de volledige titel; het potlood heeft altijd ruimte; "Naam en beschrijving…" bestaat niet meer.
- [X] T016 [P] [US2] Geef `frontend/src/components/DescriptionField.vue` een prop `placeholder` en een manier om een foutmelding aan het veld te koppelen (`aria-describedby`, `aria-invalid`). Breid `frontend/tests/description-field.test.js` uit; bestaande aanroepen veranderen niet.
- [X] T017 [US2] Bouw `frontend/src/editor/CourseMenu.vue` om tot titelknop met niet-modaal `role="dialog"` (`course-menu-panel`, 400 px): velden "Titel" (`settings-name`) en "Beschrijving" (`settings-description`, 6 regels) en een vaste regel voor de opslagmelding (`details-state`, `role="status"`). Het herkomsticoon blijft voorlopig staan, tot US3. T015 slaagt.
- [X] T018 [US2] Verwijder uit `frontend/src/editor/CourseEditor.vue` de pop-up "Cursus" met `settingsMessage` en CSS, en `showSettings` uit `frontend/src/editor/context.js`. Geeft de server bij "Opslaan" toch een fout op `name` of `description`, dan opent het titelmenu met de melding bij het veld. Pas de tests in `frontend/tests/` aan die `showSettings` of de pop-up gebruiken, waaronder `canvas-tools.test.js`, `question-node.test.js`, `unavailable-video-warning.test.js` en `publish-dialog.test.js`.
- [X] T019 [US2] Pas `e2e/tests/004-course-steps-draft/course-editing.spec.js` aan het titelmenu aan, en zoek in `e2e/tests/` naar andere tests die de naam via de pop-up wijzigen.
- [X] T020 [US2] Schrijf `e2e/tests/021-publish-title-menu/title-autosave.spec.js`: titel en beschrijving blijven na herladen zonder "Opslaan"; een gelijktijdige blokwijziging niet; bij een geblokkeerd verzoek staat er "Niet opgeslagen" en werkt "Opslaan" daarna; Ctrl+Z in het titelveld draait getypte tekst terug, ook na automatisch opslaan (risico in [plan.md](plan.md)).

**Checkpoint**: US2 werkt en is los te tonen; publiceren werkt nog zoals voorheen.

---

## Phase 4: User Story 1 - Begrijpen en regelen wat er op de bril staat (Priority: P1)

**Goal**: één publiceerknop met drie toestanden, die eerst zelf opslaat (FR-001 t/m FR-010).

**Independent Test**: publiceer een complete cursus, wijzig een blok, werk hem bij en haal hem van de bril; volg steeds de knop.

- [X] T021 [P] [US1] Schrijf `frontend/tests/publish-state.test.js` (eerst falend): elke rij van de tabel "Toestand van de publiceerknop" in [data-model.md](data-model.md), met teksten en kleuren (`#18191c`/`#fff`, `#f2a81d`/`#241800`, `#135a63`/`#fff`).
- [X] T022 [US1] Voeg `publishState({ status, dirty })` toe aan `frontend/src/lib/publication.js`, met teksten en kleuren op die ene plek. T021 slaagt.
- [X] T023 [P] [US1] Herschrijf `frontend/tests/publish-button.test.js` (eerst falend) volgens [contracts/ui.md](contracts/ui.md) §2: `off` heeft geen pijltje en geen menu; `outdated` heeft twee knoppen, waarvan `publish` bijwerkt en `publish-menu` alleen het menu opent; `current` is één knop die het menu opent; het menu bevat alleen "Van bril halen"; "Bezig…" en uitgeschakeld tijdens publiceren; de toegankelijke namen kloppen; pijl omlaag, Enter, spatie en Escape werken. Pas de helpers `openMenu` en `choose` in `frontend/tests/publishHarness.js` aan.
- [X] T024 [US1] Maak `frontend/src/editor/PublishButton.vue` (`publish-control`, `data-state`) met het icoon `headset`, de status klein boven de actie, vaste breedte met `stack-labels`, altijd ruimte voor het pijltje, een lijn alleen vóór het pijltje en een focusrand buiten de knop. Zet hem meteen in `frontend/src/editor/CourseEditor.vue` op de plek van `PublicationStatus` en `PublishMenu`, met de bestaande `onPublish` en het bestaande venster voor onpubliceren; de nieuwe stroom volgt in T027. T023 slaagt.
- [X] T025 [US1] Pas `frontend/tests/publish-dialog.test.js`, `course-sharing-editor.test.js` en `unpublish-dialog.test.js` aan (eerst falend) voor de stroom uit R4: publiceren en bijwerken slaan eerst alles op, ook een net getypte titel; mislukt opslaan, dan gaat er geen `publish` uit; bij open punten is er wel opgeslagen en komt "Nog niet klaar om te publiceren"; is er na opslaan niets nieuws, dan komt "Alles is al bijgewerkt" zonder verzoek; "Publiceren" vraagt een bevestiging met de regel over de cursusbibliotheek per beschikbaarheid, "Bijwerken" niet; het verzoek bevat geen `visibility`; bij de waarschuwing over beperkte video's stuurt "Doorgaan" alleen `acknowledgedVideoIds` en stopt "Annuleren"; het canvas is tijdens opslaan en publiceren `inert`; "Van bril halen" werkt ook met niet-opgeslagen wijzigingen, en die blijven daarna in de editor staan.
- [X] T026 [US1] Vereenvoudig `frontend/src/editor/PublishDialog.vue`: geen `AvailabilityPicker`, geen vraag over verlies van toegang, wel de regel `library-note` of `copy-not-shared`. Zet in `frontend/src/editor/UnpublishDialog.vue` titel en knop op "Cursus van de bril halen?" en "Van bril halen"; de waarschuwingen blijven.
- [X] T027 [US1] Bouw de stroom in `frontend/src/editor/CourseEditor.vue` en `publish()` in `frontend/src/editor/context.js` volgens R4, met de meldingen uit [contracts/ui.md](contracts/ui.md) §2. Zet `inert` op `.stage` en schakel de knoppen links uit tijdens opslaan voor publicatie en publiceren. Verwijder `choiceAfterWarning` en `cancelSharing` in hun oude vorm. T025 slaagt.
- [X] T028 [US1] Ruim op: verwijder `frontend/src/editor/PublishMenu.vue` en `openAvailability` in `frontend/src/editor/CourseEditor.vue`. Maak `to` verplicht in `frontend/src/editor/CourseAvailabilityDialog.vue` en verwijder de vorm met drie keuzes. Zoek in `frontend/src/editor` naar "Onpubliceren", "onpubliceren" en "Wijzigingen publiceren" en vervang wat de gebruiker ziet (FR-009).
- [X] T029 [US1] Pas `e2e/helpers/sharing.js` aan de nieuwe knoppen aan: publiceren, bijwerken en van de bril halen, met de beschikbaarheid via `availability-button`. Werk daarna de tests bij in `e2e/tests/006-course-publishing/`, `009-course-sharing-library/`, `010-course-reference-takeover/owner-withdraws.spec.js`, `011-course-reference-copy/`, `012-flat-video-mode/flat-course.spec.js` en `020-editor-topbar/` die `publication-status` in de editor, het oude menu of de keuze in het publiceervenster gebruiken. In de bibliotheek blijft `publication-status` gelden.
- [X] T030 [US1] Schrijf `e2e/tests/021-publish-title-menu/publish-button.spec.js`: van "Publiceren" naar "Gepubliceerd", na een blokwijziging meteen "Bijwerken", bijwerken zonder venster naar versie 2, en van de bril halen naar "Publiceren"; een andere beschikbaarheid verandert de knop niet (FR-025); de drie achtergrondkleuren kloppen, ook bij een opvallende huisstijl.

**Checkpoint**: beide P1-stories werken.

---

## Phase 5: User Story 3 - Alles over de cursus op één plek (Priority: P2)

**Goal**: beschikbaarheid, versie, herkomst en verwijderen in het titelmenu (FR-011, FR-013, FR-017 t/m FR-022, FR-025).

**Independent Test**: wijzig de beschikbaarheid via de topbar en via het titelmenu en vergelijk; verwijder daarna de cursus via het menu.

- [X] T031 [P] [US3] Breid `frontend/tests/course-menu.test.js` uit (eerst falend): het icoon in de titelknop volgt de beschikbaarheid, en tooltip en toegankelijke naam noemen die; dezelfde opties als in de topbar; na een keuze op één plek zijn titelknop, titelmenu en topbarknop gelijk; annuleren van een vraag laat overal de oude status staan; "Versie N · datum om tijd" of "Niet gepubliceerd" (`course-version`); "Gebaseerd op … van …" (`course-menu-origin`) alleen bij een kopie, met Privé niet te wijzigen; de rode knop "Cursus verwijderen"; opent een keuze een venster, dan sluit het titelmenu en staat de focus na het venster op de titelknop.
- [X] T032 [P] [US3] Pas `frontend/tests/availability-badge.test.js` en `availability-button.test.js` aan (eerst falend): met `decorative` heeft de badge geen eigen tooltip of naam; Escape bij open opties sluit alleen de opties en niet het menu eromheen.
- [X] T033 [US3] Voeg de prop `decorative` toe aan `frontend/src/components/AvailabilityBadge.vue`, en laat `frontend/src/editor/AvailabilityButton.vue` Escape op het eigen element afhandelen en de gebeurtenis stoppen (R6). T032 slaagt.
- [X] T034 [US3] Vul `frontend/src/editor/CourseMenu.vue` aan: `AvailabilityBadge` (`iconOnly`, `decorative`) in plaats van het herkomsticoon, en onderaan `AvailabilityButton`, de versieregel met `formatPublishedAt`, de herkomst met `basedOnText` en "Cursus verwijderen" (`delete-course`, `btn-danger-solid`). Geef `pick` en `delete` door aan `frontend/src/editor/CourseEditor.vue`, dat de bestaande `pickAvailability` en `onDelete` gebruikt. Opent er een venster, sluit dan het titelmenu en zet de focus daarna op de titelknop. T031 slaagt.
- [X] T035 [US3] Pas `frontend/tests/editor-delete.test.js` aan (eerst falend) en verwijder daarna de prullenbak met CSS uit de topbar in `frontend/src/editor/CourseEditor.vue`. `onDelete` roept na de bevestiging eerst `cancelDetails()` aan, zodat er geen titel wordt opgeslagen op een verwijderde cursus; annuleren laat alles staan. Mislukt het verwijderen, dan gaat het automatisch opslaan verder en wordt een net getypte titel alsnog opgeslagen; test dit ook.
- [X] T036 [US3] Pas `e2e/tests/018-editor-library-polish/delete-from-editor.spec.js`, `e2e/tests/011-course-reference-copy/copy-course.spec.js` en `copy-videos.spec.js` aan het titelmenu aan. Voeg aan `e2e/tests/020-editor-topbar/availability.spec.js` toe dat een keuze in het titelmenu ook op de topbarknop staat en na herladen blijft.

---

## Phase 6: User Story 4 - Veilig terug naar de cursusbibliotheek (Priority: P2)

**Goal**: een duidelijke terugknop en drie keuzes bij niet-opgeslagen wijzigingen (FR-030 t/m FR-033).

**Independent Test**: wijzig een blok, klik op "Cursusbibliotheek" en probeer elk van de drie keuzes.

- [X] T037 [P] [US4] Schrijf `frontend/tests/editor-leave.test.js` (eerst falend) volgens [contracts/ui.md](contracts/ui.md) §5: zonder wijzigingen geen vraag; een net getypte titel wordt eerst opgeslagen en geeft geen vraag; "Opslaan en terug" gaat pas weg als alles is opgeslagen en blijft bij een fout; "Niet opslaan" gaat weg zonder verzoek; "Annuleren" en Escape blijven; naar een ander doel heet de eerste keuze "Opslaan en verlaten"; naar een inlogpagina of na verwijderen komt er geen vraag. Bij sluiten of herladen van het tabblad (`beforeunload`) vraagt de browser om bevestiging bij een blokwijziging en bij een titel die nog niet is opgeslagen, en niet als alles is opgeslagen.
- [X] T038 [US4] Vervang de terugknop in `frontend/src/editor/CourseEditor.vue` door een omrande link met `arrowleft` en "Cursusbibliotheek" (`data-test="back"`), en `onBeforeRouteLeave` door de stroom uit R7 met `flushDetails()` en `extraLabel`. T037 slaagt.
- [X] T039 [US4] Pas in `e2e/tests/` de tests aan die "Verlaten" of "Terug naar de cursusbibliotheek" in de editor gebruiken (`004-course-steps-draft/course-editing.spec.js`, `course-list.spec.js`; controleer ook `016-unified-course-library/`). Er staan nu twee links "Cursusbibliotheek" in de editor: zoek de menulink binnen de navigatie "Hoofdmenu". Schrijf `e2e/tests/021-publish-title-menu/leave-editor.spec.js` met de drie keuzes en de terugknop van de browser.

---

## Phase 7: User Story 5 - Een topbar die niet beweegt (Priority: P2)

**Goal**: altijd één regel met vaste plekken (FR-034).

**Independent Test**: meet de plek van alle knoppen bij een titel van 5 en 255 tekens en in de drie publicatietoestanden.

- [X] T040 [US5] Schrijf `e2e/tests/021-publish-title-menu/bar-layout.spec.js` met `WIDTHS`, `SHORT_NAME`, `LONG_NAME` en `measureBar` uit `e2e/tests/020-editor-topbar/helpers.js`: op elke breedte staat alles binnen 1 px op dezelfde plek bij een titel van 5 en 255 tekens, in de drie toestanden, tijdens "Bezig…" en na het kiezen van een eerste video (label 360°/Plat); de topbar is nergens hoger dan 57 px, met 1 px marge; niets valt buiten beeld; de lange titel wordt afgekapt.
- [X] T041 [US5] Rond de indeling af in `frontend/src/editor/CourseEditor.vue` volgens R8: geen omloop meer, een titelvak met `flex: 1 1 0` en maximaal 420 px met daarin de titelknop en `VideoModePill`, en vaste breedtes voor de rest. Is 1024 px te krap, maak dan eerst tussenruimte en zijmarges kleiner. Noteer de gemeten titelruimte op 1024 px onder deze taak. T040 slaagt.
  - **Resultaat**: Titelruimte op 1024 px: 134 px voor de tekst, met een titelvak van 265 px. Met de gewone marges was dat 118 px; daarom zijn tussenruimte en zijmarges tot 1100 px kleiner. Vanaf 1280 px is het titelvak 420 px. Later op 23 december 2026 gewijzigd: de knoppen staan direct na de titel en zijn even groot; op 1024 px blijft er dan 115 px over.
- [X] T042 [US5] Pas `e2e/tests/018-editor-library-polish/header-stable.spec.js` en `e2e/tests/020-editor-topbar/bar-layout.spec.js` aan: onderdelen die eerst mochten meeschuiven, staan nu vast.
  - **Resultaat**: De metingen wachten nu op `document.fonts.ready`.

---

## Phase 8: Afronden

- [X] T043 [P] Pas `frontend/tests/editor-bar-accessibility.test.js` aan: elk element in `header.bar` en het titelmenu is met Tab te bereiken en met Enter en spatie te bedienen (FR-035), elk betekenisvol icoon zonder tekst heeft een naam (FR-036) en elke status staat ook als tekst of naam in beeld (FR-037).
- [X] T044 [P] Zet verwijzingen naar spec 021 in `specs/020-editor-topbar/contracts/ui.md` (§1, §3 en §4), `specs/018-editor-library-polish/contracts/ui.md` §1, `specs/009-course-sharing-library/contracts/ui.md`, `specs/006-course-publishing/contracts/ui.md` en `specs/004-course-steps-draft/contracts/api.md` (het nieuwe verzoek).
- [X] T045 [P] Werk `docs/backlog.md` bij onder "UI-refactor van de cursus-editor", en de geraakte plannen `docs/e2e plans/e2e-plan-spec-003.md`, `-004.md`, `-006.md`, `-009.md`, `-010.md` en `-011.md`.
- [X] T046 Verwijder ongebruikte code: zoek in `frontend/src` en `frontend/tests` naar `PublishMenu`, `showSettings`, `snapCourse`, `courseOrigin`, `choiceAfterWarning` en `.publication-bar`, en verwijder wat niets meer gebruikt. Werk commentaar bij dat nog naar het oude gedrag verwijst.
  - **Resultaat**: Ook `courseOrigin` is weg uit `frontend/src/lib/origin.js`: alleen de editor gebruikte die. De rest van dat bestand is gelijk.
- [X] T047 Draai lint en tests van `frontend/` en `backend/` tegelijk, daarna alle e2e-tests, en vergelijk met de startlijn van T002. Noteer het resultaat onder deze taak in `specs/021-publish-title-menu/tasks.md`.
  - **Resultaat**: Lint van frontend en backend is schoon. Frontend 737 geslaagd (was 669), backend 850 geslaagd (was 837), e2e 185 van 185 geslaagd (was 175 van 176). De wisselvallige test uit T002 slaagde daarna ook in drie extra rondes.
- [X] T048 Loop de handmatige controle uit `specs/021-publish-title-menu/quickstart.md` na en noteer afwijkingen onder deze taak in `specs/021-publish-title-menu/tasks.md`.
  - **Resultaat**: Alle punten nagelopen via de e2e-tests en een extra ronde in de browser met schermbeelden; punt 17 met alleen het toetsenbord. Twee fouten gevonden en hersteld: de tekst van de publiceerknop viel buiten de knop (botsing met de algemene stijl `.main`), en na een mislukte opslag ging een klik op "Opslaan" verloren. Punt 9 is getest met een geblokkeerd verzoek. Nog niet door een mens bekeken.

---

## Dependencies & Execution Order

- **Setup**: T001 en T002 vóór elke wijziging.
- **Foundational** (T003–T007): blokkeert alle stories. T003 → T004 en T005 → T006; die twee paren staan los van elkaar.
- **US2**: T008 → T009, T010 → T011, daarna T012 → T013 → T014; T015 en T016 → T017 → T018 → T019 → T020.
- **US1**: na T013, want publiceren slaat ook de titel op. T021 → T022, T023 → T024, T025 → T026 → T027 → T028 → T029 → T030.
- **US3**: na T017 (titelmenu). Los van US1, behalve dat de status in e2e-tests via de nieuwe knop loopt.
- **US4**: na T006 en T013. Los van US1 en US3.
- **US5**: na alle andere stories, want die bepalen wat er in de topbar staat.
- **Afronden**: als laatste.

```text
Setup → Foundational → US2 ─┬→ US1 ─┐
                            ├→ US3 ─┼→ US5 → Afronden
                            └→ US4 ─┘
```

Bijna elke story wijzigt `frontend/src/editor/CourseEditor.vue`. Laat de taken in dat bestand (T013, T014, T018, T024, T027, T028, T034,
T035, T038, T041) na elkaar lopen. Hetzelfde geldt voor `context.js` (T004, T013, T018, T027) en `CourseMenu.vue` (T017, T034).

## Parallel Example

- **Foundational**: T003, T005 en T007.
- **US2**: T008 (backend), T010, T015 en T016. T012 kan mee; die past als enige `publishHarness.js` aan.
- **US1**: T021 en T023. T025 volgt na T023, want die gebruikt de aangepaste helpers.
- **US3**: T031 en T032.
- **US4**: T037 terwijl US3 loopt.
- **Afronden**: T043, T044 en T045.

## Implementation Strategy

- **MVP**: Setup, Foundational en US2: titel en beschrijving direct aanpassen, vanzelf opgeslagen.
- **Daarna US1**: samen met US2 is het belangrijkste probleem opgelost. Laat de knop dan aan de gebruiker zien.
- **Stap voor stap**: stop na elke fase bij het checkpoint, draai de tests van die story en laat het zien.
- **Ruimte op 1024 px**: kijk na T024 al even of alles op één regel past, zodat T041 geen verrassing geeft.
