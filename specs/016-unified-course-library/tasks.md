---
description: "Takenlijst voor de feature Eén cursusbibliotheek – menu en cursuspagina's samenvoegen"
---

# Tasks: Eén cursusbibliotheek – menu en cursuspagina's samenvoegen

**Input**: Design documents from `/specs/016-unified-course-library/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/api.md](contracts/api.md),
[contracts/ui.md](contracts/ui.md), [quickstart.md](quickstart.md)

**Tests**: werk zoals in de features 009–015, met per story gerichte tests:
- backend: tegen een echte MariaDB (Vitest + Supertest), in `backend/tests/integration/`;
- frontend: Vitest + Vue Test Utils, in `frontend/tests/`;
- e2e: Playwright, in `e2e/tests/016-unified-course-library/`.

Schrijf de tests vóór de implementatie en controleer dat ze eerst falen. Bestaande tests van 003, 004,
006, 009–012 en 015 worden alleen aangepast waar ze de oude pagina, het oude menu of verdwenen selectors
gebruiken; het geteste gedrag blijft hetzelfde (FR-030, research R12).

**Organization**: gegroepeerd per user story uit spec.md: US1 (P1, drie tabbladen), US2 (P1, link en
oude links), US3 (P2, kaart en "Al overgenomen" in Ontdekken), US4 (P2, zoeken en filteren), US5 (P2, lege
tabbladen), US6 (P2, teller), US7 (P3, onthouden), US8 (P3, smal scherm).

**Conventies** (constitutie VI):
- **Engels**: code, routes, query-waarden (`tab=mine|taken-over|discover`, `open=<courseId>`), velden
  (`owner.logoUrl`, `videoStepCount`, `questionStepCount`, `receivers`), bestanden (`MyCoursesTab.vue`),
  `data-test`-namen.
- **Nederlands**: UI-teksten, letterlijk uit [contracts/ui.md](contracts/ui.md): "Cursusbibliotheek",
  "Videobibliotheek", "Mijn cursussen", "Overgenomen", "Ontdekken", "Gedeeld door <organisatie>", "Al
  overgenomen", "Bekijken", "N van M cursussen", "Overgenomen door N organisatie(s)", de teksten van de
  lege tabbladen.

**Kernregels**:
- **Ontdekken** toont alleen `owner.isOwn === false` (clarify, R3); de API blijft eigen cursussen geven.
- **Al overgenomen** = de `courseId` staat in de store `courseReferences` (R5); al overgenomen cursussen
  blijven op hun plek en tellen mee (clarify).
- **Tabblad-link**: een geldige `tab` in de link wint; anders het onthouden tabblad, anders `mine`
  (`router.replace`) (R2, R6).
- **Menuknop** tot 900 px (clarify, R9).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: kan parallel (andere bestanden, geen afhankelijkheden)
- **[Story]**: de user story van de taak (US1–US8)

---

## Phase 1: Setup

- [X] T001 Leg de startlijn vast: draai `cd backend; npm test`, `cd frontend; npm test` en `cd e2e; npm run test:local` en noteer de aantallen in dit bestand (onder T001).
  - Startlijn (2026-12-08, na spec 015): backend 729 geslaagd; frontend 518 geslaagd; e2e 155 geslaagd en 1 wisselvallig (001 scenario 13b, slaagt bij opnieuw draaien).
- [X] T002 [P] Voeg het icoon `menu` (drie horizontale streepjes, 24×24, zelfde stijl als de andere) toe aan `frontend/src/components/Icon.vue`.

---

## Phase 2: Foundational (blokkeert alle user stories)

- [X] T003 Maak `frontend/src/library/` aan en verplaats zonder gedragswijziging: het deel eigen cursussen van `frontend/src/views/CoursesView.vue` (lijst, "Nieuwe cursus"-venster, verwijderen, laden/fout) naar `frontend/src/library/MyCoursesTab.vue`, het deel overgenomen cursussen (lijst, meldingen, `TakenOverCourseDialog`, `openCopy`) naar `frontend/src/library/TakenOverTab.vue`, en de lijst van `frontend/src/views/CourseLibraryView.vue` naar `frontend/src/library/DiscoverTab.vue`. Laat elk tabblad zijn lijst via props ontvangen en wijzigingen via events melden (`removed`, `added`, `retry`), zodat de schil (T010) de data en de aantallen beheert.
- [X] T004 Maak `frontend/src/lib/courseLibrary.js` algemeen (R7): `filterCourses(items, { query, videoMode, status, ownerId }, { searchOwner })` en `STATUS_OPTIONS` (`all` "Alle statussen", `draft` "Concept", `published` "Gepubliceerd", `changed` "Gepubliceerd met wijzigingen"; `published` ⇔ `status === 'published'`, `changed` ⇔ `status === 'published_changed'`, anders `draft`); laat `OWNERSHIP_OPTIONS` weg; `libraryView` blijft voor de sortering van Ontdekken. Werk `frontend/tests/course-library.test.js` bij: de gevallen met `OWNERSHIP_OPTIONS`/`ownership` vervallen of worden gevallen van `filterCourses`.

**Checkpoint**: de drie onderdelen en de filterfunctie bestaan; ze worden in T010 in de schil gezet, en pas daarna moeten alle frontendtests weer groen zijn.

---

## Phase 3: User Story 1 - Alle cursussen op één pagina, in drie tabbladen (Priority: P1) 🎯 MVP

**Goal**: één pagina "Cursusbibliotheek" met de tabbladen "Mijn cursussen", "Overgenomen" en "Ontdekken" met aantallen; menu Cursusbibliotheek · Videobibliotheek · Huisstijl · Quest koppelen.

**Independent Test**: quickstart scenario 1, 2, 9; de tabbladen tonen de juiste cursussen en aantallen.

### Tests for User Story 1

- [X] T005 [P] [US1] Frontendtest in `frontend/tests/course-library-view.test.js` (herschrijven): de schil laadt `listCourses`, `references.load` en `listLibraryCourses` tegelijk; tabbladen "Mijn cursussen", "Overgenomen", "Ontdekken" met `data-test="tab-count"` 3/1/2 (eigen gedeelde cursussen niet in Ontdekken); geen aantal tijdens laden of bij een fout in één bron, terwijl de andere tabbladen werken; na `added` in Ontdekken is het aantal van Overgenomen +1, na `removed` in Mijn cursussen −1; "Nieuwe cursus" alleen bij Mijn cursussen. Toetsenbord en ARIA (FR-027): `role="tablist"`/`tab`/`tabpanel`, `aria-selected` en `aria-controls` kloppen, alleen het gekozen tabblad heeft `tabindex="0"`, pijl rechts/links wisselt (rond), Home/End naar het eerste/laatste tabblad, toegankelijke naam "Mijn cursussen, 3 cursussen".
- [X] T006 [P] [US1] Frontendtests `frontend/tests/my-courses-tab.test.js` en `frontend/tests/taken-over-tab.test.js` uit `frontend/tests/courses-view.test.js` (die vervalt): zelfde gevallen (klik → editor, verwijderbevestiging, nieuwe cursus, meldingen, venster) op de nieuwe onderdelen; plus in `my-courses-tab.test.js` (FR-031) het meta-item `data-test="course-receivers"` "Overgenomen door 2 organisaties" met de namen in `title` en `aria-label`, en geen item bij 0.
- [X] T007 [P] [US1] Frontendtest in `frontend/tests/organisation-layout.test.js`: menu-items "Cursusbibliotheek", "Videobibliotheek", "Huisstijl", "Quest koppelen" in die volgorde, geen "Cursussen"; "Cursusbibliotheek" actief op `/course-library` en `/courses/5`.
- [X] T008 [P] [US1] Backendtest `backend/tests/integration/courseListReceivers.test.js` volgens [contracts/api.md](contracts/api.md): `receivers` leeg, één, twee (op naam), zonder verwijderde organisatie; `receiverCount === receivers.length`.
- [X] T009 [P] [US1] E2e-test `e2e/tests/016-unified-course-library/tabs.spec.js` (deel US1): organisatie B met 2 eigen cursussen, 1 kopie, 1 overgenomen en A die 3 cursussen deelt; menu toont de vier items; tabbladen "Mijn cursussen 3", "Overgenomen 1", "Ontdekken 3"; klik in Mijn cursussen opent de editor, in Overgenomen het venster; overnemen in Ontdekken verhoogt Overgenomen zonder herladen; de kop van `/videos` is "Videobibliotheek"; op 1280 × 800 staan de drie tabbladen met hun aantal volledig in beeld zonder scrollen (SC-002).

### Implementation for User Story 1

- [X] T010 [US1] Herschrijf `frontend/src/views/CourseLibraryView.vue` tot de schil (R1, R3, R10, [contracts/ui.md](contracts/ui.md)): kop "Cursusbibliotheek", knop "Nieuwe cursus" bij Mijn cursussen, `role="tablist"` met drie `role="tab"`-knoppen (`data-test="tab-mine|tab-taken-over|tab-discover"`, `aria-selected`, `aria-controls`, `tabindex` 0/−1, pijl links/rechts, Home, End, toegankelijke naam "Mijn cursussen, 3 cursussen"), `data-test="tab-count"`, één `role="tabpanel"`; laadt de drie bronnen parallel met eigen `loading|ready|error`; Ontdekken krijgt `courses.filter(c => !c.owner.isOwn)`; `page-wide`. Tabblad voorlopig in een lokale `ref` (link volgt in US2).
- [X] T011 [US1] Verwijder `frontend/src/views/CoursesView.vue` en `frontend/tests/courses-view.test.js`; zet in `frontend/src/router.js` de route `courses` voorlopig op `redirect: '/course-library'` (wordt in T020 verfijnd).
- [X] T012 [P] [US1] Pas `frontend/src/components/OrganisationLayout.vue` aan: items "Cursusbibliotheek" (`/course-library`, actief op `/course-library` en `/courses/…`), "Videobibliotheek", "Huisstijl", "Quest koppelen"; "Cursussen" weg. De teller verhuist in US6.
- [X] T013 [P] [US1] Zet de kop van `frontend/src/views/VideosView.vue` op "Videobibliotheek" en werk `frontend/tests/videos-view.test.js` bij waar die de kop controleert.
- [X] T014 [P] [US1] Voeg `receivers: [{ id, name }]` (op naam, zonder verwijderde organisaties) toe aan `listCourses` in `backend/src/modules/courses/courseService.js`, uit de bestaande `receiversOf`-map; `receiverCount` blijft.
- [X] T015 [US1] Toon in `frontend/src/library/MyCoursesTab.vue` het meta-item `data-test="course-receivers"` "Overgenomen door 1 organisatie" / "Overgenomen door N organisaties", met `title` en `aria-label` "Overgenomen door: <namen>" (R11).
- [X] T016 [US1] Verwijder in `frontend/src/components/CourseLibraryDetailsDialog.vue` het deel voor eigen cursussen (`details-receivers`, toegang, beschikbaarheid van de eigenaar) en de bijbehorende gevallen in `frontend/tests/course-library-view.test.js`/`course-library.test.js`.
- [X] T017 [US1] Werk de bestaande e2e-tests bij die eigen cursussen in de bibliotheek of het menu-item "Cursussen" gebruiken, zonder het geteste gedrag te veranderen: `e2e/helpers/sharing.js` (`openCourseLibrary` opent `?tab=discover`, `libraryCard` blijft `[data-test="library-course"]`), `e2e/tests/009-course-sharing-library/*.spec.js` (eigen gedeelde cursus: beschikbaarheid controleren op de kaart in Mijn cursussen in plaats van in de bibliotheek; `ownership-*` weg), `e2e/tests/010-course-reference-takeover/take-over.spec.js` (scenario 7: `course-receivers` op de kaart in plaats van `details-receivers`), en `e2e/tests/003-central-video-library/video-library-search.spec.js`, `e2e/tests/011-course-reference-copy/*.spec.js`, `e2e/tests/012-flat-video-mode/sharing-type.spec.js` waar die het oude menu of label gebruiken. Overgenomen cursussen staan na de redirect van `/courses` niet meer op dezelfde pagina: voeg in `e2e/helpers/references.js` een helper `openTakenOver(page)` toe (gaat naar `/course-library?tab=taken-over`) en gebruik die vóór `takenOverRow` in de specs van 010, 011, 012 en 015 die nu `page.goto('/courses')` doen en daarna overgenomen cursussen zoeken; `copyTakenOverCourse` opent zelf het juiste tabblad. In `e2e/tests/015-course-overview-cards/course-cards.spec.js` en `narrow-screen.spec.js`: vergelijk hoogte en volgorde van de onderdelen per tabblad (eigen en kopie in Mijn cursussen, overgenomen in Overgenomen; hoogtes over de tabbladen heen gelijk) en tel de kaarten in beeld (SC-004 van 015) in Mijn cursussen; `owner-logo.spec.js` zoekt de overgenomen kaart in Overgenomen.

**Checkpoint**: alle cursussen op één pagina; MVP bruikbaar.

---

## Phase 4: User Story 2 - Tabblad in de link, oude links blijven werken (Priority: P1)

**Goal**: `?tab=` in de link, terugknop werkt, `/courses` en de startroute gaan naar de Cursusbibliotheek, de editor blijft.

**Independent Test**: quickstart scenario 3–6.

### Tests for User Story 2

- [X] T018 [P] [US2] Frontendtest in `frontend/tests/router.test.js` (bijwerken): `/` → `/course-library`; `/courses` → `/course-library?tab=mine`; `/courses/5` blijft de editor; een ingelogde organisatie gaat van `/login` naar `/course-library`.
- [X] T019 [P] [US2] Uitbreiden `frontend/tests/course-library-view.test.js`: `?tab=taken-over` opent dat tabblad; klik op een tabblad doet `router.push` met de nieuwe `tab`; `?tab=onzin` of geen `tab` → `router.replace` naar `tab=mine`.
- [X] T019a [P] [US2] E2e `e2e/tests/016-unified-course-library/tabs.spec.js` (aanvullen): wisselen naar Ontdekken en terugknop → Mijn cursussen; `/course-library?tab=taken-over` in een nieuwe pagina; `/courses` → Mijn cursussen; editor openen en "terug" → Cursusbibliotheek; inloggen → Mijn cursussen; uitgelogd `/course-library?tab=taken-over` openen, inloggen → dat tabblad staat open.

### Implementation for User Story 2

- [X] T020 [US2] `frontend/src/router.js`: startroute `''` → `/course-library`; `courses` → `redirect: { path: '/course-library', query: { tab: 'mine' } }`; de standaard na inloggen (regel met `return '/courses'`) → `/course-library`; `frontend/src/views/LoginView.vue` idem.
- [X] T021 [US2] `frontend/src/views/CourseLibraryView.vue`: het tabblad volgt `route.query.tab` (`mine|taken-over|discover`); wisselen met `router.push({ query: { ...route.query, tab } })`; ongeldig of leeg → `router.replace` naar `mine` (het onthouden tabblad komt in US7).
- [X] T022 [P] [US2] Links "terug" naar `/course-library` met de tekst "Terug naar de cursusbibliotheek": `frontend/src/editor/CourseEditor.vue` (icoonknop, `title`) en `frontend/src/views/EditorView.vue`.

**Checkpoint**: bladwijzers, terugknop en oude links werken.

---

## Phase 5: User Story 3 - Dezelfde kaart in Ontdekken, met "Al overgenomen" (Priority: P2)

**Goal**: gedeelde cursussen in de kaart van spec 015, met "Gedeeld door", logo, tellers, "Al overgenomen" en "Bekijken".

**Independent Test**: quickstart scenario 7–9.

### Tests for User Story 3

- [X] T023 [P] [US3] Backendtest `backend/tests/integration/courseLibraryCard.test.js` volgens [contracts/api.md](contracts/api.md): `owner.logoUrl` met en zonder logo en na verwijderen van het logo; `videoStepCount`/`questionStepCount` van de live versie (niet het concept); aantal queries gelijk bij 1 en 20 cursussen; `GET …/course-library/:id` heeft dezelfde velden.
- [X] T024 [P] [US3] Frontendtest in `frontend/tests/course-card.test.js` (uitbreiden): `fromLibraryCourse` geeft soort `shared`, herkomst "Gedeeld door <organisatie>", icoon `globe`, `logoUrl`, `logoAlt`, tellers, thumbnail.
- [X] T025 [P] [US3] Frontendtest `frontend/tests/discover-tab.test.js` (uit `course-library-view.test.js`): kaarten met `data-test="shared-by"`; bij een cursus in de store `courseReferences`: `data-test="already-taken-over"` "Al overgenomen" en `data-test="view-taken-over"` "Bekijken" naar `/course-library?tab=taken-over&open=<id>`, op dezelfde plek in de sortering; klik op de kaart opent het venster; klik op de naam van de eigenaar zet het organisatiefilter; geen "Toegevoegd".
- [X] T026 [P] [US3] Frontendtest in `frontend/tests/taken-over-tab.test.js` (uitbreiden): `?open=<courseId>` opent het venster van die verwijzing en haalt `open` weg met `router.replace`; onbekend id opent niets.
- [X] T027 [P] [US3] E2e `e2e/tests/016-unified-course-library/discover.spec.js`: kaarten in Ontdekken even hoog als in Mijn cursussen (1280 × 800); "Gedeeld door A" en het logo van A; al overgenomen cursus met "Al overgenomen", "Bekijken" opent Overgenomen met het venster; overnemen van een andere cursus geeft daarna "Al overgenomen".

### Implementation for User Story 3

- [X] T028 [P] [US3] `backend/src/modules/courseLibrary/courseLibraryRepository.js`: `leftJoin('OrganisationStyle as s', 's.organisationId', 'o.id')` en select `s.logoImage as ownerLogoImage`.
- [X] T029 [US3] `backend/src/modules/courseLibrary/courseLibraryService.js`: `owner.logoUrl` (`/media/logos/<ownerLogoImage>` of `null`), `videoStepCount` en `questionStepCount` uit de stappen van de live versie (op `stepType`); `stepCount` en `videoCount` blijven.
- [X] T030 [P] [US3] `frontend/src/lib/courseCard.js`: `fromLibraryCourse(course)` (soort `shared`, herkomst "Gedeeld door <organisatie>", icoon `globe`, logo met terugval, tellers).
- [X] T031 [US3] `frontend/src/library/DiscoverTab.vue`: lijst als `CourseCard` in `li.row[data-test="library-course"]` (`.list` zoals Mijn cursussen); status-slot "Op de Quest: versie N · <datum>" plus "Al overgenomen" (`check`-icoon) en de knop "Bekijken" (`RouterLink`); `takenOver` uit `useCourseReferences` (R5); klik op de eigenaar → organisatiefilter; "Toegevoegd" en `OwnerPill` weg uit de lijst.
- [X] T032 [US3] `frontend/src/library/TakenOverTab.vue`: `route.query.open` opent het venster van de verwijzing met die `courseId` en wordt weggehaald met `router.replace`.
- [X] T033 [P] [US3] `frontend/src/components/CourseLibraryDetailsDialog.vue`: de link `data-test="view-taken-over"` heet "Bekijken" en gaat naar `/course-library?tab=taken-over&open=<id>`.

**Checkpoint**: Ontdekken in dezelfde kaart; dubbel overnemen voorkomen.

---

## Phase 6: User Story 4 - Zoeken en filteren in elk tabblad (Priority: P2)

**Goal**: zoekveld en filters per tabblad, statusfilter in Mijn cursussen, "N van M cursussen".

**Independent Test**: quickstart scenario 10–11.

### Tests for User Story 4

- [X] T034 [P] [US4] Frontendtest `frontend/tests/course-library-filters.test.js`: `filterCourses` op naam, beschrijving, eigenaar (alleen met `searchOwner`), zonder hoofdletterverschil; `videoMode` `360`/`flat`; status `draft`/`published`/`changed` volgens T004; `ownerId`.
- [X] T035 [P] [US4] Frontendtest in `frontend/tests/course-library-view.test.js` (uitbreiden): per tabblad de juiste filters (tabel in [contracts/ui.md](contracts/ui.md)); `data-test="result-count"` "1 van 3 cursussen" alleen met zoekterm of filter; "Geen cursussen gevonden" met "Zoekterm en filters wissen"; filters van het ene tabblad gelden niet in het andere; aantallen op de tabbladen blijven het totaal.
- [X] T036 [P] [US4] E2e `e2e/tests/016-unified-course-library/filters-and-memory.spec.js` (deel US4): statusfilter "Gepubliceerd met wijzigingen" in Mijn cursussen; zoeken op de naam van de eigenaar in Overgenomen; wissen.

### Implementation for User Story 4

- [X] T037 [US4] Nieuw `frontend/src/library/LibraryToolbar.vue`: zoekveld (`data-test="search"`), `video-mode-filter`, optioneel `status-filter`, organisatie-chip (`owner-filter`, met wissen), optioneel `sort`, en `result-count` (`aria-live="polite"`); props bepalen welke onderdelen er zijn; `v-model` per filter.
- [X] T038 [US4] Gebruik `LibraryToolbar` en `filterCourses` in `MyCoursesTab.vue` (zoeken, soort, status), `TakenOverTab.vue` (zoeken met eigenaar, soort, organisatie; klik op de eigenaar op de kaart zet het filter) en `DiscoverTab.vue` (zoeken met eigenaar, soort, organisatie, sorteren); geen resultaten → `no-results` met `clear-filters`.

**Checkpoint**: elk tabblad doorzoekbaar.

---

## Phase 7: User Story 5 - Lege tabbladen die verder helpen (Priority: P2)

**Goal**: uitleg en knoppen in lege tabbladen.

**Independent Test**: quickstart scenario 16.

### Tests for User Story 5

- [X] T039 [P] [US5] Frontendtest in `frontend/tests/course-library-view.test.js` (uitbreiden): `empty-mine` met "Nieuwe cursus" (opent het venster) en "Ontdek cursussen" (naar `tab=discover`); `empty-taken-over` met "Ontdek cursussen"; `empty-discover-list`; teksten letterlijk uit [contracts/ui.md](contracts/ui.md).

### Implementation for User Story 5

- [X] T040 [US5] Lege staten in `MyCoursesTab.vue`, `TakenOverTab.vue` en `DiscoverTab.vue` volgens [contracts/ui.md](contracts/ui.md); "Nieuwe cursus" in de lege staat roept hetzelfde venster aan als de knop in de kop (event naar de schil); de oude `library-hint` vervalt.

---

## Phase 8: User Story 6 - Melding bij een nieuwe versie op het tabblad (Priority: P2)

**Goal**: de teller op "Cursusbibliotheek" en op het tabblad "Overgenomen".

**Independent Test**: quickstart scenario 14.

### Tests for User Story 6

- [X] T041 [P] [US6] Frontendtests: `frontend/tests/organisation-layout.test.js` — `data-test="notice-count"` bij "Cursusbibliotheek" met de tekst van `noticeCountLabel`, weg bij 0; `frontend/tests/course-library-view.test.js` — `data-test="tab-notice-count"` op Overgenomen met hetzelfde getal, en beide weg na het afhandelen van de melding.
- [X] T042 [P] [US6] E2e: werk `e2e/tests/010-course-reference-takeover/new-version.spec.js` bij waar die de teller op "Cursussen" zoekt (nu "Cursusbibliotheek") en controleer ook `tab-notice-count`.

### Implementation for User Story 6

- [X] T043 [US6] Verplaats in `frontend/src/components/OrganisationLayout.vue` de teller naar "Cursusbibliotheek"; toon in `CourseLibraryView.vue` `references.noticeCount` op het tabblad Overgenomen (`tab-notice-count`, zelfde `aria-label`/`title`).

---

## Phase 9: User Story 7 - Laatste keuze onthouden (Priority: P3)

**Goal**: tabblad en filters per tabblad blijven tijdens de sessie bewaard.

**Independent Test**: quickstart scenario 12–13.

### Tests for User Story 7

- [X] T044 [P] [US7] Frontendtest `frontend/tests/course-library-view-store.test.js`: de store schrijft `lastTab` en de filters per tabblad naar `sessionStorage` onder `courseLibrary:<organisationId>`; leest ze terug; negeert beschadigde of onbekende waarden; `reset()` wist de sleutel.
- [X] T045 [P] [US7] Frontendtest in `frontend/tests/course-library-view.test.js` (uitbreiden): zonder `tab` in de link opent het onthouden tabblad met zijn filters; met `tab` wint de link en wordt die `lastTab`.
- [X] T046 [P] [US7] E2e `e2e/tests/016-unified-course-library/filters-and-memory.spec.js` (aanvullen): Overgenomen met zoekterm → Videobibliotheek → Cursusbibliotheek: zelfde tabblad en zoekterm; statusfilter → editor → terug: zelfde filter; uitloggen en inloggen: Mijn cursussen zonder filters.

### Implementation for User Story 7

- [X] T047 [US7] Nieuwe store `frontend/src/stores/courseLibraryView.js` volgens [data-model.md](data-model.md) (`lastTab`, `tabs.mine|taken-over|discover`, laden en bewaren in `sessionStorage`, `reset()`).
- [X] T048 [US7] Koppel de store aan `CourseLibraryView.vue` (tabblad zonder `tab` in de link) en aan de filters in de drie tabbladen; laat `frontend/src/stores/auth.js` bij `logout()` en na een nieuwe login `courseLibraryView.reset()` aanroepen.

---

## Phase 10: User Story 8 - Menubalk op een smal scherm (Priority: P3)

**Goal**: menuknop tot 900 px; geen horizontale scroll vanaf 375 px.

**Independent Test**: quickstart scenario 17–19.

### Tests for User Story 8

- [X] T049 [P] [US8] Frontendtest in `frontend/tests/organisation-layout.test.js`: `menu-button` met `aria-expanded` false/true en `aria-controls`; klik opent `menu-panel` met vier links en "Uitloggen"; Escape sluit en zet de focus op de knop; een routewissel sluit; klik buiten sluit.
- [X] T050 [P] [US8] E2e `e2e/tests/016-unified-course-library/narrow-menu.spec.js`: op 375 × 812 en 768 × 1024 voor `/course-library`, `/videos`, `/settings/style`, `/quest`: `document.documentElement.scrollWidth <= innerWidth`; menuknop zichtbaar, opent het paneel, elk item werkt, de teller is zichtbaar in de balk; de drie tabbladen met hun aantal staan bij openen volledig in beeld zonder scrollen (SC-002); op 1280 × 800 geen menuknop en de vier items in de balk.

### Implementation for User Story 8

- [X] T051 [US8] `frontend/src/components/OrganisationLayout.vue`: menuknop (icoon `menu`, `aria-label="Menu"`) en paneel volgens [contracts/ui.md](contracts/ui.md) en research R9; CSS tot 900 px (nav en Uitloggen in het paneel, naam afgekapt, teller naast de knop); sluiten bij routewissel, Escape, buitenklik, knop.
- [X] T052 [US8] `frontend/src/views/CourseLibraryView.vue`: tabbalk op 375 px binnen het scherm (kleinere letters; zo nodig alleen de tabbalk horizontaal scrollbaar, R10).

---

## Phase 11: Polish & Cross-Cutting Concerns

- [X] T053 [P] Werk `docs/backlog.md` bij: "Eigen cursussen in de cursusbibliotheek tonen, apart van de rest" deels ingelost door spec 016 (eigen cursussen in "Mijn cursussen"; tonen aan anderen blijft open).
- [X] T054 Controleer alle nieuwe teksten op eenvoudig Nederlands en letterlijke overeenkomst met [contracts/ui.md](contracts/ui.md) (FR-028).
- [ ] T055 (frontend 559 en backend 736 groen; e2e nog niet gedraaid) Draai alle tests (`cd backend; npm test`, `cd frontend; npm test`, `cd e2e; npm run test:local`) en vergelijk met de startlijn van T001: geen nieuwe fouten.
- [ ] T056 Loop de handmatige scenario's 1–20 van [quickstart.md](quickstart.md) door, inclusief toetsenbord (19) en de docententest (20, SC-006), en noteer de uitkomst.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 eerst; T002 nodig vóór US8.
- **Foundational (Phase 2)**: T003 en T004 vóór alle stories.
- **US1 (Phase 3)**: na Phase 2. MVP.
- **US2 (Phase 4)**: na T010/T011.
- **US3 (Phase 5)**: backend (T023, T028, T029) kan parallel met US1; frontend na T010.
- **US4 (Phase 6)**: na T010 en T004; T038 na T031 (DiscoverTab).
- **US5 (Phase 7)**: na T010.
- **US6 (Phase 8)**: na T012 en T010.
- **US7 (Phase 9)**: na US2 (link) en US4 (filters).
- **US8 (Phase 10)**: na T012 en T002.
- **Polish (Phase 11)**: na alle gewenste stories.

### Within Each User Story

- Tests eerst schrijven en zien falen.
- Backend vóór de frontend die de nieuwe velden gebruikt (T014 vóór T015, T029 vóór T031).
- `OrganisationLayout.vue` wordt geraakt door T012, T043 en T051: niet tegelijk.
- `CourseLibraryView.vue` wordt geraakt door T010, T021, T043, T048, T052: na elkaar.

### Parallel Opportunities

- T001 ∥ T002.
- US1: T005 ∥ T006 ∥ T007 ∥ T008 ∥ T009; T012 ∥ T013 ∥ T014.
- US3-backend (T023, T028, T029) ∥ US1-frontend.
- US4-tests T034 ∥ T035 ∥ T036; US7-tests T044 ∥ T045 ∥ T046.

---

## Parallel Example: User Story 1

```text
Task: "T005 course-library-view.test.js (schil)"
Task: "T006 my-courses-tab.test.js en taken-over-tab.test.js"
Task: "T007 organisation-layout.test.js (menu)"
Task: "T008 courseListReceivers.test.js"
Task: "T009 tabs.spec.js"

Task: "T012 OrganisationLayout menu"
Task: "T013 VideosView kop"
Task: "T014 receivers in listCourses"
```

## Parallel Example: User Story 3 (backend naast US1)

```text
Task: "T023 courseLibraryCard.test.js" → "T028 join OrganisationStyle" → "T029 logoUrl en tellers"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 en 2.
2. Phase 3 (US1): één pagina met drie tabbladen en het nieuwe menu.
3. **STOP en valideer**: quickstart 1, 2, 9; bestaande e2e groen.

### Incremental Delivery

1. US1 + US2 (P1): samenvoegen zonder kapotte links.
2. US3 – US6 (P2): kaart en "Al overgenomen", filters, lege tabbladen, teller.
3. US7 – US8 (P3): onthouden, menuknop.
4. Polish: backlog, teksten, volledige testrun, handtests.
