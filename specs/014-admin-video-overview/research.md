# Research: Videobeheer door de beheerder

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md) | **Datum**: 2026-12-04

Alle punten gaan uit van de bestaande code (stand `Development`, 2026-12-04). Er waren geen open
NEEDS CLARIFICATION-punten na de verduidelijking van 2026-12-04; de onderzoekspunten hieronder gaan
over hoe de spec in de bestaande opbouw past.

## R1. Waar de beheerdersroutes komen

- **Decision**: een nieuwe module `backend/src/modules/adminVideos/` met
  `adminVideoRoutes.js`, `adminVideoService.js` en `adminVideoRepository.js`, gemount op
  `/api/admin/videos` in `app.js`, na het bestaande `app.use('/api/admin', requireAdmin)`.
- **Rationale**: alles onder `/api/admin` gaat al door `requireAdmin` (rol `admin`, sessie,
  CSRF), zoals organisaties en het logboek. Een aparte module houdt de afscherming van
  organisaties (`videoRepository.visibleVideosQuery`, "alleen wat deze organisatie mag zien")
  ongemoeid: die query blijft de enige ingang voor `/api/organisation` (spec 003, research R1).
- **Alternatives considered**: de bestaande `videoRoutes` uitbreiden met een rolcontrole. Afgewezen:
  dan hangt de afscherming van organisaties af van een `if` per route, en elke route van
  organisaties leest het organisatie-id uit de sessie (`getOrganisationId`), wat voor de beheerder
  niet bestaat.

## R2. Precies dezelfde regels als de eigenaar (FR-009, FR-009a, FR-011, SC-004)

- **Decision**: de controle- en opslaglogica van `videoService.updateVideo` wordt opgesplitst in
  een gedeelde kern `applyVideoChanges(trx, row, body)` die de huidige rij (met
  `ownerOrganisationId`) krijgt en de gevalideerde wijzigingen opslaat. `updateVideo` (organisatie)
  zoekt de rij via `findOwnVisible` en roept de kern aan; de beheerder zoekt de rij via
  `adminVideoRepository.findActive` en roept dezelfde kern aan. Voor "Selectief" krijgt
  `validateAccessOrganisations(ids, ownerOrganisationId)` altijd het id van de **eigenaar**, nooit
  dat van de beheerder; de eigenaar kan zichzelf dus ook via de beheerder niet kiezen. Verwijderen
  gebruikt een gedeelde `softDelete(trx, id)` (zelfde `deletedAt = UTC_TIMESTAMP()`); de bestaande
  `softDeleteOwn` blijft voor organisaties.
- **Rationale**: één implementatie van naam (1–255, niet alleen spaties), beschrijving (≤ 1000,
  alleen spaties = leeg), beschikbaarheid en `VideoAccess` maakt verschillen onmogelijk. De
  bestaande integratietests van spec 003 bewaken de kern; nieuwe tests van de beheerder draaien
  dezelfde gevallen.
- **Alternatives considered**: de regels kopiëren naar de beheerdersmodule. Afgewezen: twee kopieën
  gaan uit elkaar lopen (SC-004).

## R3. Welke video's de beheerder ziet (FR-002, FR-020)

- **Decision**: twee queries in `adminVideoRepository`:
  - `listActive()`: `Video` met `deletedAt IS NULL`, `join Organisation` **zonder** filter op
    `Organisation.deletedAt`, met `o.deletedAt as ownerDeletedAt` (label "Organisatie
    verwijderd").
  - `listDeletedHeld()`: `Video` met `deletedAt IS NOT NULL` **en** een `CourseStep` die naar de
    video verwijst (`whereExists`). Dit is precies het omgekeerde van `removableVideos()` in
    `jobs/videoFileCleanup.js`.
  De browser haalt beide lijsten in één antwoord op (`GET /api/admin/videos`); het filter
  "Verwijderd, nog op de server" werkt in de browser, zoals de andere filters.
- **Rationale**: "nog op de server" wordt afgeleid met dezelfde regel als de opruimtaak, zonder op
  het bestandssysteem te kijken. Een verwijderde video zonder verwijzing staat hooguit één ronde
  van de opruimtaak (15 minuten) nog op schijf; dat is aanvaard (zie Edge Cases in de spec: "zijn
  de bestanden opgeruimd, dan staat hij nergens").
- **Alternatives considered**: per video `stat` op het bestand. Afgewezen: 500 bestandsaanroepen
  per laden, en het zegt niet *waarom* het bestand er nog staat (de uitleg van FR-022).

## R4. "In gebruik" tellen (FR-003, FR-004, SC-002, SC-003)

- **Decision**: een cursus telt mee voor een video als de video voorkomt in een **gebruikte
  versie** van een **niet-verwijderde** cursus. Gebruikte versies zijn:
  1. het concept (de versie zonder `publishedAt`);
  2. de live versie (`courseRepository.liveVersions`, de enige definitie van "live", spec 006 R1);
  3. elke versie die een verwijzing van een actieve organisatie gekozen heeft
     (`OrganisationCourse.courseVersionId`, `isOwner = false`, spec 010).
  Berekening in drie queries, ongeacht het aantal video's: (a) alle `CourseStep` met `videoId`
  gevuld, met `courseVersionId`, `courseId`, `publishedAt` en `Course.deletedAt`; (b)
  `liveVersions` voor de betrokken cursussen; (c) de gekozen versies van verwijzingen. Daarna per
  video een `Set` van `courseId`'s in JavaScript. De lijst geeft alleen het aantal; de cursuslijst
  per video komt in het venster (R5).
- **Rationale**: (3) volgt uit de spec: "gepubliceerde versie" en "cursus van een andere
  organisatie telt mee"; een organisatie die een oudere versie heeft overgenomen, gebruikt de
  video nog echt op haar Quests. Oude versies die niemand meer gebruikt, tellen niet (Assumptions
  van de spec). Bij de verwachte schaal (honderden video's, duizenden onderdelen) zijn drie
  queries plus een lus ruim binnen SC-003 (3 seconden).
- **Alternatives considered**: één SQL-query met de live-regel in SQL. Afgewezen: dan bestaan er
  twee definities van "live"; `liveVersions` is bewust de enige (spec 006 R1). Een opgeslagen
  teller per video: afgewezen, valt uit de pas bij publiceren, overnemen en verwijderen.

## R5. De cursuslijst in het videovenster (FR-007, FR-022)

- **Decision**: `GET /api/admin/videos/:id` geeft naast de gegevens `courses`: per cursus `id`,
  `name` (de naam van het concept), `ownerName`, `ownerDeleted`, `courseDeleted` en `usage`:
  `"current"` (in een gebruikte versie, R4) of `"oldVersionOnly"` (alleen in een oude versie).
  Voor een niet-verwijderde video worden alleen niet-verwijderde cursussen met `usage: "current"`
  getoond (FR-007). Voor een verwijderde video worden **alle** cursussen met een verwijzing getoond,
  ook verwijderde en "alleen oude versie" (FR-022: alles wat het bestand vasthoudt). Sortering:
  op naam, dan id.
- **Rationale**: dezelfde berekening als R4, beperkt tot één video. De naam van het concept is wat
  de eigenaar in de cursus-editor ziet. Bij een verwijderde cursus bestaat het concept ook nog
  (zachte verwijdering), dus de naam is er altijd.
- **Alternatives considered**: ook organisaties met een verwijzing per cursus tonen. Uitgesteld: de
  spec vraagt "naam en organisatie"; een uitbreiding kan later zonder contractbreuk (extra veld).

## R6. Opslagruimte lezen (FR-015 – FR-017, SC-005)

- **Decision**: `videoStorage.diskUsage()` naast het bestaande `freeBytes()`, met dezelfde
  `statfs(config.VIDEOS_DIR)`: `totalBytes = blocks × bsize`, `freeBytes = bavail × bsize` (wat
  een gewone gebruiker kan schrijven, dezelfde waarde als de uploadcontrole van spec 002 FR-004a),
  `usedBytes = (blocks − bfree) × bsize`. Daarnaast uit de database: de som van `fileSizeBytes`
  van de niet-verwijderde video's en apart van de verwijderde video's die nog op de server staan
  (R3). Grenzen uit `config`: `lowThresholdBytes = VIDEO_MIN_FREE_SPACE_BYTES +
  VIDEO_MAX_SIZE_BYTES` (waarschuwing "weinig") en `fullThresholdBytes =
  VIDEO_MIN_FREE_SPACE_BYTES` ("vol"). De status (`ok`, `low`, `full`) wordt in de API bepaald.
  Mislukt `statfs`, dan geeft de API `storage: null` en de rest van het antwoord gewoon (FR-017);
  de fout gaat naar het serverlog.
- **Rationale**: de API-container ziet het videovolume al (de uploadcontrole gebruikt het); er is
  geen extra rechten of extern hulpmiddel nodig. `bavail` is de ruimte die echt bruikbaar is, en
  daarop beslist de upload. De grenzen komen uit dezelfde `.env`-waarden, dus de waarschuwing
  verandert mee (Assumptions van de spec). `usedBytes + freeBytes` kan iets kleiner zijn dan
  `totalBytes` (gereserveerde blokken van het bestandssysteem); de balk toont gebruikt t.o.v.
  totaal.
- **Alternatives considered**: `df` aanroepen of de host vragen. Afgewezen: extra proces, en het
  meet niet per se het volume dat de API gebruikt. Mappen doorlopen en bestandsgroottes optellen:
  afgewezen, traag bij duizenden bestanden; de database weet de groottes al.

## R7. Logboek van de beheerder (FR-013)

- **Decision**: migratie die de `ENUM` van `AdminActionLog.action` uitbreidt met `videoUpdate` en
  `videoDelete`. `organisationId` is de **eigenaar** van de video (de kolom is verplicht en
  verwijst naar `Organisation`; zo toont het bestaande logboek meteen de organisatie). `details`:
  `{ videoId, videoName, changes }`, met `changes` als `{ veld: { old, new } }` (zelfde vorm als de bestaande logregels van organisaties) voor `name`,
  `description`, `visibility` en `accessOrganisations` (namen, geen id's), alleen voor velden die
  echt veranderden; bij `videoDelete` alleen `{ videoId, videoName, courseCount }`. Het
  logboekregel wordt in **dezelfde transactie** geschreven als de wijziging (zoals spec 001,
  research R11). Een opslag zonder echte verandering schrijft geen regel.
- **Rationale**: past in de bestaande tabel en het bestaande scherm zonder nieuwe tabel; het ERD
  beschrijft geen vaste lijst van acties, dus het ERD verandert niet. Organisaties schrijven geen
  logregel (spec 003: "geen logboek van wijzigingen aan video's"); dat blijft zo.
- **Alternatives considered**: een aparte tabel `VideoActionLog`. Afgewezen: tweede logboek en
  tweede scherm voor dezelfde beheerder. `organisationId` NULL maken: afgewezen, breekt de join in
  `listEntries` en het scherm.

## R8. Thumbnails voor de beheerder

- **Decision**: `GET /api/admin/videos/:id/thumbnail` met `sendStoredFile` (X-Accel-Redirect,
  zoals de route van organisaties). Werkt voor elke video met een `thumbnailStorageKey`, ook
  verwijderde video's uit R3 en video's van verwijderde organisaties. `Cache-Control: private,
  max-age=3600`.
- **Rationale**: constitution III: de API controleert alleen toegang (rol `admin`), nginx levert de
  bytes. De bestaande `/internal/videos/`-locatie in nginx dekt het pad al; nginx verandert niet.
- **Alternatives considered**: de organisatie-URL hergebruiken. Kan niet: die vereist een
  organisatiesessie.

## R9. Verouderde lijsten en gelijktijdig wijzigen (FR-014, Edge Cases)

- **Decision**: wijzigen en verwijderen door de beheerder werken alleen op een **niet-verwijderde**
  video; anders 404 `not_found` met de vaste melding "Deze video is niet meer beschikbaar." (de
  browser gebruikt de tekst die het venster van de organisatie al heeft). Verwijderen is
  idempotent op de manier van de eigenaar: een tweede verwijderverzoek geeft 404. Gelijktijdig
  wijzigen: laatste opslag wint, net als nu tussen twee docenten (geen versieveld op `Video`).
- **Rationale**: zelfde gedrag als de eigenaar; geen nieuw mechanisme nodig.

## R10. De beschikbaarheidskeuze in de browser (FR-009a)

- **Decision**: het beheerdersvenster gebruikt de bestaande `AvailabilityPicker.vue` en
  `lib/videoAccess.js` (`countLosingAccess`, `confirmationText`) ongewijzigd voor de regels. De
  lijst organisaties komt uit het bestaande `GET /api/admin/organisations` (actieve organisaties),
  zonder de eigenaar. De picker krijgt een nieuwe `subject`-waarde `adminVideo`, zodat de
  toelichtingen "de eigenaar" zeggen in plaats van "jouw organisatie" (bijv. "Alleen de eigenaar
  kan deze video zien.").
- **Rationale**: dezelfde keuzes, telling en bevestiging (FR-017a van spec 003) zonder kopie; alleen
  de teksten verschillen, omdat de beheerder niet de eigenaar is.
- **Alternatives considered**: een eigen picker. Afgewezen, zie R2.

## R11. Het overzicht in de browser (FR-001 – FR-006, SC-003)

- **Decision**: nieuwe pagina `frontend/src/views/admin/AdminVideosView.vue` op `/admin/videos`,
  een nieuw venster `components/AdminVideoDialog.vue` en `api/adminVideos.js`. Navigatie: een link
  "Video's" in `AdminLayout.vue` tussen "Organisaties" en "Logboek". Zoeken, sorteren en filteren
  zijn pure functies in `lib/adminVideoFilters.js` (getest met Vitest), naar het voorbeeld van de
  bibliotheek van organisaties. Opmaak van duur, grootte en datum via het bestaande
  `lib/format.js`. Herstellen van zoekterm, filters, sortering en scrollpositie na het sluiten van
  het venster: het venster ligt boven de lijst en de lijst wordt alleen herladen na een wijziging
  (zelfde aanpak als `VideosView.vue`, spec 003 FR-012).
- **Rationale**: dezelfde bouwstenen als de bibliotheek van organisaties; alles in één lijst zonder
  pagina's, zoals spec 003 FR-025a.

## R12. Afwijking van eerdere specs vastleggen

- **Decision**: spec 003 FR-027 krijgt een notitie "*vervangen door spec 014*" (zoals eerder bij
  spec 002 FR-003 en spec 012). De opmerking in `videoRoutes.js` en de aannames in spec 002/003
  worden niet herschreven (historisch).
- **Rationale**: wie spec 003 leest, ziet meteen dat de regel niet meer geldt.
