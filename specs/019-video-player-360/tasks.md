---
description: "Takenlijst voor de feature Video's afspelen in het CMS, met rondkijken in 360°"
---

# Tasks: Video's afspelen in het CMS, met rondkijken in 360°

**Input**: Design documents from `/specs/019-video-player-360/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [contracts/ui.md](contracts/ui.md),
[quickstart.md](quickstart.md)

**Tests**: werk zoals in de features 009–018, met per story gerichte tests (research R13):
- backend: Vitest + supertest in `backend/tests/integration/`, met `createVideoRow`, `createCourseRow`,
  `createStepRow`, `restrictVideo` en `softDeleteVideo` uit `backend/tests/helpers/testApp.js` (die schrijven
  ook een klein videobestand en een thumbnail naar schijf);
- frontend: Vitest + Vue Test Utils in `frontend/tests/`; jsdom heeft geen media en geen WebGL, dus
  `HTMLMediaElement.prototype.play/pause/load` en `HTMLCanvasElement.prototype.getContext` worden gestubd;
- e2e: Playwright in `e2e/tests/019-video-player-360/` (Chromium met WebGL via SwiftShader), met de vaste
  testvideo's `valid-512x256.mp4` (360°) en `not-360-640x360.mp4` (plat).

Schrijf de tests vóór de implementatie en controleer dat ze eerst falen. Bestaande tests worden alleen
aangepast waar een antwoord van de API een veld bijkrijgt (`fileUrl`, `owner` bij de stapvideo).

**Organization**: per user story uit spec.md, in volgorde van prioriteit: US1 (P1, platte video in de
bibliotheek), US2 (P1, rondkijken), US3 (P1, editor), US6 (P1, geen toegang = geen video), US4 (P2,
videokeuze), US5 (P2, beheer).

**Conventies** (constitutie VI):
- **Engels**: routes (`/file`), velden (`fileUrl`, `owner`), bestanden (`videoPlayer.js`, `panorama.js`,
  `playerErrors.js`, `VideoPlayer.vue`, `PanoramaView.vue`, `PlayButton.vue`), functies, `data-test`-namen
  (`play-video`, `video-player`, `player-info`, `player-name`, `player-origin`, `player-close`,
  `player-toggle`, `player-seek`, `player-time`, `player-mute`, `player-volume`, `player-reset-view`,
  `player-zoom-in`, `player-zoom-out`, `player-fullscreen`, `player-panorama`, `player-flat-fallback`,
  `player-message`, `player-retry`) en commentaar.
- **Nederlands**: alle teksten in de speler, letterlijk uit [contracts/ui.md](contracts/ui.md): "Afspelen",
  "<naam> afspelen", "Pauzeren", "Tijd in de video", "Geluid uit", "Geluid aan", "Volume", "Vooruit
  kijken", "Inzoomen", "Uitzoomen", "Volledig scherm", "Volledig scherm sluiten", "Sluiten", "Laden…",
  "Opnieuw", "Deze video is niet (meer) beschikbaar.", "De video kon niet worden geladen. Controleer je
  verbinding en probeer het opnieuw.", "Deze video kan in deze browser niet worden afgespeeld.",
  "Rondkijken werkt niet in deze browser. Je ziet de hele video plat.", "360°-beeld. Sleep met de muis of
  gebruik de pijltjestoetsen om rond te kijken.", "Eigen".

**Kernregels**:
- **Toegang**: elke `/file`-route gebruikt exact de query van de thumbnail-route van dezelfde plek
  ([data-model.md](data-model.md) "Toegang per toegangsplek"); geen toegang = `notFound()` met dezelfde body
  als een video die niet bestaat (FR-023).
- **Levering**: `sendStoredFile(res, video.storageKey, { contentType: 'video/mp4', cacheControl: 'private,
  max-age=0, must-revalidate' })`; nginx levert in productie (constitutie III).
- **360°**: vooruit = midden van het beeld; beeldhoek start 75°, min 30°, max 100°; stap pijltjes/wiel/+/−
  10°; pitch −89…89; yaw modulo 360; klik = < 4 px beweging (research R5).
- **Tijd**: "m:ss / m:ss", vanaf een uur "u:mm:ss / u:mm:ss" (FR-011).
- **Editor**: de speler raakt het cursusmodel, de geschiedenis en de selectie niet (FR-009, SC-006).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: kan parallel (andere bestanden, geen afhankelijkheden)
- **[Story]**: de user story van de taak (US1–US6)

---

## Phase 1: Setup

- [X] T001 Leg de startlijn vast: draai `cd backend; npm test`, `cd frontend; npm test` en `cd e2e; npm run test:local` en noteer de aantallen geslaagd/gefaald/wisselvallig in dit bestand (onder T001).
  - Startlijn (14-12-2026, op `1b1dcb8`, schone werkmap): backend 107 bestanden / 834 tests geslaagd, 0 gefaald; frontend 63 bestanden / 644 tests geslaagd, 0 gefaald. De e2e-startlijn is niet apart gedraaid.
- [X] T002 [P] Maak de map `e2e/tests/019-video-player-360/` met `helpers.js`: `openPlayer(locator)` (klikt `[data-test="play-video"]` binnen `locator` en wacht op `[data-test="video-player"]`), `expectPlaying(page)` (wacht tot `currentTime` van de `<video>` in de speler toeneemt via `page.waitForFunction`), `canvasSnapshot(page)` (geeft `toDataURL()` van `[data-test="player-panorama"]` terug, voor vergelijken vóór en na slepen), en `collectFileRequests(page)` (verzamelt `page.on('request')` voor URL's die op `/file` eindigen, met status en `range`-header uit `page.on('response')`).

---

## Phase 2: Foundational (blokkeert alle user stories)

**Doel**: de drie `/file`-routes met hun toegangsregel, `fileUrl` in de antwoorden, en de pure bouwstenen van de speler.

### Tests

- [X] T003 [P] Schrijf `backend/tests/integration/videoFile.test.js` (eerst falend) voor `GET /api/organisation/videos/:id/file`: eigen video → 200, `Content-Type: video/mp4`, `Cache-Control: private, max-age=0, must-revalidate`, de bytes van het bestand; met `Range: bytes=0-1` → 206 en `Content-Range` (Express-pad); algemeen beschikbaar van een andere organisatie → 200; selectief gedeeld met de organisatie → 200, na intrekken (`restrictVideo`) → 404; niet gedeeld → 404; zacht verwijderd (`softDeleteVideo`) → 404; video van een verwijderde organisatie → 404; niet-bestaand id en ongeldig id (`abc`, `0`) → 404; status en body van "geen toegang" zijn gelijk aan die van een niet-bestaande video; uitgelogd → 401; als beheerder → geweigerd zoals `GET …/thumbnail`; bestand van schijf verwijderd (`fs.rm` op het pad van `storageKey`) → 404 (FR-020, FR-023, R1). Eén test met `useAccelRedirect` (roep `sendStoredFile` direct aan met een mock-`res`): zet `X-Accel-Redirect` naar `getInternalUrl(storageKey)` en stuurt geen body.
- [X] T004 [P] Schrijf `backend/tests/integration/courseStepVideoFile.test.js` (eerst falend) voor `GET /api/organisation/courses/:id/steps/:stepId/videos/:videoId/file`: video in een videostap van het concept van een eigen cursus → 200 `video/mp4`; dezelfde video nadat hij beperkt (`restrictVideo`) of zacht verwijderd (`softDeleteVideo`) is → 200; een eigen kopie met een meegekregen video van een andere organisatie die niet meer gedeeld is (zoals in `courseCopyVideos.test.js`) → 200; verkeerde `stepId`, verkeerde `videoId`, een vraagstap, een cursus van een andere organisatie, een verwijderde cursus, een video die alleen in een gepubliceerde versie en niet in het concept staat → 404 met dezelfde body als een niet-bestaande video; uitgelogd → 401 (FR-021, FR-023).
- [X] T005 [P] Schrijf `backend/tests/integration/adminVideoFile.test.js` (eerst falend) voor `GET /api/admin/videos/:id/file`: video van een organisatie → 200 `video/mp4`; zacht verwijderd en nog in een cursusonderdeel → 200; zacht verwijderd en in geen onderdeel → 404; video van een verwijderde organisatie → 200; niet-bestaand → 404; als docent (organisatiesessie) → geweigerd zoals `GET /api/admin/videos/:id/thumbnail`; uitgelogd → 401 (FR-022, FR-023).
- [X] T006 [P] Voeg aan de bestaande DTO-tests toe (eerst falend): in `backend/tests/integration/videoLibrary.test.js` heeft elke video `fileUrl: '/api/organisation/videos/<id>/file'`; in `backend/tests/integration/courseCrud.test.js` (of `courseUnavailableVideo.test.js`) heeft `steps[].video` `fileUrl: '/api/organisation/courses/<id>/steps/<stepId>/videos/<videoId>/file'` en `owner: { id, name, isOwn }` (eigen en van een andere organisatie, ook na opslaan); in `backend/tests/integration/adminVideosList.test.js` heeft elke video `fileUrl: '/api/admin/videos/<id>/file'` ([contracts/api.md](contracts/api.md)).

### Implementatie backend

- [X] T007 `backend/src/lib/sendStoredFile.js`: in het pad zonder nginx een fout met `code === 'ENOENT'` omzetten naar `notFound()` uit `backend/src/lib/errors.js` (zelfde 404 als nginx in productie, R1); andere fouten blijven doorgaan. Werk het commentaar bij.
- [X] T008 `backend/src/modules/videos/videoService.js` en `videoRoutes.js`: voeg `getFileKey(id, organisationId)` toe die dezelfde `repo.findVisible(id, organisationId)` gebruikt als `getThumbnailKey` (gedeelde privéfunctie die de rij of `notFound()` geeft; `storageKey` toevoegen aan `VIDEO_COLUMNS` in `videoRepository.js` of apart selecteren), en de route `videoRoutes.get('/videos/:id/file', …)` met `sendStoredFile(res, key, { contentType: 'video/mp4', cacheControl: 'private, max-age=0, must-revalidate' })` direct onder de thumbnail-route, met een Engelse commentaarregel ("Access check only; nginx delivers the bytes and answers Range requests (constitution III, specs/019 research R1)"). `toVideoDto` krijgt `fileUrl: \`/api/organisation/videos/${row.id}/file\``. Zorg dat `storageKey` nooit in een antwoord komt. T003 en het bibliotheekdeel van T006 slagen.
- [X] T009 `backend/src/modules/courses/courseRepository.js`, `courseService.js` en `courseRoutes.js`: maak van `findStepVideoThumbnailKey` een `findStepVideoFiles(courseId, stepId, videoId, organisationId)` die `{ storageKey, thumbnailStorageKey }` teruggeeft met precies dezelfde query (`ownCoursesQuery` + `CourseStep` + `Video`), en laat `getStepVideoThumbnailKey` die gebruiken; voeg `getStepVideoFileKey` toe en de route `courseRoutes.get('/courses/:id/steps/:stepId/videos/:videoId/file', …)` naast de thumbnail-route, met `sendStoredFile` en de waarden van T008. `stepVideos(versionId)` krijgt een join op `Organisation as o` en selecteert ook `v.ownerOrganisationId` en `o.name as ownerName`; `toStepVideo` krijgt `organisationId` als parameter en zet `fileUrl: \`/api/organisation/courses/${courseId}/steps/${stepId}/videos/${row.id}/file\`` en `owner: { id: row.ownerOrganisationId, name: row.ownerName, isOwn: row.ownerOrganisationId === organisationId }`. Werk het commentaar boven `toStepVideo` bij ("Nothing else of the video" → met eigenaar en adres van het bestand, specs/019). T004 en het editordeel van T006 slagen.
- [X] T010 `backend/src/modules/adminVideos/adminVideoService.js` en `adminVideoRoutes.js`: voeg `getFileKey(id)` toe met dezelfde regel als `getThumbnailKey` (gedeelde privéfunctie: `repo.findAny(id)`, `notFound()` als hij niet bestaat, of als `deletedAt !== null && !(await repo.isHeld(id))`); `adminVideoRoutes.get('/:id/file', …)` naast de thumbnail-route met `sendStoredFile` en de waarden van T008; `toAdminVideoDto` krijgt `fileUrl: \`/api/admin/videos/${row.id}/file\``. Zorg dat `findAny` `storageKey` selecteert. T005 en het beheerdeel van T006 slagen.
- [X] T011 Draai `cd backend; npm test` en los falende bestaande tests op die exacte objecten vergelijken (alleen `fileUrl`/`owner` toevoegen; niets anders aan het gedrag).

### Implementatie frontend (pure bouwstenen)

- [X] T012 [P] Voeg aan `frontend/tests/format.test.js` toe (eerst falend) en maak daarna in `frontend/src/lib/format.js` `formatPlayerTime(current, total)`: `(83, 296)` → `"1:23 / 4:56"`; `(0, 59)` → `"0:00 / 0:59"`; `(3723, 8100)` → `"1:02:03 / 2:15:00"`; `(5, 3600)` → `"0:00:05 / 1:00:00"` (zodra de totale duur een uur of meer is, beide met uren); `NaN` of negatief → `0`; afronden naar beneden op hele seconden.
- [X] T013 [P] Schrijf `frontend/tests/player-errors.test.js` (eerst falend) en maak daarna `frontend/src/lib/playerErrors.js` met `classifyPlaybackError({ mediaErrorCode, probe })` volgens de tabel in research R4: `probe` is `{ status }` of `{ networkError: true }`; 404/403 → `'unavailable'`; 401, ≥ 500, `networkError` → `'failed'`; 200/206 met `mediaErrorCode` 3 of 4 → `'unsupported'`; 200/206 met `mediaErrorCode` 2 → `'failed'`. En `probeFile(url, { timeoutMs = 10000 })`: `fetch(url, { headers: { Range: 'bytes=0-0' }, credentials: 'same-origin', cache: 'no-store', signal })` → `{ status }`, bij een fout of time-out `{ networkError: true }`; niet via `frontend/src/api/client.js` (R4).
- [X] T014 [P] Schrijf `frontend/tests/video-player-store.test.js` (eerst falend) en maak daarna `frontend/src/lib/videoPlayer.js` (reactief, naar het patroon van `frontend/src/lib/ui.js`): `player = reactive({ current: null, opener: null })`; `openVideo(video, opener)` zet `current = { name, videoMode, fileUrl, origin }` en `opener`, maar doet niets als `current` al gezet is of `video.fileUrl` ontbreekt; `closeVideo()` zet beide op `null` en geeft de focus terug aan `opener` als die nog in het document staat (`opener.isConnected`); `isPlayerOpen()`; `originForOwner(owner, { admin = false })` → `videoOrigin(owner)` uit `frontend/src/lib/origin.js`, of bij `admin` `{ icon: null, text: owner.name }` ([data-model.md](data-model.md) "Spelerstoestand").
- [X] T015 [P] `frontend/src/components/Icon.vue`: voeg de iconen `pause`, `volume`, `volumeoff`, `fullscreen`, `fullscreenexit` en `compass` toe in dezelfde stijl (24×24, lijn, `currentColor`) als de bestaande iconen (R8).

**Checkpoint**: de API levert video's met de juiste toegang; de bouwstenen van de speler zijn getest.

---

## Phase 3: User Story 1 - Een platte video bekijken in de videobibliotheek (Priority: P1) 🎯 MVP

**Goal**: een docent speelt een video af vanuit de kaart en het venster in de videobibliotheek, met de volledige bediening, en sluit de speler zonder dat de bibliotheek verandert.

**Independent Test**: quickstart 1–3, 11 en 12: een platte video afspelen vanuit kaart en venster, alles bedienen met muis en alleen met toetsenbord, sluiten.

### Tests voor User Story 1

- [X] T016 [P] [US1] Schrijf `frontend/tests/video-player.test.js` (eerst falend), met `VideoPlayer` gemount en `openVideo({ name, videoMode: 'flat', fileUrl, origin })` uit T014: `data-test="video-player"` met `role="dialog"`, `aria-modal="true"`, `aria-label` = naam; `player-name` met `title` = volledige naam en klasse `truncate`; `VideoModePill` "Plat"; `player-origin` met `OriginIcon` en "Eigen", zonder icoon als `origin.icon` `null` is, en geen knop of link (een klik erop geeft geen event en filtert niets, FR-018); bij openen `play()` aangeroepen en focus op `player-toggle`; `player-toggle` wisselt tussen tooltip/`aria-label` "Pauzeren" en "Afspelen"; `player-time` toont `formatPlayerTime` bij `timeupdate`; `player-seek` zet `currentTime` en heeft `aria-label` "Tijd in de video" en `step` 5; `player-mute` wisselt "Geluid uit"/"Geluid aan" en zet `muted`; `player-volume` zet `volume`; volume en muted staan daarna in `sessionStorage` (`videoPlayer.volume`, `videoPlayer.muted`) en een nieuwe speler begint daarmee; `player-fullscreen` roept `requestFullscreen` op het spelerelement aan en toont daarna "Volledig scherm sluiten"; geen knoppen `player-reset-view`, `player-zoom-in`, `player-zoom-out` bij een platte video; `player-close` en Escape sluiten: `pause()`, `src` leeg, `load()` aangeroepen, `player.current` is `null`; een `keydown` in de speler bereikt een listener op `window` niet; Tab vanaf de laatste knop gaat naar de eerste en Shift+Tab omgekeerd; een klik op de achtergrond sluit niet; een geweigerde `play()` (`NotAllowedError`) geeft geen melding en toont "Afspelen" (FR-005); Spatie op het beeld wisselt afspelen/pauzeren; een klik op de `<video>` van een platte video wisselt afspelen/pauzeren (FR-013).
- [X] T017 [P] [US1] Voeg aan `frontend/tests/video-player.test.js` toe (meldingen, FR-026): na een `error`-gebeurtenis met een gemockte `probeFile` toont `player-message` (`role="alert"`) de tekst van `'unavailable'`, `'failed'` (met `player-retry` "Opnieuw") of `'unsupported'`; tijdens `waiting` staat de laadindicator met `aria-label` "Laden…"; bij een melding zijn alle knoppen behalve `player-close` uitgeschakeld; "Opnieuw" zet `src` opnieuw, wacht op `loadedmetadata`, zet `currentTime` op de laatst bekende tijd en roept `play()` aan als de video speelde.
- [X] T018 [P] [US1] Schrijf `frontend/tests/play-button.test.js` (eerst falend): `PlayButton` met `video = { name: 'Strand', fileUrl, … }` heeft `data-test="play-video"`, `title` "Afspelen", `aria-label` "Strand afspelen", maat `large` of `small` als klasse; klik roept `openVideo` aan met de video en het knopelement; `click`, `pointerdown` en `mousedown` stoppen hun propagatie (een listener op de ouder krijgt ze niet); zonder `fileUrl` wordt niets gerenderd.
- [X] T019 [P] [US1] Voeg aan `frontend/tests/videos-view.test.js` en `frontend/tests/video-details-dialog.test.js` toe (eerst falend): elke kaart en het venster hebben een `play-video` met `aria-label` "<naam> afspelen", als zusje van de knop `.open` (niet erin); klik op `play-video` opent de speler en niet het venster; klik op de naam opent nog steeds het venster en niet de speler (FR-001).
- [X] T020 [P] [US1] Schrijf `e2e/tests/019-video-player-360/library.spec.js`: organisatie A uploadt `not-360-640x360.mp4` (plat); (a) afspeelknop op de kaart → speler, `expectPlaying`, eerste `/file`-antwoord 206 (via nginx); (b) klik op de tijdbalk halverwege → nieuw verzoek met `Range` en `currentTime` ≈ halverwege; (c) teksten van alle knoppen tegen [contracts/ui.md](contracts/ui.md); (d) alleen toetsenbord: Tab naar `play-video`, Enter, Tab door alle knoppen (focus blijft in de speler; bij elke stap heeft het element met focus een zichtbare focusring: `matches(':focus-visible')` en een berekende `outline-style` die niet `none` is, of een `box-shadow`, FR-012), Escape → focus op dezelfde `play-video`; (e) zoekterm, filter en scrollpositie van de bibliotheek ongewijzigd na sluiten; (f) speler in het venster van de video: Escape sluit alleen de speler, het venster blijft open; (g) na sluiten komen er geen `/file`-verzoeken meer (`collectFileRequests`, 2 s wachten); (h) geen CSP-melding in de console (`page.on('console')`).

### Implementatie voor User Story 1

- [X] T021 [US1] Maak `frontend/src/components/VideoPlayer.vue` volgens [contracts/ui.md](contracts/ui.md) "Speler", "Toetsen in de speler", "Meldingen in het beeld" en "Openen en sluiten": `Teleport` naar `body`, toont zich als `player.current` gezet is; inforegel (naam `truncate` + `title`, `VideoModePill`, herkomst met `OriginIcon` als `origin.icon` er is, sluitknop); `<video>` zonder `controls`, `playsinline`, `src = current.fileUrl`, `object-fit: contain`, met `@click` dat afspelen/pauzeren wisselt (FR-013) en `tabindex="0"` zodat Spatie op het beeld werkt; bediening met de iconen van T015 en de tijd met `formatPlayerTime` (T012); volume en muted uit/naar `sessionStorage`; Fullscreen API op het spelerelement (`fullscreenchange` bijhouden); toestanden `loading`/`playing`/`paused`/`unavailable`/`failed`/`unsupported` ([data-model.md](data-model.md)) met `classifyPlaybackError` en `probeFile` (T013); focusval; `@keydown` op het spelerelement: eigen afhandeling, dan `stopPropagation()`; sluiten via `closeVideo()` na `pause()`, `removeAttribute('src')` en `load()`. Stijl: donkere achtergrond over de pagina (`z-index` boven `.backdrop` van `Modal.vue`), breedte `min(1200px, 100vw - 48px)`. T016 en T017 slagen.
- [X] T022 [US1] Maak `frontend/src/components/PlayButton.vue` volgens [contracts/ui.md](contracts/ui.md) "Afspeelknop": props `video` (met `name`, `videoMode`, `fileUrl`, `owner`), `size` (`'large'`/`'small'`), `admin` (boolean); `openVideo({ name, videoMode, fileUrl, origin: originForOwner(owner, { admin }) }, $el)`; absoluut gepositioneerd midden op de thumbnail (de ouder heeft `position: relative`); ronde, half doorzichtige cirkel met `Icon name="play"`, zichtbare focusring. T018 slaagt.
- [X] T023 [US1] `frontend/src/App.vue`: zet `<VideoPlayer />` na de bevestiging van `ui.confirm`; voeg met `useRouter().afterEach(() => closeVideo())` toe dat een routewissel de speler sluit. `frontend/src/components/Modal.vue`: `onKey` sluit niet als `isPlayerOpen()` (naast de bestaande controle op `ui.confirm`).
- [X] T024 [P] [US1] `frontend/src/views/VideosView.vue`: per kaart `<PlayButton :video="video" size="large" />` als zusje van de knop `.open`, over de thumbnail (houder `position: relative`, de knop staat binnen het vlak van `.th`); de knop `.open` blijft ongewijzigd. T019 (kaart) slaagt.
- [X] T025 [P] [US1] `frontend/src/components/VideoDetailsDialog.vue`: de `<img class="th">` in een houder met `position: relative` en `<PlayButton :video="video" size="large" />` erop. T019 (venster) slaagt.
- [X] T026 [US1] Draai `e2e/tests/019-video-player-360/library.spec.js` (T020) en los op wat nog faalt.

**Checkpoint**: US1 werkt los: quickstart 1–3, 11, 12.

---

## Phase 4: User Story 2 - Rondkijken in een 360°-video (Priority: P1)

**Goal**: een 360°-video speelt in de rondkijkweergave met slepen, pijltjes, zoom en "Vooruit kijken"; zonder WebGL plat met een melding.

**Independent Test**: quickstart 4 en 5.

### Tests voor User Story 2

- [X] T027 [P] [US2] Schrijf `frontend/tests/panorama-math.test.js` (eerst falend) voor de pure functies in `frontend/src/lib/panorama.js`: `INITIAL_VIEW = { yaw: 0, pitch: 0, fov: 75 }`; `clampView({ yaw: 370, pitch: 120, fov: 10 })` → `{ yaw: 10, pitch: 89, fov: 30 }` en `fov` 200 → 100, `yaw: -10` → 350; `dragView(view, dx, dy, canvasHeight)` met graden per pixel `fov / canvasHeight`: naar links slepen (`dx < 0`) verhoogt `yaw` (je kijkt naar rechts, het beeld volgt de muis), naar beneden slepen verhoogt `pitch`; `stepView(view, 'ArrowRight')` → yaw + 10, `'ArrowUp'` → pitch + 10, `'+'`/`'='` → fov − 10, `'-'` → fov + 10, altijd binnen de grenzen; `zoomView(view, deltaY)` → ± 10 per stap; `viewDirectionToUv(yaw, pitch)`: `(0, 0)` → `{ u: 0.5, v: 0.5 }` (vooruit = midden), `(180, 0)` → `u` 0 of 1, `(90, 0)` → `u` 0.75, `(0, 89)` → `v` ≈ 0; `isClick(dx, dy)` waar bij minder dan 4 px.
- [X] T028 [P] [US2] Schrijf `frontend/tests/panorama-view.test.js` (eerst falend) met een gestubde WebGL-context (stub van `getContext` die een object met de gebruikte functies en `getParameter(MAX_TEXTURE_SIZE)` = 8192 teruggeeft): `player-panorama` met `tabindex="0"`, `role="application"` en het `aria-label` uit [contracts/ui.md](contracts/ui.md); pijltjes, +, − en het muiswiel veranderen de weergave via `stepView`/`zoomView` en het wiel roept `preventDefault` aan; slepen verandert de weergave en geeft geen `toggle`; een klik zonder slepen geeft het event `toggle`; Spatie geeft `toggle`; de methode `resetView()` zet `INITIAL_VIEW`; terugval (event `fallback`) als `getContext` `null` geeft, als `MAX_TEXTURE_SIZE` kleiner is dan `videoWidth`, en na `webglcontextlost`; bij unmount wordt `WEBGL_lose_context.loseContext()` aangeroepen en de frame-callback gestopt.
- [X] T029 [P] [US2] Voeg aan `frontend/tests/video-player.test.js` toe: bij `videoMode: '360'` staan `player-panorama`, `player-reset-view` ("Vooruit kijken"), `player-zoom-out` ("Uitzoomen") en `player-zoom-in` ("Inzoomen"), en geen knop om naar het hele platte beeld te wisselen (FR-014); na het event `fallback` verdwijnen die drie knoppen en het canvas, staat de `<video>` zichtbaar en toont `player-flat-fallback` (`role="status"`) "Rondkijken werkt niet in deze browser. Je ziet de hele video plat." (FR-017); de overige bediening blijft werken.
- [X] T030 [P] [US2] Schrijf `e2e/tests/019-video-player-360/look-around.spec.js`: A uploadt `valid-512x256.mp4` (360°); afspeelknop → `player-panorama` zichtbaar, `expectPlaying`; `canvasSnapshot` vóór en na een sleep van 200 px naar links verschilt; na "Vooruit kijken" is de snapshot gelijk aan die bij het begin (gepauzeerd op hetzelfde frame); pijltjes met focus op het canvas en het muiswiel veranderen de snapshot; slepen pauzeert niet; een klik zonder slepen pauzeert; in volledig scherm werkt slepen ook. Een tweede test start Chromium met `--disable-webgl` (eigen `test.use({ launchOptions })`) en verwacht `player-flat-fallback`.

### Implementatie voor User Story 2

- [X] T031 [US2] Maak `frontend/src/lib/panorama.js` (research R5): eerst de pure functies van T027 (`INITIAL_VIEW`, `LIMITS = { minFov: 30, maxFov: 100, maxPitch: 89, step: 10, clickPx: 4 }`, `clampView`, `dragView`, `stepView`, `zoomView`, `viewDirectionToUv`, `isClick`); daarna `createPanoramaRenderer(canvas, video)` met WebGL 1: één rechthoek over het canvas, een fragment-shader die per pixel de kijkrichting uit yaw, pitch, beeldhoek en beeldverhouding berekent en naar `u = 0.5 + atan(x, -z) / (2π)`, `v = 0.5 - asin(y) / π` omzet; textuur `LINEAR`, `CLAMP_TO_EDGE`, geen mipmaps, `texImage2D(video)` bij elk nieuw frame (`requestVideoFrameCallback` als die bestaat, anders `requestAnimationFrame` zolang de video speelt); `setView(view)` tekent opnieuw; `resize()` volgt de maat van het canvas en `devicePixelRatio`; `supported` is `false` zonder context of als `MAX_TEXTURE_SIZE < video.videoWidth`; `onContextLost(cb)`; `dispose()` stopt de frame-callback en roept `loseContext()` aan. Engels commentaar bij de formules. T027 slaagt.
- [X] T032 [US2] Maak `frontend/src/components/PanoramaView.vue` (props `video` (element), emits `toggle` en `fallback`, `defineExpose({ resetView, zoomIn, zoomOut })`): canvas volgens [contracts/ui.md](contracts/ui.md) "Rondkijkweergave"; pointer-events met `setPointerCapture`, cursor `grab`/`grabbing`; `wheel` met `{ passive: false }`; toetsen via `stepView`, Spatie → `toggle`; `ResizeObserver` → `resize()`; maakt de renderer na `loadedmetadata` en geeft `fallback` als `supported` `false` is of de context verloren gaat. T028 slaagt.
- [X] T033 [US2] `frontend/src/components/VideoPlayer.vue`: bij `videoMode === '360'` en geen terugval `PanoramaView` in plaats van de zichtbare `<video>` (de `<video>` blijft als bron, verborgen); de knoppen "Vooruit kijken", "Uitzoomen" en "Inzoomen" (iconen `compass`, `zoomout`, `zoomin`) roepen de methodes van `PanoramaView` aan; bij `fallback` de `<video>` tonen met `player-flat-fallback`; `toggle` wisselt afspelen/pauzeren; elke keer openen begint bij `INITIAL_VIEW`. T029 slaagt.
- [X] T034 [US2] Draai `e2e/tests/019-video-player-360/look-around.spec.js` (T030) en los op wat nog faalt.

**Checkpoint**: US1 en US2 werken: quickstart 1–5.

---

## Phase 5: User Story 3 - Een video bekijken in de cursus-editor (Priority: P1)

**Goal**: afspelen vanaf het blok op het canvas, het paneel of venster van een onderdeel en de lijst, ook voor video's die je niet meer zou mogen kiezen, zonder iets aan de cursus te veranderen.

**Independent Test**: quickstart 6 en 7.

### Tests voor User Story 3

- [X] T035 [P] [US3] Voeg aan `frontend/tests/course-mapping.test.js` toe (eerst falend): `toEditor` neemt `fileUrl` en `owner` van `step.video` over in `stepVideos[videoId]`, en ze staan niet in het cursusmodel (`snapCourse(course)` uit `frontend/src/lib/history.js` blijft gelijk); voeg aan een editortest (bijv. `frontend/tests/editor-round-one.test.js`) toe dat `rememberVideo` `fileUrl` en `owner` van de bibliotheekvideo bewaart.
- [X] T036 [P] [US3] Schrijf `frontend/tests/editor-player.test.js` (eerst falend) met `frontend/tests/editorHarness.js`, voor elke weergave ("Canvas", "Canvas + paneel", "Lijst"): er is een `play-video` op het videoblok, bij de gekozen video in het paneel of het venster van een onderdeel, en op elke videorij in de lijst; geen `play-video` bij een videostap zonder video en bij onbereikbare onderdelen; klik op `play-video` opent de speler met het `fileUrl` van het onderdeel en de herkomst van de eigenaar; het blok wordt daardoor niet geselecteerd en de lijstrij opent het onderdeel niet; na openen en sluiten zijn `snapCourse(ed.course)` (uit `frontend/src/lib/history.js`), `ed.dirty`, `ed.canUndo`/`ed.canRedo` (of hoe de editor de geschiedenis van `lib/history.js` toont) en `ed.selectedId` gelijk aan ervoor; met de speler open doen `Delete`, `Ctrl+Z` en `Ctrl+S` op `window` niets; Escape met de speler boven het venster van een onderdeel ("Canvas") sluit alleen de speler (SC-006, FR-009).
- [X] T037 [P] [US3] Schrijf `e2e/tests/019-video-player-360/editor.spec.js`: A uploadt een 360°- en een platte video en maakt een concept met de 360°-video, slaat op; (a) afspeelknop op het blok → speler, blok niet geselecteerd, niet verplaatst (positie gelijk); (b) in "Canvas + paneel" na selecteren de afspeelknop in het paneel; (c) in "Canvas" in het venster van het onderdeel, Escape sluit alleen de speler; (d) in "Lijst" de afspeelknop op de rij; na elk: geen melding over niet-opgeslagen wijzigingen bij weggaan, ongedaan maken niet beschikbaar; (e) A verwijdert de video in de bibliotheek; in de editor speelt hij nog af (FR-021); (f) de `/file`-verzoeken gaan naar het adres met `/steps/`.

### Implementatie voor User Story 3

- [X] T038 [US3] `frontend/src/lib/courseMapping.js`: neem in `toEditor` ook `fileUrl` en `owner` uit `step.video` over in `stepVideos[step.videoId]`; `frontend/src/editor/context.js`: `rememberVideo` bewaart ook `fileUrl: video.fileUrl` en `owner: video.owner` (research R2, R9). Werk het commentaar bij. T035 slaagt.
- [X] T039 [P] [US3] `frontend/src/editor/VideoNode.vue`: zet in `.thumb` (`position: relative`) `<PlayButton v-if="video?.fileUrl" :video="{ ...video }" size="small" class="nodrag nopan" />` (de naam en soort komen uit `video`); geen knop zonder video.
- [X] T040 [P] [US3] `frontend/src/editor/RouteTree.vue`: zet de afspeelknop (`size="small"`) als zusje van de knop `.step`, over de kleine thumbnail `.th` (houder `li` of een wrapper met `position: relative`), met de gegevens uit `ed.stepVideos[it.node.videoId]`; alleen bij een videostap met video.
- [X] T041 [US3] `frontend/src/editor/VideoPicker.vue` (blok `.current`, gekozen video in paneel en venster): zet `.th` in een houder met `position: relative` en `<PlayButton :video="current" size="large" />` erop. (Zelfde bestand als T048: na elkaar.)
- [X] T042 [US3] `frontend/src/editor/CourseEditor.vue` en `frontend/src/editor/CanvasEditor.vue`: hun `onKey` doet niets als `isPlayerOpen()` (naast de bestaande controles). T036 slaagt.
- [X] T043 [US3] Draai `e2e/tests/019-video-player-360/editor.spec.js` (T037) en los op wat nog faalt.

**Checkpoint**: US1–US3 werken: quickstart 1–7.

---

## Phase 6: User Story 6 - Geen toegang, geen video (Priority: P1)

**Goal**: via de browser en het netwerk bevestigen dat de toegangsregels van Phase 2 overal gelden, ook achter nginx.

**Independent Test**: quickstart 10.

### Tests voor User Story 6

- [X] T044 [P] [US6] Schrijf `e2e/tests/019-video-player-360/access.spec.js` (via nginx, `request`-context van Playwright met de cookies van een ingelogde pagina): A uploadt een video "Alleen eigen" en een video die selectief met B gedeeld is; (a) als C: `GET` op het `fileUrl` van "Alleen eigen" en op `/api/organisation/videos/999999/file` → beide 404 met dezelfde body; (b) uitgelogd → 401; (c) als B speelt de gedeelde video in de bibliotheek; A trekt het delen in; als B opnieuw → 404; (d) A's editoradres (`/courses/<id>/steps/<stap>/videos/<id>/file`) als B → 404; (e) als docent `/api/admin/videos/<id>/file` → geweigerd; als beheerder het organisatieadres → geweigerd; (f) `https://localhost:9443/internal/videos/<pad>` rechtstreeks → 404; (g) een `Range`-verzoek als A geeft 206 met `Content-Range` en `Content-Type: video/mp4` (SC-004).

### Implementatie voor User Story 6

- [X] T045 [US6] Draai T044. Faalt iets in nginx (bijv. geen 206), los het op in `nginx/default.conf` en `nginx/default.prod.conf` op dezelfde manier (de location-blokken blijven gelijk); faalt iets in de API, in de route van Phase 2. Zet in beide bestanden in het commentaar boven `location /internal/videos/` dat ook de speler van het CMS (specs/019) deze locatie gebruikt (research R3).

**Checkpoint**: alle P1-stories werken.

---

## Phase 7: User Story 4 - Een video bekijken voordat je hem kiest (Priority: P2)

**Goal**: in de videokeuze elke video afspelen, ook uitgeschakelde, zonder hem te kiezen.

**Independent Test**: quickstart 8.

### Tests voor User Story 4

- [X] T046 [P] [US4] Voeg aan `frontend/tests/video-picker.test.js` toe (eerst falend): elke keuze, ook `video-option-off`, heeft een `play-video` als zusje van de knop `.opt` (niet erin); klik erop opent de speler met het `fileUrl` en de eigenaar uit de bibliotheek en kiest niets (`node.videoId` ongewijzigd, geen `choose`); de keuze blijft open met dezelfde zoekterm; na sluiten van de speler staat de focus op die `play-video`; klik op de keuze zelf kiest nog zoals nu.
- [X] T047 [P] [US4] Schrijf `e2e/tests/019-video-player-360/picker.spec.js`: A heeft een 360°-concept en een 360°- en een platte video; open de videokeuze, zoek, scroll, speel de 360°-video en de (uitgeschakelde) platte video af, sluit; de keuze staat nog open met dezelfde zoekterm en scrollpositie, niets is gekozen; daarna kiezen werkt.

### Implementatie voor User Story 4

- [X] T048 [US4] `frontend/src/editor/VideoPicker.vue` (lijst `.options`): zet elke `li` op `position: relative` en per keuze (`.opt` en `.opt.off`) `<PlayButton :video="v" size="small" />` als zusje van de knop, over `.th`; de knoppen `.opt` blijven ongewijzigd (ook `aria-disabled` en `@click.prevent` bij `.off`). T046 en T047 slagen.

**Checkpoint**: US4 werkt: quickstart 8.

---

## Phase 8: User Story 5 - De beheerder bekijkt een video (Priority: P2)

**Goal**: dezelfde speler in het videooverzicht en het venster van de beheerder, met de toegang van de beheerder en de herkomst zonder icoon.

**Independent Test**: quickstart 9.

### Tests voor User Story 5

- [X] T049 [P] [US5] Voeg aan `frontend/tests/admin-videos-view.test.js` en `frontend/tests/admin-video-dialog.test.js` toe (eerst falend): elke rij en het venster hebben een `play-video` (rij: zusje van de knop `.open`); klik opent de speler met `fileUrl` `/api/admin/videos/<id>/file` en `player-origin` toont de naam van de organisatie zonder `OriginIcon`; ook bij een rij met "Verwijderd"; klik op de rest van de rij opent nog het venster; na sluiten van het venster zijn zoekterm, filters en scrollpositie gelijk (zoals specs/014 FR-007).
- [X] T050 [P] [US5] Schrijf `e2e/tests/019-video-player-360/admin.spec.js` met de helpers uit `e2e/helpers/admin.js`: als beheerder een video van een organisatie afspelen vanuit het overzicht en vanuit het venster; een zacht verwijderde video die nog in een cursus staat speelt ook af; de inforegel toont de organisatie zonder icoon.

### Implementatie voor User Story 5

- [X] T051 [P] [US5] `frontend/src/views/admin/AdminVideosView.vue`: per rij `<PlayButton :video="video" size="small" admin />` als zusje van de knop `.open`, over `.th` (rij `position: relative`). T049 (rij) slaagt.
- [X] T052 [P] [US5] `frontend/src/components/AdminVideoDialog.vue`: de `<img class="th">` in een houder met `position: relative` en `<PlayButton :video="video" size="large" admin />` erop. T049 (venster) en T050 slagen.

**Checkpoint**: alle zes stories werken.

---

## Phase 9: Polish & Cross-Cutting Concerns

- [X] T053 [P] Werk `docs/backlog.md` bij (FR-027): markeer "Video's afspelen in het CMS" met "— gebouwd (spec 019)" in de kop en een korte regel wat er gebouwd is (één speler op acht plekken, rondkijken in 360°, streamen via nginx, toegang zoals de thumbnails; met verwijzing naar `specs/019-video-player-360`).
- [X] T054 [P] Zet de notitie "Gewijzigd in spec 019: video's kunnen nu in het CMS worden afgespeeld (specs/019-video-player-360)." bij elke regel die afspelen in de browser uitsloot: `specs/002-video-library/spec.md` (FR-018 en de regel bij buiten scope over "afspelen in de browser"), `specs/003-central-video-library/spec.md` (FR-011 en de regel in de Assumptions), `specs/009-course-sharing-library/spec.md` (de regel in de Assumptions) en `specs/014-admin-video-overview/spec.md` (FR-008 en de regel in de Assumptions). Verder niets aan die specs veranderen.
- [X] T055 [P] Voeg in `specs/002-video-library/contracts/api.md`, `specs/003-central-video-library/contracts/api.md`, `specs/004-course-steps-draft/contracts/api.md` en `specs/014-admin-video-overview/contracts/api.md` bij de beschrijving van de video (en bij 004 de stapvideo) een notitie toe: "Gewijzigd in spec 019: `fileUrl` (en bij de stapvideo `owner`), zie specs/019-video-player-360/contracts/api.md."
- [X] T056 [P] Voeg aan `docs/deployment-vps.md` toe dat de webserver van de VPS (LiteSpeed) de `Range`-header moet doorgeven voor de Quest-download en de speler in het CMS, met de controle met `curl.exe` uit [quickstart.md](quickstart.md) "Live".
- [X] T057 Draai `cd frontend; npm run lint` en `cd backend; npm run lint` (als dat script bestaat) en los meldingen in de gewijzigde bestanden op; controleer dat `cd frontend; npm run build` slaagt.
- [X] T058 Draai de volledige testset: `cd backend; npm test`, `cd frontend; npm test`, `cd e2e; npm run test:local`; vergelijk met de startlijn van T001 en noteer de aantallen hier.
  - Na spec 019 (14-12-2026): backend 110 bestanden / 862 tests (eerst 1 gefaald: `courseVideos.test.js` vergeleek de oude stapvideo zonder `fileUrl`/`owner`; aangepast en opnieuw geslaagd); frontend 70 bestanden / 734 tests geslaagd; e2e 181 geslaagd, 1 gefaald: `005-course-step-branching/route-issues.spec.js` scenario 20 — `getByRole('button', { name: /^Cursus/ })` vindt sinds spec 018 ook de knop "Cursus verwijderen" (staat los van spec 019; scenario 9 is in de werkmap al zo aangepast).
- [ ] T059 Loop de handmatige scenario's 1–13 van [quickstart.md](quickstart.md) door in Chrome, Edge en Firefox (inclusief de video van 2 GB voor SC-001/SC-002 en de 5760×2880-video) en noteer de resultaten in de quickstart.
- [ ] T060 Na deployen naar de VPS: doe de controle "Live" uit [quickstart.md](quickstart.md) (`206` achter LiteSpeed) en scenario 1, 4 en 11 op het live domein; noteer het resultaat.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: geen afhankelijkheden.
- **Foundational (Phase 2)**: na Setup; blokkeert alle stories. Backend (T003–T011) en frontend-bouwstenen (T012–T015) kunnen naast elkaar.
- **US1 (Phase 3)**: na Phase 2. Levert `VideoPlayer.vue` en `PlayButton.vue`, die alle andere stories gebruiken.
- **US2 (Phase 4)**: na US1 (bouwt verder in `VideoPlayer.vue`).
- **US3 (Phase 5)**: na US1; los van US2 (een platte video volstaat om te testen).
- **US6 (Phase 6)**: na Phase 2 en US1 (de e2e-test gebruikt de pagina's om in te loggen en adressen te vinden).
- **US4 (Phase 7)**: na US1; `VideoPicker.vue` ook in T041 (US3): na elkaar.
- **US5 (Phase 8)**: na US1; los van US2–US4.
- **Polish (Phase 9)**: na alle gewenste stories; T060 pas na deployen.

### Within Each User Story

- Tests eerst schrijven en zien falen.
- Pure functies vóór componenten (T012–T014 vóór T021; T031 vóór T032 vóór T033).
- `frontend/src/components/VideoPlayer.vue` wordt geraakt door T021 en T033: na elkaar.
- `frontend/src/editor/VideoPicker.vue` door T041 en T048: na elkaar.
- `frontend/tests/video-player.test.js` door T016, T017 en T029: na elkaar.
- Backend: T007 vóór T008–T010 (de `ENOENT`-test in T003 hangt ervan af); T008–T010 raken elk een eigen module en kunnen parallel.

### Parallel Opportunities

- T001 ∥ T002.
- Phase 2: T003 ∥ T004 ∥ T005 ∥ T006 ∥ T012 ∥ T013 ∥ T014 ∥ T015; daarna T008 ∥ T009 ∥ T010.
- US1: T016/T017 (één bestand) ∥ T018 ∥ T019 ∥ T020; T024 ∥ T025 na T022.
- US2: T027 ∥ T028 ∥ T030 (T029 na T016/T017).
- US3: T035 ∥ T036 ∥ T037; T039 ∥ T040.
- Na US1 kunnen US3, US5 en US6 naast elkaar (andere bestanden); US2 naast US5 en US6.
- US5: T051 ∥ T052.
- Polish: T053 ∥ T054 ∥ T055 ∥ T056.

---

## Parallel Example: Phase 2

```text
Task: "T003 videoFile.test.js (bibliotheek)"
Task: "T004 courseStepVideoFile.test.js (editor)"
Task: "T005 adminVideoFile.test.js (beheer)"
Task: "T012 formatPlayerTime"
Task: "T013 playerErrors.js"
Task: "T014 videoPlayer.js"
Task: "T015 Icon.vue: nieuwe iconen"
```

## Parallel Example: User Story 1

```text
Task: "T018 play-button.test.js"
Task: "T019 videos-view / video-details-dialog: afspeelknop"
Task: "T020 e2e library.spec.js"
```

## Parallel Example: na User Story 1

```text
Task: "T027 panorama-math.test.js (US2)"
Task: "T036 editor-player.test.js (US3)"
Task: "T044 e2e access.spec.js (US6)"
Task: "T049 admin-videos-view / admin-video-dialog (US5)"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 en Phase 2 (routes, toegang, bouwstenen).
2. Phase 3 (US1): platte video afspelen in de videobibliotheek.
3. **Stop en valideer**: quickstart 1–3, 11, 12. Een 360°-video speelt dan al af, als het hele platte beeld
   (de terugval van US2 is het standaardgedrag zolang `PanoramaView` er nog niet is).

### Incremental Delivery

1. + US2: rondkijken in 360° (de kern voor de meeste video's).
2. + US3: afspelen in de editor.
3. + US6: toegang via nginx bevestigd (de regels zelf zijn al in Phase 2 getest).
4. + US4: videokeuze; + US5: beheer.
5. Polish: docs, notities in de oude specs, volledige testset, handmatige en live controle.
