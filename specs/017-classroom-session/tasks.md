---
description: "Takenlijst voor de feature Klassikale les (CMS-kant)"
---

# Tasks: Klassikale les (CMS-kant)

**Input**: Design documents from `/specs/017-classroom-session/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/quest-api-classroom.md](contracts/quest-api-classroom.md),
[contracts/api.md](contracts/api.md), [contracts/ui.md](contracts/ui.md), [quickstart.md](quickstart.md)

**Tests**: zoals in de vorige features. Backend met Vitest + supertest (`backend/tests/unit`,
`backend/tests/integration`, helpers `backend/tests/helpers/testApp.js` en `quest.js`), frontend met
Vitest + Vue Test Utils (`frontend/tests/`, `jsonResponse`/`mockSession` uit
`frontend/tests/helpers.js`), e2e met Playwright (`e2e/tests/017-classroom-session/`). Schrijf de
tests vóór de implementatie en controleer dat ze eerst falen.

**Organization**: per user story uit spec.md: US1 (P1), US2 en US3 (P2), US4 en US5 (P3).

**Conventies** (constitutie VI):
- **Engels**: code, bestanden, routes (`/classroom`, `/join`, `/api/class`,
  `/api/organisation/class-sessions`, `/api/quest/v1/class-sessions`), foutcodes, logregels.
- **Nederlands**: alle schermteksten letterlijk uit [contracts/ui.md](contracts/ui.md) en elke
  `message` in een foutrespons letterlijk uit [contracts/api.md](contracts/api.md) /
  [contracts/quest-api-classroom.md](contracts/quest-api-classroom.md).

**Kernregels** (gelden voor elke taak):
- **Niets in de database**: geen migratie, geen nieuwe tabel; alles in `classroomStore` in het
  geheugen (research R1). Alleen lezen uit `CourseVersion`, `CourseStep`, `Answer`.
- **Nooit loggen**: geen sessiecode, sessie-id, meespelersleutel, koppelcode of IP in `console.*`,
  ook niet in `catch` (research R20).
- **Per rol filteren op de server**: Quest-, docent- en meespeler-momentopname komen alleen uit
  `classroomViews.js`; telefoons krijgen tijdens een open vraag geen tellingen (research R12).
- **Organisatie nooit uit invoer**: Quest via `getQuestOrganisationId(req)`, docent via
  `getOrganisationId(req)`; een sessie van een andere organisatie geeft `404 not_found`.
- **Volledige momentopnames, geen deltas** bij SSE en long-poll (research R2, R3).

**Bestaande code**: `backend/src/app.js` (mount-volgorde), `backend/src/middleware/requireQuest.js`,
`backend/src/middleware/requireOrganisation.js`, `backend/src/lib/errors.js` (`AppError`),
`backend/src/lib/codes.js`, `backend/src/modules/quest/questCatalog.js` (`questLiveVersions`),
`backend/src/config/env.js`, `frontend/src/components/QuestLinkQr.vue`,
`frontend/src/views/QuestLinkView.vue`, `frontend/src/components/OrganisationLayout.vue`,
`frontend/src/router.js`, `frontend/src/api/client.js`, `nginx/default.conf`,
`nginx/default.prod.conf`, `frontend/Dockerfile`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: kan parallel (andere bestanden, geen afhankelijkheid van open taken)
- **[Story]**: US1–US5 uit spec.md

---

## Phase 1: Setup

- [X] T001 Voeg aan `backend/src/config/env.js` toe (met standaardwaarden, `positiveInteger` zoals de bestaande instellingen): `TRUST_PROXY_HOPS` (standaard 1), `CLASSROOM_MAX_PARTICIPANTS` (100), `CLASSROOM_MAX_OPEN_SESSIONS_PER_ORG` (10), `CLASSROOM_STARTS_PER_HOUR_PER_ORG` (30), `CLASSROOM_JOINS_PER_MINUTE_PER_IP` (150), `CLASSROOM_BAD_CODES_PER_MINUTE_PER_IP` (20), `CLASSROOM_VOTES_PER_MINUTE` (20), `CLASSROOM_QUEST_IDLE_MINUTES` (15), `CLASSROOM_MAX_HOURS` (3); en dezelfde sleutels zonder waarde in `.env.example` en `.env.prod.example` (in `.env.prod.example` een opmerking dat `TRUST_PROXY_HOPS=2` op de VPS hoort, research R10)
- [X] T002 Zet in `backend/src/app.js` direct na `app.disable('x-powered-by')`: `app.set('trust proxy', config.TRUST_PROXY_HOPS)` met een korte opmerking (lokaal nginx = 1 hop; VPS-webserver + nginx = 2, research R10)
- [X] T003 [P] Maak de lege map `e2e/tests/017-classroom-session/` met `helpers.js` dat `fakeQuest(request, { linkCode, courseId, versionNumber })` exporteert: functies `start()`, `state(after)`, `openQuestion(stepId)`, `answer(answerId)`, `end()` die de endpoints uit [contracts/quest-api-classroom.md](contracts/quest-api-classroom.md) aanroepen met `Authorization: Bearer <linkCode>` (research R16)

---

## Phase 2: Foundational (blokkeert alle user stories)

### Tests eerst

- [X] T004 [P] Unit-test `backend/tests/unit/rateLimiter.test.js`: vast venster van 1 minuut met nagebootste klok; `hit(key)` geeft `true` tot de grens en daarna `false`; na het venster weer `true`; oude sleutels worden opgeruimd (de `Map` is leeg na het venster)
- [X] T005 [P] Unit-test `backend/tests/unit/classroomSession.test.js` (alleen toestanden, geen I/O, nagebootste klok): nieuwe sessie heeft `status = 'lobby'`, `votingSeconds = 30`, `revision = 0`; `start()` → `'started'` en `revision` +1, tweede `start()` gooit `class_session_already_started`; `openQuestion()` in `'lobby'` gooit `class_session_not_started`; `join()` tot 100 meespelers, de 101e gooit `class_session_full`; elke wijziging verhoogt `revision`
- [X] T006 [P] Unit-test `backend/tests/unit/classroomCodes.test.js`: `generateSessionCode()` geeft altijd 6 cijfers (ook met voorloopnullen, bijv. bij een gemockte `randomInt` van 42 → `"000042"`); `generateSessionId()` geeft 22 tekens `[A-Za-z0-9_-]`; `normalizeSessionCode(" 482 913 ")` → `"482913"`, iets anders dan 6 cijfers → `''`
- [X] T007 [P] Unit-test `backend/tests/unit/sse.test.js`: `openStream(res)` zet `Content-Type: text/event-stream`, `Cache-Control: no-cache, no-transform`, `X-Accel-Buffering: no` en schrijft `retry: 2000`; `sendEvent(res, 'state', data)` schrijft `event: state\ndata: <json>\n\n`; elke 15 s `: ping\n\n` (nagebootste timers); bij `close` van de request stopt de heartbeat
- [X] T008 [P] Integratietest `backend/tests/integration/classroomContent.test.js`: met `publishedCourse()` uit `backend/tests/helpers/quest.js` laadt `loadClassroomContent(organisationId, courseId, versionNumber)` de vragen (`stepId`, `text`, `feedback`, antwoorden in `sortOrder` met `letter` A–D en `isCorrect`); een oudere gepubliceerde versie mag; een hogere `versionNumber` dan de Quest ziet, een concept (`publishedAt` leeg), een cursus van een andere organisatie of een niet-bestaande cursus → `404 not_found` (research R13)

### Implementatie

- [X] T009 [P] Voeg aan `backend/src/lib/errors.js` fabrieksfuncties toe met de codes en Nederlandse meldingen uit [contracts/api.md](contracts/api.md) en [contracts/quest-api-classroom.md](contracts/quest-api-classroom.md): `classSessionEnded` (410), `classSessionNotStarted` (409), `classSessionAlreadyStarted` (409), `questionNotOpen` (409), `alreadyVoted` (409), `invalidQuestion` (422), `invalidAnswer` (422), `tooManyClassSessions` (429), `classSessionNotFound` (404, "Deze les bestaat niet of is afgelopen. Controleer de code."), `classSessionFull` (409, "Deze les is vol."), `tooManyAttempts` (429, "Te veel pogingen. Probeer het over een minuut opnieuw."), `notJoined` (401)
- [X] T010 [P] Maak `backend/src/lib/rateLimiter.js`: `createRateLimiter({ limit, windowMs, now = Date.now })` met `hit(key)` (vaste vensters, `Map`, verlopen sleutels opruimen bij elke aanroep en elke minuut) — laat T004 slagen
- [X] T011 [P] Maak `backend/src/lib/sse.js`: `openStream(req, res)`, `sendEvent(res, event, data)`, heartbeat `: ping` elke 15 s, `res.flushHeaders()`, opruimen bij `req.on('close')`; `req.setTimeout(0)` op de stroom (research R2, R11) — laat T007 slagen
- [X] T012 [P] Voeg aan `backend/src/lib/codes.js` toe: `generateSessionCode()` (`crypto.randomInt(0, 1_000_000)`, `padStart(6, '0')`), `generateSessionId()` (`crypto.randomBytes(16).toString('base64url')`), `generateParticipantToken()` (`randomBytes(24)`), `normalizeSessionCode(value)` (alle spaties weg; alleen `/^\d{6}$/` geldig) en `isValidSessionId(value)` (`/^[A-Za-z0-9_-]{22}$/`) — laat T006 slagen
- [X] T013 Maak `backend/src/modules/classroom/classroomContent.js`: `loadClassroomContent(organisationId, courseId, versionNumber)` volgens research R13 (zichtbaarheid via `questLiveVersions`, versie `publishedAt` gevuld en `versionNumber` ≤ de zichtbare versie, alleen `CourseStep.stepType = 'question'` met hun `Answer`-rijen in `sortOrder`); geeft `{ courseId, versionNumber, courseName, questions: Map<stepId, { stepId, text, feedback, answers: [{ id, text, isCorrect, letter }] }> }` — laat T008 slagen
- [X] T014 Maak `backend/src/modules/classroom/classroomSession.js`: klasse/factory voor één `ClassSession` met de velden uit [data-model.md](data-model.md) (`id`, `code`, `organisationId`, `courseId`, `versionNumber`, `courseName`, `questions`, `status: 'lobby' | 'started'`, `votingSeconds` "15 | 30 | 45 | 60, standaard 30", `createdAt`, `startedAt`, `lastQuestContactAt`, `revision`, `participants`, `moments`, `peakParticipants`), zonder I/O en met injecteerbare klok; methoden `start()`, `join(token)` (hoogstens `CLASSROOM_MAX_PARTICIPANTS`), `touchQuest()`, `bump()` (revision +1 en wachtende luisteraars wekken) — laat T005 slagen (vraagmomenten volgen in US1)
- [X] T015 Maak `backend/src/modules/classroom/classroomStore.js`: `byId: Map`, `byCode: Map`; `create({ organisationId, content })` (unieke code opnieuw trekken bij botsing, research R7), `get(id)`, `getByCode(code)`, `listByOrganisation(organisationId)`, `remove(id)`; luisteraars per sessie (`subscribe(id, fn)`) en een samengevoegde uitzending hoogstens elke 250 ms per sessie (research R11); `waitForRevision(id, after, timeoutMs)` voor long-polling (research R3); `resetForTests()`
- [X] T016 Maak `backend/src/modules/classroom/classroomViews.js` met `questView(session)`, `teacherView(session)`, `participantView(session, token)` in de vorm van [contracts/quest-api-classroom.md](contracts/quest-api-classroom.md) en [contracts/api.md](contracts/api.md); voorlopig voor `status` en meespelertellingen (vraagvelden volgen in US1); `serverTime` in elke momentopname
- [X] T017 Maak de drie routerbestanden leeg aan en mount ze in `backend/src/app.js`: `questClassroomRoutes.js` op `/api/quest/v1/class-sessions` **vóór** `questRoutes` maar na `express.json({ limit: '10kb' })` en achter `requireQuest`; `participantRoutes.js` op `/api/class` met `express.json({ limit: '2kb' })` en `cookieParser()` **vóór** de regel met `csrf, session` (eigen CSRF-regel: schrijfverzoeken MUST `X-Requested-With: class` hebben, anders `403 csrf_header_missing`); `teacherClassroomRoutes.js` op `/api/organisation/class-sessions` binnen de bestaande `requireOrganisation`-mount. Unieke routes onder elk prefix geven JSON-404 via `notFoundHandler`
- [X] T018 [P] Splits `frontend/src/components/QrCode.vue` af uit `frontend/src/components/QuestLinkQr.vue`: props `text` (string), `mode` (`'Byte'` standaard of `'Alphanumeric'`), `modulePx` (standaard 12), `label` (aria-label); zelfde inline-SVG-tekening (witte `<rect>`, `QUIET_ZONE` 4, `shape-rendering="crispEdges"`, `role="img"`, geen `v-html`/`data:`/canvas). `QuestLinkQr.vue` gebruikt `QrCode` met `'LIFEGUARDVR:' + code`, `mode="Alphanumeric"` en `label="QR-code van de koppelcode"`; de bestaande `frontend/tests/quest-link-qr.test.js` MUST ongewijzigd slagen; nieuwe test `frontend/tests/qr-code.test.js` voor een URL in bytemodus
- [X] T019 [P] Maak de tweede Vite-ingang: `frontend/join.html` (eigen `<title>LifeGuard VR – Meedoen</title>`, `lang="nl"`, viewport-meta, `<div id="join">`, script `/src/join/main.js`), `frontend/src/join/main.js` (alleen `createApp(JoinApp).mount('#join')` en `./join.css`, geen router/Pinia/vue-flow), een lege `frontend/src/join/JoinApp.vue` en `frontend/src/join/join.css`; in `frontend/vite.config.js` `build.rollupOptions.input = { main: 'index.html', join: 'join.html' }` en in de dev-server een middleware/rewrite zodat `/join` en `/join/<code>` `join.html` serveren (research R8)
- [X] T020 [P] nginx: voeg aan **zowel** `nginx/default.conf` **als** `nginx/default.prod.conf` (gelijk houden) toe, vóór `location /api/`: de SSE-location uit research R19 (regex `^/api/(class/sessions/[^/]+/events|organisation/class-sessions/[^/]+/events)$`, `proxy_http_version 1.1`, `proxy_set_header Connection ""`, `proxy_buffering off`, `proxy_cache off`, `proxy_read_timeout 120s`, `proxy_pass_header X-Accel-Buffering`, plus de bestaande `Host`/`X-Forwarded-*`-headers), en `location = /join { try_files /join.html =404; }` en `location ^~ /join/ { try_files /join.html =404; }`; maak `nginx/nginx.conf` (kopie van de standaard nginx.conf van `nginx:stable-alpine` met `worker_connections 4096`) en kopieer die in `frontend/Dockerfile` naar `/etc/nginx/nginx.conf` (research R11)

**Checkpoint**: backend-tests van Phase 2 groen; `npm --prefix frontend run build` maakt `dist/join.html`.

---

## Phase 3: User Story 1 — Klassikaal stemmen op een vraag (Priority: P1) 🎯 MVP

**Goal**: Quest start een sessie, docent opent het schoolscherm en start de les, telefoons doen mee
en stemmen, de uitslag gaat naar alle schermen en de Quest, de keuze van de speler wordt getoond.

**Independent Test**: met `backend/scripts/fake-quest.js`: sessie starten, schoolscherm openen,
drie browsers doen mee, "Les starten", vraag openen, stemmen, "Stemmen sluiten", percentages
controleren op schoolscherm, telefoons en in het antwoord aan de nagebootste Quest; antwoord kiezen
→ goed antwoord en keuze zichtbaar (quickstart Q1–Q9, Q11).

### Tests eerst

- [X] T021 [P] [US1] Breid `backend/tests/unit/classroomSession.test.js` uit met vraagmomenten: `openQuestion(stepId)` maakt een moment `phase: 'open'` met `closesAt = openedAt + votingSeconds`; onbekende `stepId` → `invalid_question`; een nieuwe vraag sluit een open moment eerst (`closedBy: 'next_question'`); `vote(token, answerId)` alleen in `'open'`, tweede stem → `already_voted` (eerste keuze telt, FR-023), antwoord van een andere vraag → `invalid_answer`, na sluiten → `question_not_open`; timer sluit (`closedBy: 'timer'`); `playerAnswer(answerId)` in `'open'` sluit eerst (`closedBy: 'player'`, FR-028) en zet daarna `phase: 'answered'`, in `'answered'` → `question_not_open`; dezelfde vraag twee keer geeft twee momenten (`index` 1, 2)
- [X] T022 [P] [US1] Unit-test `backend/tests/unit/classroomResults.test.js`: percentages met de grootste-restmethode tellen op tot 100 (bijv. 1/1/1 → 34/33/33; 15/6 → 71/29); geen stemmen → `results: null`; `percentCorrect` = % stemmen op een goed antwoord, `null` als niemand stemde of geen antwoord goed is; meer goede antwoorden tellen samen (research R12)
- [X] T023 [P] [US1] Unit-test `backend/tests/unit/classroomViews.test.js`: meespeler-momentopname tijdens `'open'` bevat **geen** `results`, `votedCount`, `eligibleCount`, `isCorrect`, `feedback` of keuzes van anderen, wel `myAnswerId`; na `'closed'` alleen `percent` per antwoord; `correctAnswerIds`, `playerAnswerId`, `feedback` alleen bij `'answered'`; docent-momentopname bevat nooit tokens of wie wat koos (FR-051); Quest-momentopname heeft `remainingMs` en `results` per `answerId` pas na sluiten
- [X] T024 [P] [US1] Integratietest `backend/tests/integration/classroomQuest.test.js` (supertest op `/api/quest/v1/class-sessions`): `POST` → `201` met `status: 'lobby'`, 6-cijferige `code`, 22-tekens `id`; zonder/onbekende Bearer → `401 relink_required`; cursus niet zichtbaar → `404`; `GET` zonder `after` direct, met `after` gelijk aan de huidige revisie wacht en antwoordt binnen 2 s nadat de docent "Les starten" doet (`status: 'started'`), en na 20 s zonder wijziging met dezelfde revisie (nagebootste klok of korte test-time-out via env); `POST .../questions` in lobby → `409 class_session_not_started`; na start `201 phase: 'open'`; `POST .../questions/current/player-answer` → `200 phase: 'answered'`; sessie van andere organisatie → `404`; id met verkeerde vorm → `404`; 11e open sessie van één organisatie → `429 too_many_class_sessions`
- [X] T025 [P] [US1] Integratietest `backend/tests/integration/classroomParticipant.test.js` (supertest op `/api/class`): `POST /join` met juiste code → `{ sessionId }` en cookie `cls_p` met `HttpOnly`, `SameSite=Strict`, `Path=/api/class`; nogmaals joinen met dezelfde cookie → zelfde meespeler (aantal blijft 1, FR-026); foute code, verkeerde vorm en beëindigde sessie geven allemaal **dezelfde** `404 class_session_not_found`; 101e meespeler → `409 class_session_full`; 21e foute code van hetzelfde adres in een minuut → `429 too_many_attempts`, terwijl 150 juiste joins van één adres slagen; schrijven zonder `X-Requested-With: class` → `403`; stemmen: `201`, tweede stem `409 already_voted`, zonder cookie `401 not_joined`, geen open vraag `409 question_not_open`; body > 2 kB → `413`
- [X] T026 [P] [US1] Integratietest `backend/tests/integration/classroomTeacher.test.js` (ingelogde organisatie-agent): `GET /api/organisation/class-sessions` toont alleen eigen lopende sessies (andere organisatie ziet niets, FR-010); `GET /:id` geeft de docent-momentopname; `POST /:id/start` → `started`, tweede keer `409 class_session_already_started`; `POST /:id/close-voting` sluit (`closedBy: 'teacher'`), zonder open moment `409 question_not_open`; zonder CSRF-header → `403`; niet ingelogd → `401`
- [X] T027 [P] [US1] Integratietest `backend/tests/integration/classroomSse.test.js`: een echte HTTP-server (`app.listen(0)`) en `http.get` op `/api/class/sessions/:id/events` met de cookie: eerste bericht is `event: state` met de meespeler-momentopname; na `start` en `openQuestion` komen nieuwe `state`-berichten binnen 2 s; tien stemmen binnen 100 ms geven hoogstens 2 uitzendingen (samenvoegen, research R11); zonder cookie → `event: ended` met `reason: 'not_joined'`; idem voor de docent-stroom `/api/organisation/class-sessions/:id/events`

### Implementatie backend

- [X] T028 [US1] Breid `backend/src/modules/classroom/classroomSession.js` uit met vraagmomenten volgens [data-model.md](data-model.md) (`index`, `stepId`, `phase: 'open' | 'closed' | 'answered'`, `openedAt`, `closesAt`, `closedAt`, `closedBy: 'timer' | 'teacher' | 'player' | 'next_question' | 'session_end'`, `votes: Map<token, answerId>`, `votedCount`, `eligibleCount`, `results`, `percentCorrect`, `playerAnswerId`) en de methoden `openQuestion(stepId)`, `vote(token, answerId)`, `closeVoting(by)`, `playerAnswer(answerId)`; de sluittimer met `setTimeout` (opruimen bij sluiten); "y" = meespelers met `lastSeenAt` < 30 s geleden of een open stroom — laat T021 slagen
- [X] T029 [US1] Maak `backend/src/modules/classroom/classroomResults.js` met `computeResults(question, votes)` (grootste-restmethode, `null` zonder stemmen) en `percentCorrect(...)`; gebruikt door `closeVoting` — laat T022 slagen
- [X] T030 [US1] Vul `backend/src/modules/classroom/classroomViews.js` aan met alle vraagvelden per rol precies volgens [contracts/api.md](contracts/api.md) ("Momentopname docent", "Momentopname meespeler") en [contracts/quest-api-classroom.md](contracts/quest-api-classroom.md) (`GET /class-sessions/:sessionId`); meespeler: `question: null` als er geen moment is of het laatste al 10 s `'answered'` is — laat T023 slagen
- [X] T031 [US1] Maak `backend/src/modules/classroom/classroomService.js`: `startSession(organisationId, { courseId, versionNumber })` (validatie: beide positieve gehele getallen, anders `400 validation_failed`; limieten per organisatie uit T001; `loadClassroomContent`; `store.create`), `getForQuest(organisationId, id, after)` (long-poll ≤ 20 s, `touchQuest`), `openQuestion`, `playerAnswer`, `startLesson(organisationId, id)`, `closeVoting(organisationId, id)`, `join(code, existingToken)`, `vote(id, token, answerId)`; een sessie van een andere organisatie of onbekend → `notFound()`; uit de Quest-routes een onbekende/beëindigde sessie met geldig id → `410 class_session_ended`; logregel bij start zonder codes of id's (research R20)
- [X] T032 [US1] Implementeer `backend/src/modules/classroom/questClassroomRoutes.js`: `POST /`, `GET /:sessionId` (query `after` als niet-negatief geheel getal, anders genegeerd), `POST /:sessionId/questions` (`{ stepId }`), `POST /:sessionId/questions/current/player-answer` (`{ answerId }`); `isValidSessionId` anders `404`; statuscodes uit [contracts/quest-api-classroom.md](contracts/quest-api-classroom.md) — laat T024 slagen (behalve `DELETE`, US2)
- [X] T033 [US1] Implementeer `backend/src/modules/classroom/participantRoutes.js`: `POST /join` (limiter per `req.ip` voor joins en foute codes, cookie `cls_p` met `httpOnly`, `sameSite: 'strict'`, `secure: config.COOKIE_SECURE`, `path: '/api/class'`, geen `maxAge`), `GET /sessions/:sessionId/events` (SSE via `lib/sse.js`, eerst momentopname, dan bij elke uitzending; hoogstens 5 open stromen per meespeler; `lastSeenAt` bijwerken), `POST /sessions/:sessionId/votes` (limiter per meespeler) — laat T025 en het meespelerdeel van T027 slagen
- [X] T034 [US1] Implementeer `backend/src/modules/classroom/teacherClassroomRoutes.js`: `GET /`, `GET /:sessionId`, `GET /:sessionId/events` (SSE met docent-momentopname), `POST /:sessionId/start`, `POST /:sessionId/close-voting`; organisatie via `getOrganisationId(req)` — laat T026 en het docentdeel van T027 slagen
- [X] T035 [P] [US1] Maak `backend/scripts/fake-quest.js` (Node, geen dependency, `fetch` met `--base`, `--link-code`, `--course`, `--version`; voor lokaal `NODE_TLS_REJECT_UNAUTHORIZED=0` uitleggen in de help-tekst): start een sessie, toont de code, long-pollt en print elke nieuwe stand; toetsen `q` (volgende vraag uit `GET /courses/:courseId` openen), `a`/`b`/`c`/`d` (antwoord kiezen), `e` (beëindigen), `p` (40 s pauze, voor FR-015) — research R16; de koppelcode MUST NOT geprint worden

### Implementatie frontend

- [X] T036 [P] [US1] Maak `frontend/src/lib/classroom.js`: `ANSWER_STYLES` (A rood `#D62828` driehoek, B blauw `#1D4ED8` ruit, C geel `#E9A800` met donkere tekst cirkel, D groen `#15803D` vierkant, uit [contracts/ui.md](contracts/ui.md)), `formatCode('482913')` → `'482 913'`, `remainingSeconds(closesAt, serverTime, receivedAt, now)` (klokverschil, research R14), `formatTimer(s)` → `'0:24'`; test `frontend/tests/classroom-lib.test.js`
- [X] T037 [P] [US1] Maak `frontend/src/api/classroom.js`: `listClassSessions()`, `getClassSession(id)`, `startLesson(id)`, `closeVoting(id)`, `openClassSessionEvents(id, { onState, onEnded, onError })` (wrapper om `EventSource` op `/api/organisation/class-sessions/:id/events`, luistert naar `state` en `ended`, geeft `close()` terug); schrijfverzoeken via de bestaande `api()` uit `frontend/src/api/client.js`
- [X] T038 [US1] Maak `frontend/src/views/ClassroomListView.vue` volgens [contracts/ui.md](contracts/ui.md) "`/classroom` — lijst" (lege toestand met tekst en link naar `/quest#casten`, één sessie → `router.replace('/classroom/:id')`, meerdere → kaarten met cursusnaam, "Gestart om …", "Code 482 913", aantal, knop "Openen" en de uitleg; verversen elke 5 s, stoppen bij `onUnmounted`); test `frontend/tests/classroom-list-view.test.js`
- [X] T039 [US1] Maak `frontend/src/views/ClassroomScreenView.vue` (prop `sessionId`) volgens [contracts/ui.md](contracts/ui.md) "`/classroom/:sessionId` — schoolscherm" voor de toestanden Wachtruimte (grote `QrCode` met `${location.origin}/join/${code}`, ≈ 35% van de schermhoogte; "Scan de QR-code of ga naar **<host>/join** en typ de code:"; teller; knop "Les starten"), Geen vraag (met kleine QR-code en code in de hoek), Vraag open (vraagtekst ≥ 40 px, antwoordvlakken met letter/vorm/tekst, timer, "**x van y** hebben gestemd" / "Iedereen heeft gestemd", "De speler wacht tot de stemming sluit.", knop "Stemmen sluiten", geen tussenstand), Gesloten (balken "71% · 15 stemmen" of "Niemand heeft gestemd.", "De speler kiest nu een antwoord in de bril."), Beantwoord (vinkje "Goed", "Gekozen door de speler", feedback-kader); knop "Schermvullend" (Fullscreen API); `409 question_not_open` op "Stemmen sluiten" stil negeren; elke 5 min `GET /api/auth/me` zolang open (research R9); test `frontend/tests/classroom-screen-view.test.js` met een nagebootste `EventSource`
- [X] T040 [US1] Voeg routes toe in `frontend/src/router.js` onder de organisatie-layout: `{ path: 'classroom', component: ClassroomListView }`, `{ path: 'classroom/:sessionId', component: ClassroomScreenView, props: true }`; en het menu-item "Klassikale les" (`to="/classroom"`) tussen "Videobibliotheek" en "Huisstijl" in **beide** menu's van `frontend/src/components/OrganisationLayout.vue`; werk `frontend/tests/router.test.js` en `frontend/tests/organisation-layout.test.js` bij
- [X] T041 [US1] Bouw de telefoon-app in `frontend/src/join/`: `JoinApp.vue` (leest de code uit `location.pathname` `/join/<code>`; `POST /api/class/join` met `X-Requested-With: class`; `EventSource('/api/class/sessions/:id/events')`; stemmen met `POST .../votes`), en per toestand een klein component (`CodeEntry.vue`, `WaitingState.vue`, `AnswerButtons.vue`, `ResultView.vue`) met de teksten uit [contracts/ui.md](contracts/ui.md) "`/join` — telefoonpagina" voor: Code invoeren (`inputmode="numeric"`, `autocomplete="off"`), Bezig, Wachtruimte, Geen vraag ("Kijk mee…"), Vraag open (2 knoppen onder elkaar, 3–4 in 2×2, samen schermvullend, kleur + letter + vorm + tekst, kleine timer), Gestemd (keuze groot, rest grijs en uitgeschakeld, "Je stem is ontvangen" pas na `201`), Gesloten, Beantwoord ("Jij had het goed!" / "Helaas, dat was niet goed."), Les vol, Afgelopen, balk "Verbinding maken…"; vaste voettekst "Meedoen is anoniem. We bewaren niets van jou."; stijl in `join.css` met `ANSWER_STYLES` uit `frontend/src/lib/classroom.js` (geen andere CMS-imports); test `frontend/tests/join-app.test.js`
- [X] T042 [US1] Playwright `e2e/tests/017-classroom-session/vote.spec.js`: met `fakeQuest` uit T003 een sessie starten; docent (ingelogde organisatie) opent `/classroom` en komt direct op het schoolscherm; twee extra browsercontexten openen `/join/<code>`; teller 2; "Les starten" → nagebootste Quest ziet `started`; vraag openen → knoppen op telefoons, "0 van 2"; beide stemmen; "Stemmen sluiten" → percentages op schoolscherm en telefoons en in `fakeQuest.state()`; `answer()` → "Goed" en "Gekozen door de speler" zichtbaar; tweede keuze op een telefoon kan niet

**Checkpoint**: US1 volledig: quickstart Q1–Q9 en Q11 slagen met de nagebootste Quest.

---

## Phase 4: User Story 2 — Eindoverzicht en afsluiten van de les (Priority: P2)

**Goal**: aan het eind toont het schoolscherm per vraag het percentage goed en de keuze van de
speler; daarna bestaat de sessie niet meer.

**Independent Test**: sessie met drie vraagmomenten, `DELETE` vanaf de nagebootste Quest →
eindoverzicht op het schoolscherm, "De les is afgelopen" op de telefoons, sessiecode geweigerd;
herladen van het schoolscherm → "Deze les is afgelopen." (quickstart Q13, Q14).

- [X] T043 [P] [US2] Integratietest `backend/tests/integration/classroomEnd.test.js`: Quest `DELETE` → `204`, tweede keer `410`; docent `POST /:id/end` → `200` met `summary` (per moment `momentIndex`, `text`, `percentCorrect` (`null` bij geen stemmen of geen goed antwoord), `playerAnswerLetter` (`null` als de speler niet koos), `playerCorrect`); open SSE-stromen krijgen `event: ended` (docent met `summary`, meespeler zonder) en worden gesloten; daarna: `GET /:id` docent → `404`, Quest-verzoeken → `410 class_session_ended`, join met de code → `404 class_session_not_found`, `store.get(id)` → `undefined` (FR-052)
- [X] T044 [P] [US2] Unit-test in `backend/tests/unit/classroomSession.test.js`: `end(reason)` sluit een open moment (`closedBy: 'session_end'`), stopt alle timers en geeft het eindoverzicht in speelvolgorde
- [X] T045 [US2] Implementeer `end(reason)` in `backend/src/modules/classroom/classroomSession.js`, `endSession(id, reason)` in `classroomService.js` (laatste uitzending `ended`, stromen sluiten, `store.remove`, logregel "class session ended" met organisatie-id, aantal momenten en `peakParticipants`, research R20) en de routes `DELETE /:sessionId` in `questClassroomRoutes.js` en `POST /:sessionId/end` in `teacherClassroomRoutes.js` — laat T043 en T044 slagen
- [X] T046 [US2] Voeg aan `frontend/src/views/ClassroomScreenView.vue` toe: knop "Les beëindigen" (klein, rechtsboven) met `confirmDialog` uit `frontend/src/lib/ui.js` en de teksten uit [contracts/ui.md](contracts/ui.md); bij `ended` de toestand "Afgelopen" met de tabel "Vraag · Klas goed · Speler" ("64%", "–", "geen goed antwoord"; "A · goed", "B · fout", "–") en "Dit overzicht wordt niet bewaard. Als je deze pagina sluit, is het weg."; bij openen na het einde (`404` of `ended` met `summary: null`) "Deze les is afgelopen." met link naar `/classroom`; tests in `frontend/tests/classroom-screen-view.test.js`
- [X] T047 [US2] Voeg aan de telefoon-app (`frontend/src/join/JoinApp.vue`) de toestand "De les is afgelopen. Bedankt voor het meedoen!" toe bij `event: ended`, zonder herverbinden; test in `frontend/tests/join-app.test.js`
- [X] T048 [US2] Playwright `e2e/tests/017-classroom-session/end.spec.js`: drie vraagmomenten (één zonder stemmen), `fakeQuest.end()` → eindoverzicht met drie regels en "–"; telefoon toont afgelopen; nieuwe telefoon met dezelfde code krijgt de foutmelding; herladen schoolscherm → "Deze les is afgelopen."

**Checkpoint**: US2: quickstart Q13 en Q14 slagen.

---

## Phase 5: User Story 3 — Docent bedient het vraagmoment (Priority: P2)

**Goal**: de docent kiest de stemtijd en sluit eerder.

**Independent Test**: stemtijd op 15 zetten, vraag openen → timer begint bij 0:15 en sluit zelf;
volgende vraag sluiten met "Stemmen sluiten" na 3 s (quickstart Q8, Q10).

- [X] T049 [P] [US3] Integratietest in `backend/tests/integration/classroomTeacher.test.js`: `PUT /:id/voting-duration` met `{ seconds: 15 }` → `200`, `votingSeconds: 15`; `{ seconds: 20 }`, tekst of ontbrekend → `400 validation_failed`; een open moment houdt zijn `closesAt`, het volgende moment gebruikt 15 s; twee gelijktijdige `close-voting` → één `200`, één `409 question_not_open`
- [X] T050 [US3] Implementeer `setVotingSeconds(seconds)` ("15 | 30 | 45 | 60") in `classroomSession.js`, `classroomService.js` en de route `PUT /:sessionId/voting-duration` in `teacherClassroomRoutes.js` — laat T049 slagen
- [X] T051 [US3] Voeg aan `frontend/src/views/ClassroomScreenView.vue` de keuze "Stemtijd: 15 · 30 · 45 · 60 sec" toe (knoppengroep, huidige waarde `aria-pressed="true"`), plus `setVotingDuration(id, seconds)` in `frontend/src/api/classroom.js`; tests in `frontend/tests/classroom-screen-view.test.js`

**Checkpoint**: US3: quickstart Q10 slaagt.

---

## Phase 6: User Story 4 — Uitleg over casten op "Quest koppelen" (Priority: P3)

**Goal**: een uitklapblok met stappen voor casten en wat te doen als het niet lukt.

**Independent Test**: open "Quest koppelen": blok "Beeld van de Quest op het schoolscherm" met de
drie delen uit FR-040; link opent in een nieuw tabblad; `/quest#casten` opent het blok; koppelcode
en QR-code van spec 013 werken ongewijzigd (quickstart Q18).

- [X] T052 [P] [US4] Test `frontend/tests/casting-help.test.js`: dicht als standaard, open als `location.hash === '#casten'`; bevat de drie kopjes en alle zinnen uit [contracts/ui.md](contracts/ui.md) "'Quest koppelen' — uitklapblok"; link naar `https://www.oculus.com/casting` met `target="_blank"` en `rel="noopener noreferrer"`; geen vaktermen als "API" of "SSE"
- [X] T053 [US4] Maak `frontend/src/components/CastingHelp.vue` (`<details id="casten">` met `<summary>Beeld van de Quest op het schoolscherm</summary>` en de tekst letterlijk uit [contracts/ui.md](contracts/ui.md)) en plaats hem in `frontend/src/views/QuestLinkView.vue` onder de bestaande uitleg; `frontend/tests/quest-link-view.test.js` MUST blijven slagen — laat T052 slagen
- [ ] T054 [US4] Controleer met een echte Quest (Horizon OS) de menunamen ("Casten", "Computer") en het adres van de castpagina van Meta; pas zo nodig de tekst in `frontend/src/components/CastingHelp.vue` en [contracts/ui.md](contracts/ui.md) aan en noteer de controle met datum in `specs/017-classroom-session/quickstart.md` bij Q18 (research R18)

**Checkpoint**: US4: quickstart Q18 slaagt.

---

## Phase 7: User Story 5 — Verbinding valt weg (Priority: P3)

**Goal**: de les loopt niet vast als de Quest of een telefoon even geen verbinding heeft.

**Independent Test**: nagebootste Quest 40 s pauzeren → melding op het schoolscherm, weg na hervatten;
15 min zonder contact → sessie eindigt zelf (quickstart Q12).

- [X] T055 [P] [US5] Unit-test in `backend/tests/unit/classroomSession.test.js` met nagebootste klok: `questConnected` is `false` na 30 s zonder `touchQuest()` en weer `true` erna (FR-015); `isExpired(now)` is `true` na 15 min zonder Quest-contact (`CLASSROOM_QUEST_IDLE_MINUTES`) of 3 uur na `createdAt` (`CLASSROOM_MAX_HOURS`); een open moment sluit gewoon op de timer zonder Quest
- [X] T056 [P] [US5] Integratietest `backend/tests/integration/classroomExpiry.test.js`: de bewakingsronde van de store (`store.sweep(now)`) eindigt een verlopen sessie zoals in US2 (Quest daarna `410`, docent `404`, SSE `ended`) en zet `questConnected: false` in de docent-momentopname met een uitzending; een meespeler zonder open stroom en 30 s zonder verzoek telt niet meer in `eligibleCount`, zijn stem blijft tellen
- [X] T057 [US5] Implementeer `questConnected`, `isExpired(now)` en `sweep(now)` in `classroomSession.js` en `classroomStore.js`, met een `setInterval` van 30 s (`unref()`) die start bij de eerste sessie en stopt als de store leeg is; verlopen → `endSession(id, 'expired')` — laat T055 en T056 slagen
- [X] T058 [US5] Voeg aan `frontend/src/views/ClassroomScreenView.vue` de gele balk toe als `questConnected === false`: "De bril heeft geen verbinding. De les gaat verder zodra de bril weer verbonden is."; en aan de telefoon-app de balk "Verbinding maken…" bij `EventSource`-fouten (de pagina herstelt zich via de ingebouwde herverbinding, research R2); tests in `frontend/tests/classroom-screen-view.test.js` en `frontend/tests/join-app.test.js`

**Checkpoint**: US5: quickstart Q12 slaagt.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T059 [P] Integratietest `backend/tests/integration/classroomPrivacy.test.js`: vang `console.log`/`console.error` tijdens een hele les (start, join, stemmen, einde, fouten) en controleer dat geen sessiecode, sessie-id, `cls_p`-waarde, koppelcode of IP voorkomt (research R20); controleer dat na het einde `classroomStore` en alle limiter-`Map`s (na het venster) leeg zijn (FR-052); controleer dat er geen query naar een andere tabel dan `CourseVersion`, `CourseStep`, `Answer`, `OrganisationCourse`, `Course` en `Organisation` gaat (knex `query`-event)
- [X] T060 [P] Integratietest `backend/tests/integration/classroomIsolation.test.js`: organisatie B kan met haar eigen koppelcode of CMS-sessie geen sessie van A lezen, starten, sluiten, stemtijd wijzigen of beëindigen (`404`), en ziet hem niet in de lijst
- [X] T061 [P] Maak `backend/scripts/classroom-load.js` (Node, geen dependency): `--sessions` en `--participants`; per sessie een nagebootste Quest en meespelers die joinen, de SSE-stroom lezen (eigen kleine parser) en stemmen; meet p95 van "vraag open" tot ontvangst bij elke meespeler en van "sluiten" tot de uitslag bij de Quest; print een samenvatting en exitcode ≠ 0 als p95 ≥ 2 s of er fouten zijn (SC-002, SC-003)
- [X] T062 [P] Voeg aan `frontend/tests/` een buildcontrole toe (`join-bundle-size.test.js` of een script in `frontend/package.json`) die na `vite build` de gzip-grootte van alle JavaScript die `dist/join.html` laadt optelt en faalt bij ≥ 60 kB (research R8)
- [X] T063 [P] Schrijf in `docs/deployment-vps.md` een korte paragraaf "Klassikale les": niet deployen tijdens lestijd (lopende lessen stoppen bij een herstart, research R1); `TRUST_PROXY_HOPS=2` in `.env` op de VPS; aan de webserver van de VPS hoeft niets te veranderen (research R19), met verwijzing naar het backlog-item "Webserver van de VPS: meer verbindingen voor klassikale lessen"
- [X] T064 [P] Werk `docs/backlog-quest-app.md` bij met een item "Klassikale les (FR-11-VR)" dat verwijst naar [contracts/quest-api-classroom.md](contracts/quest-api-classroom.md) als af te stemmen voorstel, met de samenvatting "Gedrag van de app" daaruit
- [X] T065 Draai de belastingtest lokaal (`node backend/scripts/classroom-load.js --sessions 10 --participants 40`) en noteer het resultaat met datum in `specs/017-classroom-session/quickstart.md` onder "Belasting"; bij p95 ≥ 2 s eerst de oorzaak oplossen
- [ ] T066 Loop quickstart Q1–Q18 handmatig door met twee echte telefoons en noteer de resultaten met datum in `specs/017-classroom-session/quickstart.md`
- [ ] T067 Na de deploy: test in productie volgens quickstart "Productie" (SC-005) met een iPhone en een Android-telefoon en noteer het resultaat; geeft de belastingtest in productie fouten, dan het backlog-item over de VPS-webserver oppakken
- [ ] T068 Na bevestiging door de Quest-app: neem [contracts/quest-api-classroom.md](contracts/quest-api-classroom.md) op in `specs/007-quest-api/contracts/quest-api.md` (nieuwe sectie "Klassikale les", toegevoegd in spec 017) en pas daar zo nodig de CMS-code en tests aan
- [X] T069 Draai `npm --prefix backend run lint`, `npm --prefix frontend run lint`, `npm --prefix backend test`, `npm --prefix frontend test` en de Playwright-tests van 013 en 017; alles groen

---

## Dependencies & Execution Order

### Phases

- **Setup (Phase 1)**: geen afhankelijkheden.
- **Foundational (Phase 2)**: na Setup; blokkeert alle user stories.
- **US1 (Phase 3)**: na Foundational. MVP.
- **US2 (Phase 4)** en **US3 (Phase 5)**: na US1 (ze breiden het schoolscherm, de sessie en de
  routes van US1 uit); onderling onafhankelijk behalve dat beide `ClassroomScreenView.vue` en
  `classroomSession.js` aanraken — niet tegelijk in dezelfde bestanden werken.
- **US4 (Phase 6)**: alleen na Setup; volledig onafhankelijk van US1–US3 (alleen frontend, ander
  bestand). Kan parallel met Phase 2/3.
- **US5 (Phase 7)**: na US2 (gebruikt `endSession`).
- **Polish (Phase 8)**: na de gewenste stories. T067 na de deploy; T068 na bevestiging door de
  Quest-app.

### Binnen een story

Tests → sessie/resultaten/views → service → routes → frontend → e2e.

### Parallel

- Phase 2: T004–T008 samen; daarna T009–T012 en T018–T020 samen.
- US1: T021–T027 samen; T035–T037 samen naast de backend-implementatie.
- US4 kan helemaal naast US1 lopen.
- Polish: T059–T064 samen.

## Parallel Example: User Story 1

```text
Tegelijk (tests):
  T021 classroomSession.test.js   T022 classroomResults.test.js   T023 classroomViews.test.js
  T024 classroomQuest.test.js     T025 classroomParticipant.test.js
  T026 classroomTeacher.test.js   T027 classroomSse.test.js
Tegelijk (los van de backend-routes):
  T035 backend/scripts/fake-quest.js   T036 frontend/src/lib/classroom.js   T037 frontend/src/api/classroom.js
```

## Implementation Strategy

### MVP (alleen US1)

1. Phase 1 en 2.
2. Phase 3 (US1).
3. **Stop en valideer**: quickstart Q1–Q9 en Q11 met de nagebootste Quest en echte telefoons.
   Een les kan zo al gegeven worden, maar zonder US2 en US5 eindigt hij pas bij een herstart van de
   API. Lever US1 daarom niet zonder US2 uit naar productie.

### Daarna

US2 (eindoverzicht en netjes beëindigen) → US3 (stemtijd) → US5 (verbinding weg) → US4 (uitleg
casten; kan ook eerder, het is los werk) → Polish (belasting, privacycontrole, productie, contract
naar `quest-api.md`).
