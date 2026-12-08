---
description: "Takenlijst voor de feature Cursusoverzicht – elke cursus als dezelfde kaart"
---

# Tasks: Cursusoverzicht – elke cursus als dezelfde kaart

**Input**: Design documents from `/specs/015-course-overview-cards/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/api.md](contracts/api.md),
[contracts/ui.md](contracts/ui.md), [quickstart.md](quickstart.md)

**Tests**: werk zoals in de features 006 en 009–014, met per story gerichte tests:
- backend: tegen een echte MariaDB (Vitest + Supertest), in `backend/tests/integration/`;
- frontend: Vitest + Vue Test Utils, in `frontend/tests/`;
- e2e: Playwright, in `e2e/tests/015-course-overview-cards/`.

Schrijf de tests vóór de implementatie en controleer dat ze eerst falen. De bestaande e2e-tests van
004, 006, 009, 010, 011 en 012 worden **niet** aangepast; ze moeten groen blijven (research R12).

**Organization**: de taken zijn gegroepeerd per user story uit spec.md: US1 (P1, dezelfde kaart),
US2 (P1, thumbnail voor elke cursus), US3 (P2, logo van de eigenaar), US4 (P2, NRZ als
standaardhuisstijl), US5 (P3, smal scherm).

**Conventies** (constitutie VI):
- **Engels**: code, commentaar, routes (`/api/organisation/courses/:id/thumbnail`), velden
  (`thumbnailUrl`, `owner.logoUrl`, `version.videoStepCount`, `version.questionStepCount`), componenten
  (`CourseCard.vue`), `data-test`-namen.
- **Nederlands**: UI-teksten, letterlijk zoals in [contracts/ui.md](contracts/ui.md): "Eigen",
  "Gebaseerd op <cursus> van <organisatie>", "Overgenomen van <organisatie>", "N video’s · N vragen"
  (gekrulde apostrof, enkelvoud "video"/"vraag"), "bewerkt … geleden", "Logo <organisatie>".

**Kernregels**:
- **Thumbnail eigen cursus** (research R1, Clarifications): de regel van de Quest
  (`thumbnailVideoId` in `backend/src/modules/quest/questThumbnail.js`) op de **live versie**
  (`courseRepository.liveVersions`) als die er is, anders op het **concept**. Lijst en route gebruiken
  dezelfde functie, zodat ze nooit verschillen.
- **Logo eigenaar** (research R3): `owner.logoUrl` = `/media/logos/<OrganisationStyle.logoImage>` als de
  eigenaar een eigen logo heeft **en** `Organisation.deletedAt IS NULL`; anders `null`. De browser toont
  bij `null` of een laadfout `defaultStyle.logoUrl`.
- **Vast aantal queries**: `GET /api/organisation/courses` krijgt precies één query extra
  (`courseRepository.videoFiles`); de verwijzingen geen enkele (join in `referencesQuery`).
- **Opmaak achter dezelfde haakjes** (research R12): `<li class="row">` per cursus, de `data-test`-namen
  `taken-over-section`, `taken-over-row`, `taken-over-pill` (tekst precies "Overgenomen van <naam>"),
  `based-on`, `course-availability`, `publication-status`, `withdrawn`, `new-version-notice`,
  `newer-version`, `library-hint`, `create-error`; de verwijderknop met `title="Verwijderen"`; precies
  één knop in een kaart van een overgenomen cursus.
- **Bytes via nginx**: de thumbnailroute gebruikt `sendStoredFile` (X-Accel-Redirect, constitutie III).
- **Quest-API ongewijzigd** (FR-022): niets in `backend/src/modules/quest/` verandert, alleen hergebruik.

**Bestaande code om te hergebruiken**:
- Backend: `backend/src/modules/courses/courseService.js` (`listCourses`, `publicationInfo`),
  `backend/src/modules/courses/courseRepository.js` (`listOwnCourses`, `findOwnCourse`, `liveVersions`,
  `versionContents`, `videoFiles`), `backend/src/modules/courses/courseRoutes.js`,
  `backend/src/modules/courseReferences/courseReferenceRepository.js` (`referencesQuery`),
  `backend/src/modules/courseReferences/courseReferenceService.js` (`loadReferences`),
  `backend/src/modules/courseReferences/courseReferenceRoutes.js` (voorbeeld thumbnailroute),
  `backend/src/lib/sendStoredFile.js`, `backend/src/lib/errors.js` (`notFound`),
  `backend/src/config/defaultStyle.js`, `backend/src/modules/style/styleService.js`.
- Frontend: `frontend/src/views/CoursesView.vue`, `frontend/src/components/PublicationStatus.vue`,
  `VideoModePill.vue`, `Icon.vue` (iconen `building`, `copy`, `link`, `film`, `trash`, `info`),
  `TakenOverCourseDialog.vue`, `OrgLogo.vue`, `frontend/src/lib/courseReference.js` (`basedOnText`,
  `newVersionLabel`, `withdrawnText`, `receiversSentence`), `frontend/src/lib/publication.js`
  (`AVAILABILITY_LABEL`, `formatPublishedAt`), `frontend/src/lib/util.js` (`timeAgo`, `inkFor`),
  `frontend/src/lib/ui.js` (`confirmDialog`, `toast`), `frontend/src/stores/style.js` (`logoUrl`),
  `frontend/src/stores/courseReferences.js`, `frontend/src/config/defaultStyle.js`.
- Testhelpers: `backend/tests/helpers/` (`resetDatabase`, `createOrganisationRow`, `agentWithSession`,
  `createVideoRow`, `softDeleteVideo`, `createCourseRow`, `createStepRow`, `createPublishedVersionRow`,
  `createReferenceRow`, `createAdmin`), `e2e/helpers/course.js` (`createCompleteCourse`,
  `publishCourse`, `uniqueName`), `e2e/helpers/references.js` (`addReference`, `takenOverRow`,
  `copyTakenOverCourse`), `e2e/helpers/sharing.js` (`shareCourse`), `e2e/helpers/admin.js`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: kan parallel lopen (andere bestanden, geen afhankelijkheid van onafgemaakte taken)
- **[Story]**: bij welke user story de taak hoort (US1–US5)

---

## Phase 1: Setup

**Purpose**: de NRZ-logobestanden, nodig voor US3 en US4.

- [X] T001 [P] Maak `frontend/public/default-logo.png`: alleen het **schild** (zonder de tekst "Nationale Raad Zwemveiligheid"), uitgesneden uit `docs/NRZ stylesheet/Logo_NRZ_los.png`. Kleuren en vorm ongewijzigd, transparante achtergrond, witruimte rond het schild weggesneden, minstens ±160 px hoog (research R10). Gebruik een eenmalige bewerking (bijvoorbeeld PowerShell met `System.Drawing`, of een beeldbewerker); voeg **geen** beelddependency toe aan het project. Controleer het resultaat visueel.
- [X] T002 [P] Maak `frontend/public/default-logo-full.png`: het staande logo met tekst uit `docs/NRZ stylesheet/Logo_NRZ_los.png`, verkleind tot ±240 px hoog, met transparante of witte achtergrond (research R10).

---

## Phase 2: Foundational (blokkeert alle user stories)

**Purpose**: een groene startlijn, zodat later te zien is wat deze feature breekt.

- [X] T003 Draai `cd backend; npm test`, `cd frontend; npm test` en de e2e-tests van 004, 006, 009, 010, 011 en 012 in de lokale testomgeving (`cd e2e; npm run test:local -- tests/004-course-steps-draft tests/006-course-publishing tests/009-course-sharing-library tests/010-course-reference-takeover tests/011-course-reference-copy tests/012-flat-video-mode`; start een eigen Compose-project `e2e` met lege database) en noteer in deze taak welke al falen vóór de wijziging. **Startlijn 2026-12-08**: backend 716/716, frontend 494/494, e2e 64/64 groen; niets faalde vooraf.

**Checkpoint**: startlijn bekend; user stories kunnen beginnen.

---

## Phase 3: User Story 1 - Elke cursus als dezelfde kaart (Priority: P1) 🎯 MVP

**Goal**: eigen cursus, eigen kopie en overgenomen cursus staan op "Cursussen" in dezelfde kaart met vier
onderdelen (thumbnail + naam + herkomst, logo, Quest-status + meldingen + tellers, beschrijving), even
hoog, met hetzelfde klikgedrag als nu.

**Independent Test**: met een eigen cursus, een eigen kopie en een overgenomen cursus op 1280 px: drie
kaarten met dezelfde onderdelen op dezelfde plek en dezelfde hoogte; klikken opent editor of venster; de
verwijderknop toont de bestaande bevestiging. (Thumbnail van eigen cursussen volgt in US2; tot dan de
vervangende afbeelding. Logo van de eigenaar volgt in US3; tot dan het standaardlogo.)

### Tests for User Story 1

- [X] T004 [P] [US1] Backend-test in `backend/tests/integration/courseListCard.test.js`: `GET /api/organisation/courses` geeft per cursus `description` (de beschrijving van het concept); `GET /api/organisation/course-references` geeft per verwijzing `version.videoStepCount` en `version.questionStepCount` (stappen met `stepType` `'video'` resp. `'question'` in de **gekozen** versie, ook als de eigenaar daarna een nieuwe versie publiceert), naast de ongewijzigde `stepCount` en `videoCount`.
- [X] T005 [P] [US1] Frontend-test in `frontend/tests/course-card.test.js` voor `frontend/src/lib/courseCard.js`: `fromOwnCourse` geeft `kind: 'own'`, `origin: 'Eigen'`, `icon: 'building'`; met `basedOn` `kind: 'copy'`, `origin` = `basedOnText(basedOn)`, `icon: 'copy'`; `fromReference` geeft `kind: 'takenOver'`, `origin: 'Overgenomen van <owner.name>'`, `icon: 'link'`, tellers uit `version`; `countsText` geeft "1 video · 1 vraag" en "2 video’s · 3 vragen" (gekrulde apostrof).
- [X] T006 [P] [US1] Frontend-test in `frontend/tests/course-card.test.js` voor `frontend/src/components/CourseCard.vue`: toont de vier onderdelen in volgorde; met `to` is het hoofdelement een link, zonder `to` een `button` die `open` emit; precies één interactief hoofdelement; beschrijving met `title` en via `aria-describedby` gekoppeld; zonder `thumbnailUrl` of na een `error`-event op de afbeelding de vervangende afbeelding; logo-`error` → `defaultStyle.logoUrl`; slots `status`, `meta`, `actions` worden gerenderd; het herkomsticoon staat buiten het element met de herkomsttekst.
- [X] T007 [US1] Werk `frontend/tests/courses-view.test.js` bij: elke cursus in een `li.row` met een `CourseCard`; secties, sortering (eigen: laatst bewerkt eerst; overgenomen: op naam), laden, fout met "Opnieuw" en lege staat met `data-test="library-hint"` zoals nu; alle `data-test`-namen uit de kernregels aanwezig; klik op de verwijderknop roept `confirmDialog` met dezelfde tekst als nu aan en navigeert niet; een kaart van een overgenomen cursus heeft precies één `button`.
- [X] T008 [P] [US1] E2e-test in `e2e/tests/015-course-overview-cards/course-cards.spec.js`: organisatie B met een eigen cursus, een eigen kopie (via `copyTakenOverCourse`) en een overgenomen cursus van A; op 1280 × 800 hebben de drie `li.row`-kaarten dezelfde hoogte (`boundingBox`) en staan thumbnail, logo, status en beschrijving naast elkaar (oplopende `x`); herkomstteksten "Eigen", "Gebaseerd op …", "Overgenomen van …"; tellers zichtbaar; klik op de eigen kaart opent `/courses/:id`, klik op de overgenomen kaart opent het venster; Tab bereikt het hoofdelement van elke kaart en Enter opent het; minstens vier kaarten volledig in beeld bij genoeg cursussen (SC-004).

### Implementation for User Story 1

- [X] T009 [P] [US1] In `backend/src/modules/courses/courseService.js` (`listCourses`): geef `description` mee (al geselecteerd als `cv.description` in `listOwnCourses`; `null` blijft `null`). Werk het commentaar bij met een verwijzing naar `specs/015 contracts/api.md`.
- [X] T010 [P] [US1] In `backend/src/modules/courseReferences/courseReferenceService.js` (`loadReferences`): voeg aan `version` `videoStepCount` en `questionStepCount` toe, geteld uit `steps` van de gekozen versie op `stepType`. Geen extra query.
- [X] T011 [P] [US1] Maak `frontend/src/lib/courseCard.js` met `fromOwnCourse(course, { logoUrl, organisationName })`, `fromReference(reference)` en `countsText(videoStepCount, questionStepCount)` volgens het kaartobject in [data-model.md](data-model.md) (`kind`, `name`, `videoMode`, `origin`, `icon`, `thumbnailUrl`, `logoUrl`, `logoAlt`, `description`, `videoStepCount`, `questionStepCount`). `fromReference` gebruikt `reference.owner.logoUrl ?? defaultStyle.logoUrl` en `logoAlt` "Logo <owner.name>"; hergebruik `basedOnText` uit `frontend/src/lib/courseReference.js`.
- [X] T012 [US1] Maak `frontend/src/components/CourseCard.vue` volgens [contracts/ui.md](contracts/ui.md) § Kaart: props `card` en optioneel `to`; emit `open`; slots `status`, `meta`, `actions`; CSS-grid breder dan 900 px met kolommen `176px 88px minmax(200px, 1fr) minmax(240px, 1.3fr) auto` en vaste hoogte (doel ±140 px); thumbnail 160 × 80 (`object-fit: cover`, `loading="lazy"`) of de vervangende afbeelding (vlak `--surface-2` met icoon `film`); naam één regel met beletselteken en `title`, met `VideoModePill`; herkomst: icoon (`aria-hidden`) + tekst in een eigen element met de juiste `data-test` (`based-on` bij `copy`, `taken-over-pill` bij `takenOver`); logovak 72 × 48 (`object-fit: contain`, `alt` = `logoAlt`, `loading="lazy"`, bij `error` `defaultStyle.logoUrl`); beschrijving `line-clamp: 3`, `--muted`, `title` en `aria-describedby`; stretched link (`::after` over de hele kaart) op het hoofdelement (`RouterLink` of `button type="button"`), acties-slot met hogere `z-index`; focusring rond de kaart bij `:focus-visible`; bij focus de volledige beschrijving als tooltip zonder dat de kaart hoger wordt (research R6, R7, R8). Geen kennis van `CoursesView` (FR-007).
- [X] T013 [US1] Herschrijf de lijsten in `frontend/src/views/CoursesView.vue` op `CourseCard`: `.page.page-wide`; per eigen cursus `<li class="row">` met `CourseCard :card="fromOwnCourse(c, …)" :to="'/courses/' + c.id"`, slot `status` = `PublicationStatus compact` (ongewijzigde props) + tellers en `meta` ("bewerkt <timeAgo> geleden" en, als gepubliceerd, `AVAILABILITY_LABEL[visibility]` in `data-test="course-availability"`), slot `actions` = de bestaande verwijderknop (`title="Verwijderen"`, `aria-label="<naam> verwijderen"`, `remove(c)` ongewijzigd); per overgenomen cursus `<li class="row" data-test="taken-over-row">` met `@open="openReference = r"`, slot `status` = "Op de Quest: versie N · datum" + de bestaande meldingen (`withdrawn`, `new-version-notice`, `newer-version`) + tellers. Logo van de eigen organisatie uit `useStyle().logoUrl`, naam uit de auth-store. Verwijder de oude rij-CSS die niet meer gebruikt wordt. Laden, fout, lege staat, venster "Nieuwe cursus" en `TakenOverCourseDialog` blijven ongewijzigd.
- [X] T014 [US1] Voeg `.page-wide { max-width: 1180px; }` toe in `frontend/src/styles.css` (de standaard `.page` blijft 960 px). Maak de verwijderknop zichtbaar bij hover van de kaart, bij `:focus-visible` en altijd bij `@media (hover: none)` (FR-009).
- [X] T015 [US1] Draai T004–T008 en de bestaande e2e-tests van 004, 006, 009, 010, 011 en 012; los verschillen op in de nieuwe code, niet in de bestaande tests (research R12).

**Checkpoint**: US1 werkt los: dezelfde kaart voor elke soort, bestaand gedrag intact.

---

## Phase 4: User Story 2 - Thumbnail voor elke cursus (Priority: P1)

**Goal**: eigen cursussen en eigen kopieën tonen de thumbnail van de live versie, anders van het
concept; zonder video de vervangende afbeelding.

**Independent Test**: een gepubliceerde eigen cursus, een nooit gepubliceerde met een video op de route
en een zonder video's tonen respectievelijk de afbeelding van de live versie, van het concept en de
vervangende afbeelding, alle drie even hoog.

### Tests for User Story 2

- [X] T016 [P] [US2] Backend-test in `backend/tests/integration/courseListThumbnail.test.js`: (a) nooit gepubliceerd, video met thumbnail op de route → `thumbnailUrl` = `/api/organisation/courses/:id/thumbnail?v=<videoId>`; (b) gepubliceerd en daarna in het concept een andere eerste video → `v` is de video van de **live versie**; (c) alleen vragen of video's zonder `thumbnailStorageKey` → `null`; (d) eerste video zacht verwijderd maar nog in de live versie → nog steeds die afbeelding (zelfde regel als spec 008); (e) de route geeft voor (a) en (b) `X-Accel-Redirect` naar de juiste `thumbnailStorageKey` met `Content-Type: image/jpeg` en `Cache-Control: private, max-age=3600`; (f) de route geeft 404 voor een cursus van een andere organisatie, een verwijderde cursus en geval (c); (g) het aantal queries van `GET /api/organisation/courses` is gelijk bij 1 en 20 cursussen (vast aantal).
- [X] T017 [P] [US2] E2e-test in `e2e/tests/015-course-overview-cards/course-cards.spec.js` (aanvullen): de kaart van een eigen cursus met video toont een geladen `img` (`naturalWidth > 0`); een cursus met alleen vragen toont de vervangende afbeelding en heeft dezelfde hoogte als de andere kaarten.

### Implementation for User Story 2

- [X] T018 [US2] In `backend/src/modules/courses/courseService.js`: maak een interne functie `courseImageVideoId(course, live, contents, files)` die `thumbnailVideoId(steps, answers, files)` (import uit `../quest/questThumbnail.js`) toepast op de inhoud van de live versie als die er is, anders van het concept (`course.versionId`). Laat `listCourses` `repo.videoFiles` één keer aanroepen voor alle video-id's in concept- en live-inhoud (hergebruik de inhoud die `publicationInfo` al laadt; geef die daarvoor terug of laad hem één keer gedeeld) en per cursus `thumbnailUrl` zetten: `/api/organisation/courses/${id}/thumbnail?v=${videoId}` of `null`.
- [X] T019 [US2] Voeg in `backend/src/modules/courses/courseService.js` `getCourseThumbnailKey(organisationId, courseId)` toe: `repo.findOwnCourse` (anders `notFound()`), dezelfde regel als T018 voor die ene cursus, geef `thumbnailStorageKey` terug of gooi `notFound()`.
- [X] T020 [US2] Voeg in `backend/src/modules/courses/courseRoutes.js` `GET /courses/:id/thumbnail` toe (zelfde id-parsing als de andere routes): `sendStoredFile(res, key, { contentType: 'image/jpeg', cacheControl: 'private, max-age=3600' })`; `v` wordt genegeerd. Commentaar: alleen toegangscontrole, bytes via nginx (constitutie III).
- [X] T021 [US2] Controleer in `frontend/src/lib/courseCard.js` dat `fromOwnCourse` `thumbnailUrl` doorgeeft, en vul `frontend/tests/course-card.test.js` aan.

**Checkpoint**: US1 + US2: elke kaart heeft een afbeelding of de vervangende afbeelding.

---

## Phase 5: User Story 3 - Logo van de eigenaar op de kaart (Priority: P2)

**Goal**: een overgenomen cursus toont het logo van de eigenaar; zonder eigen logo of na verwijderen van
de eigenaar het standaardlogo. Eigen cursussen tonen het eigen logo.

**Independent Test**: A met eigen logo deelt; B zonder eigen logo neemt over: bij de overgenomen cursus het
logo van A, bij de eigen cursus van B het standaardlogo; A verwijdert zijn logo → na herladen het
standaardlogo.

### Tests for User Story 3

- [X] T022 [P] [US3] Backend-test in `backend/tests/integration/courseReferenceCard.test.js`: `owner.logoUrl` is `/media/logos/<logoImage>` als de eigenaar een `OrganisationStyle.logoImage` heeft; `null` zonder rij, met `logoImage = NULL` (alleen kleuren), en als `Organisation.deletedAt` gevuld is; ook in `GET /api/organisation/course-references/:courseId`; geen extra query ten opzichte van zonder logo.
- [X] T023 [P] [US3] E2e-test in `e2e/tests/015-course-overview-cards/owner-logo.spec.js`: A uploadt een logo en deelt een cursus; B neemt over; de kaart toont een `img` met `alt` "Logo <naam A>" en een `src` onder `/media/logos/`; de eigen cursus van B toont `defaultStyle.logoUrl`; A verwijdert het logo, B herlaadt → standaardlogo.

### Implementation for User Story 3

- [X] T024 [US3] In `backend/src/modules/courseReferences/courseReferenceRepository.js` (`referencesQuery`): `leftJoin('OrganisationStyle as s', 's.organisationId', 'o.id')` en select `s.logoImage as ownerLogoImage`.
- [X] T025 [US3] In `backend/src/modules/courseReferences/courseReferenceService.js` (`loadReferences`): `owner.logoUrl = row.ownerLogoImage && row.ownerDeletedAt === null ? \`/media/logos/${row.ownerLogoImage}\` : null`.
- [X] T026 [US3] Controleer dat `fromOwnCourse` het eigen logo uit `useStyle().logoUrl` gebruikt (valt al terug op `defaultStyle.logoUrl`) en dat `CoursesView` de stijl geladen heeft (`OrganisationLayout` laadt hem); vul `frontend/tests/course-card.test.js` aan voor `owner.logoUrl: null` → standaardlogo.

**Checkpoint**: US1–US3: van wie een cursus is, is in één blik te zien.

---

## Phase 6: User Story 4 - NRZ als standaardhuisstijl (Priority: P2)

**Goal**: overal waar nu het Yonder-logo of de Yonder-kleuren de standaard zijn, staan het NRZ-logo (schild
op kleine plekken, volledig logo op de inlogpagina's) en de kleuren `#0E4194`/`#009FE3`; tekst blijft
leesbaar (AA).

**Independent Test**: inlogpagina's tonen het volledige NRZ-logo; beheer en een organisatie zonder eigen
huisstijl tonen het schild en de NRZ-kleuren; een organisatie met eigen huisstijl is ongewijzigd.

### Tests for User Story 4

- [X] T027 [P] [US4] Werk `backend/tests/integration/style.test.js` bij: standaard `primaryColour` `{ value: '#0E4194', isDefault: true }`, `secondaryColour` `{ value: '#009FE3', isDefault: true }`, `logo` `{ url: '/default-logo.png', isDefault: true }`, ook na `DELETE /api/organisation/style/logo` en `DELETE /api/organisation/style`.
- [X] T028 [P] [US4] Frontend-test in `frontend/tests/util-ink.test.js` voor `inkFor`: `#0E4194` → `#ffffff`; `#009FE3` → `#111418`; `#ffffff` → `#111418`; `#000000` → `#ffffff`; de gekozen kleur heeft altijd het hoogste WCAG-contrast van de twee.
- [X] T029 [P] [US4] Werk `frontend/tests/login-pages.test.js` bij: `LoginView` en `AdminLoginView` tonen `defaultStyle.fullLogoUrl` (`/default-logo-full.png`); werk `frontend/tests/organisation-layout.test.js` bij als die het oude standaardlogo of de oude kleuren noemt.
- [X] T030 [P] [US4] E2e-test in `e2e/tests/015-course-overview-cards/default-style.spec.js`: inlogpagina organisatie en beheerder tonen een `img` met `src` `/default-logo-full.png`; een organisatie zonder eigen huisstijl heeft `--brand` `#0E4194` en `--brand-2` `#009FE3` op `document.documentElement` en het schild in de navigatie; een organisatie met eigen kleuren houdt die; de beheeromgeving toont `/default-logo.png`.

### Implementation for User Story 4

- [X] T031 [P] [US4] `backend/src/config/defaultStyle.js`: `primaryColour: '#0E4194'`, `secondaryColour: '#009FE3'`, `logoUrl: '/default-logo.png'`; commentaar: NRZ-huisstijl (specs/015 research R10, R11).
- [X] T032 [P] [US4] `frontend/src/config/defaultStyle.js`: dezelfde drie waarden als T031 plus `fullLogoUrl: '/default-logo-full.png'` (alleen frontend, inlogpagina's).
- [X] T033 [P] [US4] `frontend/src/views/LoginView.vue` en `frontend/src/views/AdminLoginView.vue`: `defaultStyle.fullLogoUrl` in plaats van `defaultStyle.logoUrl`, met `alt="Nationale Raad Zwemveiligheid"`; pas zo nodig de grootte van `.auth-logo` aan zodat het staande logo goed past.
- [X] T034 [P] [US4] `frontend/src/lib/util.js` (`inkFor`): kies tussen `#ffffff` en `#111418` de kleur met het hoogste contrast volgens WCAG (`(L1 + 0.05) / (L2 + 0.05)`), in plaats van de grens `L > 0.45` (research R11).
- [X] T035 [US4] `frontend/src/styles.css`: beginwaarden `--brand: #0e4194`, `--brand-2: #009fe3`, `--brand-2-ink: #111418`; nieuwe variabele `--brand-2-text: color-mix(in srgb, var(--brand-2) 72%, black)`.
- [X] T036 [P] [US4] `frontend/src/editor/RouteTree.vue`: tekst die nu `color: var(--brand-2)` gebruikt, wordt `var(--brand-2-text)` (lichtblauw op wit is 3 : 1).
- [X] T037 [US4] Verwijder `frontend/public/default-logo.svg` en zoek met `grep -rn "default-logo.svg\|2C4A6E\|2c4a6e\|9AA9BC\|9aa9bc"` in `backend/`, `frontend/`, `e2e/` en `nginx/` naar overgebleven verwijzingen; vervang ze (SC-005). Laat oude specs in `specs/` ongemoeid (historisch).
- [X] T038 [US4] Controleer met de hand (quickstart scenario 12–14) dat het schild op de witte tegel in de navigatie (`OrgLogo onBrand`), in `AdminLayout` en in `StyleSettingsView` scherp en goed geschaald staat; pas zo nodig alleen CSS aan.
- [X] T038a [US4] Contrastcontrole in de NRZ-kleuren (FR-021, quickstart scenario 19): meet met een contrastmeter alle plekken waar tekst of iconen op of in `--brand`, `--brand-2`, `--brand-soft`, `--brand-2-soft`, `--brand-text` of `--brand-2-text` staan: `.btn-primary`, `.notice`, `.tag-start`, de navigatiebalk en het actieve menu (`.nav`, `frontend/src/styles.css`), de meldingen en pillen op de kaart (`frontend/src/components/CourseCard.vue`), `frontend/src/editor/QuestionNode.vue` en `frontend/src/editor/RouteTree.vue`, inlog- en beheerpagina's. Eis: tekst ≥ 4,5 : 1, grote tekst en iconen ≥ 3 : 1. Los een tekort op met de bestaande variabelen (`--brand-text`, `--brand-2-text`, `--brand-*-ink`), niet met vaste kleuren, zodat eigen huisstijlen blijven werken; noteer de gemeten waarden in deze taak. **Gemeten 2026-12-08** (WCAG, NRZ-kleuren): `.btn-primary` wit op `--brand-strong` 11,9; navigatiebalk wit op `--brand` 9,5; `.notice` en herkomst `--brand-text` op `--brand-soft` 11,0, op wit 12,9; `--muted` op rij-hover 5,2; badge en vraagicoon `#111418` op `--brand-2` 6,2 (was wit: 3,0); `RouteTree` `--brand-2-text` op `--brand-2-soft` 4,9 (was `--brand-2`: 2,7); `.tag-published` `--brand` op wit 9,5; niet-tekst: focusring 9,5, actief menu `--brand-2` op `--brand` 3,2. Alles voldoet; geen verdere aanpassing nodig.

**Checkpoint**: US1–US4: NRZ is de standaard; de kaart toont het NRZ-schild als standaardlogo.

---

## Phase 7: User Story 5 - Ook op een smal scherm leesbaar (Priority: P3)

**Goal**: tot 900 px staan de onderdelen van de kaart onder elkaar, zonder vaste hoogte en zonder tekst
buiten de kaart.

**Independent Test**: op 375 en 768 px is elke kaart leesbaar, alle onderdelen staan erop en de
verwijderknop is zichtbaar.

### Tests for User Story 5

- [X] T039 [P] [US5] E2e-test in `e2e/tests/015-course-overview-cards/narrow-screen.spec.js`: op 375 × 812 en 768 × 1024 staan thumbnail, status en beschrijving onder elkaar (oplopende `y`) in de kaart; geen element van de kaart heeft een `boundingBox` buiten de kaart; de verwijderknop is zichtbaar zonder hover; op 1280 staan ze naast elkaar (SC-002).

### Implementation for User Story 5

- [X] T040 [US5] `frontend/src/components/CourseCard.vue`: `@media (max-width: 900px)`: één kolom in dezelfde volgorde, geen vaste hoogte, thumbnail volle breedte tot max. 320 px, logo klein (32 px hoog) naast de herkomst, acties rechtsboven (contracts/ui.md § Indeling tot 900 px). Verwijder de oude `@media (max-width: 600px)`-regels voor `.row` uit `frontend/src/views/CoursesView.vue` als die niet meer gelden.

**Checkpoint**: alle user stories werken.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T041 [P] Werk `docs/backlog.md` bij: "Cursusoverzicht: eigen en overgenomen cursussen in dezelfde opmaak" als gedaan (spec 015); bij "Iconen voor eigen, overgenomen en aangepaste cursussen" noteren dat het cursusoverzicht klaar is en de bibliotheek en editor volgen; bij "UI en standaardlogo's afstemmen op NRZ" noteren dat standaardlogo en -kleuren NRZ zijn (spec 015) en wat nog open is (redesign, Quest-app, huisstijl naar de beheerder, bevestiging van de NRZ over het losse schild).
- [X] T042 [P] Prestatiecheck (SC-007): seed 50 eigen cursussen en 10 verwijzingen in een backend-test of handmatig; `GET /api/organisation/courses` en `GET /api/organisation/course-references` blijven elk binnen 1 seconde op de testdatabase. **2026-12-08**: gedekt door de bestaande `backend/tests/integration/courseReferencePerformance.test.js` (200 eigen cursussen met thumbnailregel + 200 verwijzingen met logo-join samen binnen 2 seconden), groen met de nieuwe code; daarnaast bewijst `courseListThumbnail.test.js` dat het aantal queries niet groeit met het aantal cursussen.
- [X] T043 Draai alle tests (`cd backend; npm test`, `cd frontend; npm test`, `cd e2e; npm run test:local`) en vergelijk met de startlijn van T003: geen nieuwe fouten.
- [ ] T044 Loop de handmatige scenario's 1–19 van [quickstart.md](quickstart.md) door, inclusief toetsenbord (scenario 7), de Quest (scenario 15) en de 5-secondentest met een docent (scenario 18, SC-003), en noteer de uitkomst.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: geen afhankelijkheden; T001 en T002 kunnen meteen. Nodig vóór US4 (T037 verwijdert het oude logo) en vóór de e2e-tests van US3/US4.
- **Foundational (Phase 2)**: T003 vóór alle wijzigingen.
- **US1 (Phase 3)**: na T003. MVP.
- **US2 (Phase 4)**: backend (T016, T018–T020) kan parallel met US1; T017 en T021 na T011–T013.
- **US3 (Phase 5)**: backend (T022, T024, T025) kan parallel met US1; T023 en T026 na T013.
- **US4 (Phase 6)**: los van US1–US3, behalve dat het standaardlogo op de kaart pas NRZ is na T031/T032; T037 na T001/T002.
- **US5 (Phase 7)**: na T012.
- **Polish (Phase 8)**: na alle gewenste stories.

### Within Each User Story

- Tests eerst schrijven en zien falen.
- Backend vóór de frontend die de nieuwe velden gebruikt.
- `lib/courseCard.js` (T011) vóór `CourseCard.vue` (T012) vóór `CoursesView.vue` (T013).

### Parallel Opportunities

- T001 ∥ T002.
- US1: T004 ∥ T005 ∥ T006 ∥ T008; T009 ∥ T010 ∥ T011.
- US2-backend (T016, T018–T020) ∥ US3-backend (T022, T024, T025) ∥ US1-frontend (T011–T014): andere bestanden. Let op: T010 en T025 raken allebei `courseReferenceService.js`, en T009 en T018/T019 allebei `courseService.js`: die niet tegelijk.
- US4: T027 ∥ T028 ∥ T029 ∥ T030; T031 ∥ T032 ∥ T033 ∥ T034 ∥ T036. T038a na T034–T036 (en na T012 voor de kaart).

---

## Parallel Example: User Story 1

```text
Task: "T004 Backend-test courseListCard.test.js"
Task: "T005 Frontend-test courseCard.js"
Task: "T006 Frontend-test CourseCard.vue"
Task: "T008 E2e-test course-cards.spec.js"

Task: "T009 description in listCourses"
Task: "T010 tellers in loadReferences"
Task: "T011 lib/courseCard.js"
```

## Parallel Example: User Story 2 en 3 (backend)

```text
Task: "T016 courseListThumbnail.test.js" → "T018 thumbnailUrl in listCourses" → "T019 getCourseThumbnailKey" → "T020 route"
Task: "T022 courseReferenceCard.test.js" → "T024 join OrganisationStyle" → "T025 owner.logoUrl"
```

## Parallel Example: User Story 4

```text
Task: "T031 backend defaultStyle"
Task: "T032 frontend defaultStyle"
Task: "T033 inlogpagina's fullLogoUrl"
Task: "T034 inkFor"
Task: "T036 RouteTree --brand-2-text"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 en 2 (logo's, startlijn).
2. Phase 3 (US1): dezelfde kaart voor elke soort, met vervangende afbeelding en standaardlogo waar de
   gegevens nog ontbreken.
3. **Stop en valideer**: quickstart scenario 1, 2, 6–8; bestaande e2e-tests groen.

### Incremental Delivery

1. US1 → kaart (MVP).
2. US2 → thumbnails voor eigen cursussen.
3. US3 → logo van de eigenaar.
4. US4 → NRZ als standaard (kan ook direct na de setup, los van de kaart).
5. US5 → smal scherm.
6. Polish → backlog, prestaties, volledige testronde.

Elke stap is los te testen en breekt de vorige niet.
