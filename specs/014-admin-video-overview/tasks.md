---
description: "Takenlijst voor de feature Videobeheer door de beheerder"
---

# Tasks: Videobeheer door de beheerder

**Input**: Design documents from `/specs/014-admin-video-overview/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/api.md](contracts/api.md),
[contracts/ui.md](contracts/ui.md), [quickstart.md](quickstart.md)

**Tests**: werk zoals in de features 006 en 009–012, met per story gerichte tests:
- backend: tegen een echte MariaDB (Vitest + Supertest), in `backend/tests/integration/`;
- frontend: Vitest + Vue Test Utils, in `frontend/tests/`;
- e2e: Playwright, in `e2e/tests/014-admin-video-overview/`.

Schrijf de tests vóór de implementatie en controleer dat ze eerst falen.

**Organization**: de taken zijn gegroepeerd per user story uit spec.md: US1 (P1, overzicht incl.
"Verwijderd, nog op de server"), US2 (P2, wijzigen, beschikbaarheid, verwijderen, logboek), US3
(P3, opslagruimte).

**Conventies** (constitutie VI):
- **Engels**: code, commentaar, routes (`/api/admin/videos`), foutcodes, logacties `videoUpdate` en
  `videoDelete`, velden `courseCount`, `deletedHeldVideos`, `usage` (`current` | `oldVersionOnly`),
  `storage.status` (`ok` | `low` | `full`).
- **Nederlands**: UI-teksten en `message`, letterlijk zoals in [contracts/ui.md](contracts/ui.md) en
  [contracts/api.md](contracts/api.md).

**Kernregels**:
- **Afscherming van organisaties blijft ongemoeid**: `videoRepository.visibleVideosQuery` en alle
  routes onder `/api/organisation` veranderen niet in gedrag (FR-019). De beheerder heeft een eigen
  module onder `/api/admin/videos`, achter de bestaande `requireAdmin` in `backend/src/app.js`
  (research R1).
- **Zelfde regels als de eigenaar**: wijzigen gaat voor organisatie én beheerder door één gedeelde
  kern `applyVideoChanges` in `backend/src/modules/videos/videoService.js` (research R2). Bij
  "Selectief" valideert `validateAccessOrganisations(ids, ownerOrganisationId)` altijd tegen het id
  van de **eigenaar**, nooit tegen de beheerder.
- **"In gebruik"** (research R4): een cursus met `Course.deletedAt IS NULL` telt één keer als de
  video in een **gebruikte versie** zit: (1) het concept (`publishedAt IS NULL`), (2) de live versie
  volgens `courseRepository.liveVersions` (de enige definitie van "live"), (3) een versie gekozen door
  een verwijzing (`OrganisationCourse.isOwner = false`, `courseVersionId`) van een organisatie met
  `deletedAt IS NULL`. Vast aantal queries, onafhankelijk van het aantal video's.
- **"Verwijderd, nog op de server"** (research R3): `Video.deletedAt IS NOT NULL` **en** er bestaat
  een `CourseStep` met `videoId = Video.id`: het omgekeerde van `removableVideos()` in
  `backend/src/jobs/videoFileCleanup.js`. Alleen-lezen.
- **Logboek** (research R7): regel in **dezelfde transactie** als de wijziging; `organisationId` =
  eigenaar van de video; geen regel bij een opslag zonder echte verandering.
- **Bytes via nginx**: thumbnails alleen via `sendStoredFile` (X-Accel-Redirect, constitutie III).

**Bestaande code om te hergebruiken**:
- `backend/src/modules/videos/videoService.js` (`updateVideo`, `deleteVideo`, `collectErrors`,
  `findOwnVisible`), `backend/src/modules/videos/videoRepository.js` (`updateVideoFields`,
  `replaceAccess`, `deleteAccess`, `listAccessOrganisations`, `softDeleteOwn`),
  `backend/src/lib/videoChoices.js` (`validateName`, `normalizeDescription`, `validateVisibility`,
  `parseOrganisationIds`, `validateAccessOrganisations`).
- `backend/src/modules/courses/courseRepository.js` (`liveVersions`).
- `backend/src/modules/actionLog/actionLogRepository.js` (`insertEntry`).
- `backend/src/lib/videoStorage.js` (`freeBytes`, `statfs`), `backend/src/lib/sendStoredFile.js`,
  `backend/src/lib/errors.js` (`notFound`, `validationError`), `backend/src/config/env.js`
  (`VIDEO_MIN_FREE_SPACE_BYTES`, `VIDEO_MAX_SIZE_BYTES`).
- Frontend: `frontend/src/lib/videoLibrary.js` (`normalizeForSearch`, `sortVideos`),
  `frontend/src/lib/videoAccess.js` (`countLosingAccess`, `confirmationText`),
  `frontend/src/lib/format.js` (`formatSize`, `formatDurationHms`, `formatDate`, `formatGb`),
  `frontend/src/lib/ui.js` (`confirmDialog`, `toast`), componenten `Modal.vue`,
  `AvailabilityPicker.vue`, `DescriptionField.vue`, `VideoModePill.vue`; voorbeeld voor opbouw:
  `frontend/src/views/VideosView.vue` en `frontend/src/components/VideoDetailsDialog.vue`.
- Testhelpers: `backend/tests/helpers/testApp.js` (`resetDatabase`, `createAdmin`,
  `createOrganisationRow`, `agentWithSession`, `newAgent`, `createVideoRow`, `softDeleteVideo`,
  `restrictVideo`, `createCourseRow`, `createPublishedVersionRow`, `createStepRow`,
  `createReferenceRow`), `backend/tests/helpers/references.js` (`publishNextVersion`,
  `unpublishLatest`); e2e `e2e/helpers/admin.js`, `e2e/helpers/org-api.js`,
  `e2e/helpers/video-upload.js`.

Alle bestaande tests moeten groen blijven, in het bijzonder `videoEdit.test.js`,
`videoDelete.test.js`, `videoVisibility.test.js`, `videoFileCleanup.test.js` en `actionLog.test.js`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: kan parallel lopen (andere bestanden, geen afhankelijkheden)
- **[Story]**: de user story waar de taak bij hoort (US1–US3)
- Paden zijn relatief aan de root van de repository

---

## Phase 1: Setup

**Purpose**: de lege module en de documentatie op hun plek.

- [X] T001 Maak de map `backend/src/modules/adminVideos/` met lege ES-modules `adminVideoRoutes.js` (exporteert `adminVideoRoutes = Router()`), `adminVideoService.js`, `adminVideoRepository.js` en `videoUsage.js`, elk met een kopcommentaar dat naar `specs/014-admin-video-overview` en de betreffende research-punten (R1, R3–R7) verwijst
- [X] T002 [P] Zet bij FR-027 in `specs/003-central-video-library/spec.md` de notitie "*(vervangen door spec 014, `specs/014-admin-video-overview`, 2026-12-04: de beheerder krijgt een videooverzicht met wijzigen en verwijderen)*" (research R12)
- [X] T003 [P] Maak de map `e2e/tests/014-admin-video-overview/` aan met een korte `README.md` die naar `specs/014-admin-video-overview/quickstart.md` verwijst

---

## Phase 2: Foundational (blokkeert alle user stories)

**Purpose**: routes achter `requireAdmin`, ophalen van één video en thumbnails, en de lege pagina in
de beheeromgeving.

**⚠️ CRITICAL**: geen werk aan een user story voordat deze fase klaar is.

### Tests

- [X] T004 [P] Schrijf `backend/tests/integration/adminVideosIsolation.test.js`: voor `GET /api/admin/videos`, `GET /api/admin/videos/:id`, `PATCH /api/admin/videos/:id`, `DELETE /api/admin/videos/:id` en `GET /api/admin/videos/:id/thumbnail`: zonder sessie `401 not_authenticated`, met een organisatiesessie (`agentWithSession({ organisationId })`) `403 forbidden`, met beheerderssessie geen 401/403; een `:id` als `abc`, `0` of `-1` geeft `404 not_found`; daarnaast dat `GET /api/organisation/videos` voor een organisatie nog steeds alleen haar zichtbare video's geeft en geen verwijderde organisaties (FR-018, FR-019, SC-006)

### Implementatie

- [X] T005 Mount `adminVideoRoutes` in `backend/src/app.js` met `app.use('/api/admin/videos', adminVideoRoutes)`, direct na `app.use('/api/admin/action-log', actionLogRoutes)` (dus na `app.use('/api/admin', requireAdmin)`)
- [X] T006 Voeg in `backend/src/modules/adminVideos/adminVideoRoutes.js` een helper `videoId(req)` toe die alleen `/^[1-9]\d{0,9}$/` accepteert en anders `notFound()` uit `backend/src/lib/errors.js` gooit (zelfde regel als `videoRoutes.js`)
- [X] T007 Implementeer in `backend/src/modules/adminVideos/adminVideoRepository.js` de kolommenlijst `ADMIN_VIDEO_COLUMNS` (`v.id`, `v.name`, `v.description`, `v.durationSeconds`, `v.fileSizeBytes`, `v.uploadedAt`, `v.deletedAt`, `v.visibility`, `v.videoMode`, `v.ownerOrganisationId`, `v.thumbnailStorageKey`, `o.name as ownerName`, `o.deletedAt as ownerDeletedAt`) en `findAny(id, trx = db)`: `Video as v` join `Organisation as o` **zonder** filter op `o.deletedAt` of `v.deletedAt`, `.where('v.id', id).first()`; en `isHeld(id, trx = db)`: `true` als er een `CourseStep` met `videoId = id` bestaat (zelfde regel als `removableVideos()` in `backend/src/jobs/videoFileCleanup.js`, research R3)
- [X] T008 Implementeer in `backend/src/modules/adminVideos/adminVideoService.js` `toAdminVideoDto(row, { accessOrganisations, courseCount })` volgens [contracts/api.md](contracts/api.md) § "Gemeenschappelijk": `fileSizeBytes` als `Number`, `uploadedAt`/`deletedAt` als ISO-string of `null`, `thumbnailUrl: /api/admin/videos/<id>/thumbnail`, `owner: { id, name, deleted: ownerDeletedAt !== null }`, altijd `visibility` en `accessOrganisations` (`[]` tenzij `selective`)
- [X] T009 Voeg in `backend/src/modules/adminVideos/adminVideoRoutes.js` `GET /:id/thumbnail` toe: `findAny`; zonder rij of zonder `thumbnailStorageKey` `404`; een verwijderde video alleen als `isHeld(id)` waar is, anders `404`; dan `sendStoredFile(res, key, { contentType: 'image/jpeg', cacheControl: 'private, max-age=3600' })` (research R8, constitutie III)
- [X] T010 [P] Maak `frontend/src/api/adminVideos.js` met `listAdminVideos()` (`GET /api/admin/videos` → hele antwoord), `getAdminVideo(id)`, `updateAdminVideo(id, changes)` (`PATCH`), `deleteAdminVideo(id)` (`DELETE`) en `listActiveOrganisations()` (`GET /api/admin/organisations` → `organisations`), via `api` uit `frontend/src/api/client.js`
- [X] T011 [P] Maak een lege pagina `frontend/src/views/admin/AdminVideosView.vue` met kop "Video's" en voeg in `frontend/src/router.js` onder de kinderen van `/admin` de route `{ path: 'videos', component: AdminVideosView }` toe
- [X] T012 [P] Voeg in `frontend/src/components/AdminLayout.vue` tussen "Organisaties" en "Logboek" een `RouterLink to="/admin/videos" active-class="on"` met de tekst "Video's" toe (contracts/ui.md § Navigatie)

**Checkpoint**: de isolatietest (T004) slaagt voor de thumbnailroute; de andere routes geven nog 404
maar nooit 200 voor een organisatie.

---

## Phase 3: User Story 1 - Alle video's op de server zien (Priority: P1) 🎯 MVP

**Goal**: de beheerder ziet alle video's van alle organisaties met eigenaar, soort, beschikbaarheid
en "in gebruik", kan zoeken/filteren/sorteren, opent een venster met de cursuslijst, en ziet met een
schakelaar de verwijderde video's die nog op de server staan (alleen-lezen, met uitleg).

**Independent Test**: log in als beheerder, open "Video's" en vergelijk met de bibliotheken van de
organisaties: elke niet-verwijderde video precies één keer, met het juiste aantal cursussen; de
schakelaar toont een door de eigenaar verwijderde video die nog in een cursus zit, met uitleg en
cursuslijst (quickstart stap 1–3).

### Tests for User Story 1

- [X] T013 [P] [US1] Schrijf `backend/tests/integration/adminVideosList.test.js`: `GET /api/admin/videos` geeft in `videos` alle video's met `deletedAt IS NULL` van alle organisaties, ook van een verwijderde organisatie (met `owner.deleted: true`), nieuwste eerst (`uploadedAt` desc, `id` desc); `visibility` en `accessOrganisations` bij elke video (selectief: alleen actieve organisaties); `deletedHeldVideos` bevat een verwijderde video waarnaar een `CourseStep` verwijst (ook in een verwijderde cursus of oude versie) en **niet** een verwijderde video zonder verwijzing; volgorde `deletedHeldVideos` laatst verwijderd eerst; `GET /api/admin/videos/:id` geeft `404` voor een verwijderde video zonder verwijzing (FR-002, FR-003, FR-020, FR-021)
- [X] T014 [P] [US1] Schrijf `backend/tests/integration/adminVideosUsage.test.js` met `courseCount` en `courses`: telt het concept, de live versie en de door een verwijzing van een actieve organisatie gekozen (oudere) versie; telt **niet** een oude versie die niemand gebruikt, een ingetrokken versie (`unpublishLatest`), een verwijderde cursus, of een verwijzing van een verwijderde organisatie; een cursus met de video in meerdere onderdelen en in concept én live versie telt één keer; een cursus van een andere organisatie telt mee; `GET /:id` geeft voor een actieve video alleen cursussen met `usage: "current"` en `courseDeleted: false`, met `name` = naam van het concept, `ownerName`, `ownerDeleted`, gesorteerd op `name` dan `id`; voor een verwijderde video álle cursussen met een verwijzing, met `courseDeleted: true` en/of `usage: "oldVersionOnly"` waar van toepassing (FR-004, FR-007, FR-022, research R4/R5)
- [X] T015 [P] [US1] Schrijf `backend/tests/integration/adminVideosPerformance.test.js`: met 500 video's verdeeld over 5 organisaties en 200 cursussen (elk een concept en een gepubliceerde versie met 5 video-onderdelen) antwoordt `GET /api/admin/videos` binnen 1000 ms en het aantal SQL-queries hangt niet af van het aantal video's (meet met knex `query`-events: gelijk aantal bij 50 en 500 video's) (SC-003)
- [X] T016 [P] [US1] Schrijf `frontend/tests/admin-video-filters.test.js` voor `frontend/src/lib/adminVideoFilters.js`: zoeken op deel van naam/beschrijving/eigenaar zonder verschil in hoofdletters; filter eigenaar (`ownerId`), soort (`all` | `360` | `flat`), gebruik (`all` | `unused` = `courseCount === 0`); schakelaar `deletedHeld` kiest de lijst `deletedHeldVideos` en negeert dan het filter gebruik; alle sorteringen uit [contracts/ui.md](contracts/ui.md) § Zoeken (incl. "Meest gebruikt"/"Minst gebruikt" op `courseCount`, en "Nieuwste eerst" op `deletedAt` met de schakelaar aan); alles samen; `ownerOptions(videos)` geeft unieke eigenaren op naam, verwijderde met "(verwijderd)" (FR-005, FR-006)
- [X] T017 [P] [US1] Schrijf `e2e/tests/014-admin-video-overview/admin-video-overview.spec.js`: beheerder opent "Video's", ziet video's van twee organisaties met eigenaar en "In 1 cursus"/"Niet in gebruik"; zoeken en filter "Niet in gebruik"; "Geen video's gevonden" → "Filters wissen"; venster toont de cursuslijst; na sluiten dezelfde zoekterm en scrollpositie; schakelaar "Verwijderd, nog op de server" toont een door de organisatie verwijderde video met de uitleg uit contracts/ui.md en alleen "Sluiten"; een organisatie die `/admin/videos` opent wordt naar `/admin/login` gestuurd (US1 scenario 1–7)

### Implementation for User Story 1

- [X] T018 [US1] Implementeer in `backend/src/modules/adminVideos/adminVideoRepository.js`: `listActive()` (`Video` met `v.deletedAt IS NULL`, join `Organisation` zonder filter op `o.deletedAt`, `ADMIN_VIDEO_COLUMNS`, `orderBy uploadedAt desc, id desc`); `listDeletedHeld()` (`v.deletedAt IS NOT NULL` en `whereExists` een `CourseStep` met `s.videoId = v.id`, `orderBy deletedAt desc, id desc`); `accessOrganisationsByVideo(videoIds)` (één query op `VideoAccess` join `Organisation` met `o.deletedAt IS NULL`, `orderBy o.name` → `Map videoId → [{ id, name }]`) (research R3)
- [X] T019 [US1] Implementeer in `backend/src/modules/adminVideos/videoUsage.js` `usageByVideo(trx = db)`: (a) één query op `CourseStep as s` join `CourseVersion as cv` join `Course as c` met `s.videoId IS NOT NULL` → `videoId`, `courseVersionId`, `courseId`, `cv.publishedAt`, `c.deletedAt`; (b) `liveVersions(courseIds, trx)` uit `backend/src/modules/courses/courseRepository.js` voor de niet-verwijderde cursussen; (c) één query op `OrganisationCourse as oc` join `Organisation as o` met `oc.isOwner = false`, `oc.courseVersionId IS NOT NULL`, `o.deletedAt IS NULL`; bepaal per cursus de set gebruikte versies (concept = `publishedAt` null, live, gekozen door verwijzing) en geef `{ inUse, holding }` terug: `inUse` = `Map videoId → Set(courseId)` voor alleen niet-verwijderde cursussen met de video in een gebruikte versie; `holding` = `Map videoId → Set(courseId)` voor **alle** cursussen (ook verwijderde) met de video in welke versie ook, uit dezelfde query (a) (research R4, R5)
- [X] T020 [US1] Implementeer in `backend/src/modules/adminVideos/videoUsage.js` `coursesForVideo(videoId, { includeAll }, trx = db)`: dezelfde regels als T019 voor één video; per `courseId` met een verwijzing: `id`, `name` (naam van het concept, `CourseVersion` met `publishedAt IS NULL`), `ownerName` en `ownerDeleted` (via `OrganisationCourse` met `isOwner = true` → `Organisation`), `courseDeleted`, `usage` (`current` | `oldVersionOnly`); met `includeAll: false` alleen `courseDeleted === false && usage === 'current'`; sorteer op `name`, dan `id` (research R5)
- [X] T021 [US1] Implementeer in `backend/src/modules/adminVideos/adminVideoService.js` `listAdminVideos()`: `listActive`, `listDeletedHeld`, `accessOrganisationsByVideo` en `usageByVideo` parallel; `courseCount` voor actieve video's = grootte van `inUse.get(id)`, voor verwijderde = grootte van `holding.get(id)` (alle cursussen, ook verwijderde) (0 als de video ontbreekt); geeft `{ videos, deletedHeldVideos, storage: null }` (`storage` volgt in US3)
- [X] T022 [US1] Implementeer in `backend/src/modules/adminVideos/adminVideoService.js` `getAdminVideoDetails(id, trx = db)`: `findAny`; geen rij → `notFound()`; verwijderd en `isHeld(id, trx)` onwaar → `notFound()`; anders `toAdminVideoDto` plus `courses: coursesForVideo(id, { includeAll: row.deletedAt !== null })` en `courseCount = courses.length`
- [X] T023 [US1] Voeg in `backend/src/modules/adminVideos/adminVideoRoutes.js` `GET /` (`res.json(await service.listAdminVideos())`) en `GET /:id` (`res.json(await service.getAdminVideoDetails(videoId(req)))`) toe
- [X] T024 [P] [US1] Implementeer `frontend/src/lib/adminVideoFilters.js`: `SORT_OPTIONS` (alle sorteringen uit contracts/ui.md, standaard `newest`), `USAGE_OPTIONS` (`all`/`unused`), `ownerOptions(videos)`, `filterAdminVideos(videos, { query, ownerId, videoMode, usage })` met `normalizeForSearch` uit `frontend/src/lib/videoLibrary.js`, `sortAdminVideos(videos, sort, { deletedHeld })` en `adminLibraryView({ videos, deletedHeldVideos }, state)` die de juiste lijst kiest (schakelaar `deletedHeld`) en filtert en sorteert
- [X] T025 [US1] Bouw `frontend/src/views/admin/AdminVideosView.vue`: laadt `listAdminVideos()` één keer; zoekveld "Zoek op naam, beschrijving of organisatie", filters Eigenaar / Soort video / Gebruik, schakelaar "Verwijderd, nog op de server" (Gebruik uitgeschakeld als hij aan staat), sortering, teller "<aantal> video's", lijst zoals [contracts/ui.md](contracts/ui.md) § Lijst (thumbnail, naam, ingekorte beschrijving zonder lege ruimte, `VideoModePill`, eigenaar met label "Organisatie verwijderd", duur · grootte · "Geüpload op <datum>", beschikbaarheidstekst, "In <n> cursussen" / "In 1 cursus" / "Niet in gebruik", bij verwijderd "Verwijderd" en "Verwijderd op <datum>"), "Geen video's gevonden" met knop "Filters wissen"; klik op een rij opent `AdminVideoDialog`; zoekterm, filters, schakelaar, sortering en scrollpositie blijven bewaard na sluiten; herladen alleen na event `changed` (FR-001 – FR-006, FR-020, FR-021)
- [X] T026 [US1] Bouw `frontend/src/components/AdminVideoDialog.vue` (alleen bekijken): props `videoId`; laadt `getAdminVideo`; toont thumbnail, naam (titel), volledige beschrijving met regels, `VideoModePill`, eigenaar (+ "Organisatie verwijderd"), duur, grootte, uploaddatum, beschikbaarheid ("Algemeen beschikbaar" / "Selectief beschikbaar: <namen>" / "Alleen eigen organisatie (<eigenaar>)" / "Selectief beschikbaar: geen organisaties meer gekozen. Alleen de eigenaar ziet deze video."), bij `owner.deleted` daaronder grijs "Deze organisatie is verwijderd. Geen enkele organisatie ziet deze video.", kop "Gebruikt in cursussen" met per cursus "naam · organisatie" (+ "(verwijderd)") of "Deze video wordt in geen enkele cursus gebruikt."; bij een verwijderde video het label "Verwijderd op <datum>", de uitleg "Deze video is verwijderd, maar staat nog op de server omdat de cursussen hieronder hem nog gebruiken. Het bestand wordt vanzelf opgeruimd zodra geen enkele cursus hem meer gebruikt." en de labels "Cursus verwijderd" / "Alleen in een oude versie", met alleen de knop "Sluiten"; `404` → "Deze video is niet meer beschikbaar." en emit `changed` (FR-007, FR-008, FR-014, FR-022, FR-023)

**Checkpoint**: US1 werkt op zich: T013–T017 slagen; quickstart stap 1–3 en 9.

---

## Phase 4: User Story 2 - Een video wijzigen of verwijderen (Priority: P2)

**Goal**: de beheerder wijzigt naam, beschrijving en beschikbaarheid en verwijdert video's met
precies dezelfde regels als de eigenaar; elke actie staat in het logboek.

**Independent Test**: wijzig als beheerder naam en beschikbaarheid van een video van A en verwijder
een andere; als A en B is het resultaat hetzelfde als wanneer A het zelf had gedaan; het logboek
toont beide acties (quickstart stap 4–7).

### Tests for User Story 2

- [X] T027 [P] [US2] Schrijf `backend/tests/integration/adminVideosUpdate.test.js`: dezelfde gevallen en exacte `fields`-meldingen als `backend/tests/integration/videoEdit.test.js` maar via `PATCH /api/admin/videos/:id` (naam leeg/alleen spaties/256 tekens; beschrijving 1001 tekens; alleen spaties wordt `null`; `visibility` ongeldig; `selective` zonder organisaties; `selective` met de **eigenaar** in `accessOrganisationIds` → fout; van `selective` naar `public` leegt `VideoAccess`); werkt voor een video van een verwijderde organisatie; `404` voor een verwijderde video; velden `ownerOrganisationId`, `videoMode` en `deletedAt` in de body worden genegeerd; na succes ziet een andere organisatie de nieuwe naam en verliest een organisatie toegang bij beperken; precies één `AdminActionLog`-regel `videoUpdate` met `organisationId` = eigenaar, `administratorId` = beheerder en `details.changes` alleen voor echt veranderde velden (`accessOrganisations` als namen); een opslag zonder verandering schrijft geen regel; mislukt de wijziging, dan geen regel (FR-009, FR-009a, FR-012, FR-013, FR-014)
- [X] T028 [P] [US2] Schrijf `backend/tests/integration/adminVideosDelete.test.js`: `DELETE /api/admin/videos/:id` → `204`, `Video.deletedAt` gevuld en de video weg uit `GET /api/organisation/videos` van eigenaar en andere organisaties; een video in een cursus staat daarna in `deletedHeldVideos`; `runVideoFileCleanup()` uit `backend/src/jobs/videoFileCleanup.js` wist de bestanden alleen als geen `CourseStep` meer verwijst (zelfde als `videoDelete.test.js`); een gepubliceerde cursus met de video blijft werken zoals na verwijderen door de eigenaar; één logregel `videoDelete` met `details: { videoId, videoName, courseCount }`; tweede `DELETE` → `404` zonder nieuwe logregel (FR-010, FR-011, FR-013)
- [X] T029 [P] [US2] Breid `backend/tests/integration/actionLog.test.js` uit: regels met `action` `videoUpdate` en `videoDelete` komen terug in `GET /api/admin/action-log` met `organisation` = eigenaar en de `details` uit data-model.md
- [X] T030 [P] [US2] Schrijf `frontend/tests/admin-video-dialog.test.js` (Vue Test Utils, API gemockt): "Wijzigen" toont naam, beschrijving en `AvailabilityPicker` met de organisaties zonder de eigenaar; beperken toont de bevestiging met `confirmationText`, annuleren slaat niets op; verruimen slaat zonder bevestiging op; de verwijderbevestiging gebruikt de tekst voor `courseCount` 0, 1 en 3 uit contracts/ui.md; `404` bij opslaan → "Deze video is niet meer beschikbaar."; een verwijderde video heeft geen knoppen "Wijzigen" en "Verwijderen"
- [X] T031 [P] [US2] Schrijf `e2e/tests/014-admin-video-overview/admin-video-edit-delete.spec.js`: beheerder wijzigt de naam van een video van organisatie A (A ziet de nieuwe naam), zet hem op "Alleen eigen organisatie" met bevestiging (B ziet hem niet meer), verwijdert hem met de bevestiging die het aantal cursussen noemt; het logboek toont "Video gewijzigd" en "Video verwijderd" met A als organisatie (US2 scenario 1–6)

### Implementation for User Story 2

- [X] T032 [US2] Maak migratie `backend/src/db/migrations/20261204000001_admin_action_log_video_actions.js`: `up` wijzigt `AdminActionLog.action` naar `ENUM('create','update','delete','passwordReset','videoUpdate','videoDelete') NOT NULL` (via `knex.raw('ALTER TABLE AdminActionLog MODIFY action ENUM(...) NOT NULL')`); `down` zet terug naar `ENUM('create','update','delete','passwordReset') NOT NULL` en faalt bewust als er regels met `videoUpdate`/`videoDelete` zijn (data-model.md § AdminActionLog)
- [X] T033 [US2] Splits in `backend/src/modules/videos/videoService.js` de controle- en opslaglogica van `updateVideo` naar een geëxporteerde gedeelde kern `applyVideoChanges(trx, row, body)`: alle bestaande checks via `collectErrors` (geen veld gestuurd → `validationError({ name: 'Wijzig minstens één gegeven.' })`, `validateName`, `normalizeDescription`, `validateVisibility`, `parseOrganisationIds`, `validateAccessOrganisations(ids, row.ownerOrganisationId, trx)`), dezelfde regel "naar selective zonder organisaties", schrijven via `repo.updateVideoFields`, `repo.replaceAccess`/`repo.deleteAccess`, en retourneer `{ before, after }` (naam, beschrijving, visibility, toegangs-id's) zodat de beheerder `changes` kan maken; `updateVideo(id, organisationId, body)` gebruikt `findOwnVisible` + `db.transaction` + `applyVideoChanges` en gedraagt zich exact als voorheen (research R2)
- [X] T034 [US2] Voeg in `backend/src/modules/videos/videoRepository.js` `softDelete(trx, id)` toe (`Video` waar `id` en `deletedAt IS NULL` → `deletedAt = UTC_TIMESTAMP()`, retourneert aantal rijen) en laat `softDeleteOwn` ongewijzigd voor organisaties
- [X] T035 [US2] Implementeer in `backend/src/modules/adminVideos/adminVideoService.js` `updateAdminVideo(id, body, administratorId)`: in `db.transaction`: `findAny(id, trx)` met `.forUpdate()`; geen rij of `deletedAt` gevuld → `notFound()`; `applyVideoChanges(trx, row, body)`; bouw `changes` (`{ veld: { old, new } }`, zelfde vorm als de bestaande logregels alleen voor echt veranderde `name`, `description`, `visibility`, en `accessOrganisations` als namen van actieve organisaties); bij minstens één verandering `insertEntry(trx, { administratorId, organisationId: row.ownerOrganisationId, action: 'videoUpdate', details: { videoId, videoName, changes } })`; daarna `getAdminVideoDetails(id)` (research R2, R7)
- [X] T036 [US2] Implementeer in `backend/src/modules/adminVideos/adminVideoService.js` `deleteAdminVideo(id, administratorId)`: in `db.transaction`: `findAny` met `forUpdate`; geen rij of al verwijderd → `notFound()`; `courseCount` = lengte van de lijst uit `coursesForVideo(id, { includeAll: false }, trx)`; `softDelete(trx, id)` (0 rijen → `notFound()`); `insertEntry(trx, { administratorId, organisationId: row.ownerOrganisationId, action: 'videoDelete', details: { videoId: id, videoName: row.name, courseCount } })` (FR-010, FR-011, FR-013)
- [X] T037 [US2] Voeg in `backend/src/modules/adminVideos/adminVideoRoutes.js` `PATCH /:id` (leest alleen `name`, `description`, `visibility`, `accessOrganisationIds` uit `req.body`; `res.json(await service.updateAdminVideo(videoId(req), body, req.auth.administratorId))`) en `DELETE /:id` (`204`) toe
- [X] T038 [P] [US2] Voeg in `frontend/src/components/AvailabilityPicker.vue` `'adminVideo'` toe aan de `subject`-validator en aan `HINTS`: public "Alle organisaties kunnen deze video zien.", selective "Alleen de eigenaar en de organisaties die je kiest.", private "Alleen de eigenaar kan deze video zien." (research R10)
- [X] T039 [US2] Breid `frontend/src/components/AdminVideoDialog.vue` uit met wijzigen: knoppen "Wijzigen", "Verwijderen" (rood) en "Sluiten" alleen bij een actieve video; formulier met "Naam", `DescriptionField` en `AvailabilityPicker subject="adminVideo"` met `listActiveOrganisations()` zonder de eigenaar; grijze regel "Je wijzigt een video van <eigenaar>. De wijziging komt in het logboek."; bij `owner.deleted` ook onder de beschikbaarheid "Deze organisatie is verwijderd. Geen enkele organisatie ziet deze video."; vóór opslaan `countLosingAccess` + `confirmDialog` met `confirmationText` (titel "Beschikbaarheid beperken?", knop "Wijzigen"); veldfouten van de server onder de velden; na succes toast "Wijzigingen opgeslagen", terug naar bekijken, emit `changed`; `404` → "Deze video is niet meer beschikbaar." en emit `changed` (FR-009, FR-009a, FR-014)
- [X] T040 [US2] Breid `frontend/src/components/AdminVideoDialog.vue` uit met verwijderen: `confirmDialog` met titel "Video verwijderen?", knop "Verwijderen" (danger) en de tekst uit contracts/ui.md § Verwijderen voor `courseCount` 0 / 1 / meer; na succes toast "Video verwijderd", emit `changed` en `close`; `404` → "Deze video is niet meer beschikbaar." (FR-010)
- [X] T041 [P] [US2] Voeg in `frontend/src/views/admin/ActionLogView.vue` de actieteksten `videoUpdate: 'Video gewijzigd'` en `videoDelete: 'Video verwijderd'` toe, en de detailtekst: `videoUpdate` → "“<videoName>”: " + per veld "naam: <oud> → <nieuw>", "beschrijving gewijzigd", "beschikbaarheid: <oud> → <nieuw>" (met de Nederlandse namen "Algemeen beschikbaar", "Selectief beschikbaar", "Alleen eigen organisatie"), "organisaties: <namen>"; `videoDelete` → "“<videoName>” (in <n> cursussen)" / "(in 1 cursus)" / "(niet in gebruik)" (contracts/ui.md § Logboek)

**Checkpoint**: US1 en US2 werken samen; T027–T031 slagen; bestaande `videoEdit.test.js`,
`videoDelete.test.js` en `videoVisibility.test.js` blijven groen (SC-004).

---

## Phase 5: User Story 3 - Opslagruimte van de server zien (Priority: P3)

**Goal**: bovenaan het overzicht staat de opslagruimte met balk, de ruimte van video's en een
waarschuwing als uploads bijna of al geweigerd worden.

**Independent Test**: vergelijk de getoonde vrije ruimte met `df -h` van het videovolume; zet
`VIDEO_MIN_FREE_SPACE_GB` hoger dan de vrije ruimte en zie de rode waarschuwing (quickstart stap 8).

### Tests for User Story 3

- [X] T042 [P] [US3] Breid `backend/tests/unit/videoStorage.test.js` uit voor `diskUsage()` met een nagebootste `statfs` (`blocks`, `bfree`, `bavail`, `bsize`): `totalBytes = blocks × bsize`, `usedBytes = (blocks − bfree) × bsize`, `freeBytes = bavail × bsize`
- [X] T043 [P] [US3] Schrijf `backend/tests/integration/adminVideosStorage.test.js` (met `vi.spyOn` op `videoStorage.diskUsage`): `storage.status` is `ok` bij `freeBytes ≥ VIDEO_MIN_FREE_SPACE_BYTES + VIDEO_MAX_SIZE_BYTES`, `low` net daaronder, `full` bij `freeBytes < VIDEO_MIN_FREE_SPACE_BYTES`; `lowThresholdBytes` en `fullThresholdBytes` komen uit `config`; `activeVideosBytes` = som `fileSizeBytes` van niet-verwijderde video's, `deletedHeldVideosBytes` = som van `deletedHeldVideos`; gooit `diskUsage` een fout, dan `storage: null` en zijn `videos` en `deletedHeldVideos` er gewoon (FR-015 – FR-017)

### Implementation for User Story 3

- [X] T044 [US3] Voeg in `backend/src/lib/videoStorage.js` `diskUsage()` toe naast `freeBytes()`: `mkdir(config.VIDEOS_DIR, { recursive: true })`, `statfs(config.VIDEOS_DIR)` en `{ totalBytes: blocks * bsize, usedBytes: (blocks - bfree) * bsize, freeBytes: bavail * bsize }` (research R6)
- [X] T045 [US3] Implementeer in `backend/src/modules/adminVideos/adminVideoService.js` `storageSummary(videos, deletedHeldVideos)`: `diskUsage()` in `try/catch` (fout → `console.error` en `null`); `activeVideosBytes`, `deletedHeldVideosBytes`, `lowThresholdBytes = config.VIDEO_MIN_FREE_SPACE_BYTES + config.VIDEO_MAX_SIZE_BYTES`, `fullThresholdBytes = config.VIDEO_MIN_FREE_SPACE_BYTES`, `status` (`full` als `freeBytes < fullThresholdBytes`, anders `low` als `freeBytes < lowThresholdBytes`, anders `ok`); gebruik het in `listAdminVideos()` in plaats van `storage: null`
- [X] T046 [US3] Voeg bovenaan `frontend/src/views/admin/AdminVideosView.vue` het blok "Opslagruimte" toe volgens [contracts/ui.md](contracts/ui.md) § Opslagruimte: balk gebruikt t.o.v. totaal, "<gebruikt> GB gebruikt van <totaal> GB · <vrij> GB vrij" (één decimaal, `formatGb`), "Video's: <x> GB · Verwijderd, nog op de server: <y> GB", waarschuwing `low` (oranje) "Er is weinig opslagruimte. Organisaties kunnen straks geen grote video's meer uploaden.", `full` (rood) "De opslag is vol. Organisaties kunnen geen nieuwe video's uploaden.", bij `storage === null` "Opslagruimte kon niet worden gelezen"
- [X] T047 [P] [US3] Voeg aan `e2e/tests/014-admin-video-overview/admin-video-overview.spec.js` een test toe dat het blok "Opslagruimte" zichtbaar is met "GB gebruikt van" en een balk (US3 scenario 1)

**Checkpoint**: alle drie de stories werken; T042, T043 en T047 slagen.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T048 [P] Controleer alle Nederlandse teksten in `AdminVideosView.vue`, `AdminVideoDialog.vue`, `AvailabilityPicker.vue` en `ActionLogView.vue` letterlijk tegen [contracts/ui.md](contracts/ui.md) en op eenvoudige taal (NFR-03)
- [X] T049 [P] Werk de backlog bij in `docs/backlog.md`: bij "Overzicht van alle video's voor de beheerder" de status "gebouwd (spec 014)" met datum, en laat "Beschikbaarheid wijzigen door de beheerder bespreken" open staan
- [X] T050 Draai alle tests (`cd backend; npm test`, `cd frontend; npm test`, `cd e2e; npx playwright test`) en los fouten op, met in het bijzonder de bestaande video- en logboektests (SC-004)
- [X] T051 Voer de handmatige controle uit [quickstart.md](quickstart.md) stap 1–9 uit en noteer de resultaten onderaan `specs/014-admin-video-overview/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: geen afhankelijkheden.
- **Foundational (Phase 2)**: na Setup; blokkeert alle stories (routes, `findAny`, DTO, pagina en
  navigatie).
- **US1 (Phase 3)**: na Foundational. MVP.
- **US2 (Phase 4)**: na Foundational; gebruikt `getAdminVideoDetails` en `coursesForVideo` uit US1
  (T020, T022) en het venster uit US1 (T026). In de praktijk dus na US1.
- **US3 (Phase 5)**: na Foundational; breidt `listAdminVideos` (T021) en de pagina (T025) uit US1
  uit, los van US2.
- **Polish (Phase 6)**: na de gewenste stories.

### Within Each User Story

- Tests eerst en laten falen.
- Repository/usage → service → routes → frontend.
- T033 (gedeelde kern) vóór T035; T032 (migratie) vóór T035 en T036.

### Parallel Opportunities

- Phase 1: T002, T003 naast T001.
- Phase 2: T004, T010, T011, T012 tegelijk; T007–T009 na elkaar (zelfde module).
- US1: alle tests T013–T017 tegelijk; T024 naast het backendwerk T018–T023.
- US2: tests T027–T031 tegelijk; T038 en T041 naast het backendwerk T032–T037.
- US3: T042, T043 tegelijk; T044 naast frontendwerk.
- US2 en US3 kunnen na US1 door twee mensen tegelijk worden gebouwd (andere bestanden, behalve
  `adminVideoService.js`: let op samenvoegen).

---

## Parallel Example: User Story 1

```text
# Tests tegelijk schrijven:
T013 backend/tests/integration/adminVideosList.test.js
T014 backend/tests/integration/adminVideosUsage.test.js
T015 backend/tests/integration/adminVideosPerformance.test.js
T016 frontend/tests/admin-video-filters.test.js
T017 e2e/tests/014-admin-video-overview/admin-video-overview.spec.js

# Daarna backend en frontendlogica tegelijk:
T018–T023 backend/src/modules/adminVideos/*
T024 frontend/src/lib/adminVideoFilters.js
```

## Parallel Example: User Story 2

```text
T027 backend/tests/integration/adminVideosUpdate.test.js
T028 backend/tests/integration/adminVideosDelete.test.js
T029 backend/tests/integration/actionLog.test.js
T030 frontend/tests/admin-video-dialog.test.js
T031 e2e/tests/014-admin-video-overview/admin-video-edit-delete.spec.js

# Naast de backend (T032–T037):
T038 frontend/src/components/AvailabilityPicker.vue
T041 frontend/src/views/admin/ActionLogView.vue
```

## Parallel Example: User Story 3

```text
T042 backend/tests/unit/videoStorage.test.js
T043 backend/tests/integration/adminVideosStorage.test.js
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 en 2.
2. Phase 3 (US1): de beheerder ziet alles en weet wat in gebruik is; nog geen wijzigingen.
3. **Stop en valideer**: quickstart stap 1–3 en 9. Dit is al bruikbaar om op te ruimen in overleg
   met organisaties.

### Incremental Delivery

1. Setup + Foundational → basis.
2. US1 → overzicht (MVP).
3. US2 → wijzigen, beschikbaarheid en verwijderen met logboek. De beschikbaarheid (FR-009a) moet
   nog met de stakeholder besproken worden (`docs/backlog.md`); valt dat anders uit, dan vervallen
   T038 en het beschikbaarheidsdeel van T027, T030, T031, T035 en T039.
4. US3 → opslagruimte.
5. Polish.
