# Implementation Plan: Cursusoverzicht – elke cursus als dezelfde kaart

**Branch**: `Development` (feature `015-course-overview-cards`) | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/015-course-overview-cards/spec.md`

## Summary

Op de pagina "Cursussen" krijgt elke cursus (eigen cursus, eigen kopie, overgenomen cursus) dezelfde
brede, vaste kaart: thumbnail met naam, label en herkomst; het logo van de eigenaar; de Quest-status met
meldingen; de beschrijving. Daarnaast klein de tellers, en bij eigen cursussen "bewerkt", beschikbaarheid
en de verwijderknop. De NRZ wordt de standaardhuisstijl: het NRZ-logo (schild op kleine plekken, volledig
logo op de inlogpagina's) en de kleuren donkerblauw en lichtblauw.

Technisch:
- **Thumbnail eigen cursus**: `listCourses` past de Quest-regel (`thumbnailVideoId`) toe op de live
  versie, anders het concept; één extra query (R1). Nieuwe route
  `GET /api/organisation/courses/:id/thumbnail` via X-Accel (R2).
- **Logo eigenaar**: `referencesQuery` joint `OrganisationStyle`; `owner.logoUrl` (R3).
- **Tellers overgenomen cursus**: `version.videoStepCount` en `version.questionStepCount` (R4).
- **Kaart**: nieuw herbruikbaar `CourseCard.vue` met slots, plus `lib/courseCard.js` die een eigen of
  overgenomen cursus omzet naar een kaartobject (R5); stretched link, één tabstop (R6); CSS-grid met vaste
  hoogte en afkappen, één kolom onder 900 px (R7); vervangende afbeelding (R8); iconen `building`,
  `copy`, `link` (R9).
- **NRZ**: `default-logo.png` (schild) en `default-logo-full.png` in `frontend/public/`, Yonder-logo weg
  (R10); standaardkleuren `#0E4194`/`#009FE3`, `inkFor` kiest de tekstkleur met het hoogste contrast,
  `--brand-2-text` (R11).
- **Tests**: bestaande e2e-selectors blijven werken (R12).

Zie [research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (ES modules), Node.js 22 LTS; Vue 3 (bestaande stack)

**Primary Dependencies**:
- backend: Express 5, Knex + mysql2 (bestaand);
- frontend: Vue 3, Vite, Vue Router, Pinia (bestaand).

Er komen geen nieuwe dependencies bij. Het schild wordt één keer uitgesneden tijdens de implementatie en
als PNG gecommit (R10).

**Storage**: MariaDB 11.8. Geen migratie, geen nieuwe tabellen of kolommen; het ERD verandert niet
(data-model.md). Thumbnails: bestaande bestanden, gelezen via X-Accel. Logo's: bestaande map
`/media/logos/`.

**Testing**:
- backend: Vitest en Supertest tegen een echte MariaDB-testdatabase (`backend/tests/integration`);
- frontend: Vitest en Vue Test Utils (`frontend/tests`);
- e2e: Playwright; nieuwe tests in `e2e/tests/015-course-overview-cards/`, de bestaande van 004, 006,
  009, 010, 011 en 012 blijven ongewijzigd groen (R12).

**Target Platform**: een Linux-VPS met Docker Compose; moderne desktopbrowsers, ook smal (375–768 px)

**Project Type**: webapplicatie (frontend + backend)

**Performance Goals**:
- `GET /api/organisation/courses` met 50 cursussen: vast aantal queries (één meer dan nu), binnen 1
  seconde op de testdatabase (SC-007).
- Thumbnails en logo's `loading="lazy"`; thumbnails `Cache-Control: private, max-age=3600`.

**Constraints**:
- Quest-API ongewijzigd (FR-022).
- Klikgedrag, secties, sortering, lege staten, verwijderbevestiging ongewijzigd (FR-008 – FR-010).
- Kaarten precies even hoog op brede schermen (SC-001); vier onderdelen naast elkaar op 1280 px (SC-002).
- Videobytes en thumbnails alleen via nginx (constitution III).

**Scale/Scope**:
- Backend: `courseService` (+ `thumbnailUrl` in de lijst, `getCourseThumbnailKey`), `courseRoutes` (+ 1
  route), `courseReferenceRepository`/`-Service` (+ logo, tellers), `config/defaultStyle.js`.
- Frontend: nieuw `CourseCard.vue` en `lib/courseCard.js`; `CoursesView.vue` herschreven op de kaart;
  `config/defaultStyle.js`, `styles.css`, `lib/util.js` (`inkFor`), `LoginView.vue`,
  `AdminLoginView.vue`, `editor/RouteTree.vue`; twee nieuwe logobestanden, één verwijderd.
- Docs: backlog-items "Cursusoverzicht: eigen en overgenomen cursussen in dezelfde opmaak" en "Iconen
  voor …" (deel cursusoverzicht) afvinken; "UI en standaardlogo's afstemmen op NRZ" bijwerken.
- Zie [contracts/api.md](contracts/api.md) en [contracts/ui.md](contracts/ui.md).

Er zijn geen open NEEDS CLARIFICATION-punten.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Toets | Status |
| --- | --- | --- |
| I. Vaste technologiestack | Vue 3, Express 5 (ES modules), MariaDB 11.8; geen nieuwe dependencies | ✅ |
| II. Docker op één VPS | Geen nieuwe containers of diensten; logo's als statische bestanden in de frontend-build | ✅ |
| III. Video's via nginx | De nieuwe thumbnailroute controleert alleen toegang en stuurt `X-Accel-Redirect` (`sendStoredFile`); logo's via de bestaande nginx-locatie `/media/logos/` | ✅ |
| IV. Geen geheimen in git | Geen nieuwe geheimen of `.env`-variabelen | ✅ |
| V. Zachte verwijdering | Lijsten blijven verwijderde cursussen uitsluiten; een zacht verwijderde video mag de thumbnail leveren zolang een versie hem vasthoudt (zelfde regel als spec 008); een verwijderde eigenaar geeft het standaardlogo | ✅ |
| VI. Taalconventies | Code, routes en velden Engels (`CourseCard`, `logoUrl`, `videoStepCount`); teksten Nederlands ("Eigen", "Overgenomen van …"); documentatie Nederlands | ✅ |
| Bronnen en domeinregels | FR-04 (standaardhuisstijl), FR-02-VR (vervangende afbeelding), NFR-03; geen datamodelwijziging. Afwijking: de standaardhuisstijl van spec 001 (Yonder, research R9 daar) wordt vervangen door NRZ; benoemd in de spec en R10/R11 | ✅ |
| Prioriteit stakeholder | De volledige workflow werkt al (specs 004–007); deze feature raakt die niet | ✅ |

**Na Phase 1 opnieuw getoetst**: het ontwerp voegt één leesroute toe (toegangscontrole plus X-Accel)
en velden in twee bestaande antwoorden; geen tabellen, diensten of bytestromen via Node. De wijziging aan
`inkFor` geldt voor alle organisaties, maar kiest altijd de best leesbare tekstkleur (R11). Alle
principes blijven ✅; niets te motiveren.

## Project Structure

### Documentation (this feature)

```text
specs/015-course-overview-cards/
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
│   ├── config/defaultStyle.js                     # NRZ-kleuren, logoUrl '/default-logo.png'
│   └── modules/
│       ├── courses/
│       │   ├── courseService.js                   # + thumbnailUrl in listCourses, getCourseThumbnailKey
│       │   └── courseRoutes.js                    # + GET /courses/:id/thumbnail
│       └── courseReferences/
│           ├── courseReferenceRepository.js       # + leftJoin OrganisationStyle
│           └── courseReferenceService.js          # + owner.logoUrl, version.videoStepCount/questionStepCount
└── tests/integration/
    ├── courseListCard.test.js                     # nieuw: description, tellers verwijzingen
    ├── courseListThumbnail.test.js                # nieuw
    ├── courseReferenceCard.test.js                # nieuw: logoUrl
    └── style.test.js                              # nieuwe standaardwaarden

frontend/
├── public/
│   ├── default-logo.png                           # nieuw: NRZ-schild
│   ├── default-logo-full.png                      # nieuw: NRZ-logo met tekst
│   └── default-logo.svg                           # verwijderd (Yonder)
├── src/
│   ├── components/CourseCard.vue                  # nieuw
│   ├── lib/courseCard.js                          # nieuw: fromOwnCourse, fromReference
│   ├── lib/util.js                                # inkFor: hoogste contrast
│   ├── config/defaultStyle.js                     # NRZ-kleuren, logoUrl, fullLogoUrl
│   ├── styles.css                                 # NRZ-beginwaarden, --brand-2-text, .page-wide
│   ├── editor/RouteTree.vue                       # tekst in --brand-2-text
│   └── views/
│       ├── CoursesView.vue                        # kaarten
│       ├── LoginView.vue                          # fullLogoUrl
│       └── AdminLoginView.vue                     # fullLogoUrl
└── tests/
    ├── course-card.test.js                        # nieuw
    ├── courses-view.test.js                       # bijgewerkt
    └── util-ink.test.js                           # nieuw: inkFor

e2e/tests/015-course-overview-cards/               # nieuw
├── course-cards.spec.js                           # drie soorten, zelfde indeling en hoogte, klikken, thumbnails
├── owner-logo.spec.js                             # logo van de eigenaar, terugval op het standaardlogo
├── default-style.spec.js                          # NRZ-logo en -kleuren op inlogpagina en in het CMS
└── narrow-screen.spec.js                          # 375 en 768 px: onder elkaar
```

**Structure Decision**: de bestaande webapplicatie-opbouw (`backend/`, `frontend/`, `e2e/`). De kaart
staat in `components/` naast de andere herbruikbare onderdelen; de omzetting naar een kaartobject in
`lib/`, zoals `courseReference.js` en `publication.js`.

## Complexity Tracking

Geen afwijkingen van de constitution; niets te motiveren.
