# API-contract: Platte video's naast 360°-video's

Alleen toevoegingen aan bestaande antwoorden, plus één nieuwe weigering bij opslaan en één nieuwe
melding bij publiceren. Alle routes, afscherming en het foutformaat blijven zoals in de eerdere
features. Waarden van `videoMode`: `"360"` of `"flat"`; `null` = geen video's.

## Videotype bij het uploaden

- De upload (tus, specs/002) verandert niet van vorm. De client stuurt **geen** type mee; een
  meegestuurd type wordt genegeerd (FR-004).
- De code `video_not_360` vervalt: een video met een andere verhouding wordt geaccepteerd als
  `"flat"`.
- `video_resolution_too_high` blijft, met de regel per type uit research R2. De `message` voor een
  platte video:
  "De beeldkwaliteit van deze video is te hoog voor de VR-bril. Sla de video opnieuw op met een
  lagere resolutie: maximaal 5760 × 2880 beeldpunten, of 2880 × 5760 als de video rechtop is."
  (met de ingestelde getallen).
- `GET /videos/upload-settings`: ongewijzigd (`maxWidth`, `maxHeight` gelden voor beide typen).

## Gewijzigd: video-objecten (`GET /videos`, `GET /videos/:id`, einde van de upload, `PUT /videos/:id`)

```json
{ "id": 12, "name": "Zwembad overzicht", "videoMode": "flat", "...": "bestaande velden" }
```

- `videoMode` altijd gevuld. `PUT /videos/:id` negeert een meegestuurd `videoMode` (het type is
  niet te wijzigen).

## Gewijzigd: het conceptdocument (`GET/PUT /courses/:id`, `POST …/publish`, `…/unpublish`, `PUT …/availability`)

```json
{
  "videoMode": "360",
  "steps": [
    { "id": 101, "stepType": "video", "videoId": 12,
      "video": { "id": 12, "videoMode": "360", "...": "bestaande velden" } }
  ]
}
```

- `videoMode` op documentniveau: het concepttype (`"360"`, `"flat"` of `null`).
- `video.videoMode` per video-onderdeel, ook bij zacht verwijderde, beperkte en meegekregen
  video's (nodig voor de controle in de editor, research R6).

## Gewijzigd: `PUT /courses/:id` (concept opslaan) — nieuwe weigering

Bevat het nieuwe concept video's van beide typen:

```json
{ "code": "validation_failed",
  "message": "Controleer de ingevulde gegevens.",
  "fields": { "steps": "Gebruik in één cursus alleen 360°-video's of alleen platte video's." } }
```

- Status `400`, het bestaande foutformaat van `validationError` (`backend/src/lib/errors.js`).
  Er verandert niets aan het opgeslagen concept (FR-008).
- Dit gebeurt na de bestaande controles (ids, video's uit de bibliotheek).

## Gewijzigd: `POST /courses/:id/publish` — nieuwe melding

`422 course_incomplete` kan een extra melding bevatten (zonder `stepId`):

```json
{ "code": "mixedVideoModes", "message": "Gebruik in één cursus alleen 360°-video's of alleen platte video's." }
```

## Gewijzigd: `GET /courses` (cursusoverzicht)

Per cursus:

- `videoMode`: het concepttype (`null` zonder video's);
- `liveVideoMode`: het type van de live versie, `null` als er geen live versie is of die geen
  video's heeft. De interface toont het naast de status als het verschilt van `videoMode`.

## Gewijzigd: `GET /course-references` en `GET /course-references/:courseId` (spec 010)

Per verwijzing:

- `videoMode`: het type van de gekozen versie (`null` zonder video's);
- `newVersion.videoMode` (als er een nieuwe versie is): het type van die versie. De interface toont
  de zin van FR-016a als dit verschilt van `videoMode` (beide `null` gelden als `"360"`).

## Gewijzigd: `GET /course-library` en `GET /course-library/:id` (spec 009)

Per cursus `videoMode` van de getoonde versie, nooit `null` (zonder video's: `"360"`). Filteren
gebeurt in de browser op de volledige lijst, zoals de andere filters.

## Gewijzigd: Quest-API (`GET /api/quest/v1/courses`, `GET /api/quest/v1/courses/:courseId`)

Zie het bijgewerkte contract `specs/007-quest-api/contracts/quest-api.md`: per cursus
`"videoMode": "360" | "flat"`, het type van de live of gekozen versie, zonder video's `"360"`.
Toevoeging binnen v1; een app die het veld niet kent of mist, neemt `"360"` aan.
