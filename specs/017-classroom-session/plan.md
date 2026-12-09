# Implementation Plan: Klassikale les (CMS-kant)

**Branch**: `Development` (feature `017-classroom-session`) | **Date**: 2026-12-09 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/017-classroom-session/spec.md`

## Summary

Het CMS gaat een klassikale les hosten: een Quest start een sessie, de docent leidt hem vanaf een
schoolscherm in het CMS, en meespelers stemmen anoniem met hun telefoon op de vragen van de cursus.
Na de les bewaart het CMS niets.

Technisch:
- **Geen database**: een sessie bestaat alleen in het geheugen van het API-proces (één container,
  één proces). Na het einde, of bij een herstart, is hij weg. Er komt geen migratie en het ERD
  verandert niet (R1).
- **Realtime naar browsers met server-sent events (SSE)**: het schoolscherm en de telefoons houden
  één `EventSource`-verbinding open en krijgen bij elke wijziging de volledige actuele stand.
  Acties (meedoen, stemmen, starten, sluiten) zijn gewone POST-verzoeken. Geen nieuwe dependency (R2).
- **De Quest gebruikt long-polling**: `GET .../class-sessions/:id?after=<revisie>` wacht tot er iets
  verandert (hoogstens 20 s). Gewone HTTP, makkelijk in Unity, binnen 2 s bij een wijziging (R3).
- **Contractuitbreiding als voorstel**: vijf nieuwe endpoints onder `/api/quest/v1/class-sessions`
  in [contracts/quest-api-classroom.md](contracts/quest-api-classroom.md). Pas na afstemming met de
  Quest-app gaat dit naar `specs/007-quest-api/contracts/quest-api.md` (R4).
- **Telefoonpagina als aparte lichte pagina**: een tweede Vite-ingang `join.html` met een kleine
  Vue-app zonder router, Pinia of editor-code; doel < 60 kB JavaScript gzip (R8).
- **Meespelers**: een willekeurige sleutel in een eigen first-party cookie (`Path=/api/class`), dus
  gedeeld tussen tabbladen; geen persoonsgegevens (R5).
- **Misbruik**: een kleine limiter in het geheugen per netwerkadres en per meespeler, ingesteld op
  een hele klas achter één schooladres (R10).
- **nginx**: eigen locations voor de SSE-routes zonder buffering, die `X-Accel-Buffering: no`
  doorgeven zodat ook de webserver van de VPS niet buffert; hogere `worker_connections`. Aan de
  webserver van de VPS verandert niets; meer verbindingen voor de volle schaal staat in de backlog
  (R11, R19).

Zie [research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (ES modules), Node 22 + Express 5 (backend), Vue 3.5 + Vite 6
(frontend) — bestaande stack

**Primary Dependencies**:
- backend: Express, knex (alleen lezen van cursusversies), bestaand; **geen nieuwe dependency**
  (SSE en de limiter zijn een paar tientallen regels eigen code, R2, R10);
- frontend: Vue 3, Vue Router, Pinia, `qrcode-generator` 2.0.4 — bestaand; geen nieuwe dependency.

**Storage**: geen. Sessies, meespelers, stemmen en uitslagen staan alleen in het geheugen van het
API-proces ([data-model.md](data-model.md)). Cursusversies, vragen en antwoorden worden gelezen uit
MariaDB (`CourseVersion`, `CourseStep`, `Answer`), niet gewijzigd.

**Testing**:
- backend: Vitest + supertest (`backend/tests/unit`, `backend/tests/integration`), ook een test die
  een SSE-stroom leest;
- frontend: Vitest + Vue Test Utils (`frontend/tests/`);
- e2e: Playwright (`e2e/tests/017-classroom-session/`) met een nagebootste Quest via de API;
- belasting: een Node-script dat 10 sessies × 40 meespelers nabootst (SC-002, SC-003);
- handmatig: [quickstart.md](quickstart.md), met een echte iPhone en Android-telefoon in productie
  (SC-005).

**Target Platform**: Linux-VPS met Docker Compose (bestaand); schoolscherm in een desktopbrowser;
telefoonpagina in Safari (iOS) en Chrome (Android), laatste twee hoofdversies; Quest via HTTP.

**Project Type**: webapplicatie (frontend + backend) met een API voor de Quest-app

**Performance Goals**: wijzigingen binnen 2 s op alle schermen bij 40 meespelers (SC-002);
10 sessies × 40 meespelers tegelijk zonder merkbare vertraging van de rest van het CMS (SC-003);
telefoonpagina < 60 kB JavaScript gzip.

**Constraints**:
- Niets bewaren na de les; geen persoonsgegevens; geen stemmen te herleiden (FR-050–FR-053).
- Realtime door twee proxies heen: de webserver van de VPS en de nginx van het CMS (FR-037).
- Bestaande Quest-API-endpoints ongewijzigd (FR-036); toevoeging binnen v1.
- Alle code, routes en foutcodes Engels; teksten voor de klant Nederlands (constitutie VI). De
  telefoonpagina heet daarom `/join`, het schoolscherm `/classroom`.

**Scale/Scope**:
- backend: 1 nieuwe module `classroom` (store, service, SSE, limiter, drie route-bestanden);
- frontend: 2 nieuwe views (lijst en schoolscherm), 1 nieuwe ingang `join.html` met een kleine app,
  1 algemeen QR-component (afgesplitst uit `QuestLinkQr.vue`), uitleg over casten op "Quest koppelen";
- nginx: 2 locations en een `nginx.conf`-override; documentatie voor de VPS.

Er zijn geen open NEEDS CLARIFICATION-punten (zie research R1–R20).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Toets | Status |
| --- | --- | --- |
| I. Vaste technologiestack | Vue-frontend, Express-backend in ES modules, MariaDB alleen gelezen. SSE en de limiter zijn eigen code; geen nieuwe taal, framework of database | ✅ |
| II. Docker op één VPS | Geen nieuwe container of externe dienst (geen pub/sub, geen Redis). Opslag in het geheugen kan omdat er één API-proces is op één VPS (R1); geen persistente data, dus geen volume nodig | ✅ |
| III. Video's via nginx | Niet geraakt; er gaan geen videobytes door de sessie. Meekijken loopt via de castfunctie van de Quest | ✅ |
| IV. Geen geheimen in git | Geen nieuwe geheimen. Nieuwe instellingen (`TRUST_PROXY_HOPS`, limieten) met standaardwaarden in `.env.example` zonder echte waarden. De koppelcode komt niet in logs (bestaande regel); sessie-id's en meespelersleutels ook niet | ✅ |
| V. Zachte verwijdering | Niet van toepassing: er worden geen video's of cursussen verwijderd. Sessies zijn tijdelijke geheugenobjecten zonder `deletedAt` (bewust: de spec eist dat er niets blijft, FR-052) | ✅ |
| VI. Taalconventies | Code, routes (`/join`, `/classroom`, `/api/class`, `/api/quest/v1/class-sessions`) en foutcodes Engels; teksten op schermen en `message` in fouten Nederlands ([contracts/ui.md](contracts/ui.md)); documentatie Nederlands | ✅ |
| Bronnen en domeinregels | FR-20 en FR-11-VR staan in `requirements.docx`. Geen wijziging aan het datamodel, dus geen ERD-wijziging (R1). Afwijking van de spec-formulering: FR-003 ("een Quest heeft hoogstens één sessie") kan het CMS niet afdwingen, want Quests van één organisatie delen de koppelcode; de Quest-app beëindigt zijn oude sessie zelf en een vergeten sessie verloopt na 15 minuten (R6) | ✅ (gemotiveerd) |
| Ontwikkelworkflow | Werk op `Development`; naar `main` via een pull request. Het contract voor de Quest gaat pas naar `quest-api.md` na afstemming | ✅ |

**Na Phase 1**: opnieuw getoetst met data-model, contracten en quickstart; geen nieuwe afwijkingen.
De afwijking bij FR-003 staat ook in [contracts/quest-api-classroom.md](contracts/quest-api-classroom.md).

## Project Structure

### Documentation (this feature)

```text
specs/017-classroom-session/
├── plan.md                         # Dit bestand
├── research.md                     # Phase 0: R1–R20
├── data-model.md                   # Phase 1: geheugenmodel, toestanden, geen DB-wijziging
├── quickstart.md                   # Phase 1: tests en handmatige scenario's
├── contracts/
│   ├── quest-api-classroom.md      # Voorstel uitbreiding Quest-API v1 (af te stemmen)
│   ├── api.md                      # Docent- en telefoon-API + SSE-berichten
│   └── ui.md                       # Schermen, teksten en toestanden; uitleg casten
├── checklists/
│   └── requirements.md
└── tasks.md                        # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── app.js                          # mount /api/quest/v1 (bestaand, + routes), /api/class (vóór
│   │                                   #   de cookie-sessie), /api/organisation/class-sessions
│   ├── config/env.js                   # + TRUST_PROXY_HOPS, CLASSROOM_* limieten
│   ├── lib/
│   │   ├── errors.js                   # + classSessionEnded, classSessionFull, invalidJoinCode, ...
│   │   ├── rateLimiter.js              # NIEUW: vaste vensters in het geheugen (R10)
│   │   └── sse.js                      # NIEUW: headers, heartbeat, schrijven, opruimen (R2)
│   └── modules/classroom/              # NIEUW
│       ├── classroomStore.js           # sessies in het geheugen, codes, opruimen (R1, R7)
│       ├── classroomSession.js         # toestandsmachine: wachtruimte, vraagmoment, uitslag (data-model)
│       ├── classroomService.js         # starten, vraag openen, stemmen, sluiten, einde
│       ├── classroomContent.js         # vragen uit de gespeelde versie laden (R13)
│       ├── classroomViews.js           # momentopnames per rol: Quest, docent, meespeler (R12)
│       ├── questClassroomRoutes.js     # /api/quest/v1/class-sessions (contract)
│       ├── teacherClassroomRoutes.js   # /api/organisation/class-sessions
│       └── participantRoutes.js        # /api/class (telefoon, zonder login)
├── scripts/
│   ├── fake-quest.js                   # NIEUW: Quest nabootsen voor handmatig testen (US1-test)
│   └── classroom-load.js               # NIEUW: belastingtest 10 × 40 (SC-002/003)
└── tests/
    ├── unit/                           # classroomSession, rateLimiter, classroomViews, codes
    └── integration/                    # classroomQuest, classroomTeacher, classroomParticipant,
                                        #   classroomIsolation, classroomPrivacy, classroomSse

frontend/
├── join.html                           # NIEUW: tweede Vite-ingang (R8)
├── vite.config.js                      # build.rollupOptions.input: index.html + join.html
├── src/
│   ├── join/                           # NIEUW: lichte telefoon-app (main.js, JoinApp.vue, states)
│   ├── components/
│   │   ├── QrCode.vue                  # NIEUW: algemene QR (tekst → inline SVG)
│   │   ├── QuestLinkQr.vue             # gebruikt QrCode.vue (gedrag spec 013 ongewijzigd)
│   │   └── CastingHelp.vue             # NIEUW: uitklapblok "Beeld van de Quest op het schoolscherm"
│   ├── api/classroom.js                # NIEUW: docent-API + EventSource
│   ├── lib/classroom.js                # NIEUW: percentages, kleuren/letters, timer met serverklok
│   ├── views/
│   │   ├── ClassroomListView.vue       # NIEUW: /classroom
│   │   ├── ClassroomScreenView.vue     # NIEUW: /classroom/:sessionId (schoolscherm)
│   │   └── QuestLinkView.vue           # + CastingHelp
│   ├── components/OrganisationLayout.vue  # + menu-item "Klassikale les"
│   └── router.js                       # + /classroom, /classroom/:sessionId
└── tests/                              # classroom-lib, screen view, join app, qr-code, casting help

nginx/
├── default.conf, default.prod.conf     # + locations voor SSE en /join (R11, R19)
└── nginx.conf                          # NIEUW: override met worker_connections 4096
frontend/Dockerfile                     # kopieert nginx/nginx.conf
docs/deployment-vps.md                  # notitie: geen deploy tijdens lestijd (R1); niets nieuws voor de VPS-webserver
docs/backlog.md                         # item: meer verbindingen in de VPS-webserver, alleen indien nodig (R19)
e2e/tests/017-classroom-session/        # Playwright: docent + telefoons + nagebootste Quest
```

**Structure Decision**: bestaande webapplicatie-indeling. De klassikale les wordt één nieuwe
backend-module (`modules/classroom`) met drie route-bestanden, één per soort klant (Quest, docent,
telefoon), zodat elk zijn eigen toegangsregel houdt: koppelcode, CMS-sessie of meespelersleutel.
De telefoonpagina is een aparte Vite-ingang zodat hij de zware CMS-bundel niet laadt.

## Complexity Tracking

| Afwijking | Waarom nodig | Eenvoudiger alternatief afgewezen omdat |
| --- | --- | --- |
| Toestand in het geheugen i.p.v. MariaDB | De spec eist dat er na de les niets bewaard blijft; realtime tellen gaat sneller zonder database | Tabellen + opruimjob: meer code, migratie en ERD-wijziging, en gegevens die toch weg moeten |
| Tweede Vite-ingang (`join.html`) | De telefoonpagina moet licht zijn (FR-025) | Een route in de SPA laadt de hele CMS-bundel (editor, vue-flow) op elke telefoon |
| `nginx.conf`-override | 10 × 100 open SSE-verbindingen gaan over de standaard 1024 verbindingen per worker | Minder meespelers toestaan botst met FR-024 en SC-003 |
