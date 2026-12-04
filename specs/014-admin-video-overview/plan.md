# Implementation Plan: Videobeheer door de beheerder

**Branch**: `Development` (feature `014-admin-video-overview`) | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/014-admin-video-overview/spec.md`

## Summary

De beheerder krijgt in de beheeromgeving een pagina "Video's": alle video's van alle organisaties
in één lijst, met hoeveel cursussen elke video gebruiken en welke. De beheerder kan naam,
beschrijving en beschikbaarheid wijzigen en video's verwijderen, met precies dezelfde regels als de
eigenaar; elke actie komt in het logboek. Een filter toont verwijderde video's die nog op de server
staan omdat cursussen ze vasthouden (alleen-lezen, met uitleg en cursuslijst). Bovenaan staat de
opslagruimte van de server met een waarschuwing als uploads bijna of al geweigerd worden.

Technisch:
- **Nieuwe module** `backend/src/modules/adminVideos/` onder `/api/admin/videos` (achter de
  bestaande `requireAdmin`), los van de afscherming van organisaties (R1).
- **Zelfde regels**: de controle- en opslaglogica van `videoService.updateVideo` wordt een gedeelde
  kern die organisatie en beheerder allebei gebruiken; "Selectief" valideert altijd tegen de
  eigenaar (R2).
- **Gebruik**: afgeleid in drie queries: concept, live versie (`liveVersions`) en gekozen versies
  van verwijzingen van niet-verwijderde cursussen (R4, R5).
- **Verwijderd, nog op de server**: verwijderde video's met een `CourseStep`-verwijzing, het
  omgekeerde van de opruimtaak (R3).
- **Opslag**: `statfs` op het videovolume (zoals de uploadcontrole) plus sommen uit de database;
  grenzen uit de bestaande `.env`-waarden (R6).
- **Logboek**: `AdminActionLog.action` krijgt `videoUpdate` en `videoDelete`; de eigenaar is de
  organisatie van de regel (R7).
- **Browser**: nieuwe pagina, venster en API-module; `AvailabilityPicker` en `videoAccess.js`
  hergebruikt (R10, R11).

Zie [research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (ES modules), Node.js 22 LTS; Vue 3 (bestaande stack)

**Primary Dependencies**:
- backend: Express 5, Knex + mysql2, `node:fs/promises` `statfs` (bestaand);
- frontend: Vue 3, Vite, Vue Router, Pinia (bestaand).

Er komen geen nieuwe dependencies bij.

**Storage**: MariaDB 11.8. Eén migratie: `AdminActionLog.action` `ENUM` uitgebreid met
`videoUpdate` en `videoDelete`. Geen nieuwe tabellen of kolommen; het ERD verandert niet
(data-model.md). Videobestanden: alleen gelezen (thumbnail via X-Accel) en `statfs`.

**Testing**:
- backend: Vitest en Supertest tegen een echte MariaDB-testdatabase (`backend/tests/integration`);
- frontend: Vitest en Vue Test Utils (`frontend/tests`);
- e2e: Playwright, in `e2e/tests/014-admin-video-overview/`.

**Target Platform**: een Linux-VPS met Docker Compose; moderne desktopbrowsers

**Project Type**: webapplicatie (frontend + backend)

**Performance Goals**:
- `GET /api/admin/videos` met 500 video's en 200 cursussen binnen 1 seconde op de testdatabase
  (SC-003 vraagt 3 seconden voor laden in de browser). Vast aantal queries, onafhankelijk van het
  aantal video's (R4).
- Zoeken, sorteren en filteren in de browser op de geladen lijst, zoals de bibliotheek.

**Constraints**:
- Routes van organisaties en `visibleVideosQuery` veranderen niet in gedrag (FR-019); de bestaande
  tests van spec 002/003 blijven groen.
- Wijzigen en verwijderen door de beheerder geven exact hetzelfde resultaat als door de eigenaar
  (SC-004).
- De beheerder kan geen eigenaar, soort of bestanden wijzigen, niet uploaden en niet herstellen
  (FR-012).
- Videobytes alleen via nginx (constitution III).

**Scale/Scope**:
- Backend: 1 migratie, 1 nieuwe module (routes, service, repository), `videoService` opgesplitst
  (gedeelde kern), `videoStorage.diskUsage()`, `app.js` mount.
- Frontend: 1 pagina (`AdminVideosView.vue`), 1 venster (`AdminVideoDialog.vue`), `api/adminVideos.js`,
  `lib/adminVideoFilters.js`; kleine wijzigingen in `AdminLayout.vue`, `router.js`,
  `AvailabilityPicker.vue` (`subject="adminVideo"`) en `ActionLogView.vue`.
- Docs: spec 003 FR-027 krijgt "vervangen door spec 014" (R12).
- Zie [contracts/api.md](contracts/api.md) en [contracts/ui.md](contracts/ui.md).

Er zijn geen open NEEDS CLARIFICATION-punten.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Toets | Status |
| --- | --- | --- |
| I. Vaste technologiestack | Vue 3, Express 5 (ES modules), MariaDB 11.8; geen nieuwe dependencies | ✅ |
| II. Docker op één VPS | Geen nieuwe containers of diensten; `statfs` op het bestaande videovolume in de API-container | ✅ |
| III. Video's via nginx | Thumbnails van de beheerder via `X-Accel-Redirect` (`sendStoredFile`); de API streamt geen bytes; video's worden niet afgespeeld (FR-008) | ✅ |
| IV. Geen geheimen in git | Geen nieuwe geheimen of `.env`-variabelen; de grenzen gebruiken bestaande waarden | ✅ |
| V. Zachte verwijdering | Verwijderen door de beheerder zet alleen `deletedAt`, via dezelfde opruimregel voor bestanden (FR-011); standaardlijst sluit verwijderde video's uit; het filter "Verwijderd, nog op de server" werkt bewust met verwijderde records, alleen-lezen | ✅ |
| VI. Taalconventies | Code, routes, foutcodes en logacties Engels (`videoUpdate`, `/api/admin/videos`); teksten voor de gebruiker Nederlands; documentatie Nederlands | ✅ |
| Bronnen en domeinregels | Bouwt voort op FR-13/FR-14; geen wijziging aan het datamodel van het ERD; afwijking van spec 003 FR-027 expliciet benoemd in de spec en R12 | ✅ |
| Prioriteit stakeholder | De volledige workflow werkt al (specs 004–007); deze feature raakt die workflow niet | ✅ |

**Na Phase 1 opnieuw getoetst**: het ontwerp (data-model, contracten) voegt geen tabellen,
diensten of bytestromen toe. De gedeelde kern (R2) verkleint het risico op afwijkende regels.
Alle principes blijven ✅. Er zijn geen afwijkingen om te motiveren.

## Project Structure

### Documentation (this feature)

```text
specs/014-admin-video-overview/
├── plan.md              # Dit bestand
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   ├── api.md           # Phase 1
│   └── ui.md            # Phase 1
├── checklists/
│   └── requirements.md  # /speckit-specify
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── app.js                                   # + app.use('/api/admin/videos', adminVideoRoutes)
│   ├── db/migrations/
│   │   └── 20261204000001_admin_action_log_video_actions.js   # nieuw
│   ├── lib/
│   │   └── videoStorage.js                      # + diskUsage()
│   └── modules/
│       ├── adminVideos/                         # nieuw
│       │   ├── adminVideoRoutes.js
│       │   ├── adminVideoService.js             # lijst, details, wijzigen, verwijderen, opslag, log
│       │   ├── adminVideoRepository.js          # listActive, listDeletedHeld, findAny, usage-queries
│       │   └── videoUsage.js                    # gebruikte versies en courseCount (R4, R5)
│       └── videos/
│           ├── videoService.js                  # gedeelde kern applyVideoChanges (R2)
│           └── videoRepository.js               # + softDelete(trx, id)
└── tests/integration/
    ├── adminVideosList.test.js                  # nieuw
    ├── adminVideosUsage.test.js                 # nieuw
    ├── adminVideosUpdate.test.js                # nieuw
    ├── adminVideosDelete.test.js                # nieuw
    ├── adminVideosStorage.test.js               # nieuw
    ├── adminVideosIsolation.test.js             # nieuw
    └── adminVideosPerformance.test.js           # nieuw

frontend/
├── src/
│   ├── api/adminVideos.js                       # nieuw
│   ├── lib/adminVideoFilters.js                 # nieuw
│   ├── components/
│   │   ├── AdminLayout.vue                      # + link "Video's"
│   │   ├── AdminVideoDialog.vue                 # nieuw
│   │   └── AvailabilityPicker.vue               # + subject "adminVideo"
│   ├── views/admin/
│   │   ├── AdminVideosView.vue                  # nieuw
│   │   └── ActionLogView.vue                    # + videoUpdate, videoDelete
│   └── router.js                                # + /admin/videos
└── tests/
    ├── admin-video-filters.test.js              # nieuw
    └── admin-video-dialog.test.js               # nieuw

e2e/tests/014-admin-video-overview/              # nieuw
├── admin-video-overview.spec.js
└── admin-video-edit-delete.spec.js
```

**Structure Decision**: de bestaande webapplicatie-opbouw (`backend/`, `frontend/`, `e2e/`). De
beheerdersfuncties krijgen een eigen backendmodule naast `organisations` en `actionLog`; de
frontend volgt de bestaande `views/admin/`-indeling.

## Complexity Tracking

Geen afwijkingen van de constitution; niets te motiveren.
