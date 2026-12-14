---
description: "Takenlijst voor de feature Kleine verbeteringen in de cursus-editor en de bibliotheken"
---

# Tasks: Kleine verbeteringen in de cursus-editor en de bibliotheken

**Input**: Design documents from `/specs/018-editor-library-polish/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/ui.md](contracts/ui.md), [quickstart.md](quickstart.md)

**Tests**: werk zoals in de features 009–017, met per story gerichte tests (research R7):
- frontend: Vitest + Vue Test Utils, in `frontend/tests/`;
- e2e: Playwright, in `e2e/tests/018-editor-library-polish/`. De twee layoutbugs (US1, US2) zijn alleen
  in e2e te meten (jsdom berekent geen layout);
- backend: geen wijzigingen; de bestaande tests moeten blijven slagen.

Schrijf de tests vóór de implementatie en controleer dat ze eerst falen. Bestaande tests worden alleen
aangepast waar een selector of de plek van een tekst verandert (`editor-based-on`, de knop `.title`); het
geteste gedrag blijft hetzelfde.

**Organization**: gegroepeerd per user story uit spec.md: US1 (P1, lange videonaam), US2 (P1, kop
verspringt niet), US3 (P2, zoeken op soort), US4 (P2, verwijderen vanuit de editor), US5 (P3,
herkomsticoon cursussen), US6 (P3, herkomsticoon video's).

**Conventies** (constitutie VI):
- **Engels**: code, bestanden (`origin.js`, `courseDelete.js`, `OriginIcon.vue`, `CourseMenu.vue`),
  CSS-klassen (`.truncate`, `.truncate-2`, `.stack-labels`), `data-test`-namen (`course-menu`,
  `course-menu-list`, `course-menu-origin`, `course-menu-settings`, `course-menu-delete`, `editor-origin`,
  `library-origin`, `owner-icon`).
- **Nederlands**: UI-teksten, letterlijk uit [contracts/ui.md](contracts/ui.md) en
  [data-model.md](data-model.md): "Naam en beschrijving…", "Cursus verwijderen…", "Eigen", "Gebaseerd op
  <cursus> van <organisatie>", "Gedeeld door <organisatie>", "Overgenomen van <organisatie>", "Cursus
  verwijderen?", "Verwijderen", "Cursus verwijderd". Alle andere bestaande teksten blijven ongewijzigd
  (FR-008).

**Kernregels**:
- **Iconen**: `ORIGIN_ICON = { own: 'building', copy: 'copy', takenOver: 'link', shared: 'globe' }`;
  video eigen = `building`, video van een andere organisatie = `globe` (FR-020, data-model.md).
- **Zoekwoorden soort**: `'360'` → "360°", "360 graden"; `'flat'` → "plat", "platte"; vergelijken na
  `normalizeForSearch` en zonder spaties; soort van een cursus = `effectiveVideoMode(course.videoMode)`
  (FR-010 t/m FR-012, R3).
- **Bevestiging bij verwijderen**: één functie, woord voor woord dezelfde tekst als nu in
  `MyCoursesTab.vue` (FR-015, SC-005).
- **Kop**: geen extra knop (SC-006); geen onderdeel verschuift meer dan 1 px bij opslaan of publiceren
  (SC-002).
- **Videonaam**: max. 255 tekens (bestaande regel `NAME_MAX` in `backend/src/modules/videos/videoUploadGuard.js`);
  de tests gebruiken 200 tekens (spec).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: kan parallel (andere bestanden, geen afhankelijkheden)
- **[Story]**: de user story van de taak (US1–US6)

---

## Phase 1: Setup

- [X] T001 Leg de startlijn vast: draai `cd backend; npm test`, `cd frontend; npm test` en `cd e2e; npm run test:local` en noteer de aantallen geslaagd/gefaald/wisselvallig in dit bestand (onder T001).
  - Startlijn (2026-12-14, na spec 017): backend 834 geslaagd; frontend 598 geslaagd; e2e 165 geslaagd, geen gefaald of wisselvallig.
- [X] T002 [P] Maak de map `e2e/tests/018-editor-library-polish/` met `helpers.js`: `longName(withSpaces)` (geeft een naam van precies 200 tekens, met of zonder spaties, uniek via `uniqueName` uit `e2e/helpers/admin.js`), `WIDTHS = [1024, 1280, 1440, 1920]`, en `expectNoHorizontalOverflow(page, selector)` (controleert dat `scrollWidth <= clientWidth` van het element en van `document.scrollingElement`).

---

## Phase 2: Foundational (blokkeert US1, US4, US5, US6)

- [X] T003 Voeg aan `frontend/src/styles.css` toe (research R1, R2): `.truncate { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`, `.truncate-2 { min-width: 0; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow-wrap: anywhere; }`, en `.stack-labels { display: inline-grid; grid-template-areas: 'l'; } .stack-labels > * { grid-area: l; } .stack-labels > [aria-hidden='true'] { visibility: hidden; }` met een korte Engelse commentaarregel per klasse.
- [X] T004 [P] Schrijf `frontend/tests/origin.test.js` (eerst falend): `ORIGIN_ICON` is `{ own: 'building', copy: 'copy', takenOver: 'link', shared: 'globe' }`; `courseOrigin({ basedOn: null })` → `{ kind: 'own', icon: 'building', text: 'Eigen' }`; `courseOrigin({ basedOn })` → `{ kind: 'copy', icon: 'copy', text: basedOnText(basedOn) }`; `videoOrigin({ isOwn: true })` → `{ kind: 'own', icon: 'building', text: 'Eigen' }`; `videoOrigin({ isOwn: false, name: 'Zwemclub West' })` → `{ kind: 'shared', icon: 'globe', text: 'Zwemclub West' }`; `ORIGIN_ICON` uit `lib/courseCard.js` is hetzelfde object.
- [X] T005 Maak `frontend/src/lib/origin.js` (R6): verhuis `ORIGIN_ICON` uit `frontend/src/lib/courseCard.js` (dat het nu importeert en opnieuw exporteert, zodat `CourseCard.vue` en bestaande tests ongewijzigd blijven werken) en voeg `courseOrigin(course)` (gebruikt `basedOnText` uit `lib/courseReference.js`) en `videoOrigin(owner)` toe, zoals in [data-model.md](data-model.md) "Herkomst". T004 slaagt.
- [X] T006 [P] Schrijf `frontend/tests/origin-icon.test.js` (eerst falend): `OriginIcon` met `origin = { icon: 'copy', text: 'Gebaseerd op Redden van Brandweer Noord' }` toont het icoon `copy` in de gevraagde `size`, met `role="img"`, `aria-label` en `title` = de tekst; met `decorative` heeft het `aria-hidden="true"` en geen `role`, `aria-label` of `title`.
- [X] T007 Maak `frontend/src/components/OriginIcon.vue` (props `origin` `{ icon, text }`, `size` (getal, standaard 16), `decorative` (boolean)); gebruikt `Icon.vue`; `flex-shrink: 0` zodat het icoon nooit smaller wordt. T006 slaagt.

**Checkpoint**: CSS-klassen, `origin.js` en `OriginIcon.vue` bestaan; `cd frontend; npm test` is groen.

---

## Phase 3: User Story 1 - Een lange videonaam blijft binnen zijn vak (Priority: P1) 🎯 MVP

**Goal**: overal in de editor en de videokeuze wordt een lange videonaam afgekapt met "…", met de volledige naam als tooltip, zonder dat iets verschuift of uit beeld raakt (FR-001 t/m FR-004).

**Independent Test**: quickstart scenario's 1–4; e2e `long-video-name.spec.js`.

### Tests voor User Story 1

- [X] T008 [US1] Reproduceer de bug vóór de fix (research R1): schrijf `e2e/tests/018-editor-library-polish/long-video-name.spec.js` dat als organisatie twee video's uploadt (`valid-512x256.mp4`) met `longName(false)` en `longName(true)`, een cursus maakt met twee video-onderdelen met die video's, en voor elke breedte in `WIDTHS` controleert: in "Canvas + paneel" na selecteren van elk blok geen horizontale overflow in `.side` en de pagina, en de knop "Sluiten" van het paneel ligt binnen het venster; in "Canvas" geen overflow in het venster van het onderdeel; in "Lijst" geen overflow; in de videokeuze ("Wijzig") geen overflow in de lijst; elk element met de naam heeft `title` = de volledige naam. Draai de test, controleer dat hij faalt, en noteer per plek welk element te breed is (onder deze taak).
  - Reproductie (2026-12-14, 1024 px): het blok op het canvas heeft 1448 px inhoud in 218 px; `.side` 1584 px in 319 px (gekozen video) en 1504 px na "Wijzig" (keuzelijst), de knop Sluiten staat op x = −230; in "Canvas" heeft `.modal-body` 1604 px in 480 px. Nergens een `title` met de volledige naam.

### Implementatie voor User Story 1

- [X] T009 [P] [US1] `frontend/src/editor/VideoPicker.vue`: geef de naam van de gekozen video (`.current .name`) en van elke keuze (`.opt .name`, ook in de niet-passende keuzes) de klasse `truncate-2` en `:title` = de volledige naam; vervang `overflow-wrap: break-word` in `.name`; geef `.current` en `.opt` `min-width: 0`.
- [X] T010 [P] [US1] `frontend/src/editor/VideoNode.vue`: geef de naam (`.t`) de klasse `truncate-2` en `:title` = de volledige naam (naast de bestaande `title` met het aantal verbindingen op `.vnode`, die blijft); zet de naam van een video in de melding `lostNotice` niet buiten het blok (`overflow-wrap: anywhere` op `.lost`).
- [X] T011 [P] [US1] `frontend/src/editor/NodeEditForm.vue`: `.form` krijgt `grid-template-columns: minmax(0, 1fr)`; elk `.field` en elke rij met een naam `min-width: 0`; de `<option>`-teksten blijven ongewijzigd (de `<select>` is al `width: 100%`).
- [X] T012 [P] [US1] `frontend/src/editor/RouteTree.vue`: "Verder bij “<naam>”" (`.leaf.link`) krijgt de klasse `truncate`, `max-width: 100%` en `:title` = de volledige tekst; `.lbl` krijgt ook `:title` = de volledige naam.
- [X] T013 [P] [US1] `frontend/src/editor/ConnectMenu.vue`: elke naam in het menu krijgt de klasse `truncate` en `:title` = de volledige naam; het menu krijgt een `max-width` zodat het binnen het canvas blijft.
- [X] T014 [US1] Draai T008 opnieuw. Los elke plek die nog te breed is op met dezelfde regel (`truncate`/`truncate-2`, `title`, `minmax(0, 1fr)`, `min-width: 0`), ook als die niet in T009–T013 staat (bijvoorbeeld de meldingen uit `frontend/src/lib/completeness.js` in `IssueGroups.vue`). T008 slaagt op alle breedtes.
  - Ook gedaan: `.modal-body` in `frontend/src/styles.css` (geldt voor elk venster), `.field` en `.form` in `NodeEditForm.vue`, de stapnaam in `IssueGroups.vue`.
- [X] T015 [P] [US1] Voeg in `frontend/tests/long-video-names.test.js` (VideoPicker en VideoNode) toe dat een naam van 200 tekens de klasse `truncate-2` heeft en de volledige naam als `title` en als tekst (voor schermlezers) behoudt.

**Checkpoint**: US1 werkt los: quickstart 1–4 en T008 groen.

---

## Phase 4: User Story 2 - De kop verspringt niet bij opslaan (Priority: P1)

**Goal**: tijdens en na opslaan en publiceren blijft elk onderdeel van de kop op zijn plek en blijft de kop even hoog (FR-005 t/m FR-008).

**Independent Test**: quickstart scenario's 5–7; e2e `header-stable.spec.js`.

### Tests voor User Story 2

- [X] T016 [US2] Meet de bug vóór de fix (research R2): schrijf `e2e/tests/018-editor-library-polish/header-stable.spec.js`. Per breedte in `WIDTHS`: open een cursus met één open punt, wijzig iets, lees `boundingBox()` van elk kind van `header.bar` en van de kop zelf; vertraag `PUT` van het concept met `page.route` en klik "Opslaan als concept"; meet tijdens het opslaan, direct na het opslaan (melding zichtbaar) en nadat de melding verdwenen is (`saved-flash` leeg); verwacht per onderdeel een verschil van ≤ 1 px in x, y, breedte en hoogte en een gelijke hoogte van de kop. Tweede test: los het laatste punt op ("Cursus is compleet") en meet opnieuw. Derde test: publiceer (vertraagde route, "Bezig…") en meet. Controleer dat de test nu faalt en noteer welke onderdelen verschuiven (onder deze taak).
  - Meting (2026-12-14, 1280 px): de controlestatus wordt 39 px breder en 14 px hoger als hij van "Cursus is compleet" naar "N nog te doen" gaat, en "Canvas ordenen" en Opslaan schuiven mee; het publicatiemenu wordt 23 px smaller bij "Bezig…"; na publiceren schuiven "Canvas ordenen" en Opslaan 193 px (de melding in de rij) en wordt de kop 3,7 px hoger (de status krijgt een tweede regel).
- [X] T017 [P] [US2] Werk `frontend/tests/editor-round-one.test.js`, `frontend/tests/publish-dialog.test.js` en `frontend/tests/unpublish-dialog.test.js` bij zodat ze blijven controleren dat `[data-test="saved-flash"]` altijd bestaat en de bestaande teksten toont ("Concept opgeslagen", "Opgeslagen, nog 1 punt open", "Gepubliceerd als versie 1", "Cursus is niet meer gepubliceerd", "Versie 2 staat weer op de VR-brillen") en daarna leeg is; voeg toe dat de knop Opslaan alle drie de labels bevat ("Opslaan als concept", "Opslaan…", "Opgeslagen") met precies één zichtbaar (zonder `aria-hidden`).

### Implementatie voor User Story 2

- [X] T018 [US2] `frontend/src/editor/CourseEditor.vue`, melding: zet `.right` op `position: relative`; de `saved-flash`-span staat altijd in de DOM met `role="status"` en `aria-live="polite"` en wordt `position: absolute; top: calc(100% + 6px); right: 0; white-space: nowrap; pointer-events: none;` met een lichte achtergrond (`var(--surface)`), rand en schaduw zodat hij leesbaar is boven het canvas; haal `.saved-flash:empty { display: none; }` weg en verberg de lege melding met `visibility: hidden` (neemt geen plek in de rij). Tekst, duur (`FLASH_MS = 2500`) en vinkje blijven.
- [X] T019 [US2] `frontend/src/editor/CourseEditor.vue`, knop Opslaan: zet de drie labels "Opslaan als concept", "Opslaan…" en "Opgeslagen" als spans in de knop met de klasse `stack-labels`; alleen het actieve label is zichtbaar, de andere `aria-hidden="true"`. Het `disabled`-gedrag, de klasse `just-saved` en `data-test="save"` blijven.
- [X] T020 [P] [US2] `frontend/src/editor/CompletenessStatus.vue`: één omhullend element met de klasse `stack-labels` dat altijd even breed en hoog is als het breedste van "Cursus is compleet" (met vinkje) en "99 nog te doen" (knop); geef de tekst "Cursus is compleet" dezelfde padding en hoogte als de knop; `data-test="complete"` en `data-test="todo"` en het uitklapmenu blijven werken.
- [X] T021 [P] [US2] `frontend/src/editor/PublishMenu.vue`: de knop `data-test="publish-menu"` krijgt de labels "Publiceren", "Wijzigingen publiceren" en "Bezig…" gestapeld (`stack-labels`), met alleen het actieve zichtbaar; het pijltje blijft rechts.
- [X] T022 [US2] Draai T016 opnieuw; los resterende verschuivingen op in `frontend/src/editor/CourseEditor.vue` (bijvoorbeeld `flex-shrink: 0` op de groepen met vaste breedte). T016 en T017 slagen.
  - Ook gedaan: `.publication-bar { min-height: 40px }`, zodat de kop niet hoger wordt als de status na publiceren twee regels krijgt. De spooklabels staan als `data-label` met CSS `content` (`.stack-ghost`), zodat de tekst van de knoppen voor tests en schermlezers alleen het actieve label is.

**Checkpoint**: US1 en US2 werken; de kop is stabiel. (US4 en US5 voegen het menu bij de naam toe; T016 draait daarna opnieuw in T053.)

---

## Phase 5: User Story 3 - Zoeken op soort video (Priority: P2)

**Goal**: "plat", "platte", "360", "360°" en "360 graden" vinden video's en cursussen van die soort op alle vijf plekken met een zoekveld (FR-009 t/m FR-013).

**Independent Test**: quickstart scenario's 8–10; e2e `search-video-mode.spec.js`.

### Tests voor User Story 3

- [X] T023 [P] [US3] Voeg aan `frontend/tests/video-library.test.js` toe (eerst falend), met een platte video "Redding bij de pier", een 360°-video "Strand overzicht", een 360°-video "Plattegrond zwembad" en een platte video "Duik 360": `filterVideos` met "plat" → Redding, Duik 360, Plattegrond; "platte" → Redding, Duik 360; "pla" → zoals "plat"; "360", "360°" en "360 °" → Strand, Plattegrond, Duik 360; "360 graden" en "graden" → Strand, Plattegrond; "PLAT" → zoals "plat"; met `videoMode: 'flat'` en "360" → alleen Duik 360; `matchesVideoMode('360', '360°')` en `matchesVideoMode('flat', 'platte')` zijn `true`, `matchesVideoMode('flat', '360')` is `false`.
- [X] T024 [P] [US3] Voeg aan `frontend/tests/course-library-filters.test.js` toe (eerst falend): dezelfde gevallen voor `filterCourses` met cursussen, ook met `{ searchOwner: false }` (Mijn cursussen); een cursus met `videoMode: null` wordt gevonden met "360" en niet met "plat", en het filter `videoMode: '360'` vindt hem ook (FR-012).
- [X] T025 [P] [US3] Schrijf `e2e/tests/018-editor-library-polish/search-video-mode.spec.js`: organisatie A uploadt een platte (`not-360-640x360.mp4`) en een 360°-video (`valid-512x256.mp4`) met namen zonder "plat" of "360", maakt en publiceert ("Algemeen beschikbaar") een platte en een 360°-cursus; B neemt de 360°-cursus over. Controleer met "plat" en "360" in de videobibliotheek (als A), "Mijn cursussen" (als A), "Overgenomen" en "Ontdekken" (als B) en de videokeuze in de editor (als A) dat precies de video's of cursussen van die soort in de lijst staan (SC-003).

### Implementatie voor User Story 3

- [X] T026 [US3] `frontend/src/lib/videoLibrary.js`: voeg `export function matchesVideoMode(mode, needle)` toe met `MODE_SEARCH_WORDS = { 360: ['360°', '360 graden'], flat: ['plat', 'platte'] }`; vergelijk `normalizeForSearch(word).replace(/\s+/g, '')` met `normalizeForSearch(needle).replace(/\s+/g, '')` via `includes`; lege zoekterm → `false`. Gebruik het in `filterVideos` als extra voorwaarde naast naam, beschrijving en organisatie. Werk het commentaar boven `filterVideos` bij. T023 slaagt.
- [X] T027 [US3] `frontend/src/lib/courseLibrary.js`: `filterCourses` gebruikt `effectiveVideoMode` uit `frontend/src/lib/videoMode.js` voor het filter (in plaats van `?? '360'`) en `matchesVideoMode(effectiveVideoMode(course.videoMode), query)` bij zoeken. Werk het commentaar bij. T024 slaagt.
- [X] T028 [US3] Controleer dat `frontend/src/editor/VideoPicker.vue`, `frontend/src/views/VideosView.vue`, `frontend/src/library/MyCoursesTab.vue`, `frontend/src/library/TakenOverTab.vue` en `frontend/src/library/DiscoverTab.vue` alleen via `filterVideos`/`filterCourses`/`libraryView` zoeken (geen eigen zoeklogica); placeholders en `aria-label`s blijven ongewijzigd. T025 slaagt.

**Checkpoint**: US3 werkt los: quickstart 8–10.

---

## Phase 6: User Story 4 - Een cursus verwijderen vanuit de editor (Priority: P2)

**Goal**: "Cursus verwijderen…" in het menu bij de naam, met dezelfde bevestiging als in "Mijn cursussen", daarna terug naar "Mijn cursussen" (FR-014 t/m FR-019).

**Independent Test**: quickstart scenario's 11–16 en 22; e2e `delete-from-editor.spec.js`.

**Afhankelijk van**: Phase 2 (T005, T007) voor de herkomst bovenaan het menu.

### Tests voor User Story 4

- [X] T029 [P] [US4] Schrijf `frontend/tests/course-delete.test.js` (eerst falend) voor `deleteConfirmation` met de letterlijke teksten uit [data-model.md](data-model.md) "Bevestiging bij verwijderen": concept (`status: 'draft'`, `visibility: 'private'`, `receiverCount: 0`) → body "“K1” wordt verwijderd."; gepubliceerd → met de zin over de VR-brillen; `published_changed` → idem; gedeeld (`visibility: 'public'` en `'selective'`) → met "Andere organisaties zien hem dan ook niet meer in de cursusbibliotheek."; `receiverCount` 1 en 2 → met `receiversSentence`; alles samen → de drie zinnen in die volgorde met één spatie ertussen; titel "Cursus verwijderen?", `confirmLabel` "Verwijderen", `danger: true`. En `confirmAndDeleteCourse`: bij bevestigen roept het `deleteCourse(id)` aan, toont "Cursus verwijderd" en geeft `true`; bij annuleren geen verzoek en `false`; bij een fout `toast(error.message)` en `false` (mock `api/courses` en `lib/ui`).
- [X] T030 [P] [US4] Schrijf `frontend/tests/course-menu.test.js` (eerst falend), met de editor-harnas uit `frontend/tests/editorHarness.js`: klik op `course-menu` opent `course-menu-list` met `course-menu-origin` ("Eigen", of "Gebaseerd op …" bij een kopie), `course-menu-settings` en `course-menu-delete`; `aria-expanded` volgt; `course-menu-settings` zet `ed.showSettings` en sluit het menu; Escape sluit en zet de focus op `course-menu`; pijl omlaag/omhoog verplaatst de focus tussen de twee menu-items (met omlopen); klik buiten sluit; `course-menu-delete` is `disabled` en `aria-disabled="true"` als `ed.saving` of `ed.publishing` waar is en geeft anders het event `delete`.
- [X] T031 [P] [US4] Voeg in een nieuw `frontend/tests/editor-delete.test.js` toe: na "Cursus verwijderen…" en bevestigen roept de editor `deleteCourse` aan met de id van de cursus, navigeert naar `/course-library?tab=mine` zonder de vraag "Wijzigingen niet opgeslagen" (ook met niet-opgeslagen wijzigingen), en toont "Cursus verwijderd"; bij annuleren blijft de route en blijven de wijzigingen; bij een fout blijft de route en verschijnt de melding. De tekst van de bevestiging is gelijk aan `deleteConfirmation` met `ed.publication.status`, `ed.availability.visibility` en `ed.receivers.length`.
- [X] T032 [P] [US4] Schrijf `e2e/tests/018-editor-library-polish/delete-from-editor.spec.js`: (a) organisatie A publiceert een cursus "Algemeen beschikbaar", B neemt hem over (`addReference` uit `e2e/helpers/references.js`); A opent in "Mijn cursussen" het prullenbakje, leest de tekst van de bevestiging en annuleert; A opent de cursus in de editor, kiest via `course-menu` → `course-menu-delete`, en controleert dat de tekst gelijk is; "Annuleren" laat de editor staan; daarna verwijderen → URL `/course-library?tab=mine`, de cursus staat er niet meer, het aantal op het tabblad is één lager, melding "Cursus verwijderd" (SC-004, SC-005); (b) een eigen kopie (via `copyTakenOverCourse`) verwijderen uit de editor werkt hetzelfde; (c) met niet-opgeslagen wijzigingen verschijnt na bevestigen geen tweede vraag.

### Implementatie voor User Story 4

- [X] T033 [US4] Maak `frontend/src/lib/courseDelete.js` (R4): `deleteConfirmation({ name, status, visibility, receiverCount })` met de tekst die nu in `remove` in `frontend/src/library/MyCoursesTab.vue` staat (verhuisd, niet herschreven; inclusief `receiversSentence` uit `lib/courseReference.js` en het commentaar met de verwijzingen naar specs/006 FR-021, specs/009 FR-025 en specs/010 FR-019), en `async confirmAndDeleteCourse({ id, name, status, visibility, receiverCount })` met `confirmDialog`, `deleteCourse` en `toast` zoals in data-model.md. T029 slaagt.
- [X] T034 [US4] `frontend/src/library/MyCoursesTab.vue`: `remove(c)` gebruikt `confirmAndDeleteCourse(c)` en emit `removed` alleen bij `true`; de oude tekst in dit bestand verdwijnt. Bestaande tests van "Mijn cursussen" (`frontend/tests/course-library-view.test.js`) blijven groen.
- [X] T035 [US4] Maak `frontend/src/editor/CourseMenu.vue` (R5, [contracts/ui.md](contracts/ui.md) §1–§2) naar het patroon van `frontend/src/editor/PublishMenu.vue` (sluiten bij klik buiten en Escape): de knop `data-test="course-menu"` met `aria-haspopup="menu"` en `aria-expanded` toont `OriginIcon` (`courseOrigin`, 18 px, `data-test="editor-origin"`), de naam (klasse `name truncate`, max. 340 px, `title` = volledige naam, "Naamloze cursus" bij een lege naam) en het icoon `down`; het menu `role="menu"` `data-test="course-menu-list"` bevat de herkomstregel (`role="presentation"`, `OriginIcon` 16 px `decorative` + tekst met `truncate` en `title`, `data-test="course-menu-origin"`), "Naam en beschrijving…" (`role="menuitem"`, `data-test="course-menu-settings"`, zet `ed.showSettings = true`), een `role="separator"`, en "Cursus verwijderen…" (`role="menuitem"`, foutkleur, `data-test="course-menu-delete"`, `disabled`/`aria-disabled` bij `ed.saving || ed.publishing`, emit `delete`). Toetsenbord zoals in §2. T030 slaagt.
- [X] T036 [US4] `frontend/src/editor/CourseEditor.vue`: vervang de knop `.title` en de span `editor-based-on` door `<CourseMenu @delete="onDelete" />`; haal de stijlen `.title`, `.based-on` (en `.name` als die naar `CourseMenu.vue` verhuist) weg; voeg `let leaving = false` toe en laat `onBeforeRouteLeave` en `onBeforeUnload` `true` geven / niets doen als `leaving` waar is (net als `reloading`); `onDelete` roept `confirmAndDeleteCourse({ id: props.doc.id, name: course.value.name, status: ed.publication.status, visibility: ed.availability.visibility, receiverCount: ed.receivers.length })` aan en bij `true`: `leaving = true` en `router.push({ path: '/course-library', query: { tab: 'mine' } })`. T031 slaagt.
- [X] T037 [US4] Pas `e2e/tests/011-course-reference-copy/copy-course.spec.js` en `copy-videos.spec.js` aan: `[data-test="editor-based-on"]` wordt `[data-test="editor-origin"]` met `title` "Gebaseerd op <cursus> van <organisatie>" en/of `[data-test="course-menu-origin"]` na het openen van `course-menu`; werk `frontend/tests/publish-dialog.test.js` (regels met `editor-based-on`) op dezelfde manier bij. T032 slaagt.

**Checkpoint**: US4 werkt: quickstart 11–16 en 22.

---

## Phase 7: User Story 5 - Herkomsticoon in de editor en in de vensters, groter op de kaart (Priority: P3)

**Goal**: hetzelfde icoon met dezelfde tekst in de kop van de editor, in de twee vensters en groter op de kaarten (FR-020 t/m FR-024).

**Independent Test**: quickstart scenario's 17–20.

**Afhankelijk van**: Phase 2; de kop van de editor (icoon voor de naam) komt met T035 (US4). Wordt US5 vóór US4 gebouwd, maak dan eerst T035 zonder het menu-item "Cursus verwijderen…".

### Tests voor User Story 5

- [X] T038 [P] [US5] Voeg aan `frontend/tests/course-card.test.js` toe dat het herkomsticoon op elke soort kaart met grootte 18 wordt getoond en dezelfde `icon`-naam heeft als `ORIGIN_ICON[kind]`.
- [X] T039 [P] [US5] Voeg aan `frontend/tests/taken-over-course-dialog.test.js` toe dat de eerste regel onder de titel (`p.owner`) het link-icoon (`ORIGIN_ICON.takenOver`) bevat met de tekst "Overgenomen van <organisatie>" (`data-test="taken-over-pill"`), vóór het label 360°/Plat.
- [X] T040 [P] [US5] Schrijf `frontend/tests/course-library-details-dialog.test.js` (of breid de bestaande test van het venster uit): de eerste regel onder de titel (`data-test="library-origin"`) toont het wereldbol-icoon met "Gedeeld door " + een knop met de naam van de organisatie; klik op die knop geeft `filter-owner` met de organisatie; het label 360°/Plat staat erachter.
- [X] T041 [P] [US5] Voeg aan `frontend/tests/course-menu.test.js` toe: `editor-origin` heeft icoon `building` met `title`/`aria-label` "Eigen" bij een eigen cursus en icoon `copy` met "Gebaseerd op <cursus> van <organisatie>" bij een kopie; er staat geen `editor-based-on` meer in de kop.

### Implementatie voor User Story 5

- [X] T042 [P] [US5] `frontend/src/components/CourseCard.vue`: het herkomsticoon in `.cc-origin` van `:size="13"` naar `:size="18"`; controleer de uitlijning met de tekst (`align-items: center`, eventueel `gap`); zelfde plek en tekst. T038 slaagt.
- [X] T043 [P] [US5] `frontend/src/components/TakenOverCourseDialog.vue`: zet in de pil `data-test="taken-over-pill"` vóór de tekst een `OriginIcon` (`{ icon: ORIGIN_ICON.takenOver, text }`, 18 px, `decorative`); de rest van het venster blijft gelijk. T039 slaagt.
- [X] T044 [P] [US5] `frontend/src/components/CourseLibraryDetailsDialog.vue`: vervang `OwnerPill` met `subject="course"` op de eerste regel (`p.owner`) door een regel `data-test="library-origin"` met `OriginIcon` (`ORIGIN_ICON.shared`, 18 px, `decorative`), de tekst "Gedeeld door " en een knop met de naam van de organisatie (zelfde `title` "Toon alleen cursussen van <organisatie>" en hetzelfde event `filter-owner` als nu), gevolgd door `VideoModePill`; zelfde opmaak als de regel in `TakenOverCourseDialog.vue` zodat beide op dezelfde plek staan. Haal `subject="course"`-ondersteuning uit `frontend/src/components/OwnerPill.vue` als niets het nog gebruikt. T040 slaagt.
- [X] T045 [US5] Controleer dat T035 in de kop `editor-origin` en in het menu `course-menu-origin` toont volgens [contracts/ui.md](contracts/ui.md) §4 (18 en 16 px). T041 slaagt.

**Checkpoint**: US5 werkt: quickstart 17–20.

---

## Phase 8: User Story 6 - Herkomsticoon bij video's (Priority: P3)

**Goal**: gebouw voor eigen video's en wereldbol voor video's van een andere organisatie, op elke plek waar de eigenaar van een video staat (FR-020, FR-021, FR-025, FR-026).

**Independent Test**: quickstart scenario 21.

**Afhankelijk van**: Phase 2.

### Tests voor User Story 6

- [X] T046 [P] [US6] Voeg aan `frontend/tests/videos-view.test.js` en `frontend/tests/video-details-dialog.test.js` toe: bij een eigen video bevat `[data-test="owner"]` een `[data-test="owner-icon"]` met icoon `building` en de tekst "Eigen"; bij een video van een andere organisatie icoon `globe` en de naam; klikken op de pil van een andere organisatie filtert nog steeds (event `filter`).
- [X] T047 [P] [US6] Voeg aan `frontend/tests/video-picker.test.js` toe: elke keuze toont `owner-icon` met `building` + "Eigen" of `globe` + de naam van de organisatie.

### Implementatie voor User Story 6

- [X] T048 [P] [US6] `frontend/src/components/OwnerPill.vue`: zet vóór de tekst `OriginIcon` met `videoOrigin(owner)`, 14 px, `decorative`, `data-test="owner-icon"`; de pil wordt `inline-flex` met een kleine `gap`; de naam blijft afgekapt (`truncate`); de knop van een andere organisatie blijft filteren. T046 slaagt.
- [X] T049 [P] [US6] `frontend/src/editor/VideoPicker.vue`: zet in `.owner` vóór de tekst `OriginIcon` met `videoOrigin(v.owner)`, 13 px, `decorative`, `data-test="owner-icon"`; `.owner` wordt `inline-flex`. T047 slaagt.

**Checkpoint**: alle zes stories werken.

---

## Phase 9: Polish & Cross-Cutting Concerns

- [X] T050 [P] Werk `docs/backlog.md` bij (FR-027): markeer "Bug: lange videonaam duwt de cursus-editor naar rechts", "Bug: bovenbalk van de cursus-editor verspringt bij opslaan", "Zoeken op "plat" of "360" in de video- en cursusbibliotheek", "Een cursus verwijderen vanuit de editor" en "Iconen voor eigen, overgenomen en aangepaste cursussen" met "— gebouwd (spec 018)" in de kop en een korte regel wat er gebouwd is (met verwijzing naar `specs/018-editor-library-polish`); verwijder het item "Vraag als eindpunt" (al gebouwd, FR-16); werk in "UI-refactor van de cursus-editor" de zin over de twee bugs en de lijst "Kop" bij (menu bij de naam met herkomst, "Naam en beschrijving…" en "Cursus verwijderen…"; "Gebaseerd op …" niet meer als losse tekst); werk in "Teksten nalopen in het CMS" bij "Bevestiging "Cursus verwijderen?"" de bestandsverwijzing bij naar `frontend/src/lib/courseDelete.js`.
- [X] T051 [P] Voeg een korte notitie "Gewijzigd in spec 018" toe aan `specs/015-course-overview-cards/contracts/ui.md` (icoon op de kaart 18 px) en `specs/016-unified-course-library/contracts/ui.md` (bevestiging bij verwijderen gedeeld met de editor via `lib/courseDelete.js`; herkomst bovenaan het venster van een gedeelde cursus).
- [X] T052 Draai `cd frontend; npm run lint` (`eslint .`) en los meldingen in de gewijzigde bestanden op.
- [X] T053 Draai de volledige testset: `cd backend; npm test`, `cd frontend; npm test`, `cd e2e; npm run test:local` (met T016 opnieuw na het menu bij de naam); vergelijk met de startlijn van T001 en noteer de aantallen hier.
  - Resultaat (2026-12-14): backend 834 geslaagd (startlijn 834); frontend 645 geslaagd in 63 bestanden (startlijn 598); e2e 171 van 172 geslaagd (startlijn 165), met de 7 nieuwe tests van 018. De ene fout, `016-unified-course-library/narrow-menu.spec.js` (menuknop bleef `aria-expanded="false"` na de klik), slaagt los opnieuw gedraaid en raakt geen bestand van deze feature: wisselvallig. `npm run lint` geeft geen meldingen.
- [X] T055 [US4] Na de handmatige test (2026-12-14, scenario 13): "Cursus verwijderen" uit het menu bij de naam gehaald en als rode prullenbak (`data-test="delete-course"`, alleen icoon, `title`/`aria-label` "Cursus verwijderen", uit tijdens opslaan en publiceren) in de kop gezet tussen opnieuw en de controlestatus (`frontend/src/editor/CourseEditor.vue`, `CourseMenu.vue`). Tests bijgewerkt: `course-menu.test.js`, `editor-delete.test.js`, `e2e/tests/018-editor-library-polish/delete-from-editor.spec.js`; spec (FR-014, SC-004, SC-006, Clarifications), contracts/ui.md §1–§2, quickstart 11 en 13, `docs/backlog.md`. De oudere taken hierboven die `course-menu-delete` noemen, zijn hierdoor vervangen.
- [X] T054 Loop de handmatige scenario's 1–22 van [quickstart.md](quickstart.md) door en noteer de resultaten in de quickstart.
  - Resultaat (2026-12-14, handmatig door de gebruiker): alle scenario's goed, behalve de wens bij 13 (verwijderen niet in een menu maar als rode prullenbak in de kop); gebouwd in T055.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: geen afhankelijkheden.
- **Foundational (Phase 2)**: na Setup; blokkeert US1 (T003), US4, US5 en US6 (T005, T007). US2 gebruikt alleen T003. US3 heeft Phase 2 niet nodig.
- **US1 (Phase 3)**: na T003.
- **US2 (Phase 4)**: na T003; los van US1, maar beide raken de editor: na elkaar als één persoon bouwt.
- **US3 (Phase 5)**: kan direct na Setup, parallel met alles.
- **US4 (Phase 6)**: na Phase 2; het beste na US2 (beide raken de kop in `CourseEditor.vue`).
- **US5 (Phase 7)**: na Phase 2; het icoon in de kop via T035 (US4).
- **US6 (Phase 8)**: na Phase 2; `VideoPicker.vue` ook in T009 (US1): na elkaar.
- **Polish (Phase 9)**: na alle gewenste stories.

### Within Each User Story

- Tests eerst schrijven en zien falen; bij US1 en US2 is de e2e-test ook de reproductie (T008, T016).
- Pure functies vóór componenten (T026 vóór T028, T033 vóór T034/T036, T005 vóór T035).
- `frontend/src/editor/CourseEditor.vue` wordt geraakt door T018, T019, T022 en T036: na elkaar.
- `frontend/src/editor/VideoPicker.vue` wordt geraakt door T009 en T049: na elkaar.
- `frontend/tests/course-menu.test.js` door T030 en T041; `frontend/tests/video-picker.test.js` door T015 en T047: na elkaar.

### Parallel Opportunities

- T001 ∥ T002; T004 ∥ T006.
- US1: T009 ∥ T010 ∥ T011 ∥ T012 ∥ T013.
- US2: T020 ∥ T021 (na T018/T019 in CourseEditor.vue of ernaast).
- US3 helemaal parallel met US1/US2: T023 ∥ T024 ∥ T025.
- US4-tests T029 ∥ T030 ∥ T031 ∥ T032.
- US5: T042 ∥ T043 ∥ T044.
- US6: T048 ∥ T049 (na T009).
- Polish: T050 ∥ T051.

---

## Parallel Example: User Story 1

```text
Task: "T009 VideoPicker.vue: truncate-2 + title"
Task: "T010 VideoNode.vue: truncate-2 + title"
Task: "T011 NodeEditForm.vue: minmax(0, 1fr)"
Task: "T012 RouteTree.vue: Verder bij … afkappen"
Task: "T013 ConnectMenu.vue: namen afkappen"
```

## Parallel Example: User Story 3 (naast US1 en US2)

```text
Task: "T023 video-library.test.js"
Task: "T024 course-library-filters.test.js"
Task: "T025 search-video-mode.spec.js"
```

## Parallel Example: User Story 4

```text
Task: "T029 course-delete.test.js"
Task: "T030 course-menu.test.js"
Task: "T031 editor-delete.test.js"
Task: "T032 delete-from-editor.spec.js"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 en 2.
2. Phase 3 (US1): de bug met lange videonamen, die de editor onbruikbaar kan maken.
3. **STOP en valideer**: quickstart 1–4, T008 groen.

### Incremental Delivery

1. US1 + US2 (P1): de twee bugs in de editor.
2. US3 (P2): zoeken op soort (los, kan meteen parallel).
3. US4 (P2): menu bij de naam met verwijderen.
4. US5 + US6 (P3): herkomsticonen in de editor, de vensters en bij video's.
5. Polish: backlog, contracts van 015/016, volledige testrun, handtests.
