# Research: Klassikale les (CMS-kant)

Elke keuze heeft de vorm Decision / Rationale / Alternatives considered. Verwijzingen naar FR- en
SC-nummers gaan over [spec.md](spec.md).

## R1 — Waar staat een sessie?

**Decision**: alleen in het geheugen van het API-proces, in een `Map` in `classroomStore.js`. Geen
tabel, geen migratie, geen ERD-wijziging. Bij het einde van een sessie (FR-004) wordt het object
meteen uit de store gehaald; bij een herstart van de API zijn alle sessies weg.

**Rationale**: de spec eist dat er na de les niets bewaard blijft (FR-052, Clarifications); wat er
niet is, hoeft ook niet opgeruimd te worden. Er draait één API-container met één Node-proces op één
VPS (constitutie II, `docker-compose.prod.yml`), dus één geheugen is de waarheid. Tellen en rondsturen
van stemmen gaat zonder databaseverkeer.

Gevolg van een herstart (deploy) tijdens een les: de Quest krijgt `410 class_session_ended` en speelt
verder als gewone cursus (FR-035); telefoons en schoolscherm zien "Deze les is afgelopen". Dit is
aanvaardbaar: deploys gebeuren niet tijdens lestijd (te noemen in `docs/deployment-vps.md`).

**Alternatives considered**: MariaDB-tabellen met opruimjob (veel meer code, migratie en ERD voor
gegevens die direct weg moeten; elke stem een schrijfactie); Redis (nieuwe container, botst met
constitutie I/II).

## R2 — Realtime naar het schoolscherm en de telefoons

**Decision**: server-sent events (SSE) via `EventSource`, met eigen code in `lib/sse.js`:
- headers `Content-Type: text/event-stream`, `Cache-Control: no-cache, no-transform`,
  `X-Accel-Buffering: no`; `res.flushHeaders()`;
- elk bericht is `event: state` met de **volledige momentopname** voor die rol (R12), geen deltas;
- elke 15 s een commentaarregel (`: ping`) als heartbeat, zodat proxies de verbinding niet sluiten;
- bij (her)verbinden stuurt de server direct de actuele momentopname (FR-017, FR-026);
- de browser verbindt zelf opnieuw (`retry: 2000`).

Acties gaan als gewone `POST` (meedoen, stemmen, starten, sluiten, stemtijd, beëindigen).

**Rationale**: de stroom is eenrichtingsverkeer (server → browser); acties zijn zeldzaam. SSE is
gewone HTTP/1.1, werkt door nginx zonder upgrade-headers, herstelt zichzelf in de browser en vraagt
geen dependency. Volledige momentopnames maken herverbinden en gemiste berichten onschadelijk.

**Alternatives considered**: WebSockets met `ws` (nieuwe dependency, upgrade-config in beide
proxies, eigen herverbindlogica; tweerichting is niet nodig); polling elke seconde door 100 telefoons
(4000 verzoeken per minuut per sessie, meer last en trager).

## R3 — Hoe hoort de Quest wijzigingen?

**Decision**: long-polling. `GET /api/quest/v1/class-sessions/:id?after=<revision>` antwoordt direct
als de revisie van de sessie hoger is dan `after`, en wacht anders tot er iets verandert, hoogstens
20 s (dan het huidige antwoord). Zonder `after` antwoordt hij direct. Elk verzoek telt als teken van
leven (FR-035).

**Rationale**: gewone HTTP-verzoeken zijn in Unity eenvoudig (`UnityWebRequest`) en werken met de
bestaande Bearer-koppelcode. Wijzigingen komen binnen 2 s aan (FR-006, FR-032). 20 s blijft ruim
onder de standaard `proxy_read_timeout` van 60 s. De Quest blijft zo vanzelf "levend" voor FR-015.

**Alternatives considered**: SSE ook voor de Quest (Unity heeft geen ingebouwde EventSource; eigen
download-handler nodig); gewone polling elke seconde (werkt ook en mag de app doen, maar meer
verkeer en een extra tradeoff voor de app).

## R4 — Vorm van de contractuitbreiding

**Decision**: vijf endpoints onder `/api/quest/v1/class-sessions`, met de bestaande Bearer-koppelcode
en foutvorm; uitgewerkt in [contracts/quest-api-classroom.md](contracts/quest-api-classroom.md):

| Spec | Endpoint |
| --- | --- |
| FR-030 sessie starten | `POST /class-sessions` |
| FR-030a wachten op de docent, FR-032 uitslag ophalen | `GET /class-sessions/:sessionId?after=` |
| FR-031 vraag openen | `POST /class-sessions/:sessionId/questions` |
| FR-033 antwoord van de speler | `POST /class-sessions/:sessionId/questions/current/player-answer` |
| FR-034 sessie beëindigen | `DELETE /class-sessions/:sessionId` |

Nieuwe foutcodes: `410 class_session_ended`, `409 class_session_not_started`, `409
question_not_open`, `422 invalid_question`, `422 invalid_answer`, `429 too_many_class_sessions`.

Het bestand is een **voorstel**: het gaat pas naar `specs/007-quest-api/contracts/quest-api.md` als
de Quest-app het heeft bevestigd (spec Beslissingen 5). Tot dan bouwt het CMS ertegen en test het met
`backend/scripts/fake-quest.js`.

**Rationale**: één bron (de sessie-momentopname) voor zowel "is de les gestart" als de uitslag houdt
de app simpel. Toevoegen binnen v1 is toegestaan ("velden en endpoints mogen worden toegevoegd").

**Alternatives considered**: aparte `GET .../results` en `GET .../status` (meer verzoeken voor
hetzelfde); `/api/quest/v2` (niet nodig: niets bestaands verandert).

## R5 — Hoe herkent het CMS een meespeler?

**Decision**: bij `POST /api/class/join` maakt de server een willekeurige sleutel (`crypto.randomBytes(24)`,
base64url) en zet die in een cookie `cls_p`: `HttpOnly`, `SameSite=Strict`, `Secure` (zoals de
CMS-cookie), `Path=/api/class`, zonder vervaldatum. De sleutel hoort bij één sessie. De server bewaart
hem alleen in het geheugen bij de meespeler van die sessie.

**Rationale**: een cookie wordt door alle tabbladen van dezelfde browser gedeeld en gaat vanzelf mee
met `EventSource` (die geen eigen headers kan sturen), dus herladen of een tweede tabblad is dezelfde
meespeler (FR-026, SC-004). Het is een functionele first-party cookie zonder persoonsgegevens (geen
toestemming nodig; FR-053 verbiedt alleen cookies en trackers van derden). Een privévenster geeft een
nieuwe meespeler; dat is in de spec aanvaard.

**Alternatives considered**: sleutel in `localStorage` en als header (werkt niet met `EventSource`;
in de URL komt hij in logs); browser-fingerprint (privacyonvriendelijk, verboden door FR-050).

## R6 — "Een Quest heeft hoogstens één sessie" (FR-003)

**Decision**: het CMS kan een Quest niet van een andere onderscheiden: alle Quests van een organisatie
gebruiken dezelfde koppelcode. Daarom:
- de Quest-app beëindigt zijn vorige sessie zelf (`DELETE`) voordat hij een nieuwe start (in het
  contract als MUST voor de app);
- een vergeten sessie eindigt na 15 minuten zonder contact (FR-004c);
- per organisatie zijn hoogstens 10 sessies tegelijk open (`429 too_many_class_sessions`), tegen
  misbruik met een uitgelekte koppelcode.

**Rationale**: een apparaat-id in het contract zou nieuw identificerend gegeven zijn voor iets wat de
app zelf kan regelen. Afwijking van de letterlijke spectekst, gemotiveerd in de Constitution Check.

**Alternatives considered**: `deviceId` in het verzoek (extra contractveld, geen echte beveiliging);
één sessie per organisatie (botst met de randgeval "meerdere Quests tegelijk").

## R7 — Sessiecode en sessie-id

**Decision**:
- **Sessiecode**: 6 cijfers via `crypto.randomInt(0, 1_000_000)`, met voorloopnullen; opnieuw trekken
  bij een botsing met een lopende sessie. Alleen om mee te doen.
- **Sessie-id**: willekeurig, 16 bytes base64url (22 tekens). Staat in alle URL's van de Quest, het
  schoolscherm en de SSE-stroom van de telefoon. Een telefoon die nog een oude sessie open heeft,
  hoort bij het oude id en komt dus nooit in een nieuwe sessie met dezelfde code (FR-002).

**Rationale**: zes cijfers zijn makkelijk over te typen op een telefoon; het id scheidt sessies
ondubbelzinnig zonder iets te bewaren. Raden van codes wordt beperkt door R10.

**Alternatives considered**: oplopende nummers als id (te raden, lekt aantallen); letters in de code
(lastiger typen op een telefoon).

## R8 — Lichte telefoonpagina

**Decision**: een tweede Vite-ingang `frontend/join.html` met `src/join/main.js`: een kleine Vue-app
(`JoinApp.vue` met één component per toestand), zonder Vue Router, Pinia, vue-flow of de CMS-styles.
Vite bouwt hem als aparte bundel (`build.rollupOptions.input`). nginx serveert `/join` en
`/join/<code>` met `try_files /join.html` (R19). Eigen kleine stylesheet; geen webfonts.

Budget: < 60 kB JavaScript gzip voor `join.html` (controle in de build-test van de frontend).

**Rationale**: de bestaande router laadt alle views eager (o.a. de editor met vue-flow); de
telefoonpagina zou dan honderden kB laden op een telefoon met mobiel internet (FR-025). Vue zelf is
klein genoeg en houdt de code in de bestaande stack.

**Alternatives considered**: route in de SPA met lazy loading (laadt nog steeds `main.js` met alle
eager imports en de vue-flow-styles); losse HTML met gewone JavaScript (tweede manier van werken
naast Vue; afgewezen voor onderhoud).

## R9 — Schoolscherm en de CMS-sessie van de docent

**Decision**: twee routes in de organisatie-SPA: `/classroom` (lijst lopende sessies, FR-010; opent
direct als er precies één is) en `/classroom/:sessionId` (schoolscherm). API onder
`/api/organisation/class-sessions`, achter `requireOrganisation`; de organisatie komt uit de
CMS-sessie (bestaande regel FR-022 van spec 001). Een sessie van een andere organisatie geeft `404`.

De CMS-sessie verloopt na 60 minuten zonder verzoek (`SESSION_IDLE_TIMEOUT_MINUTES`). Een open
SSE-verbinding verlengt de sessie niet; daarom doet het schoolscherm elke 5 minuten
`GET /api/auth/me` zolang het open is. Verloopt de sessie toch, dan gaat de les door (Quest en
telefoons merken niets) en vraagt het schoolscherm na opnieuw inloggen weer de actuele stand op.

Een "schermvullend"-knop gebruikt de Fullscreen API van de browser.

**Rationale**: hergebruik van login, rechtencontrole en layout. Het verlengen houdt het schoolscherm
open tijdens een lange video of nabespreking zonder de bestaande time-out te veranderen.

**Alternatives considered**: de time-out voor iedereen verhogen (raakt alle gebruikers); een
docent-token in de URL (botst met clarify: alleen ingelogde organisatie).

## R10 — Misbruik beperken

**Decision**: `lib/rateLimiter.js`, vaste vensters van 1 minuut in een `Map`, opgeruimd na afloop van
het venster. Instelbaar via `.env`, standaard:

| Wat | Sleutel | Grens |
| --- | --- | --- |
| Meedoen (`POST /api/class/join`) | netwerkadres | 150 per minuut (een hele klas achter één schooladres) |
| Foute of verlopen sessiecode | netwerkadres | 20 per minuut; daarna `429` voor de rest van het venster |
| Stemverzoeken | meespeler | 20 per minuut |
| SSE-verbindingen | meespeler | 1 open per tabblad, hoogstens 5 per meespeler |
| Sessies starten | organisatie | 10 tegelijk open (R6), 30 per uur |
| Meespelers per sessie | sessie | 100 (FR-024) |

Body-limiet `express.json({ limit: '2kb' })` op `/api/class`. Meldingen zeggen nooit of een code
bestaat: een onbekende, verlopen of volle sessie geeft bij een foute code dezelfde tekst, alleen
"vol" krijgt een eigen melding nadat de code al juist bleek (FR-024; zie contracts/api.md).

Netwerkadres: `req.ip` met `app.set('trust proxy', TRUST_PROXY_HOPS)` — lokaal 1 (nginx), op de VPS 2
(webserver van de VPS + nginx). Adressen staan alleen in de limiter-`Map` en verdwijnen na het
venster (FR-052); ze worden niet gelogd.

**Rationale**: geen nieuwe dependency; één proces dus geen gedeelde teller nodig. De grenzen houden
rekening met een hele klas achter één NAT-adres van de school.

**Alternatives considered**: `express-rate-limit` (dependency voor ~40 regels); limieten in nginx
(`limit_req`; ziet niet wie meespeler is en kent de sessie niet).

## R11 — Schaal: 10 sessies × 100 meespelers

**Decision**:
- **SSE-fan-out samenvoegen**: per sessie wordt een nieuwe momentopname hoogstens elke 250 ms
  verstuurd (wijzigingen in dat venster worden samengevoegd). Een stembeurt van 100 telefoons wordt
  zo ~4 uitzendingen per seconde i.p.v. 100.
- **Kleine berichten**: momentopnames < 2 kB; de vraag en antwoorden gaan één keer mee per
  vraagmoment, niet per stem.
- **nginx**: `worker_connections 4096` via een eigen `nginx/nginx.conf` (in de image gekopieerd;
  `events {}` kan niet in `conf.d`). Elke SSE-verbinding kost in nginx twee verbindingen.
- **Node**: geen extra instellingen; 1000 open sockets zijn ruim binnen de grenzen.
  `server.requestTimeout` (15 min) geldt niet voor een lopende respons met data; de heartbeat houdt
  de socket actief. Als test blijkt anders, krijgen de SSE-routes `req.setTimeout(0)`.

Belastingtest: `backend/scripts/classroom-load.js` start 10 sessies met 40 nagebootste meespelers
(SSE + stemmen) en meet de tijd van "vraag open" tot ontvangst (SC-002, SC-003).

**Rationale**: zonder samenvoegen groeit het verkeer kwadratisch met het aantal meespelers.

**Alternatives considered**: deltas sturen (kleiner, maar herverbinden wordt lastiger); een tweede
API-proces (botst met R1).

## R12 — Wat ziet wie? (momentopnames per rol)

**Decision**: `classroomViews.js` maakt drie momentopnames uit dezelfde sessie:
- **meespeler**: status, de antwoorden (letter, kleur, tekst) van een open vraag, **alleen de eigen
  keuze**, na sluiten de uitslag, na de keuze van de speler het goede antwoord en de feedback. Geen
  tellingen tijdens een open vraagmoment (FR-012), geen aantal meespelers nodig;
- **docent**: alles van de les: code, QR-link, aantal meespelers, vraag, timer, "x van y", uitslag,
  keuze van de speler, eindoverzicht; nooit wie wat koos (FR-051);
- **Quest**: status, revisie, vraagmoment met sluittijd, na sluiten de uitslag per antwoord-id.

Percentages worden pas bij het sluiten berekend, afgerond met de grootste-restmethode zodat ze samen
100 zijn. Zonder stemmen: `results: null` ("Niemand heeft gestemd", FR-029).

**Rationale**: één bron voorkomt verschillen tussen schermen; per rol filteren op de server voorkomt
lekken via de netwerkweergave van de browser.

**Alternatives considered**: één momentopname voor iedereen (telefoons zouden tussenstanden kunnen
zien).

## R13 — Welke vragen gebruikt de sessie?

**Decision**: bij het starten laadt `classroomContent.js` de vragen van de versie die de Quest speelt:
- de cursus moet nu zichtbaar zijn voor de Quest (`questLiveVersions(organisationId)`, de bestaande
  ene definitie, spec 007 R3);
- `versionNumber` moet een gepubliceerde versie van die cursus zijn (`publishedAt` gevuld) en niet
  hoger dan de versie die de Quest nu ziet (een oudere download mag, FR-005);
- anders `404 not_found`, net als bij downloaden.

Alleen vraag-onderdelen worden in het geheugen gezet: `CourseStep.id`, `questionText`, `feedback`, en
per `Answer` id, `answerText`, `isCorrect`, `sortOrder`. Het step-id en de antwoord-id's zijn
dezelfde als in `GET /courses/:courseId`, dus de Quest kan ze direct gebruiken.

**Rationale**: de versiegeschiedenis bestaat al; één keer laden houdt de les los van de database en
van wijzigingen aan de cursus tijdens de les.

**Alternatives considered**: de vraagtekst laten meesturen door de Quest (de Quest zou inhoud kunnen
vervalsen; dubbel).

## R14 — Timer en klokken

**Decision**: de server is de klok. Een vraagmoment krijgt `closesAt` (ISO 8601 UTC) en de server
sluit het met `setTimeout`. Elke momentopname bevat `serverTime`; schoolscherm en telefoon rekenen de
resterende tijd uit met het verschil tussen `serverTime` en hun eigen klok bij ontvangst. De Quest
krijgt ook `remainingMs`.

Een antwoord van de speler terwijl het moment nog open is (klokverschil): de server sluit eerst en
verwerkt daarna de keuze (FR-028).

**Rationale**: telefoonklokken lopen soms seconden verkeerd; de server beslist wanneer stemmen niet
meer telt.

## R15 — Toestandsmachine van een sessie

**Decision**: zie [data-model.md](data-model.md). Kort: `lobby` → `started` → einde. Binnen `started`
heeft het laatste vraagmoment de fase `open` → `closed` → `answered`. Overgangen zijn functies in
`classroomSession.js` zonder I/O, unit-getest met een nagebootste klok.

## R16 — Testen zonder Quest

**Decision**: `backend/scripts/fake-quest.js` (Node, geen dependency) logt in met een koppelcode,
start een sessie voor een opgegeven cursus en laat via toetsen een vraag openen, wachten op de
uitslag, een antwoord kiezen en beëindigen. Gebruikt in de quickstart en in Playwright via een
helper die dezelfde API-aanroepen doet.

**Rationale**: de Quest-app komt later (Assumptions); de CMS-kant moet nu volledig te testen zijn
(US1 Independent Test).

## R17 — QR-code op het schoolscherm

**Decision**: de QR-code bevat de volledige link `https://<host>/join/<code>` (host uit
`window.location.origin`). Het tekenen gaat via een nieuw algemeen component `QrCode.vue` (tekst →
inline SVG, foutcorrectie M, bytemodus), afgesplitst uit `QuestLinkQr.vue`; `QuestLinkQr` gebruikt
het daarna met zijn vaste voorvoegsel en alfanumerieke modus, zonder ander gedrag (spec 013). Grootte
op het schoolscherm: ~35% van de schermhoogte, zwart op wit met witte rand.

Naast de QR-code staat "Ga naar **<host>/join** en typ **123 456**" (code in groepjes van 3).

**Rationale**: een telefooncamera opent de link direct; hergebruik van de bestaande bibliotheek.

## R18 — Uitleg over casten

**Decision**: component `CastingHelp.vue` op "Quest koppelen": een `<details>`-blok "Beeld van de
Quest op het schoolscherm" met drie delen (FR-040): casten naar tv/Chromecast, casten naar de laptop
via de castpagina van Meta (link in nieuw tabblad, `rel="noopener noreferrer"`), en "Lukt het niet?".
Teksten in [contracts/ui.md](contracts/ui.md). Het webadres van de castpagina
(`https://www.oculus.com/casting`) wordt bij de bouw gecontroleerd; verandert het, dan alleen de
tekst aanpassen.

## R19 — nginx en de webserver van de VPS

**Decision**: in `default.conf` en `default.prod.conf` (gelijk houden):

```nginx
location ~ ^/api/(class/sessions/[^/]+/events|organisation/class-sessions/[^/]+/events)$ {
    proxy_pass http://api:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $forwarded_proto;
    proxy_http_version 1.1;
    proxy_set_header Connection "";
    proxy_buffering off;
    proxy_cache off;
    proxy_read_timeout 120s;
    proxy_pass_header X-Accel-Buffering;
}
location = /join { try_files /join.html =404; }
location ^~ /join/ { try_files /join.html =404; }
```

De Quest-long-poll (≤ 20 s) past in de bestaande `/api/`-location. In de images komt
`nginx/nginx.conf` met `worker_connections 4096` (R11).

In de SSE-location komt daarnaast `proxy_pass_header X-Accel-Buffering;`. De API stuurt
`X-Accel-Buffering: no`; nginx haalt die header standaard weg, met deze regel gaat hij door naar de
**webserver van de VPS**. Die is ook nginx (`docs/deployment-vps.md`, stap 8) en zet dan voor die ene
verbinding de buffering uit.

Daardoor hoeft er aan de webserver van de VPS **niets te veranderen** (clarify 2026-12-09: alleen als
het echt nodig is):

| Instelling | Nodig? | Waarom |
| --- | --- | --- |
| Buffering uit | Nee | Geregeld met `X-Accel-Buffering: no` per verbinding (hierboven) |
| Leestime-out | Nee | Staat al op 300 s; de heartbeat komt elke 15 s, de long-poll duurt ≤ 20 s |
| HTTP/1.1 naar upstream | Nee | Staat al aan (`proxy_http_version 1.1`) |
| `X-Forwarded-For` | Nee | Staat al aan; nodig voor `TRUST_PROXY_HOPS = 2` (R10) |
| Meer verbindingen | Alleen bij volle schaal | Elke SSE-verbinding kost twee verbindingen. Eén klas (≈ 40) past ruim binnen de standaard; 10 × 100 mogelijk niet. Backlog-item "Webserver van de VPS: meer verbindingen voor klassikale lessen", alleen op te pakken als de belastingtest in productie fouten geeft |

SC-005 kan dus direct na de deploy in productie getest worden.

**Rationale**: zonder `proxy_buffering off` houdt nginx SSE-berichten vast en zien telefoons pas
seconden later iets.

## R20 — Logs en privacy

**Decision**: de module logt alleen gebeurtenissen zonder sleutels of adressen ("class session
started/ended", met organisatie-id, aantal vraagmomenten, hoogste aantal meespelers). Geen
sessiecode, sessie-id, meespelersleutel of IP in logs. De bestaande foutafhandeling logt geen
request-headers. Na het einde stuurt de server één laatste momentopname met het eindoverzicht naar de
open schoolschermen en telefoons en verwijdert daarna de sessie (FR-016, FR-052).
