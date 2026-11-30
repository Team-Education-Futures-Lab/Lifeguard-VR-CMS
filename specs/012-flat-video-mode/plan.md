# Implementation Plan: Platte video's naast 360°-video's (pancake mode)

**Branch**: `Development` (feature `012-flat-video-mode`) | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/012-flat-video-mode/spec.md`

## Summary

Naast 360°-video's kan een docent nu gewone, platte video's uploaden. Het CMS bepaalt het type zelf
bij het uploaden (precies 2:1 met vierkante pixels = 360°, anders plat) en toont het vóór het
uploaden; het type ligt daarna vast. Een cursus is nooit gemengd: de videokeuze schakelt video's van
het andere type uit, en de server weigert gemengde concepten bij opslaan en publiceren. Labels en
filters tonen het type; de Quest-API geeft per cursus `videoMode` mee.

Technisch:
- **Eén nieuwe kolom**: `Video.videoMode` (`'360'`/`'flat'`, standaard `'360'` voor bestaande
  video's). Het type van een concept of versie wordt afgeleid uit haar video's, niet opgeslagen
  (R4).
- **Uploaden**: `probeVideo` geeft `videoMode` in plaats van `video_not_360`; de resolutiegrens
  geldt voor platte video's op lange/korte zijde (R1, R2). Dezelfde pure regel in de browser,
  bewaakt door gedeelde testgevallen (R3). Platte thumbnails krijgen balken (R10).
- **Nooit gemengd**: weigering in `saveDraftTransaction` (R5) en melding `mixedVideoModes` in de
  gedeelde compleetheidscontrole (R6); videokeuze sorteert en schakelt uit (R7).
- **Labels/filters**: `videoMode` in video-, cursus-, verwijzings- en bibliotheekantwoorden;
  filters in de browser (R8).
- **Quest-API**: `videoMode` in `buildQuestContent` → lijst en download (R9); contract van spec 007
  is bijgewerkt.

Zie [research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (ES modules), Node.js 22 LTS; Vue 3 (bestaande stack)

**Primary Dependencies**:
- backend: Express 5, Knex + mysql2, ffprobe/ffmpeg (bestaand);
- frontend: Vue 3, Vite, Vue Router, Pinia, de bestaande MP4-lezer in `videoCheck.js`.

Er komen geen nieuwe dependencies bij.

**Storage**: MariaDB 11.8. Eén migratie: `Video.videoMode ENUM('360','flat') NOT NULL DEFAULT
'360'`. ERD `docs/Diagrams.simp` krijgt het veld.

**Testing**:
- backend: Vitest en Supertest tegen een echte MariaDB-testdatabase;
- frontend: Vitest en Vue Test Utils;
- e2e: Playwright, in `e2e/tests/012-flat-video-mode/`.

**Target Platform**: een Linux-VPS met Docker Compose; moderne desktopbrowsers

**Project Type**: webapplicatie (frontend + backend)

**Performance Goals**:
- Geen extra queries per cursus: het type komt uit al geladen onderdelen en video's; alleen
  `videoMode` komt in de `select`. De bestaande prestatietests (cursusbibliotheek, verwijzingen,
  Quest) blijven binnen hun grenzen.
- Filteren op type in de browser, zoals de bestaande filters (SC-005).

**Constraints**:
- Het type van een video verandert nooit (FR-004); de server vertrouwt nooit een type van de
  browser.
- Nooit gemengd, ook buiten de interface om (FR-008, FR-009).
- Quest-API alleen uitgebreid, niet gewijzigd (FR-015).

**Scale/Scope**:
- 1 migratie, 1 nieuwe lib (`videoMode.js`, backend en frontend), 1 nieuw component
  (`VideoModePill.vue`).
- Gewijzigde antwoorden: video-objecten, conceptdocument, `GET /courses`, verwijzingen,
  cursusbibliotheek, Quest-API. Nieuwe weigering bij opslaan, nieuwe melding bij publiceren. Zie
  [contracts/api.md](contracts/api.md) en [contracts/ui.md](contracts/ui.md).

Er zijn geen open NEEDS CLARIFICATION-punten.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Toets | Status |
| --- | --- | --- |
| I. Vaste technologiestack | Vue 3, Express 5 (ES modules), MariaDB 11.8; geen nieuwe dependencies | ✅ |
| II. Docker op één VPS | Geen nieuwe services, volumes of build-contexten | ✅ |
| III. Video's via nginx | Platte video's worden net als 360°-video's als bestand op schijf opgeslagen en door nginx geserveerd; de API streamt geen bytes. De tekst noemt nog "360°-video's": voorstel PATCH 3.0.1 ("video's, 360° en plat"), geen inhoudelijke wijziging (R12) | ✅ |
| IV. Geen geheimen in git | Geen nieuwe geheimen of instellingen | ✅ |
| V. Zachte verwijdering | Niets verandert aan verwijderen. Zacht verwijderde video's tellen mee voor het type (Beslissing 2); de migratie zet ook zacht verwijderde video's op 360° | ✅ |
| VI. Taalconventies | Kolom/veld `videoMode`, waarden `360`/`flat`, functies `videoModeOf`, `resolutionAllowed`, `versionVideoMode`, melding `mixedVideoModes`, component `VideoModePill` zijn Engels; teksten voor de klant Nederlands; documentatie Nederlands | ✅ |
| Bronnen en domeinregels | Afwijking van Requirements FR-13 is in de spec benoemd (wens stakeholder 2026-11-30). Het nieuwe veld wordt in het ERD gezet (R12) | ✅ |
| Ontwikkelworkflow | specify → clarify → plan; werk op `Development` | ✅ |

**Na Phase 1 opnieuw getoetst**: geen schendingen.
- Eén nieuw veld (`Video.videoMode`), in het ERD; geen opgeslagen afgeleide waarden.
- De contracten gebruiken het bestaande foutformaat (`400 validation_failed`,
  `422 course_incomplete`); de Quest-API blijft v1 (alleen toevoeging).

## Project Structure

### Documentation (this feature)

```text
specs/012-flat-video-mode/
├── plan.md              # Dit bestand
├── research.md          # Phase 0
├── data-model.md        # Phase 1: Video.videoMode, afgeleid type
├── quickstart.md        # Phase 1: validatiegids
├── contracts/
│   ├── api.md           # Phase 1: video-objecten, concept, opslaan, publiceren, lijsten, Quest
│   └── ui.md            # Phase 1: uploadvenster, labels, filters, videokeuze, meldingen
├── checklists/requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)

specs/007-quest-api/contracts/quest-api.md   # bijgewerkt: videoMode (FR-015)
```

### Source Code (repository root)

Alleen wat nieuw is of verandert:

```text
backend/
├── src/
│   ├── db/migrations/20261130000001_video_mode.js       # Video.videoMode (data-model)
│   ├── lib/
│   │   ├── videoMode.js                                 # nieuw: videoModeOf, resolutionAllowed, versionVideoMode
│   │   ├── videoVerification.js                         # probeVideo → videoMode; thumbnail met balken (R1, R2, R10)
│   │   ├── videoMessages.js                             # - video_not_360; resolutietekst per type
│   │   └── courseCheck.js                               # + mixedVideoModes (R6)
│   ├── modules/
│   │   ├── videos/videoService.js, videoRepository.js   # videoMode opslaan bij upload, in DTO; nooit wijzigen
│   │   ├── courses/courseService.js, courseRepository.js # weigering bij opslaan (R5); videoMode in document, lijst; videoFiles + videoMode
│   │   ├── courseReferences/courseReferenceService.js   # videoMode gekozen en nieuwe versie (R11)
│   │   ├── courseLibrary/courseLibraryService.js        # videoMode van de getoonde versie
│   │   └── quest/questContent.js                        # videoMode in de inhoud (R9)
└── tests/
    ├── fixtures/video-mode-cases.json                   # nieuw: gedeelde gevallen (R3)
    ├── fixtures/course-check-cases.json                 # + gemengd geval
    ├── fixtures/videos/make-fixtures.sh                 # + staande en te grote platte video (R13)
    ├── unit/videoMode.test.js                           # nieuw
    └── integration/                                     # videoUpload, videoMode (nieuw), courseVideoMode (nieuw), quest*, courseReference*, courseLibrary, courseStatus

frontend/
├── src/
│   ├── lib/
│   │   ├── videoMode.js                                 # nieuw: dezelfde regels als backend
│   │   ├── videoCheck.js                                # videoMode + pixelverhouding (R3)
│   │   ├── videoMessages.js                             # - video_not_360; resolutietekst per type
│   │   ├── completeness.js                              # + mixedVideoModes
│   │   ├── videoLibrary.js, courseLibrary.js            # + filter videoMode
│   │   └── courseReference.js                           # zin bij typewissel (FR-016a)
│   ├── components/
│   │   ├── VideoModePill.vue                            # nieuw
│   │   ├── UploadDialog.vue                             # typeweergave, contain-voorvertoning
│   │   ├── VideoDetailsDialog.vue, CourseLibraryDetailsDialog.vue, TakenOverCourseDialog.vue
│   ├── editor/
│   │   ├── context.js                                   # concepttype zonder het gekozen onderdeel (R7)
│   │   ├── VideoPicker.vue                              # sorteren en uitschakelen
│   │   └── CourseEditor.vue                             # label/uitleg in de kop
│   └── views/VideosView.vue, CoursesView.vue, CourseLibraryView.vue   # labels en filters
└── tests/                                               # zie quickstart.md

e2e/tests/012-flat-video-mode/                           # US1 – US6; 002-video-upload-validation aangepast

docs/Diagrams.simp                                       # Video.videoMode
.specify/memory/constitution.md                          # PATCH 3.0.1, principe III (R12)
docs/backlog.md, ../Yonder Futureslab VR Lifeguard/docs/backlog.md   # item bijgewerkt: CMS-deel klaar, Quest-spec volgt (R14)
```

**Structure Decision**: dezelfde opzet als features 009–011.
- **Eén plek per regel**: de typeregels staan in `lib/videoMode.js` (backend) met een kopie in de
  frontend, bewaakt door gedeelde testgevallen, zoals `courseCheck.js`/`completeness.js`.
- **Afgeleid, niet opgeslagen**: alleen de video kent zijn type; alle andere plekken leiden het af
  uit de onderdelen die ze al laden.

## Complexity Tracking

Geen schendingen.
