# Research: Cursusoverzicht – elke cursus als dezelfde kaart

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md) | **Datum**: 2026-12-08

Alle punten gaan uit van de bestaande code (stand `Development`, 2026-12-08). Na de verduidelijking
van 2026-12-08 waren er geen open NEEDS CLARIFICATION-punten; de punten hieronder gaan over hoe de
spec in de bestaande opbouw past.

## R1. Thumbnail van een eigen cursus en een eigen kopie (FR-012, FR-013, FR-014)

- **Decision**: `courseService.listCourses` krijgt per cursus `thumbnailUrl` (of `null`). De afbeelding
  volgt de regel van de Quest (`quest/questThumbnail.js` → `thumbnailVideoId`, spec 008): breedte-eerst
  vanaf de startstap, de eerste video met een thumbnail. De regel loopt over de **live versie** als die er
  is, anders over het **concept** (Clarifications 2026-12-08). `publicationInfo` laadt de inhoud van
  concept en live versie al (`repo.versionContents`); daar komt één query bij: `repo.videoFiles` voor de
  `thumbnailStorageKey` van alle video's in die versies. Het adres is
  `/api/organisation/courses/:id/thumbnail?v=<videoId>`; `v` laat het adres veranderen als een andere
  video de afbeelding levert, zodat de browser niet een oude afbeelding toont. De server negeert `v`.
- **Rationale**: dezelfde functie als de Quest en de lijst van overgenomen cursussen
  (`courseReferenceService.loadReferences`) en de cursusbibliotheek, dus overal dezelfde afbeelding bij
  dezelfde versie. Een vast aantal queries, onafhankelijk van het aantal cursussen (SC-007).
- **Alternatives considered**:
  - De thumbnail van de eerste stap op volgorde. Afgewezen: wijkt af van de Quest (spec 008 kiest
    bewust de route).
  - Altijd het concept (clarify, optie B). Afgewezen door de product owner.
  - Een afbeelding opslaan bij de cursus. Afgewezen: spec 008 slaat de afbeelding bewust niet op (hij
    kan dan nooit uit een andere versie komen dan de inhoud).

## R2. Route voor de thumbnail van een eigen cursus (FR-015, constitution III)

- **Decision**: nieuwe route `GET /api/organisation/courses/:id/thumbnail` in `courseRoutes.js`. De
  service `getCourseThumbnailKey(organisationId, courseId)` zoekt de cursus via `findOwnCourse` (alleen
  eigen, niet verwijderde cursussen; anders 404), past dezelfde regel toe als R1 en geeft de
  `thumbnailStorageKey`; de route stuurt hem met `sendStoredFile` (X-Accel-Redirect, `image/jpeg`,
  `Cache-Control: private, max-age=3600`), net als de route van een overgenomen cursus. Geen afbeelding:
  404.
- **Rationale**: dezelfde afscherming als de andere afbeeldingen van een organisatie (feature 001); nginx
  levert de bytes. Een video in een eigen cursus mag de eigen organisatie altijd zien, ook een zacht
  verwijderde of een video die een eigen kopie van het origineel kreeg (spec 011 FR-014): de bestaande
  stap-thumbnailroute doet hetzelfde.
- **Alternatives considered**: de bestaande stap-route
  (`/courses/:id/steps/:stepId/videos/:videoId/thumbnail`) hergebruiken. Afgewezen: die kijkt alleen in
  het concept, terwijl de kaart de live versie toont.

## R3. Logo van de eigenaar bij een overgenomen cursus (FR-016 – FR-018)

- **Decision**: `courseReferenceRepository.referencesQuery` krijgt een `leftJoin('OrganisationStyle as s',
  's.organisationId', 'o.id')` en selecteert `s.logoImage as ownerLogoImage`. Het object `owner` krijgt
  `logoUrl`: `/media/logos/<logoImage>` als de eigenaar een eigen logo heeft en niet verwijderd is,
  anders `null`. Bij `null` toont de browser het standaardlogo.
- **Rationale**: één join, geen extra query. Logo's staan al openbaar onder `/media/logos/` (nginx,
  research R7 van spec 001) met een willekeurige bestandsnaam per upload, dus een nieuw logo krijgt een
  nieuw adres en een verwijderd logo verdwijnt vanzelf bij de volgende keer laden (FR-018). De naam van de
  eigenaar is al zichtbaar voor de ontvanger; het logo voegt geen gevoelige gegevens toe (spec,
  Assumptions).
- **Alternatives considered**:
  - De volledige huisstijl van de eigenaar meesturen (kleuren). Afgewezen: niet nodig.
  - Een aparte route voor logo's van andere organisaties met toegangscontrole. Afgewezen: logo's zijn al
    openbaar; extra controle beschermt niets.

## R4. Tellers bij een overgenomen cursus (FR-006, Clarifications)

- **Decision**: `reference.version` krijgt `videoStepCount` en `questionStepCount`, geteld uit de stappen
  van de gekozen versie die `loadReferences` al laadt (`stepType`). De bestaande velden `stepCount` en
  `videoCount` blijven (het venster van de overgenomen cursus gebruikt ze).
- **Rationale**: dezelfde betekenis als `videoStepCount`/`questionStepCount` van eigen cursussen ("N
  video's · N vragen" telt stappen), dus dezelfde tekst op elke kaart. Geen extra query.
- **Alternatives considered**: `videoCount` (verschillende video's) tonen. Afgewezen: telt anders dan bij
  eigen cursussen, zodat dezelfde cursus als eigen en als overgenomen andere getallen zou tonen.

## R5. De kaart als eigen onderdeel (FR-001, FR-002, FR-007)

- **Decision**: nieuw onderdeel `frontend/src/components/CourseCard.vue`. Het weet niets van
  `CoursesView`: het krijgt een **genormaliseerd** kaartobject en heeft slots voor wat per pagina
  verschilt.
  - Props: `card` = `{ kind: 'own' | 'copy' | 'takenOver', name, videoMode, origin, thumbnailUrl,
    logoUrl, logoAlt, description, videoStepCount, questionStepCount }`, en `to` (link) óf `@open`
    (knop) voor de hoofdactie.
  - Slots: `status` (onderdeel 3: `PublicationStatus` of de Quest-versie met meldingen), `meta`
    (bewerkt, beschikbaarheid) en `actions` (verwijderknop).
  - Een nieuwe helper `frontend/src/lib/courseCard.js` maakt het kaartobject uit een eigen cursus
    (`fromOwnCourse(course, { logoUrl, organisationName })`) en uit een overgenomen cursus (`fromReference(reference)`), met
    de herkomsttekst (`basedOnText`, "Overgenomen van …", "Eigen") en het icoon per soort.
  - `CoursesView` houdt de `<li class="row">` met de bestaande `data-test`-attributen en zet de kaart
    erin.
- **Rationale**: de cursusbibliotheek en de editor kunnen de kaart later gebruiken met hun eigen slots
  (backlog "UI-refactor van de cursus-editor"). De helper is los te testen met Vitest.
- **Alternatives considered**: twee kaarten (eigen en overgenomen). Afgewezen: precies het probleem dat
  deze feature oplost.

## R6. Klikken, toetsenbord en de verwijderknop (FR-008, FR-009, FR-011)

- **Decision**: het "stretched link"-patroon. De naam in de kaart is het enige hoofdelement: een
  `RouterLink` (eigen cursus, eigen kopie) of een `<button>` (overgenomen cursus) met een `::after` dat
  de hele kaart bedekt. De verwijderknop staat ernaast (niet erin) met een hogere `z-index`, zodat een
  klik erop de editor niet opent. Geen geneste interactieve elementen.
- **Rationale**:
  - Eén tabstop per kaart, met de naam als toegankelijke naam; Enter opent zoals nu.
  - De e2e-test `owner-withdraws.spec.js` klikt `takenOverRow(...).getByRole('button')`: een kaart van
    een overgenomen cursus MUST precies één knop houden. Dat klopt, want de verwijderknop staat alleen
    op eigen cursussen.
  - De verwijderknop is nu onzichtbaar tot hover; dat wordt "zichtbaar bij hover en focus, altijd op een
    aanraakscherm" (`@media (hover: none)`), FR-009.
- **Alternatives considered**: de hele kaart als `<a>` met de knop erin. Afgewezen: een knop in een link
  is ongeldige HTML en verwarrend voor schermlezers.

## R7. Indeling, hoogte en smalle schermen (FR-002, SC-001, SC-002, SC-004)

- **Decision**:
  - De pagina "Cursussen" krijgt een bredere pagina (`.page.page-wide`, `max-width: 1180px`); de
    standaard `.page` van 960 px blijft voor andere pagina's.
  - Breder dan 900 px: CSS-grid met vaste kolommen `176px 88px minmax(200px, 1fr) minmax(240px, 1.3fr)
    auto` (thumbnail met titel, logo, status, beschrijving, acties) en een vaste kaarthoogte (doel ±140
    px: thumbnail 160 × 80 px plus twee regels tekst).
  - Alle tekst wordt afgekapt: naam en herkomst op één regel met beletselteken en `title`, de status op
    hoogstens drie regels, de beschrijving op drie regels (`line-clamp`).
  - Smaller dan 900 px: één kolom, in dezelfde volgorde, zonder vaste hoogte; het logo klein naast de
    herkomst.
- **Rationale**: een vaste hoogte met afkappen is de enige manier om "precies dezelfde hoogte" (SC-001)
  te halen bij wisselende tekstlengte. 1180 px past op een scherm van 1280 px met de bestaande
  `padding-inline`. Bij ±140 px per kaart staan er op 1280 × 800 vier kaarten in beeld (SC-004).
- **Alternatives considered**: `min-height` met groeiende kaarten. Afgewezen: hoogtes lopen uiteen
  zodra één status een melding heeft.

## R8. Vervangende afbeelding (FR-014)

- **Decision**: een rustig vlak in `--surface-2` met het icoon `film` in het midden, even groot als een
  thumbnail (2 : 1). De kaart toont het bij `thumbnailUrl === null` en bij een `error`-event van de
  `<img>`. Afbeeldingen krijgen `loading="lazy"`.
- **Rationale**: het idee van de vervangende afbeelding op de Quest (FR-02-VR) zonder een nieuw
  bestand. Lazy laden houdt een lange lijst snel (Edge Cases, SC-007).
- **Alternatives considered**: de afbeelding van de Quest-app overnemen. Afgewezen: die hoort bij de
  VR-app en volgt de Quest-redesign.

## R9. Iconen per soort (FR-003)

- **Decision**: bestaande iconen uit `Icon.vue`: `building` (eigen), `copy` (eigen kopie), `link`
  (overgenomen). Het icoon staat vóór de herkomsttekst; de tekst blijft zichtbaar, zodat het icoon geen
  uitleg nodig heeft.
- **Rationale**: geen nieuwe iconen nodig; tekst plus icoon voldoet aan "niet alleen als icoon".
- **Alternatives considered**: alleen een icoon met tooltip (backlog). Afgewezen voor nu: NFR-03; de
  tekst is voor docenten duidelijker.

## R10. NRZ-logo: bestanden en plekken (FR-019, Clarifications)

- **Decision**:
  - Twee bestanden in `frontend/public/`, vast adres zonder build-hash (zoals nu):
    - `default-logo.png`: alleen het schild, uitgesneden uit `docs/NRZ stylesheet/Logo_NRZ_los.png`
      (transparante achtergrond; kleuren en vorm ongewijzigd; minstens 2× de grootste weergave,
      dus ±160 px hoog).
    - `default-logo-full.png`: het staande logo met tekst (`Logo_NRZ_los.png`, verkleind).
  - `defaultStyle.logoUrl` (frontend en backend) wordt `/default-logo.png`: dat is het logo dat de API
    teruggeeft voor een organisatie zonder eigen logo, en dat in de navigatie, de beheeromgeving, de
    huisstijlinstellingen en op de kaart staat (kleine plekken). Nieuw in de frontend:
    `defaultStyle.fullLogoUrl = '/default-logo-full.png'` voor `LoginView` en `AdminLoginView`.
  - `default-logo.svg` (Yonder) wordt verwijderd.
  - Het uitsnijden gebeurt één keer tijdens de implementatie; het resultaat wordt gecommit. Er komt geen
    beeldbibliotheek als dependency.
- **Rationale**: het schild blijft herkenbaar in een vak van 28–48 px; op de inlogpagina is ruimte voor
  de tekst. De bestandsnamen blijven onder `/` zodat de API ze kan teruggeven. De staande variant met
  tekst past beter boven een inlogformulier dan de liggende (`Logo_NRZ_los_lang.png`), die op een smal
  scherm te klein wordt. `05 Logo_NRZ_RGB_schildwit.png` heeft afwijkende, minder heldere kleuren en
  wordt niet gebruikt.
- **Alternatives considered**: een SVG natekenen. Afgewezen: het logo wordt niet nagetekend (spec,
  Assumptions).
- **Open (buiten de code)**: de NRZ moet bevestigen dat het schild los gebruikt mag worden (spec,
  Assumptions). Tot die tijd is optie C uit de verduidelijking de terugvaloptie: dan wordt
  `default-logo.png` een kopie van het volledige logo.

## R11. NRZ-kleuren en leesbaarheid (FR-020, FR-021)

- **Decision**:
  - `defaultStyle.primaryColour = '#0E4194'`, `secondaryColour = '#009FE3'` in
    `backend/src/config/defaultStyle.js` en `frontend/src/config/defaultStyle.js`, en de beginwaarden van
    `--brand`/`--brand-2` in `frontend/src/styles.css`.
  - `inkFor(hex)` in `frontend/src/lib/util.js` kiest voortaan de tekstkleur (wit of `#111418`) met het
    **hoogste contrast** volgens WCAG, in plaats van de vaste grens `L > 0.45`. Met de oude grens krijgt
    lichtblauw #009FE3 witte tekst (contrast 3,0 : 1, onder AA); met de nieuwe regel donkere tekst
    (±6,2 : 1). Donkerblauw #0E4194 houdt witte tekst (±9,5 : 1).
  - Nieuwe variabele `--brand-2-text: color-mix(in srgb, var(--brand-2) 72%, black)` (zoals
    `--brand-text`). `RouteTree.vue` gebruikt die voor tekst in plaats van `--brand-2`, want lichtblauw op
    wit is 3 : 1.
- **Rationale**: FR-021 vraagt AA in de standaardhuisstijl. De nieuwe `inkFor` is ook voor eigen
  kleuren van organisaties beter of gelijk: hij kiest altijd de best leesbare van de twee. Organisaties
  zonder eigen kleuren hebben geen rij in `OrganisationStyle` (`saveOrRemove`), dus ze krijgen de nieuwe
  kleuren zonder migratie.
- **Alternatives considered**:
  - Een donkerder lichtblauw als tweede kleur. Afgewezen: wijkt af van de NRZ-kleuren (clarify,
    optie A).
  - `inkFor` laten zoals hij is. Afgewezen: haalt FR-021 niet.

## R12. Tests die op de opmaak leunen (FR-011, SC-006)

- **Decision**: de volgende selectors blijven werken, zonder de e2e-tests aan te passen:
  - `li.row` / `.row` / `li` gefilterd op naam (`004 course-list`, `006 unpublish`, `010 owner-withdraws`,
    `012 flat-course`);
  - de `data-test`-attributen uit FR-011 en `publication-status` (`006 publish`);
  - de tekst "2 video’s · 1 vraag" (gekrulde apostrof) in de rij (`004 course-list`);
  - `getByTitle('Verwijderen')` voor de verwijderknop;
  - `[data-test="taken-over-pill"]` met precies de tekst "Overgenomen van <naam>": het icoon staat
    erbuiten of is `aria-hidden` zonder tekst;
  - één knop in `[data-test="taken-over-row"]` (R6).

  Vitest: `frontend/tests/courses-view.test.js` wordt bijgewerkt, en er komt
  `frontend/tests/course-card.test.js` bij (kaart en `courseCard.js`). In de backend worden
  `style.test.js` (nieuwe standaardwaarden) en de tests van de cursuslijst en de verwijzingen uitgebreid
  (thumbnail, `owner.logoUrl`, tellers).
- **Rationale**: SC-006 is het makkelijkst te halen door de opmaak achter dezelfde haakjes te houden.
- **Alternatives considered**: nieuwe `data-test`-namen en alle e2e-tests bijwerken. Afgewezen: meer werk
  zonder winst.

## R13. Wat niet verandert

- De Quest-API (`/api/quest/v1`) en de Quest-thumbnail veranderen niet (FR-022): `questThumbnail.js` wordt
  alleen hergebruikt.
- De cursusbibliotheek, `TakenOverCourseDialog` en de editor krijgen de kaart niet (buiten scope); ze
  krijgen wel de nieuwe standaardkleuren en het nieuwe logo, omdat die overal gelden.
- Geen databasewijziging en geen wijziging aan het ERD.
