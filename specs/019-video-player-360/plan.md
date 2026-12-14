# Implementation Plan: Video's afspelen in het CMS, met rondkijken in 360°

**Branch**: `Development` (feature `019-video-player-360`) | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/019-video-player-360/spec.md`

## Summary

Eén videospeler voor het hele CMS, geopend met een afspeelknop op de thumbnail op acht plekken
(videobibliotheek, cursus-editor, videokeuze en beheer). Een platte video speelt als gewone video; een
360°-video in een eigen kleine WebGL-weergave waarin je rondkijkt met muis, pijltjes en zoom, met
terugval naar het platte beeld. Het bestand wordt gestreamd: drie nieuwe GET-routes (bibliotheek,
onderdeel van een eigen cursus, beheer) controleren de toegang met precies de regel van de thumbnail op
die plek, en nginx levert de bytes met `Range` via `X-Accel-Redirect`, zoals al voor de Quest
(constitutie III). Geen wijziging aan de database, de CSP of de Quest-API. Zie [research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (ES modules); Vue 3 in de frontend, Express in de backend (bestaande stack)

**Primary Dependencies**: bestaand (Vue 3, Vite, Vue Router, Pinia, Vue Flow; Express, Knex). Geen nieuwe
dependencies: de 360°-weergave is eigen WebGL 1-code (R5); de speler gebruikt `<video>`, de Fullscreen
API en `requestVideoFrameCallback` van de browser.

**Storage**: MariaDB 11.8, ongewijzigd; geen migratie, het ERD verandert niet. Videobestanden blijven op
schijf (`Video.storageKey`), geleverd door nginx.

**Testing**:
- backend: Vitest + supertest (`backend/tests/integration/videoFile.test.js`, nieuw), bestaande DTO-tests
  aangevuld (R13);
- frontend: Vitest en Vue Test Utils (`frontend/tests`), met stubs voor media en WebGL;
- e2e: Playwright (`e2e/tests/019-video-player-360/`, nieuw), Chromium met WebGL (SwiftShader).

**Target Platform**: een Linux-VPS met Docker Compose, LiteSpeed voor HTTPS ervoor; Chrome, Edge en
Firefox (actueel) op de desktop, vanaf 1024 px breed.

**Project Type**: webapplicatie (frontend + backend + nginx)

**Performance Goals**:
- Beeld binnen 3 s na de klik en na spoelen bij een video van 2 GB op ≥ 50 Mbit/s (SC-001): de browser
  vraagt alleen het stuk rond het speelpunt op (`Range`), nginx levert direct van schijf.
- Na 10 s kijken en sluiten < 10% van het bestand opgehaald, daarna niets meer (SC-002): geen `preload`,
  sluiten zet `src` leeg (R6).
- Rondkijken vloeiend bij de framerate van de video; tekenen alleen bij een nieuw frame of een nieuwe
  kijkrichting (R5).

**Constraints**:
- Toegang per plek exact gelijk aan de thumbnail op die plek; geen toegang = 404 zoals bij een video die
  niet bestaat (FR-020 – FR-023).
- De API stuurt nooit zelf videobytes in productie (constitutie III); de bestaande uitzondering zonder
  nginx (ontwikkeling en tests) blijft de enige.
- In de editor geen wijziging aan cursus, geschiedenis of selectie (FR-009).
- Alle teksten Nederlands, code Engels (constitutie VI).

**Scale/Scope**:
- backend: 3 routes, 3 kleine servicefuncties, `fileUrl` in 3 DTO's, `owner` in de stapvideo,
  `ENOENT` → 404 in `sendStoredFile`.
- frontend: nieuw `lib/videoPlayer.js`, `lib/panorama.js`, `lib/playerErrors.js`,
  `components/VideoPlayer.vue`, `components/PanoramaView.vue`, `components/PlayButton.vue`; aangepast:
  `App.vue`, `Icon.vue`, `Modal.vue`, `lib/format.js`, `views/VideosView.vue`,
  `components/VideoDetailsDialog.vue`, `views/admin/AdminVideosView.vue`, `components/AdminVideoDialog.vue`,
  `editor/VideoNode.vue`, `editor/VideoPicker.vue`, `editor/RouteTree.vue`, `editor/context.js`,
  `lib/courseMapping.js`, `editor/CourseEditor.vue`, `editor/CanvasEditor.vue`.
- nginx: alleen commentaar in `default.conf` en `default.prod.conf` (R3).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Toets | Uitkomst |
|----------|-------|----------|
| I. Vaste technologiestack | Vue in de frontend, Express (ES modules) in de backend, MariaDB ongewijzigd. Geen nieuwe dependency: de 360°-weergave is eigen WebGL-code. | ✅ |
| II. Docker op één VPS | Geen nieuwe container of dienst; dezelfde nginx en API. Geen externe streamingdienst of CDN. | ✅ |
| III. Video's via nginx, API alleen voor toegangscontrole | De nieuwe routes controleren alleen de toegang en zetten `X-Accel-Redirect`; nginx levert de bytes en beantwoordt `Range`. `/internal/videos/` blijft `internal`. De bestaande uitzondering zonder nginx (specs/002 plan, Complexity Tracking) geldt ook hier en wordt niet uitgebreid. | ✅ |
| IV. Geen geheimen in git | Geen nieuwe geheimen; geen ondertekende URL's (R1). | ✅ |
| V. Zachte verwijdering | Niets wordt verwijderd. Zacht verwijderde video's blijven afspeelbaar waar hun thumbnail nu zichtbaar is (editor, beheer) en niet in de bibliotheek; standaardqueries blijven `deletedAt` uitsluiten. | ✅ |
| VI. Taalconventies | Routes, bestanden, functies, `data-test` en commentaar in het Engels (`/file`, `fileUrl`, `VideoPlayer.vue`, `panorama.js`); teksten in de speler en de docs in het Nederlands. | ✅ |
| Bronnen en domeinregels | Geen datamodelwijziging, dus geen ERD-wijziging. Draait FR-018 van feature 002 bewust om (spec, Bronnen) en volgt FR-14, FR-19 en NFR-03 van de requirements. | ✅ |
| Ontwikkelworkflow | Spec Kit-flow (specify → clarify → plan), branch `Development`. | ✅ |

**Na Phase 1 (opnieuw getoetst)**: het ontwerp ([data-model.md](data-model.md),
[contracts/api.md](contracts/api.md), [contracts/ui.md](contracts/ui.md)) voegt alleen leesroutes met de
bestaande toegangsregels en twee velden in bestaande antwoorden toe; geen data-, container- of
CSP-wijziging. Geen afwijkingen; Complexity Tracking blijft leeg.

## Project Structure

### Documentation (this feature)

```text
specs/019-video-player-360/
├── plan.md              # Dit bestand
├── research.md          # Phase 0: levering, adressen, nginx/CSP, fouten, 360°-weergave, speler (R1–R14)
├── data-model.md        # Phase 1: geen databasewijziging; nieuwe velden in antwoorden; spelerstoestand
├── quickstart.md        # Phase 1: handmatige controle, live-controle en tests
├── contracts/
│   ├── api.md           # Phase 1: drie /file-routes, fileUrl en owner in de antwoorden
│   └── ui.md            # Phase 1: afspeelknop per plek, speler, bediening, toetsen, teksten
├── checklists/
│   └── requirements.md  # Kwaliteitschecklist van de spec
└── tasks.md             # Phase 2 (/speckit-tasks; niet door /speckit-plan)
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── lib/sendStoredFile.js                     # ENOENT → 404 (R1)
│   └── modules/
│       ├── videos/videoRoutes.js, videoService.js        # GET /videos/:id/file; fileUrl in toVideoDto
│       ├── courses/courseRoutes.js, courseService.js,
│       │   courseRepository.js                           # GET /courses/:id/steps/:stepId/videos/:videoId/file;
│       │                                                 # fileUrl + owner in toStepVideo
│       └── adminVideos/adminVideoRoutes.js,
│           adminVideoService.js                          # GET /admin/videos/:id/file; fileUrl in toAdminVideoDto
└── tests/integration/videoFile.test.js            # nieuw (R13)

frontend/
├── src/
│   ├── App.vue                                    # + <VideoPlayer /> naast de bevestiging
│   ├── lib/
│   │   ├── videoPlayer.js                         # nieuw: current, openVideo, closeVideo
│   │   ├── panorama.js                            # nieuw: WebGL-weergave + pure kijkwiskunde
│   │   ├── playerErrors.js                        # nieuw: classifyPlaybackError (R4)
│   │   └── format.js                              # + formatPlayerTime ("m:ss" / "u:mm:ss")
│   ├── components/
│   │   ├── VideoPlayer.vue                        # nieuw: venster, inforegel, bediening
│   │   ├── PanoramaView.vue                       # nieuw: canvas, slepen, wiel, toetsen
│   │   ├── PlayButton.vue                         # nieuw: afspeelknop (groot/klein)
│   │   ├── Icon.vue                               # + pause, volume, volumeoff, fullscreen, fullscreenexit, compass
│   │   ├── Modal.vue                              # Escape overslaan als de speler open is
│   │   ├── VideoDetailsDialog.vue, AdminVideoDialog.vue   # afspeelknop op de thumbnail
│   ├── views/VideosView.vue, views/admin/AdminVideosView.vue  # afspeelknop op kaart/rij
│   ├── editor/
│   │   ├── VideoNode.vue, VideoPicker.vue, RouteTree.vue   # afspeelknop
│   │   ├── context.js                             # rememberVideo: fileUrl + owner
│   │   ├── CourseEditor.vue, CanvasEditor.vue     # toetsen overslaan als de speler open is
│   └── lib/courseMapping.js                       # stepVideos: fileUrl + owner
└── tests/                                         # unit-tests (R13)

e2e/tests/019-video-player-360/                    # nieuw: bibliotheek, editor, keuze, beheer, toegang, Range
nginx/default.conf, nginx/default.prod.conf        # alleen commentaar bij /internal/videos/ (R3)
docs/backlog.md, docs/deployment-vps.md, specs/002, 003, 004, 009, 014   # bij het afronden (FR-027, R14)
```

**Structure Decision**: de bestaande webapplicatie. De backend krijgt per toegangsplek één route naast de
bestaande thumbnail-route, zodat de toegangsregel op één plek staat en gedeeld wordt. De frontend krijgt
één speler in `App.vue` met een kleine store (zoals `lib/ui.js`), en een afspeelknop als los onderdeel
dat op elke plek uit de inventaris komt; pure logica (kijkwiskunde, fouten, tijd) in `lib/` voor
unit-tests.

## Volgorde van bouwen

Elke user story is los te testen; deze volgorde bouwt eerst wat alle stories nodig hebben:

1. **Fundament (US6, P1)**: de drie `/file`-routes met hun tests (toegang, 404-pariteit, `Range`,
   `X-Accel-Redirect`, `ENOENT`), `fileUrl` in de DTO's. Daarna kan elke plek afspelen.
2. **US1 Platte video in de bibliotheek (P1)**: `videoPlayer.js`, `VideoPlayer.vue` (bediening,
   meldingen, focus, Escape, sluiten), `PlayButton.vue`, `formatPlayerTime`, `playerErrors.js`; plekken 1
   en 2 van de inventaris. e2e: afspelen, spoelen (`206`), sluiten stopt laden.
3. **US2 Rondkijken (P1)**: `panorama.js` (eerst de pure wiskunde met tests, dan WebGL), `PanoramaView.vue`,
   terugval naar plat; zoom en "Vooruit kijken".
4. **US3 Editor (P1)**: `owner` + `fileUrl` in de stapvideo, `courseMapping`/`rememberVideo`, de knop op
   plekken 3, 4 en 5, toetsen van de editor overslaan; test dat de cursus onveranderd blijft (SC-006).
5. **US4 Videokeuze (P2)**: plek 6, ook bij uitgeschakelde video's.
6. **US5 Beheer (P2)**: plekken 7 en 8, herkomst zonder icoon.
7. **Afronden**: nginx-commentaar, `docs/backlog.md`, notities in specs 002/003/009/014, contracten
   002/003/004/014, `docs/deployment-vps.md` (FR-027, R14); handmatige quickstart inclusief live-controle
   van `Range` achter LiteSpeed en een 5760×2880-video in drie browsers.

## Complexity Tracking

Geen schendingen van de constitution; niets te verantwoorden.
