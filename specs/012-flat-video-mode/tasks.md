---
description: "Takenlijst voor de feature Platte video's naast 360°-video's (pancake mode)"
---

# Tasks: Platte video's naast 360°-video's (pancake mode)

**Input**: Design documents from `/specs/012-flat-video-mode/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/api.md](contracts/api.md),
[contracts/ui.md](contracts/ui.md), [quickstart.md](quickstart.md)

**Tests**: werk zoals in de features 006 en 009–011, met per story gerichte tests:
- backend: tegen een echte MariaDB (Vitest + Supertest);
- frontend: Vitest + Vue Test Utils;
- e2e: Playwright.

Schrijf de tests vóór de implementatie en controleer dat ze eerst falen.

**Organization**: de taken zijn gegroepeerd per user story (US1–US6, genummerd zoals in spec.md),
in volgorde van prioriteit: US1, US2, US5 (P1), daarna US3, US4, US6 (P2).

**Conventies** (constitutie VI):
- **Engels**: code, commentaar, kolom en veld `videoMode` (waarden `'360'`, `'flat'`), `liveVideoMode`,
  functies `videoModeOf`, `resolutionAllowed`, `versionVideoMode`, meldingcode `mixedVideoModes`,
  component `VideoModePill`.
- **Nederlands**: UI-teksten en `message`, letterlijk zoals in [contracts/ui.md](contracts/ui.md) en
  [contracts/api.md](contracts/api.md); nooit "2:1", "equirectangulair" of "pancake" (FR-017).

**Kernregels**:
- **Het type van een video** wordt alleen bepaald door `videoModeOf` (research R1): `'360'` als
  `width === 2 * height`, vierkante pixels en geen rotatie van 90°/270°; anders `'flat'`. De server
  bepaalt het altijd zelf en schrijft `Video.videoMode` alleen bij het invoegen (FR-004).
- **De resolutiegrens** alleen via `resolutionAllowed` (research R2): 360° `width ≤ maxWidth &&
  height ≤ maxHeight`; plat `max(w,h) ≤ maxWidth && min(w,h) ≤ maxHeight`; geen minimum.
- **Het type van een concept of versie** wordt nooit opgeslagen, alleen afgeleid met
  `versionVideoMode(steps, videoModeById)` → `'360' | 'flat' | 'mixed' | null` (research R4). Elke
  `videoId` telt mee, ook zacht verwijderd, beperkt of meegekregen (spec, Beslissing 2).
- **Voor Quests en cursusbibliotheek** wordt `null` → `'360'` (FR-014, Beslissing 5).
- **Backend en frontend** hebben elk een kopie van `videoMode.js`; de gedeelde gevallen in
  `backend/tests/fixtures/video-mode-cases.json` houden ze gelijk, zoals `course-check-cases.json`.

**Bestaande code om te hergebruiken**:
- `backend/src/lib/videoVerification.js` (`probeVideo`, `makeThumbnail`, `squarePixels`),
  `backend/src/lib/videoMessages.js`, `backend/src/lib/errors.js` (`validationError` → `400
  validation_failed`).
- `backend/src/modules/courses/courseService.js` (`saveDraftTransaction`, `checkVideos`,
  `toDraftDocument`, `publicationInfo`, `listCourses`, `publishCourse`),
  `backend/src/modules/courses/courseRepository.js` (`videoFiles`, `versionContents`).
- `backend/src/modules/quest/questContent.js` (`buildQuestContent`).
- `backend/src/lib/courseCheck.js` ↔ `frontend/src/lib/completeness.js`, bewaakt door
  `frontend/tests/course-check-parity.test.js` en `backend/tests/fixtures/course-check-cases.json`.
- `frontend/src/lib/videoCheck.js` (`checkVideo`), `frontend/src/lib/videoLibrary.js`
  (`filterVideos`), `frontend/src/lib/courseLibrary.js` (`filterCourses`),
  `frontend/src/editor/VideoPicker.vue`, `frontend/src/editor/context.js` (`stepVideos`).
- Testhelpers: `backend/tests/helpers/testApp.js` (`createVideoRow`, `createCourseRow`,
  `createPublishedVersionRow`, `createStepRow`, `softDeleteVideo`, `restrictVideo`,
  `createReferenceRow`, `agentWithSession`), `backend/tests/helpers/quest.js`,
  `backend/tests/helpers/sharing.js`, `backend/tests/helpers/tus.js`; e2e `e2e/helpers/*.js`.

Alle bestaande tests moeten groen blijven (behalve de tests die een weigering van niet-2:1-video's
verwachtten; die worden in US1 omgezet).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: kan parallel lopen (andere bestanden, geen afhankelijkheden)
- **[Story]**: de user story waar de taak bij hoort (US1–US6)
- Paden zijn relatief aan de root van de repository

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: testbestanden, gedeelde gevallen en het ERD

- [X] T001 [P] Breid `backend/tests/fixtures/videos/make-fixtures.sh` uit met een staande platte video `portrait-360x640.mp4` (H.264, 360×640), een liggende video met rotatiekenmerk 90° `rotated-512x256.mp4` (gecodeerd 512×256, weergave staand) en een platte video die alleen met de lange/korte-zijde-regel te groot is ten opzichte van de testgrenzen; genereer de bestanden en beschrijf ze in `backend/tests/fixtures/videos/README.md`
- [X] T002 [P] Maak `backend/tests/fixtures/video-mode-cases.json` met gedeelde gevallen `{ width, height, sampleAspectRatio, rotation, maxWidth, maxHeight, videoMode, allowed }`: 3840×1920 → 360; 1920×1080, 1080×1920, 1024×1024, 640×360 → flat; 1920×960 met rotatie 90 → flat; 2:1 met niet-vierkante pixels → flat; 6144×3072 → 360 niet toegestaan; 2160×3840 → flat toegestaan; 3000×3000 → flat niet toegestaan (bij 5760×2880)
- [X] T003 [P] Voeg veld `videoMode` (`ENUM('360','flat') NOT NULL DEFAULT '360'`) toe aan tabel `Video` in `docs/Diagrams.simp`
- [X] T004 [P] Breid `createVideoRow` in `backend/tests/helpers/testApp.js` uit met parameter `videoMode = '360'`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: kolom, typeregels en afgeleid type; nodig voor alle stories

**⚠️ CRITICAL**: geen story-werk vóór deze fase klaar is

- [X] T005 [P] Schrijf `backend/tests/unit/videoMode.test.js`: `videoModeOf` en `resolutionAllowed` tegen alle gevallen uit `video-mode-cases.json`; `versionVideoMode` voor geen video's (`null`), alleen 360, alleen plat, gemengd (`'mixed'`), vraag-onderdelen en onderdelen zonder video
- [X] T006 [P] Schrijf `frontend/tests/video-mode.test.js` die dezelfde `backend/tests/fixtures/video-mode-cases.json` inleest en `frontend/src/lib/videoMode.js` daartegen test (pariteit)
- [X] T007 Maak migratie `backend/src/db/migrations/20261130000001_video_mode.js`: kolom `videoMode` `ENUM('360','flat') NOT NULL DEFAULT '360'` op `Video` (alle bestaande rijen, ook zacht verwijderde, worden `'360'`, FR-005); `down` verwijdert de kolom
- [X] T008 [P] Maak `backend/src/lib/videoMode.js` met `videoModeOf({ width, height, sampleAspectRatio, rotation })`, `resolutionAllowed({ width, height, videoMode }, { maxWidth, maxHeight })` en `versionVideoMode(steps, videoModeById)` volgens research R1, R2, R4
- [X] T009 [P] Maak `frontend/src/lib/videoMode.js` met `videoModeOf` en `resolutionAllowed` (zelfde regels als T008) en een helper `effectiveVideoMode(mode)` die `null` → `'360'` geeft
- [X] T010 Voeg `videoMode` toe aan de `select` van elke query die video-rijen laadt voor inhoud van versies, zodat elke plek `versionVideoMode` kan aanroepen zonder extra query: `videoFiles` en de video-query van `toDraftDocument`/`publicationInfo` in `backend/src/modules/courses/courseRepository.js`, de video-query van de bibliotheek in `backend/src/modules/courseLibrary/courseLibraryRepository.js` (of `courseLibraryService.js`, waar de rijen geladen worden), en de rijen voor de verwijzingsstatus in `backend/src/modules/courseReferences/courseReferenceRepository.js`/`courseReferenceService.js`
- [X] T011 [P] Maak `frontend/src/components/VideoModePill.vue`: prop `mode` (`'360' | 'flat' | null`), toont "360°" of "Plat" in neutrale stijl, niets bij `null` (contracts/ui.md)

**Checkpoint**: migratie draait, unit- en pariteitstests groen

---

## Phase 3: User Story 1 - Een platte video uploaden (Priority: P1) 🎯 MVP

**Goal**: platte video's worden geaccepteerd; het type wordt vóór het uploaden getoond en ligt daarna vast

**Independent Test**: upload 1920×1080 → venster "Platte video", bibliotheek "Plat"; upload 3840×1920 → "360°"

### Tests for User Story 1

- [X] T012 [P] [US1] Pas `backend/tests/integration/videoUpload.test.js` aan: `not-360-640x360.mp4`, `square-1024x1024.mp4`, `portrait-360x640.mp4` en `rotated-512x256.mp4` worden geaccepteerd met `videoMode: 'flat'`; 2:1-fixtures met `'360'`; `too-large-6144x3072.mp4` blijft `video_resolution_too_high`; de te grote platte fixture wordt geweigerd met de platte tekst; `video_not_360` komt niet meer voor
- [X] T013 [P] [US1] Schrijf `backend/tests/integration/videoModeApi.test.js`: na migratie hebben bestaande video's `'360'`; `PUT /videos/:id` met `videoMode` verandert het type niet; een `videoMode` in de uploadmetadata wordt genegeerd (FR-004, FR-005); `GET /videos` en `GET /videos/:id` geven `videoMode`
- [X] T014 [P] [US1] Pas `backend/tests/unit/videoVerification.test.js` en `backend/tests/unit/videoMessages.test.js` aan: `probeVideo` geeft `videoMode`, leest rotatie; `video_not_360` bestaat niet meer; resolutietekst per type
- [X] T015 [P] [US1] Pas `frontend/tests/video-check.test.js`, `frontend/tests/video-messages.test.js` en `frontend/tests/upload-dialog.test.js` aan: `checkVideo` geeft `videoMode` (ook pixelverhouding uit `pasp` en rotatie uit `tkhd`); het venster toont de typeteksten en bij `status: 'unknown'` "Het soort video (360° of plat) wordt na het uploaden bepaald."
- [X] T016 [P] [US1] Pas `frontend/tests/videos-view.test.js` en `frontend/tests/video-details-dialog.test.js` aan: label "360°"/"Plat" in lijst en venster

### Implementation for User Story 1

- [X] T017 [US1] Pas `probeVideo` in `backend/src/lib/videoVerification.js` aan: lees rotatie (`side_data_list` displaymatrix of `tags.rotate`), gebruik `videoModeOf` en `resolutionAllowed` uit `backend/src/lib/videoMode.js`, gooi niet meer `video_not_360`, geef `{ durationSeconds, width, height, videoMode }`
- [X] T018 [US1] Pas `makeThumbnail` in `backend/src/lib/videoVerification.js` aan: voor `'flat'` filter `scale=1024:512:force_original_aspect_ratio=decrease,pad=1024:512:(ow-iw)/2:(oh-ih)/2:color=black`, voor `'360'` ongewijzigd `scale=1024:512` (FR-011a, research R10)
- [X] T019 [US1] Verwijder `video_not_360` uit `backend/src/lib/videoMessages.js`; laat `videoMessage('video_resolution_too_high', { videoMode })` voor `'flat'` de tekst uit contracts/api.md geven ("… maximaal 5760 × 2880 beeldpunten, of 2880 × 5760 als de video rechtop is." met de ingestelde getallen)
- [X] T020 [US1] Sla `videoMode` op bij het invoegen van de video in `backend/src/modules/videos/videoService.js` (en `videoRepository.js`), geef het mee in `toVideoDto`, en zorg dat `updateVideo` het veld nooit schrijft (FR-004)
- [X] T021 [P] [US1] Pas `frontend/src/lib/videoCheck.js` aan: lees pixelverhouding (`pasp`) en rotatie (`tkhd`-matrix), gebruik `videoModeOf`/`resolutionAllowed` uit `frontend/src/lib/videoMode.js`, geef `{ status: 'ok', width, height, videoMode }`
- [X] T022 [P] [US1] Verwijder `video_not_360` uit `frontend/src/lib/videoMessages.js` en voeg de platte resolutietekst toe (zelfde tekst als T019)
- [X] T023 [US1] Pas `frontend/src/components/UploadDialog.vue` aan: typeweergave volgens contracts/ui.md (**360°-video** — In de VR-bril kijk je er helemaal omheen. / **Platte video** — In de VR-bril zie je hem op een scherm, zoals een gewone video. / onbekend), geen keuzeknop, voorvertoning met `object-fit: contain`
- [X] T024 [P] [US1] Toon `VideoModePill` in `frontend/src/views/VideosView.vue` (lijst) en `frontend/src/components/VideoDetailsDialog.vue`
- [X] T025 [US1] Schrijf `e2e/tests/012-flat-video-mode/flat-video-upload.spec.js` (US1, scenario's 1–7) en pas `e2e/tests/002-video-library/video-upload-validation.spec.js` aan (geen "Dit is geen 360°-video" meer)

**Checkpoint**: platte video's staan in de bibliotheek met het juiste label

---

## Phase 4: User Story 2 - Een cursus met alleen platte video's maken en publiceren (Priority: P1)

**Goal**: een cursus is nooit gemengd; de videokeuze helpt en de server bewaakt het bij opslaan en publiceren

**Independent Test**: nieuwe cursus met een platte video: kop "Plat", 360°-video's onderaan uitgeschakeld, publiceren lukt; gemengd opslaan of publiceren wordt geweigerd

### Tests for User Story 2

- [X] T026 [P] [US2] Schrijf `backend/tests/integration/courseVideoMode.test.js` (deel opslaan/publiceren): `PUT /courses/:id` met een 360°- en een platte video → `400 validation_failed` met `fields.steps` = "Gebruik in één cursus alleen 360°-video's of alleen platte video's." en concept ongewijzigd; gemengd met een zacht verwijderde of beperkte video telt ook; een concept met alleen platte video's slaat op en publiceert; een gemengd concept dat direct in de database is gezet → `422 course_incomplete` met issue `mixedVideoModes`; het conceptdocument heeft `videoMode` en `steps[].video.videoMode`
- [X] T027 [P] [US2] Voeg een gemengd geval toe aan `backend/tests/fixtures/course-check-cases.json` (verwacht `mixedVideoModes`, zonder `stepId`) en zorg dat `backend/tests/unit/courseCheck.test.js` en `frontend/tests/course-check-parity.test.js` het draaien
- [X] T028 [P] [US2] Pas `frontend/tests/video-picker.test.js` aan: in een 360°-cursus staan platte video's onderaan onder "Past niet in deze cursus", uitgeschakeld met "Platte video: deze cursus gebruikt 360°-video's." (en andersom); in een cursus zonder video's alles kiesbaar; zoeken werkt over beide groepen; een gedeelde video van een andere organisatie volgt dezelfde regel als een eigen video (US6, scenario 1)
- [X] T029 [P] [US2] Voeg aan `frontend/tests/course-mapping.test.js` / `frontend/tests/completeness.test.js` toe: `video.videoMode` wordt overgenomen en `mixedVideoModes` verschijnt als algemene melding

### Implementation for User Story 2

- [X] T030 [US2] Voeg in `saveDraftTransaction` in `backend/src/modules/courses/courseService.js`, na `checkVideos`, de controle toe: haal `videoMode` van alle `videoId`'s in `draft.steps` op (ook verwijderde/beperkte/meegekregen) en gooi bij `versionVideoMode(...) === 'mixed'` `validationError({ steps: "Gebruik in één cursus alleen 360°-video's of alleen platte video's." })` (FR-008, research R5)
- [X] T031 [US2] Voeg `videoMode` toe aan het conceptdocument (`toDraftDocument`: documentniveau = concepttype, en `video.videoMode` per video-onderdeel) in `backend/src/modules/courses/courseService.js`
- [X] T032 [US2] Voeg melding `mixedVideoModes` ("Gebruik in één cursus alleen 360°-video's of alleen platte video's") toe aan `CHECK_MESSAGES` en `checkCourse` in `backend/src/lib/courseCheck.js`, op basis van `steps[].video.videoMode` (FR-009, research R6)
- [X] T033 [P] [US2] Voeg dezelfde melding en regel toe aan `frontend/src/lib/completeness.js`, en neem `video.videoMode` over in `frontend/src/lib/courseMapping.js`
- [X] T034 [US2] Bereken in `frontend/src/editor/context.js` het concepttype uit `stepVideos` van de onderdelen, met een functie die één onderdeel uitsluit (Beslissing 3)
- [X] T035 [US2] Pas `frontend/src/editor/VideoPicker.vue` aan: passende video's bovenaan, tussenkop "Past niet in deze cursus", andere video's grijs, `aria-disabled`, niet te kiezen, met de uitlegzin uit contracts/ui.md; `VideoModePill` bij elke video
- [X] T036 [US2] Toon in `frontend/src/editor/CourseEditor.vue` het label van het concepttype, en zonder video's "Je kunt 360°-video's of platte video's kiezen. Een cursus gebruikt één soort."; toon een geweigerd opslaan (400 met `fields.steps`) via de bestaande foutmelding
- [X] T037 [US2] Schrijf `e2e/tests/012-flat-video-mode/flat-course.spec.js` (US2, scenario's 1–6)

**Checkpoint**: een platte cursus kan gebouwd en gepubliceerd worden; gemengd kan niet

---

## Phase 5: User Story 5 - De Quests krijgen het type van elke cursus (Priority: P1)

**Goal**: `videoMode` per cursus in de Quest-API, volgens het bijgewerkte contract van spec 007

**Independent Test**: publiceer een platte en een 360°-cursus; `GET /api/quest/v1/courses` en `/courses/:id` geven `"flat"` en `"360"`

### Tests for User Story 5

- [X] T038 [P] [US5] Breid `backend/tests/integration/questCourses.test.js` en `backend/tests/integration/questDownload.test.js` uit: `videoMode` in lijst en download, gelijke waarde; live versie zonder video's → `"360"`; concept van een ander type verandert `videoMode` niet; `downloadSizeBytes` blijft gelijk aan de som uit het contract
- [X] T039 [P] [US5] Breid `backend/tests/unit/questContent.test.js` uit: `buildQuestContent` zet `videoMode` uit `videosById`
- [X] T040 [P] [US5] Breid `backend/tests/integration/questCourseReferences.test.js` uit: een overgenomen cursus heeft het type van de gekozen versie (FR-014)

### Implementation for User Story 5

- [X] T041 [US5] Voeg `videoMode` toe in `buildQuestContent` in `backend/src/modules/quest/questContent.js` (na `thumbnailUrl`): `versionVideoMode` over de video-onderdelen met `videosById`, `null` → `'360'`
- [X] T042 [US5] Neem `videoMode` op in de lijst van `listCourses` in `backend/src/modules/quest/questService.js` (zelfde waarde als de inhoud)
- [X] T043 [US5] Controleer dat `specs/007-quest-api/contracts/quest-api.md` (al bijgewerkt in de planfase) overeenkomt met de implementatie; pas het aan als er iets afwijkt

**Checkpoint**: P1 compleet — upload, platte cursus en Quest-type werken samen (MVP)

---

## Phase 6: User Story 3 - Het type van een cursus verandert mee met de video's (Priority: P2)

**Goal**: haalt de docent alle video's weg, dan past weer elk type; een nieuwe versie mag van type wisselen

**Independent Test**: cursus met twee 360°-video's; één weg → plat blijft uit; beide weg → alles kiesbaar; platte video kiezen en publiceren → nieuwe versie plat, oude versie 360°

### Tests for User Story 3

- [X] T044 [P] [US3] Breid `backend/tests/integration/courseVideoMode.test.js` uit: gepubliceerde 360°-cursus, concept met alleen platte video's opslaan en publiceren lukt; de vorige versie houdt `'360'`; Quest krijgt `"360"` tot publiceren, daarna `"flat"` (FR-010)
- [X] T045 [P] [US3] Breid `frontend/tests/video-picker.test.js` uit: bij precies één video in de cursus zijn bij het vervangen van dat onderdeel beide typen kiesbaar; na weghalen van de laatste video alles kiesbaar

### Implementation for User Story 3

- [X] T046 [US3] Controleer en zo nodig corrigeer dat `context.js` (T034) en `VideoPicker.vue` (T035) het onderdeel waarvoor gekozen wordt uitsluiten en reageren op het weghalen van video's en onderdelen, zonder opnieuw laden
- [X] T047 [US3] Schrijf `e2e/tests/012-flat-video-mode/switch-type.spec.js` (US3, scenario's 1–5)

---

## Phase 7: User Story 4 - Labels en filters in bibliotheken en overzicht (Priority: P2)

**Goal**: labels overal, filters op type in video- en cursusbibliotheek, type op de Quest zichtbaar in het overzicht

**Independent Test**: filter "Plat" in beide bibliotheken; overzicht toont labels en "Op de Quest: versie N · 360°" als het concept afwijkt

### Tests for User Story 4

- [X] T048 [P] [US4] Breid `backend/tests/integration/courseStatus.test.js` uit: `GET /courses` geeft `videoMode` (concept, `null` zonder video's) en `liveVideoMode` (`null` zonder live versie of zonder video's)
- [X] T049 [P] [US4] Breid `backend/tests/integration/courseLibrary.test.js` uit: `videoMode` in lijst en venster, zonder video's `"360"`
- [X] T050 [P] [US4] Breid `frontend/tests/video-library.test.js` en `frontend/tests/course-library.test.js` uit: `filterVideos`/`filterCourses` met `videoMode: 'all' | '360' | 'flat'`, samen met zoeken, eigendom en organisatie
- [X] T051 [P] [US4] Breid `frontend/tests/videos-view.test.js`, `frontend/tests/course-library-view.test.js` en `frontend/tests/courses-view.test.js` uit: filter "Soort video" ("Alle video's", "360°", "Plat") wordt bewaard en gewist met de bestaande knop; labels in het overzicht; statustekst met type bij afwijking

### Implementation for User Story 4

- [X] T052 [US4] Voeg `videoMode` en `liveVideoMode` toe aan `listCourses` in `backend/src/modules/courses/courseService.js` (uit de al geladen inhoud in `publicationInfo`)
- [X] T053 [US4] Voeg `videoMode` (null → `'360'`) toe aan lijst en venster in `backend/src/modules/courseLibrary/courseLibraryService.js`
- [X] T054 [P] [US4] Voeg parameter `videoMode` toe aan `filterVideos`/`libraryView` in `frontend/src/lib/videoLibrary.js` en aan `filterCourses`/`libraryView` in `frontend/src/lib/courseLibrary.js`
- [X] T055 [US4] Voeg het filter "Soort video" toe aan `frontend/src/views/VideosView.vue`, bewaard zoals de andere filters en gewist door "filters wissen"
- [X] T056 [US4] Voeg label en filter "Soort video" toe aan `frontend/src/views/CourseLibraryView.vue` en het label aan `frontend/src/components/CourseLibraryDetailsDialog.vue`
- [X] T057 [US4] Toon in `frontend/src/views/CoursesView.vue` `VideoModePill` per eigen cursus en kopie (`videoMode` uit `GET /courses`) en per overgenomen cursus (`videoMode` van de gekozen versie uit `GET /course-references`, T062; doe deze taak daarom na T062), en, als `liveVideoMode` en `videoMode` gevuld zijn en verschillen, "Op de Quest: versie N · 360°" (of "· Plat") in de status (eventueel via `frontend/src/components/PublicationStatus.vue`)
- [X] T058 [US4] Schrijf `e2e/tests/012-flat-video-mode/labels-filters.spec.js` (US4, scenario's 1–5)

---

## Phase 8: User Story 6 - Delen, overnemen en kopiëren volgen dezelfde regels (Priority: P2)

**Goal**: gedeelde video's, overgenomen cursussen en kopieën hebben het type van hun bron; melding bij typewissel

**Independent Test**: A deelt een platte video en cursus; B ziet "Plat", kan de video alleen in een platte of lege cursus kiezen; A publiceert een 360°-versie → B ziet de waarschuwingszin

### Tests for User Story 6

- [X] T059 [P] [US6] Breid `backend/tests/integration/courseReferenceVersions.test.js` en `backend/tests/integration/courseReferenceList.test.js` uit: `videoMode` van de gekozen versie en `newVersion.videoMode`
- [X] T060 [P] [US6] Breid `backend/tests/integration/courseReferenceCopy.test.js` uit: de kopie heeft het type van de gekozen versie; opslaan van een kopie met meegekregen platte video's en een eigen 360°-video wordt geweigerd
- [X] T061 [P] [US6] Breid `frontend/tests/course-reference.test.js` en `frontend/tests/taken-over-course-dialog.test.js` uit: de zin "Let op: de nieuwe versie gebruikt platte video's in plaats van 360°-video's." (en andersom) alleen bij verschil (`null` telt als 360°)

### Implementation for User Story 6

- [X] T062 [US6] Voeg `videoMode` (gekozen versie) en `newVersion.videoMode` toe in `backend/src/modules/courseReferences/courseReferenceService.js`
- [X] T063 [US6] Voeg de tekst voor de typewissel toe in `frontend/src/lib/courseReference.js` en toon die in `frontend/src/components/TakenOverCourseDialog.vue` bij de melding en bij "Nieuwe versie gebruiken" (FR-016a); toon `VideoModePill` bij een overgenomen cursus
- [X] T064 [US6] Schrijf `e2e/tests/012-flat-video-mode/sharing-type.spec.js` (US6, scenario's 1–3)

---

## Phase 9: Polish & Cross-Cutting Concerns

- [X] T065 [P] Amendeer `.specify/memory/constitution.md` naar 3.0.1 (PATCH): principe III "360°-video's" → "video's (360° en plat)", met Sync Impact Report (research R12)
- [X] T066 [P] Werk `docs/backlog.md` bij en, in de Quest-repo, het item "Platte video's (pancake mode)" in `../Yonder Futureslab VR Lifeguard/docs/backlog.md`: CMS-deel klaar, contract bijgewerkt, aandachtspunten rotatie en pixelverhouding (research R14)
- [X] T067 [P] Pas de seedscripts `backend/scripts/seed-videos.js` en `backend/scripts/seed-usability-videos.js` aan: voeg elk één platte video toe op basis van `backend/tests/fixtures/videos/not-360-640x360.mp4` (met thumbnail met balken, `videoMode: 'flat'`)
- [X] T067a [P] Zet in `specs/002-video-library/spec.md` bij FR-003 een korte notitie dat de eis vervangen is door spec 012 (FR-001): een andere verhouding wordt een platte video in plaats van geweigerd
- [X] T068 Draai lint in `backend/` en `frontend/`, alle backend-, frontend- en e2e-tests, en de prestatietests (`courseLibraryPerformance`, `courseReferencePerformance`, `questPerformance`) binnen hun grenzen
- [X] T069 Voer de handmatige scenario's uit [quickstart.md](quickstart.md) uit (telefoonvideo liggend en staand, SC-001, SC-005) en noteer de uitkomst onder "Implementatienotities" in dit bestand

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: geen afhankelijkheden
- **Foundational (Phase 2)**: na Setup; blokkeert alle stories
- **US1 (Phase 3)**: na Foundational; levert platte video's (nodig om US2–US6 met de hand te testen; backendtests kunnen `createVideoRow({ videoMode: 'flat' })` gebruiken)
- **US2 (Phase 4)**: na Foundational; T034/T035 zijn de basis voor US3
- **US5 (Phase 5)**: na Foundational; los van US1/US2 te bouwen
- **US3 (Phase 6)**: na US2
- **US4 (Phase 7)**: na Foundational; het label in de bibliotheek (T024) komt uit US1
- **US6 (Phase 8)**: na Foundational; e2e leunt op US1 en US2
- **Polish (Phase 9)**: na de gewenste stories

### Within Each User Story

- Tests eerst, falend; dan backend; dan frontend; dan e2e.
- `courseService.js` wordt door T030, T031 en T052 aangepast: na elkaar.
- T010 (video-rijen met `videoMode`) moet klaar zijn vóór T031, T041, T052, T053 en T062.
- T057 (labels in het overzicht) na T062 (verwijzingen met `videoMode`).
- `videoVerification.js`: T017 vóór T018.

### Parallel Opportunities

- Phase 1: T001–T004 allemaal [P].
- Phase 2: T005, T006, T008, T009, T011 [P]; T007 en T010 na elkaar.
- US1, US2 (backend), US5 en US4 (backend) kunnen na Phase 2 tegelijk door verschillende mensen.

---

## Parallel Example: User Story 1

```text
Task: "T012 [US1] videoUpload.test.js"
Task: "T013 [US1] videoModeApi.test.js"
Task: "T014 [US1] videoVerification/videoMessages unit"
Task: "T015 [US1] video-check/video-messages/upload-dialog tests"
Task: "T016 [US1] videos-view/video-details tests"
# daarna
Task: "T017 → T018 → T019 → T020 (backend)"
Task: "T021, T022 (frontend lib, parallel met backend)"  → "T023, T024"
```

---

## Implementation Strategy

### MVP First (US1 + US2 + US5)

1. Phase 1 en 2.
2. US1: platte video's uploaden.
3. US2: platte cursussen bouwen en publiceren, nooit gemengd.
4. US5: de Quest krijgt het type (nodig voor de Quest-spec).
5. **STOP en valideer** met quickstart en de Quest-API.

### Incremental Delivery

1. Setup + Foundational.
2. US1 + US2 + US5 → demo (MVP).
3. US3 → van type wisselen.
4. US4 → labels en filters overal.
5. US6 → delen, overnemen, kopiëren, melding bij typewissel.
6. Polish.

---

## Notes

- [P] = andere bestanden, geen afhankelijkheden.
- Sla nooit een type bij een cursus of versie op; als dat nodig lijkt, eerst terug naar research R4.
- Commit na elke taak of logische groep.

## Implementatienotities (2026-11-30)

- **Tests**: backend lokaal 80/80 testbestanden (674 tests) groen, frontend 42/42 (450 tests), lint groen
  in `backend/` en `frontend/`. E2e in de aparte e2e-omgeving: 002, 004, 006, 009, 010, 011 en 012
  samen 92 tests; na één correctie in de eigen 012-test (delen met een privé-video vraagt de
  bevestiging van spec 009) ook 012 8/8 groen.
- **Lokaal**: deze pc heeft ~20 GB vrij; de uploadtests draaien lokaal met `VIDEO_MIN_FREE_SPACE_GB=1`.
- **Afwijkingen van het plan**:
  - De uitleg "Je kunt 360°-video's of platte video's kiezen…" staat boven de videokeuze, niet in de kop
    van de editor (die was al vol). Zonder video's toont de kop geen label. contracts/ui.md bijgewerkt.
  - Het filter heet "Soort video" met de keuzes "Alle soorten", "360°" en "Plat" (een keuzelijst naast
    "Sorteren"). Het filter wordt bewaard en gewist zoals de bestaande filters op die pagina.
  - T010: in plaats van overal `videoMode` aan bestaande selects toe te voegen, is er één extra query
    per lijst (`videoModes`, `versionVideoModes` in `courseRepository.js`); `videoFiles` en `stepVideos`
    lezen `videoMode` direct.
  - T067: de seedscripts maken plaatshouders zonder echt videobestand; ongeveer één op de vijf video's
    krijgt `videoMode: 'flat'`.
  - E2e: US3 en US4 zitten in `flat-course.spec.js` en `sharing-type.spec.js` in plaats van in aparte
    bestanden `switch-type.spec.js` en `labels-filters.spec.js`; het filter in de videobibliotheek zit in
    `flat-video-upload.spec.js`.
  - Gedraaide video's: de server leest de rotatie uit de displaymatrix (`side_data_list`) of de oude
    `rotate`-tag, de browser uit de `tkhd`-matrix van mp4box. De testvideo `rotated-512x256.mp4` geeft in
    beide `flat`.
- **Handmatige test (T069, 2026-11-30)**: scenario's 1–8 goed bevonden (resultaten in quickstart.md).
  Aangepast na de test: in de videokeuze tonen video's van het andere soort alleen hun label, zonder
  tussenkop en uitlegzin (contracts/ui.md bijgewerkt). Wensen in `docs/backlog.md`.
