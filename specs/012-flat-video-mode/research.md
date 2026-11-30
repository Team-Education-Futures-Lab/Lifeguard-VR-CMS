# Research: Platte video's naast 360°-video's (pancake mode)

Alle punten uit de Technical Context zijn hieronder beslist; er zijn geen open NEEDS
CLARIFICATION-punten. Verwijzingen naar code zijn relatief aan de repository.

## R1 — Het videotype bepalen bij het uploaden

**Decision**: één pure regel, `videoModeOf({ width, height, sampleAspectRatio })`:
`'360'` als `width === 2 * height` én de pixels vierkant zijn (zoals nu in
`backend/src/lib/videoVerification.js`) én de video geen rotatiekenmerk van 90° of 270° heeft,
anders `'flat'`. Een gedraaide video (telefoon, rechtop) is in de weergave hoger dan breed en dus
nooit 360°; zonder deze voorwaarde zou een rechtop gefilmde video van gecodeerd 1920×960 als 360°
gelden. ffprobe geeft de rotatie in `side_data_list`/`tags.rotate`, de browser in de
`tkhd`-matrix. `probeVideo` gooit niet meer
`video_not_360`, maar geeft `videoMode` terug naast duur en afmetingen. De code `video_not_360`
en de melding verdwijnen uit `backend/src/lib/videoMessages.js` en
`frontend/src/lib/videoMessages.js`. De server bepaalt het type altijd zelf; een type uit de
browser wordt genegeerd (FR-004).

**Rationale**: de opdracht zegt "dezelfde controle die nu al bestaat"; de bestaande
voorwaarde (2:1 én vierkante pixels) wordt zo de grens tussen de typen in plaats van een
weigering. Eén pure functie is eenvoudig te testen.

**Alternatives considered**: 360°-metadata in het bestand lezen (spec 002 koos daar al bewust
niet voor); de docent laten kiezen (afgewezen door de stakeholder).

## R2 — Maximale resolutie per type

**Decision**: `resolutionAllowed({ width, height, videoMode }, { maxWidth, maxHeight })`:
- 360°: `width ≤ maxWidth && height ≤ maxHeight` (ongewijzigd);
- plat: `max(width, height) ≤ maxWidth && min(width, height) ≤ maxHeight` (Clarifications,
  FR-002a). Geen minimum.

Dezelfde instellingen `VIDEO_MAX_WIDTH`/`VIDEO_MAX_HEIGHT` en dezelfde route
`GET /videos/upload-settings`. De melding `video_resolution_too_high` krijgt voor platte video's
een tekst met beide standen (zie [contracts/ui.md](contracts/ui.md)); de code blijft gelijk, de
browser kiest de tekst op basis van het type.

**Rationale**: telefoonvideo's zijn vaak gecodeerd als liggend beeld met een rotatiekenmerk, of
echt staand; met lange/korte zijde maakt dat niet uit. De VR-bril heeft dezelfde decodergrens.

**Alternatives considered**: geen grens (risico op onafspeelbare 8K-video's); aparte lagere
grens (onnodig streng, afgewezen in Clarifications).

## R3 — Dezelfde regel in de browser

**Decision**: `frontend/src/lib/videoCheck.js` gebruikt dezelfde twee pure functies (kopie in
`frontend/src/lib/videoMode.js`, net als `completeness.js` naast `courseCheck.js`). Een gedeelde
set gevallen `backend/tests/fixtures/video-mode-cases.json` houdt browser en server gelijk.
`checkVideo` geeft `{ status: 'ok', width, height, videoMode }`. De browser leest de
pixelverhouding uit de `pasp`-box van de videotrack als die er is (anders: vierkant). Bij
`status: 'unknown'` toont het venster dat het type na het uploaden wordt bepaald (FR-003).

**Rationale**: SC-002 vraagt dat het getoonde type klopt met het opgeslagen type; zonder de
pixelverhouding zou een zeldzame anamorfe 2:1-video verschillen.

**Alternatives considered**: alleen de server laten beslissen en het type pas na het uploaden
tonen (in strijd met de opdracht).

## R4 — Opslag: alleen bij de video

**Decision**: nieuwe kolom `Video.videoMode ENUM('360','flat') NOT NULL DEFAULT '360'`. De
migratie zet zo alle bestaande video's op 360° (FR-005). Het type van een concept of versie
wordt **niet** opgeslagen maar afgeleid uit de video's van haar onderdelen, met één helper
`versionVideoMode(steps, videoModeById)` → `'360' | 'flat' | 'mixed' | null` (`null` = geen
video's) in `backend/src/lib/videoMode.js`.

**Rationale**: een gepubliceerde versie verandert nooit, en het type van een video ook niet, dus
het afgeleide type van een gepubliceerde versie ligt vanzelf vast (FR-010). Alle plekken die het
type nodig hebben, laden de onderdelen al (cursusoverzicht via `publicationInfo`, conceptdocument,
bibliotheek, Quest-API via `versionContents` + `videoFiles`, verwijzingen); er komt alleen
`videoMode` bij in de `select` van de video's. Geen dubbele waarheid die uit de pas kan lopen.

**Alternatives considered**: `CourseVersion.videoMode` opslaan en bij opslaan/publiceren/kopiëren
bijwerken. Sneller voor filteren in SQL, maar het filteren gebeurt al in de browser op de
volledige lijst (specs/003, 009), dus geen winst; wel een extra plek die bij elke schrijfactie
(ook `copyVersionAsDraft` van spec 011) bijgehouden moet worden.

## R5 — Nooit gemengd bij opslaan

**Decision**: in `saveDraftTransaction` (`backend/src/modules/courses/courseService.js`), na
`checkVideos`: de typen van alle video's in de nieuwe onderdelen ophalen (ook zacht verwijderde,
beperkte en meegekregen video's, Beslissing 2) en bij `'mixed'` een `400 validation_failed` (`validationError`) geven
met veld `steps` en de melding uit [contracts/api.md](contracts/api.md). De transactie wordt dan
teruggedraaid; het concept blijft gelijk (FR-008).

**Rationale**: het concept wordt al per cursus vergrendeld (`lockDraft`, `FOR UPDATE`), dus twee
tabbladen worden na elkaar verwerkt; het tweede ziet het opgeslagen concept niet, maar zijn
eigen volledige document, en dat is gemengd of niet. Het type van een video verandert nooit, dus
er is geen race op de video zelf.

**Alternatives considered**: alleen de browser laten controleren (niet genoeg: FR-008 eist de
server, ook buiten de interface om).

## R6 — Nooit gemengd bij publiceren (compleetheidscontrole)

**Decision**: `checkCourse` krijgt een nieuwe melding `mixedVideoModes` ("Gebruik in één cursus
alleen 360°-video's of alleen platte video's"), zonder `stepId`, als de video-onderdelen beide
typen hebben. Het conceptdocument krijgt per onderdeel `video.videoMode`, zodat de server
(`publishCourse`) en de editor (`frontend/src/lib/completeness.js`) dezelfde regel draaien; de
gedeelde gevallen in `backend/tests/fixtures/course-check-cases.json` krijgen een gemengd geval.

**Rationale**: FR-009; zo is het één regel met één tekst in de bestaande meldingenlijst.

## R7 — Videokeuze in de editor

**Decision**: de editor berekent het concepttype uit `ed.stepVideos` van de onderdelen, **zonder**
het onderdeel waarvoor gekozen wordt (Beslissing 3). `VideoPicker.vue` sorteert: passende video's
bovenaan (in de bestaande volgorde), daaronder de andere video's, uitgeschakeld (`aria-disabled`,
niet klikbaar), met de uitleg uit [contracts/ui.md](contracts/ui.md). Zoeken werkt over beide
groepen. `GET /videos` geeft al alle bibliotheekvideo's; er komt alleen `videoMode` in de DTO.

## R8 — Labels en filters

**Decision**:
- `toVideoDto` + `videoMode`. `filterVideos` en `filterCourses` krijgen een parameter
  `videoMode: 'all' | '360' | 'flat'`, bewaard zoals de andere filters (`lastView`).
- `GET /courses` (cursusoverzicht): per cursus `videoMode` (concept; bij een overgenomen cursus de
  gekozen versie; `null` zonder video's) en `liveVideoMode` (live versie, `null` als er geen live
  versie is of die geen video's heeft).
- Het conceptdocument: `videoMode` van het concept (voor de editorkop).
- `GET /course-library` en `/course-library/:id`: `videoMode` van de getoonde versie, zonder
  video's `'360'` (Beslissing 5).
- Eén component `VideoModePill.vue` voor het label, overal hetzelfde.

## R9 — Quest-API

**Decision**: `buildQuestContent` krijgt het veld `videoMode` (`'360'` of `'flat'`, zonder video's
`'360'`), afgeleid uit de video's van de live of gekozen versie. Omdat de lijst en de download
allebei uit `buildQuestContent` komen, staat het veld in `GET /courses` en `GET /courses/:id` met
dezelfde waarde, en telt het (een paar bytes) mee in `downloadSizeBytes`, zoals `thumbnailUrl`.
`videoFiles` selecteert ook `videoMode`. Het contract
`specs/007-quest-api/contracts/quest-api.md` is bijgewerkt (toevoeging binnen v1).

**Rationale**: FR-014/FR-015; binnen v1 mogen velden worden toegevoegd (Compatibiliteit in het
contract). Geen veld per video (Assumptions).

## R10 — Thumbnails van platte video's

**Decision**: `makeThumbnail` maakt voor platte video's een 1024×512-afbeelding waarin het beeld
in zijn geheel past, met donkere balken (ffmpeg `scale=1024:512:force_original_aspect_ratio=decrease,
pad=1024:512:(ow-iw)/2:(oh-ih)/2:color=black`); voor 360°-video's blijft `scale=1024:512`.
ffmpeg draait staande video's met een rotatiekenmerk standaard goed. De voorvertoning in het
uploadvenster toont het beeld met `object-fit: contain`.

**Rationale**: alle thumbnailvakken in de interface en op de Quest (spec 008) zijn 2:1; zonder
balken zou een platte video uitgerekt of afgesneden worden. Bevestigd in de spec
(Clarifications, FR-011a).

**Alternatives considered**: de thumbnail in eigen verhouding opslaan en de vakken aanpassen;
meer werk in veel componenten en in de Quest-app, zonder winst voor de docent.

## R11 — Delen, overnemen, kopiëren

**Decision**: geen eigen logica nodig. Gedeelde video's hebben hun eigen `videoMode`; een
overgenomen cursus en een kopie volgen uit hun versie (R4) omdat `copyVersionAsDraft` de
onderdelen met hun video's kopieert. Voor FR-016a geeft de verwijzingsstatus
(`courseReferenceService`, `newVersion`) ook `videoMode` van de nieuwe versie en `videoMode` van
de gekozen versie; het venster toont de zin alleen als die verschillen.

## R12 — Constitutie, ERD en requirements

**Decision**:
- ERD `docs/Diagrams.simp`: veld `videoMode` bij `Video`.
- Constitutie principe III spreekt van "360°-video's"; voorstel PATCH 3.0.1: "video's
  (360° en plat)". Geen inhoudelijke wijziging; de regels gelden al voor elk videobestand.
- `docs/Requirements.docx` blijft ongewijzigd tot de stakeholder het nieuwe requirement
  vastlegt; de spec noemt de afwijking van FR-13. Het backlog-item in de Quest-repo krijgt de
  verwijzing naar het bijgewerkte contract.

## R13 — Testbestanden

**Decision**: de bestaande fixtures worden hergebruikt: `not-360-640x360.mp4` en
`square-1024x1024.mp4` zijn nu geldige platte video's (tests die een weigering verwachtten,
worden omgezet). `make-fixtures.sh` maakt erbij: een staande platte video (bijv. 360×640) en een
platte video die alleen met de lange/korte-zijde-regel te groot is. Integratietests gebruiken de
lage testgrenzen van `VIDEO_MAX_WIDTH`/`VIDEO_MAX_HEIGHT` waar nodig.

## R14 — Risico's voor de Quest-spec (overdracht)

- Telefoonvideo's met een rotatiekenmerk: de Quest-app moet het beeld in de juiste stand tonen;
  het CMS geeft geen afmetingen door (de speler kan ze zelf lezen).
- Platte video's met niet-vierkante pixels: de speler moet de weergaveverhouding gebruiken.
- Een platte video van precies 2:1 wordt als 360° afgespeeld (geaccepteerd risico).
