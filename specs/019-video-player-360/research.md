# Research: Video's afspelen in het CMS, met rondkijken in 360°

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md) | **Datum**: 2026-12-14

De drie open keuzes uit de spec zijn op 2026-12-14 beantwoord (alleen de afspeelknop opent de speler; geen
speler bij de afbeelding van een cursus; geen knop voor het hele platte 360°-beeld). Er zijn geen NEEDS
CLARIFICATION-punten meer. Hieronder wat de code nu doet en de ontwerpkeuzes.

## R1 – Het videobestand leveren: drie routes naast de thumbnail-routes

- **Bevinding (code)**: elke thumbnail heeft een route die alleen de toegang controleert en dan
  `sendStoredFile` aanroept (`backend/src/lib/sendStoredFile.js`). In productie zet die alleen
  `X-Accel-Redirect: /internal/videos/<key>` en levert nginx de bytes; zonder nginx (ontwikkeling, tests)
  stuurt Express het bestand met `res.sendFile` (vastgelegde uitzondering uit specs/002 plan). De Quest-API
  doet dit al voor het videobestand zelf (`GET /api/quest/v1/videos/:videoId`, `video/mp4`), en nginx
  beantwoordt daar `Range`-verzoeken (specs/007 research R5). `Video.storageKey` is het pad van het
  bestand (`videos/<organisatie>/<id>.mp4`).
- **Decision**: drie nieuwe GET-routes, elk direct naast de thumbnail-route van dezelfde toegangsplek en
  met precies dezelfde toegangsregel; alleen de sleutel verschilt (`storageKey` in plaats van
  `thumbnailStorageKey`):

  | Toegangsplek | Route | Regel (bestaand, hergebruikt) |
  |---|---|---|
  | Bibliotheek en videokeuze | `GET /api/organisation/videos/:id/file` | `repo.findVisible(id, organisationId)` zoals `videoService.getThumbnailKey` |
  | Cursus-editor | `GET /api/organisation/courses/:id/steps/:stepId/videos/:videoId/file` | `ownCoursesQuery` + `CourseStep` van het concept, zoals `courseRepository.findStepVideoThumbnailKey` |
  | Beheer | `GET /api/admin/videos/:id/file` | `repo.findAny(id)`; verwijderd en niet meer in een cursus (`isHeld`) = 404, zoals `adminVideoService.getThumbnailKey` |

  Elke service krijgt een `get…FileKey` naast de bestaande `get…ThumbnailKey`; de query wordt gedeeld (één
  functie die de rij teruggeeft, twee dunne functies die de sleutel kiezen), zodat de regels nooit uit
  elkaar lopen. Geen toegang of een onbekende video = `notFound()` (404 `not_found`), hetzelfde antwoord
  als nu bij de thumbnail (FR-023).
- **Content-Type** `video/mp4`; **Cache-Control** `private, max-age=0, must-revalidate`, zoals de Quest:
  de browser mag een stuk bewaren, maar vraagt bij elk nieuw verzoek opnieuw aan de API, zodat ingetrokken
  toegang direct werkt en een gedeelde cache het bestand nooit krijgt (FR-025).
- **Bestand weg van schijf** (de opruimtaak `jobs/videoFileCleanup.js` haalt bestanden van verwijderde
  video's weg): in productie geeft nginx dan zelf 404 op de interne locatie. In ontwikkeling laat
  `res.sendFile` nu een `ENOENT` als fout door (500); `sendStoredFile` zet `ENOENT` om naar `notFound()`,
  zodat beide omgevingen hetzelfde antwoorden.
- **Rationale**: dezelfde opbouw als de thumbnails en de Quest-download; constitutie III blijft gelden
  (API alleen toegang, nginx de bytes) en `Range` werkt al via nginx.
- **Alternatives considered**: één route met een parameter voor de toegangsplek (de regels raken dan
  verweven en een fout geeft meer toegang); `auth_request` in nginx (nieuw patroon naast het bestaande
  `X-Accel-Redirect`); een ondertekende tijdelijke URL (nieuw geheim en verloopbeleid, en ingetrokken toegang
  werkt pas na het verlopen).

## R2 – Adres per video en wie het adres maakt

- **Decision**: de server geeft het adres mee als `fileUrl`, naast het bestaande `thumbnailUrl`:
  `toVideoDto` (bibliotheek en videokeuze), `toStepVideo` (concept in de editor) en `toAdminVideoDto`
  (beheer). Het video-id (en bij de editor ook het onderdeel) zit in het pad; een video krijgt nooit een
  ander bestand (`storageKey` ligt vast bij het uploaden), dus geen `?v=` nodig. Een andere video in een
  onderdeel geeft een ander adres (FR-025).
- **Net gekozen, nog niet opgeslagen video in de editor**: `rememberVideo` (`editor/context.js`) bewaart
  dan het `fileUrl` uit de bibliotheek, net als nu de thumbnail; na opslaan komt het adres van het
  onderdeel uit het concept. Een nieuw onderdeel heeft nog geen id, dus een onderdeel-adres kan nog niet;
  de video komt uit de bibliotheek, dus de bibliotheekregel geeft altijd toegang.
- **Rationale**: zelfde patroon als `thumbnailUrl`; de frontend bouwt geen paden.

## R3 – nginx, CSP en de webserver van de VPS

- **Bevinding**: de CSP van de pagina staat in `nginx/default.conf` en `nginx/default.prod.conf` al op
  `media-src 'self' blob:`. Een video van hetzelfde domein is dus al toegestaan; de WebGL-weergave (R5)
  heeft geen extra CSP-regel nodig (geen `eval`, geen externe bronnen). `/internal/videos/` is `internal`,
  dus het bestand rechtstreeks opvragen geeft 404 (FR-024). `/api/` heeft geen buffering- of
  timeoutinstellingen die een `X-Accel-Redirect` raken.
- **Decision**: geen wijziging aan de CSP of de locaties. Alleen het commentaar bij `/internal/videos/` in
  beide bestanden noemt ook het CMS (spec 019), en beide bestanden blijven gelijk. Het CSP-onderdeel
  `media-src 'self'` wordt in een e2e-test gecontroleerd (een video laadt zonder CSP-melding in de
  console), zodat een latere aanscherping dit niet stilletjes breekt.
- **LiteSpeed op de VPS**: zet de `Range`-header door (de Quest-download hervat er al mee). Toch één
  handmatige controle op het live domein (quickstart, stap "Live"): `206 Partial Content` bij een
  `Range`-verzoek via het CMS-adres. Werkt dat niet, dan is het een instelling van LiteSpeed, niet van deze
  code.

## R4 – Soort fout herkennen

- **Bevinding**: een `<video>` geeft bij elke laadfout alleen `MediaError` (`code` 2 netwerk, 3 decoderen,
  4 bron niet bruikbaar); een 404 en een bestand dat de browser niet kan afspelen geven allebei code 4.
- **Decision**: bij een fout doet de speler één controleverzoek naar hetzelfde adres met `Range: bytes=0-0`
  (`fetch`, `credentials: 'same-origin'`, `cache: 'no-store'`), en kiest de melding (FR-026):

  | Uitkomst controleverzoek | Melding |
  |---|---|
  | 404 (of 403) | "Deze video is niet (meer) beschikbaar." |
  | 401, 5xx, netwerkfout of time-out (10 s) | "De video kon niet worden geladen. Controleer je verbinding en probeer het opnieuw." + "Opnieuw" |
  | 200 of 206 | `MediaError` 3 of 4: "Deze video kan in deze browser niet worden afgespeeld."; `MediaError` 2: de laadfout van hierboven |

  "Opnieuw" zet het adres opnieuw, wacht op `loadedmetadata`, spoelt naar de laatst bekende tijd en speelt
  verder als de video speelde. De classificatie is een pure functie (`classifyPlaybackError`) met
  unit-tests.
- **Sessie verlopen (401)**: de spec vraagt de laadmelding; het CMS merkt het verlopen bij de volgende
  API-actie zoals nu. Het controleverzoek gaat niet via `api/client.js`, zodat het niet zelf naar het
  inlogscherm stuurt terwijl de docent een melding leest.
- **Alternatives considered**: `HEAD` (Express en nginx ondersteunen het, maar `X-Accel-Redirect` met `HEAD`
  is minder vaak getest dan een `Range`-GET van één byte, en de Quest-route gebruikt al `Range`).

## R5 – Rondkijken in 360°: eigen kleine WebGL-weergave

- **Decision**: een eigen weergave in `frontend/src/lib/panorama.js` met WebGL 1 (werkt in Chrome, Edge
  en Firefox): één rechthoek over het hele canvas, en een fragment-shader die per pixel de kijkrichting
  uitrekent (yaw, pitch, beeldhoek) en die omzet naar lengte- en breedtegraad in het equirectangulaire
  beeld (`u = 0.5 + atan(x, -z) / 2π`, `v = 0.5 - asin(y) / π`). De videoframe gaat als textuur naar de
  GPU met `texImage2D(video)`; zonder mipmaps, `LINEAR`, `CLAMP_TO_EDGE` (geldig voor elke maat en geen
  naad door mipmapkeuze). Nieuwe frames met `requestVideoFrameCallback` (Chrome, Edge, Firefox ≥ 132),
  anders `requestAnimationFrame` zolang de video speelt; tekenen ook bij elke wijziging van kijkrichting of
  zoom. De wiskunde (kijkrichting, grenzen, slepen naar graden) staat in pure functies met unit-tests; alleen
  het tekenen raakt WebGL.
- **Vaste waarden** (de spec liet ze aan het plan): vooruit kijken = midden van het beeld (`u = v = 0.5`),
  yaw 0, pitch 0; verticale beeldhoek 75° bij het begin, inzoomen tot 30°, uitzoomen tot 100°;
  pijltjestoetsen 10° per druk (de herhaling van de toets houdt het draaien gaande); muiswiel en +/− 10° per
  stap; pitch begrensd op ±89° (nooit over de kop); yaw onbeperkt (modulo 360°). Slepen werkt als "pakken"
  zoals VLC: graden per pixel = beeldhoek / hoogte van het canvas, dus het beeld volgt de muis even snel bij
  elke zoom. Een klik zonder slepen = minder dan 4 pixels beweging (FR-013).
- **Terugval naar plat** (FR-017): geen WebGL-context, `MAX_TEXTURE_SIZE` kleiner dan de breedte van de
  video (een 360°-video mag tot `VIDEO_MAX_WIDTH` = 5760 pixels breed zijn), of `webglcontextlost`: de
  speler toont de video als gewone video (`object-fit: contain`) met de melding uit de spec.
- **Zeer brede video's**: H.264 boven 4096 pixels breed (level > 5.2) kunnen veel hardwaredecoders niet
  aan; Chrome en Edge vallen dan terug op software (kan haperen), en een browser die het helemaal niet kan,
  geeft `MediaError` 3/4 en dus "kan in deze browser niet worden afgespeeld" (R4). De spec vraagt geen
  perfecte kwaliteit; de quickstart test een 5760×2880-video in alle drie de browsers en noteert het.
- **Rationale**: het rondkijken is één shader van een paar tientallen regels; een bibliotheek voor 3D zou
  een grote nieuwe dependency zijn voor één vlak (constitutie I staat het toe, maar het houdt de bundel en
  de onderhoudslast klein). Geen bol-mesh: per-pixel projectie is exact, ook recht boven en onder.
- **Alternatives considered**: three.js met een binnenstebuiten bol (±150 KB extra, eigen updates); CSS 3D
  met een kubus (vraagt een omgerekende cubemap per frame); een kant-en-klare 360°-speler (eigen bediening
  en teksten, niet gelijk te maken met de platte speler, FR-002).

## R6 – Eén speler voor het hele CMS

- **Decision**:
  - `frontend/src/lib/videoPlayer.js`: een kleine reactieve store (zoals `lib/ui.js`) met `current`
    (de video die speelt, of `null`), `openVideo(video, opener)` en `closeVideo()`. `video` is
    `{ name, videoMode, fileUrl, origin }`, met `origin` uit R9. Staat er al een video open, dan doet
    `openVideo` niets (FR-008, dubbelklik).
  - `frontend/src/components/VideoPlayer.vue`: het venster, één keer in `App.vue` naast de bevestiging
    (`ui.confirm`), dus voor organisatie en beheer gelijk. Bevat de inforegel, het beeld (gewone `<video>`
    of `PanoramaView.vue`) en de bediening.
  - `frontend/src/components/PanoramaView.vue`: canvas + muis, wiel en toetsen voor rondkijken; gebruikt
    `lib/panorama.js`.
  - `frontend/src/components/PlayButton.vue`: de afspeelknop; roept `openVideo(video, $el)` aan.
  - Sluiten (knop, Escape, routewissel): `pause()`, `removeAttribute('src')` en `load()` (zo stopt de
    browser het laden direct, FR-006, SC-002), WebGL-context vrijgeven (`WEBGL_lose_context`), dan focus
    terug naar de afspeelknop (FR-007). Een routewissel (bijv. terugknop van de browser) sluit de speler
    via een `router.afterEach`.
- **Rationale**: één plek in de DOM maakt "één speler tegelijk" vanzelf waar en houdt uiterlijk en teksten
  overal gelijk (FR-002).
- **Alternatives considered**: de speler per plek in de pagina zetten (acht kopieën om gelijk te houden,
  en spelers in een `v-for`).

## R7 – Toetsenbord, focus en Escape boven een ander venster

- **Bevinding**: `Modal.vue` luistert op `window` naar Escape (behalve als `ui.confirm` open is);
  `CourseEditor.vue` en `CanvasEditor.vue` luisteren op `window` naar onder meer ongedaan maken, opslaan en
  verwijderen. Een speler boven een venster zou bij Escape nu beide sluiten, en toetsen in de speler zouden
  de editor bereiken.
- **Decision**:
  - De speler vangt alle `keydown`-gebeurtenissen op zijn eigen element af en stopt ze daar
    (`stopPropagation`), na zijn eigen afhandeling. Zo bereikt geen toets `window`.
  - Als extra zekerheid slaan `Modal.vue`, `CourseEditor.vue` en `CanvasEditor.vue` hun toetsen over
    zolang `videoPlayer.current` gezet is, net zoals nu bij `ui.confirm`.
  - Focus: bij openen naar de knop Pauzeren; Tab en Shift+Tab blijven binnen de speler (eenvoudige
    focusval met de eerste en laatste focusbare knop); de achtergrond krijgt `inert` niet (de bestaande
    vensters doen dat ook niet), maar een klik op de achtergrond sluit niet (het venster is groot en een
    misklik zou het kijken afbreken).
  - Tijdbalk en volume zijn `<input type="range">` (toetsenbord ingebouwd); de tijdbalk krijgt `step` 5
    seconden voor ← en →. Spatie op het beeld = afspelen/pauzeren. Escape: in volledig scherm verlaat de
    browser eerst volledig scherm (die Escape bereikt de pagina niet), daarna sluit Escape de speler.
  - Volledig scherm met de Fullscreen API op het spelerelement (zodat de bediening en het rondkijken mee
    gaan, FR-016 scenario 7).
  - Afspelen start in `onMounted` met `play()`; dat valt binnen de gebruikersactie van de klik. Weigert de
    browser toch (`NotAllowedError`), dan staat de speler stil op "Afspelen", zonder foutmelding.
- **Rationale**: de toetsen van de editor (zoals Delete) mogen nooit iets aan de cursus doen terwijl de
  speler open is (FR-009).

## R8 – De afspeelknop op elke plek

- **Bevinding**: op vier plekken is de thumbnail deel van een knop: de kaart in de bibliotheek
  (`VideosView.vue`, `.open`), de rij in het beheer (`AdminVideosView.vue`, `.open`), een keuze in de
  videokeuze (`VideoPicker.vue`, `.opt`) en een rij in de lijst (`RouteTree.vue`, `.step`). Een knop in een
  knop is niet toegestaan. Het videoblok (`VideoNode.vue`) is een Vue Flow-node: een klik selecteert, slepen
  verplaatst.
- **Decision**: `PlayButton.vue` staat overal als **zusje** van die knop, absoluut gepositioneerd over de
  thumbnail (de houder krijgt `position: relative`); de bestaande knop blijft ongewijzigd en werkt zoals nu
  (FR-001). In het videoblok krijgt de knop de klassen `nodrag nopan` en stopt hij `pointerdown`,
  `mousedown` en `click`, zodat het blok niet geselecteerd of verplaatst wordt (spec US3 scenario 1).
  Grootte: 40 px rond op grote thumbnails (bibliotheekkaart, vensters, gekozen video in paneel/venster),
  24 px op kleine (blok, lijst, videokeuze, beheerrij); altijd zichtbaar (half doorzichtige cirkel met
  driehoek), niet alleen bij aanwijzen, zodat een docent hem vindt (NFR-03). Tooltip "Afspelen",
  `aria-label` "<naam> afspelen" (FR-003).
- **Geen knop** waar geen thumbnail of `fileUrl` is (videostap zonder video, video zonder thumbnail), en op
  de plekken uit de inventaris zonder speler (FR-004).
- **Nieuw icoon nodig**: `Icon.vue` heeft `play` al; erbij komen `pause`, `volume`, `volumeoff`,
  `fullscreen`, `fullscreenexit` en `compass` ("Vooruit kijken"). `zoomin` en `zoomout` bestaan al.

## R9 – De inforegel en de herkomst

- **Bevinding**: de bibliotheek en de videokeuze hebben `video.owner = { id, name, isOwn }`; het beheer
  heeft `owner = { id, name, deleted }`; een video in een onderdeel (`toStepVideo`) heeft nu geen eigenaar.
  Spec 018 heeft `lib/origin.js` (`videoOrigin(owner)`) en `OriginIcon.vue`.
- **Decision**: `toStepVideo` krijgt `owner: { id, name, isOwn }` (eigenaar en naam van de organisatie uit
  de `Organisation`-join die de query van de stapvideo's al heeft of krijgt), en `courseMapping.toEditor`
  en `rememberVideo` nemen `owner` en `fileUrl` mee in `stepVideos` (niet in de cursus, dus niet in
  ongedaan maken of "niet opgeslagen", zoals de andere videogegevens, specs/005 research R5b). In de
  speler: `videoOrigin(owner)` met `OriginIcon` voor organisaties; bij de beheerder `{ text: owner.name }`
  zonder icoon. Naam met `.truncate` en `title` (spec 018 R1), soort met `VideoModePill`.
- **Alternatives considered**: de eigenaar alleen in de speler ophalen met een extra verzoek (een
  verzoek meer bij elke klik, en een extra route met eigen toegangsregel).

## R10 – Niets veranderen in de editor

- **Decision**: de speler leest alleen uit `stepVideos` en schrijft alleen in `lib/videoPlayer.js`; hij
  raakt het editormodel, de geschiedenis (`lib/history.js`) en de selectie niet. De toetsafhandeling van R7
  voorkomt dat Delete, Ctrl+Z of Ctrl+S tijdens het kijken iets doen. Een unit-test vergelijkt na openen en
  sluiten de geserialiseerde cursus, `dirty` en de lengte van de geschiedenis (SC-006).

## R11 – Volume onthouden

- **Decision**: volume en geluid aan/uit in `sessionStorage` (`videoPlayer.volume`, `videoPlayer.muted`);
  elke nieuwe speler begint bij 0:00, vooruit en zonder zoom (spec Assumptions). Standaard volume 100%,
  geluid aan.

## R12 – Sessie en belasting

- **Bevinding**: de sessie-middleware (`middleware/session.js`) roept bij elk verzoek `touch` aan.
- **Decision**: geen uitzondering voor videoverzoeken: kijken houdt de sessie actief, wat klopt (de
  docent is bezig). Een browser vraagt een video in weinig, grote stukken (een open `Range` vanaf het
  speelpunt), dus het aantal API-verzoeken per minuut kijken blijft klein (één sessie-lookup en één
  toegangsquery per verzoek). `preload="metadata"` is niet nodig: de speler opent pas na een klik en speelt
  meteen.

## R13 – Testen

- **backend** (Vitest + supertest, `backend/tests/integration`): nieuw `videoFile.test.js`: per
  toegangsplek wel/geen toegang (eigen, algemeen, selectief, ingetrokken, verwijderd; onderdeel van eigen
  concept, eigen kopie met meegekregen video, video intussen verwijderd; beheer incl. verwijderd en
  `isHeld`), 404-pariteit met een niet-bestaande video (zelfde status en body), uitgelogd 401, docent op de
  beheerroute en andersom, `Content-Type`, `Cache-Control`, `X-Accel-Redirect` met `useAccelRedirect`,
  `Range` → 206 in de ontwikkelroute, `ENOENT` → 404. Bestaande tests van de DTO's krijgen `fileUrl` en
  `owner` bij de stapvideo.
- **frontend** (Vitest + Vue Test Utils): `panorama-math.test.js` (kijkrichting, grenzen, slepen, zoom),
  `player-errors.test.js` (R4), `format.test.js` (`formatPlayerTime`), `video-player.test.js` (bediening,
  teksten, Escape, focus terug, één speler, sluiten zet `src` leeg), `play-button.test.js` (op elke plek uit
  de inventaris aanwezig, op de plekken zonder speler niet; klik op de rest werkt zoals nu),
  `editor-player.test.js` (SC-006). jsdom heeft geen WebGL en geen media: `HTMLMediaElement` en de
  WebGL-context worden gestubd; het echte afspelen zit in e2e.
- **e2e** (Playwright, `e2e/tests/019-video-player-360/`): platte en 360°-video in de bibliotheek
  (beeld beweegt bij slepen: pixels van het canvas vergelijken), editor (drie weergaven, cursus
  ongewijzigd), videokeuze, beheer, toegang (adres hergebruiken als andere organisatie en uitgelogd: 404/401),
  `Range` via nginx geeft 206, sluiten stopt verzoeken (netwerk luisteren na sluiten), geen CSP-melding.
  Chromium van Playwright heeft WebGL via SwiftShader. De vaste testvideo's (`valid-512x256.mp4` en de
  platte varianten van spec 012) volstaan; een video van 2 GB (SC-001, SC-002) zit alleen in de handmatige
  quickstart.

## R14 – Afronden en documentatie

- **Decision**: bij het afronden (FR-027): `docs/backlog.md` "Video's afspelen in het CMS" als gebouwd
  (spec 019); notitie "Gewijzigd in spec 019" in specs/002 (FR-018 en de regel over afspelen bij buiten
  scope), specs/003 (FR-011 en de Assumptions), specs/009 (de Assumptions) en specs/014 (FR-008 en de
  Assumptions). De API-contracten van 002 en 003 (video-DTO), 004 (stapvideo in het concept) en 014
  (beheer-DTO) krijgen een verwijzing naar `fileUrl` en de nieuwe routes in
  [contracts/api.md](contracts/api.md). `docs/deployment-vps.md` krijgt één regel: LiteSpeed moet
  `Range` doorgeven (zoals voor de Quest).
