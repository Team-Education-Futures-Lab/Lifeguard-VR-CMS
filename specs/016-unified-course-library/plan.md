# Implementation Plan: Eén cursusbibliotheek – menu en cursuspagina's samenvoegen

**Branch**: `Development` (feature `016-unified-course-library`) | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/016-unified-course-library/spec.md`

## Summary

De pagina's "Cursussen" en "Cursusbibliotheek" worden één pagina "Cursusbibliotheek" met drie
tabbladen: "Mijn cursussen", "Overgenomen" en "Ontdekken", elk met een aantal. Het menu wordt
Cursusbibliotheek · Videobibliotheek · Huisstijl · Quest koppelen, met een menuknop tot 900 px. Alle
cursussen gebruiken de kaart van spec 015; in "Ontdekken" staat "Al overgenomen" met "Bekijken". Elk
tabblad heeft zoeken en filters; tabblad en filters blijven tijdens de sessie bewaard.

Technisch:
- **Pagina**: `CourseLibraryView.vue` wordt de schil met tabbladen; drie onderdelen in
  `frontend/src/library/` met de verhuisde code van `CoursesView.vue` en de huidige bibliotheek (R1).
- **Routes**: tabblad in `?tab=mine|taken-over|discover`; `/courses` stuurt door; de editor blijft op
  `/courses/:id` (R2).
- **Laden**: de drie bestaande verzoeken tegelijk, elk met eigen toestand; "Ontdekken" laat eigen cursussen
  weg (R3).
- **Backend** (klein): de bibliotheek geeft `owner.logoUrl`, `videoStepCount` en `questionStepCount`
  (R4); `listCourses` geeft `receivers` voor "Overgenomen door N" op de eigen kaart (R11).
- **"Al overgenomen"**: uit de store van verwijzingen; "Bekijken" opent het venster in "Overgenomen" via
  `?tab=taken-over&open=<courseId>` (R5).
- **Onthouden**: Pinia-store in `sessionStorage` per organisatie, gewist bij uitloggen (R6).
- **Filters**: één algemene filterfunctie, statusfilter in "Mijn cursussen", organisatiefilter in
  "Overgenomen" en "Ontdekken" (R7).
- **Teller**: verhuist naar "Cursusbibliotheek" en staat ook op het tabblad "Overgenomen" (R8).
- **Menu**: nieuwe namen, menuknop tot 900 px (R9); tabbladen volgens het WAI-ARIA-patroon (R10).
- **Tests**: e2e-helpers wijzen naar de nieuwe plek; nieuwe e2e in `e2e/tests/016-unified-course-library/`
  (R12).

Zie [research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (ES modules), Node.js 22 LTS; Vue 3 (bestaande stack)

**Primary Dependencies**:
- backend: Express 5, Knex + mysql2 (bestaand);
- frontend: Vue 3, Vite, Vue Router, Pinia (bestaand).

Er komen geen nieuwe dependencies bij.

**Storage**: MariaDB 11.8. Geen migratie, geen nieuwe tabellen of kolommen; het ERD verandert niet. In de
browser: `sessionStorage` voor het onthouden tabblad en de filters (R6).

**Testing**:
- backend: Vitest en Supertest tegen de testdatabase (`backend/tests/integration`);
- frontend: Vitest en Vue Test Utils (`frontend/tests`);
- e2e: Playwright (`npm run test:local`); nieuwe tests in `e2e/tests/016-unified-course-library/`, de
  bestaande van 004, 006, 009–012 en 015 aangepast waar ze de oude pagina of het oude menu gebruiken
  (R12).

**Target Platform**: een Linux-VPS met Docker Compose; moderne desktopbrowsers, ook smal (375–900 px)

**Project Type**: webapplicatie (frontend + backend)

**Performance Goals**:
- Openen van de Cursusbibliotheek: de drie bestaande verzoeken parallel; geen extra verzoeken.
  `GET /api/organisation/course-library` blijft een vast aantal queries (SC-006 van spec 009).
- Zoeken en filteren in de browser, direct bij typen (zoals nu).

**Constraints**:
- De editor, de vensters, de Quest-API en het beheer veranderen niet (FR-029); alleen de link "terug"
  in de editor wijst naar de Cursusbibliotheek.
- `/courses` en `/courses/:id` blijven werken (FR-010, SC-004).
- Geen paginabrede horizontale scroll vanaf 375 px (FR-025).

**Scale/Scope**:
- Backend: `courseLibraryRepository.js` (+ join `OrganisationStyle`), `courseLibraryService.js` (+ logo,
  tellers), `courseService.js` (`listCourses` + `receivers`).
- Frontend: `CourseLibraryView.vue` (schil), nieuw `library/MyCoursesTab.vue`, `library/TakenOverTab.vue`,
  `library/DiscoverTab.vue`, `library/LibraryToolbar.vue`, `stores/courseLibraryView.js`;
  `lib/courseLibrary.js` (filters), `lib/courseCard.js` (+ `fromLibraryCourse`); `OrganisationLayout.vue`
  (menu, menuknop, teller); `Icon.vue` (+ `menu`); `router.js`, `LoginView.vue`, `EditorView.vue`,
  `editor/CourseEditor.vue` (links); `CourseLibraryDetailsDialog.vue` ("Bekijken", eigen-cursusdeel weg);
  `VideosView.vue` (kop); `stores/auth.js` (wissen bij uitloggen). `CoursesView.vue` verdwijnt.
- Docs: backlog "Eigen cursussen in de cursusbibliotheek tonen" bijwerken (deels ingelost).
- Zie [contracts/api.md](contracts/api.md) en [contracts/ui.md](contracts/ui.md).

Er zijn geen open NEEDS CLARIFICATION-punten.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Toets | Status |
| --- | --- | --- |
| I. Vaste technologiestack | Vue 3, Express 5 (ES modules), MariaDB 11.8; geen nieuwe dependencies | ✅ |
| II. Docker op één VPS | Geen nieuwe containers of diensten | ✅ |
| III. Video's via nginx | Geen nieuwe bytestromen; thumbnails en logo's via de bestaande routes en nginx-locaties | ✅ |
| IV. Geen geheimen in git | Geen nieuwe geheimen; in `sessionStorage` staan alleen tabblad en filters | ✅ |
| V. Zachte verwijdering | Lijsten blijven verwijderde cursussen en organisaties uitsluiten; een verwijderde eigenaar geeft het standaardlogo (zoals spec 015) | ✅ |
| VI. Taalconventies | Routes, query-waarden, bestanden en velden Engels (`tab=taken-over`, `MyCoursesTab`, `receivers`); teksten Nederlands; documentatie Nederlands | ✅ |
| Bronnen en domeinregels | FR-12 (delen, overnemen), NFR-03; geen datamodelwijziging | ✅ |
| Prioriteit stakeholder | De volledige workflow werkt al; deze feature verandert de weg ernaartoe, niet de workflow | ✅ |

**Na Phase 1 opnieuw getoetst**: het ontwerp voegt alleen velden toe aan twee bestaande antwoorden en een
`sessionStorage`-sleutel in de browser. Eén gevonden gat (wie nam een eigen gedeelde cursus over, R11)
wordt opgelost binnen de bestaande kaart. Alle principes blijven ✅.

## Project Structure

### Documentation (this feature)

```text
specs/016-unified-course-library/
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
├── src/modules/
│   ├── courseLibrary/
│   │   ├── courseLibraryRepository.js          # + leftJoin OrganisationStyle, ownerLogoImage
│   │   └── courseLibraryService.js             # + owner.logoUrl, videoStepCount, questionStepCount
│   └── courses/courseService.js                # listCourses + receivers [{ id, name }]
└── tests/integration/
    ├── courseLibraryCard.test.js               # nieuw: logoUrl, tellers, geen extra query
    └── courseListReceivers.test.js             # nieuw: receivers in de lijst

frontend/
├── src/
│   ├── views/
│   │   ├── CourseLibraryView.vue               # schil: kop, tabbladen, tabpaneel
│   │   ├── CoursesView.vue                     # verwijderd (inhoud naar MyCoursesTab/TakenOverTab)
│   │   ├── VideosView.vue                      # kop "Videobibliotheek"
│   │   ├── EditorView.vue                      # link terug → /course-library
│   │   └── LoginView.vue                       # standaard na inloggen → /course-library
│   ├── library/                                # nieuw
│   │   ├── MyCoursesTab.vue
│   │   ├── TakenOverTab.vue
│   │   ├── DiscoverTab.vue
│   │   └── LibraryToolbar.vue                  # zoekveld, filters, chip, "N van M"
│   ├── stores/
│   │   ├── courseLibraryView.js                # nieuw: tabblad en filters per sessie
│   │   └── auth.js                             # wist de store bij uitloggen
│   ├── lib/
│   │   ├── courseLibrary.js                    # filterCourses voor alle tabbladen, STATUS_OPTIONS
│   │   └── courseCard.js                       # + fromLibraryCourse
│   ├── components/
│   │   ├── OrganisationLayout.vue              # menu, menuknop, teller op Cursusbibliotheek
│   │   ├── CourseLibraryDetailsDialog.vue      # "Bekijken" → ?tab=taken-over&open=…; eigen-cursusdeel weg
│   │   └── Icon.vue                            # + menu
│   ├── editor/CourseEditor.vue                 # link terug → /course-library
│   └── router.js                               # /courses → redirect, startroute
└── tests/
    ├── course-library-view.test.js             # herschreven: schil, tabbladen, link
    ├── my-courses-tab.test.js                  # uit courses-view.test.js
    ├── taken-over-tab.test.js                  # uit courses-view.test.js
    ├── discover-tab.test.js                    # uit course-library-view.test.js
    ├── course-library-filters.test.js          # filterCourses
    ├── course-library-view-store.test.js       # sessionStorage
    └── organisation-layout.test.js             # menu, menuknop, teller

e2e/
├── helpers/sharing.js, references.js           # openCourseLibrary, libraryCard, takenOverRow → nieuwe plek
└── tests/016-unified-course-library/           # nieuw
    ├── tabs.spec.js                            # tabbladen, aantallen, link, terugknop, oude link
    ├── discover.spec.js                        # kaart, Al overgenomen, Bekijken
    ├── filters-and-memory.spec.js              # zoeken, filters, onthouden
    └── narrow-menu.spec.js                     # 375 px, menuknop
```

**Structure Decision**: de bestaande webapplicatie-opbouw. De onderdelen van de nieuwe pagina staan in
`frontend/src/library/`, net zoals de editor in `frontend/src/editor/` staat.

## Complexity Tracking

Geen afwijkingen van de constitution; niets te motiveren.
