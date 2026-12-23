# API-contract: videobeheer door de beheerder

Bouwt voort op de contracten van spec 001 (beheerder), 002 en 003 (video's): basis-URL `/api`,
sessiecookie `sid`, CSRF-header `X-Requested-With: cms` op schrijvende verzoeken, foutformaat
`{ "error": { "code", "message", "fields"? } }`. `code` is Engels, `message` is Nederlands.

Alle routes hieronder staan onder `/api/admin/videos` en vragen een **beheerderssessie**
(`requireAdmin`): zonder sessie `401 not_authenticated`, verlopen `401 session_expired`, met een
organisatiesessie `403 forbidden` (FR-018). Een `:id` dat geen positief geheel getal is, geeft
`404 not_found`.

De routes van organisaties (`/api/organisation/videos…`) veranderen niet (FR-019).

## Gemeenschappelijk: een video voor de beheerder

```json
{ "id": 17, "name": "Zwembad overzicht",
  "description": "Overzicht van het diepe bad.\nGeschikt als start.",
  "videoMode": "360", "durationSeconds": 95, "fileSizeBytes": 3221225472,
  "uploadedAt": "2026-10-22T09:14:03Z", "deletedAt": null,
  "thumbnailUrl": "/api/admin/videos/17/thumbnail",
  "owner": { "id": 3, "name": "Zwembad De Hoven", "deleted": false },
  "visibility": "selective",
  "accessOrganisations": [ { "id": 5, "name": "Zwembad Oost" } ],
  "courseCount": 3, "publishedCourseCount": 2 }
```

- `description` is `null` zonder beschrijving; `deletedAt` is `null` voor een actieve video.
- `visibility` en `accessOrganisations` staan er altijd (de beheerder ziet ze bij elke video);
  `accessOrganisations` is `[]` tenzij `visibility` `selective` is en bevat alleen actieve
  organisaties.
- `courseCount`: aantal cursussen dat de video gebruikt (research R4). Voor een verwijderde video:
  het aantal cursussen dat hem vasthoudt (alle, research R5).
- `publishedCourseCount` (toegevoegd na de handmatige test van 2026-12-04): hoeveel van die
  niet-verwijderde cursussen de video op de Quests hebben, in de live versie of in een versie die een
  andere organisatie heeft overgenomen. De rest heeft hem alleen in het concept.

## `GET /api/admin/videos`

`200`:

```json
{ "videos": [ <video>, … ],
  "deletedHeldVideos": [ <video met deletedAt gevuld>, … ],
  "storage": { "totalBytes": 214748364800, "usedBytes": 96636764160, "freeBytes": 107374182400,
               "activeVideosBytes": 85899345920, "deletedHeldVideosBytes": 3221225472,
               "lowThresholdBytes": 32212254720, "fullThresholdBytes": 21474836480,
               "status": "ok" } }
```

- `videos`: alle niet-verwijderde video's van alle organisaties, ook van verwijderde
  organisaties, nieuwste eerst (`uploadedAt` desc, `id` desc), zonder paginering (FR-002).
- `deletedHeldVideos`: verwijderde video's waarnaar nog een onderdeel van een cursus verwijst
  (FR-020, research R3), laatst verwijderd eerst.
- `storage`: research R6. `status` is `ok`, `low` of `full`. Kan de opslag niet gelezen worden,
  dan is `storage` `null` en zijn de lijsten er gewoon (FR-017).

## `GET /api/admin/videos/:id`

`200`: `<video>` plus

```json
{ "courses": [
    { "id": 41, "name": "Diep water", "ownerName": "Zwembad De Hoven", "ownerDeleted": false,
      "courseDeleted": false, "usage": "current", "published": true } ] }
```

- Actieve video: alleen niet-verwijderde cursussen met `usage: "current"` (FR-007).
- Verwijderde video: alle cursussen die hem vasthouden; `usage` is `current` of
  `oldVersionOnly`, `courseDeleted` kan `true` zijn (FR-022).
- `published`: de video staat via deze cursus op de Quests (live versie of overgenomen versie);
  `false` voor een cursus met de video alleen in het concept, in een oude versie of als de cursus
  verwijderd is.
- Gesorteerd op `name`, dan `id`.
- `404 not_found` als de video niet bestaat, of verwijderd is én door geen enkel onderdeel meer
  wordt vastgehouden (opgeruimd).

## `PATCH /api/admin/videos/:id`

Body (alle velden optioneel, minstens één): `{ "name", "description", "visibility",
"accessOrganisationIds" }`. Andere velden worden genegeerd (eigenaar, soort, bestanden).

- `200`: de bijgewerkte `<video>` met `courses` (als bij `GET /:id`).
- `400 validation_failed` met `fields`, met **precies dezelfde** meldingen als
  `PATCH /api/organisation/videos/:id` (spec 003), bijvoorbeeld:
  - `name`: "Vul een naam in." / te lang;
  - `description`: "De beschrijving mag maximaal 1000 tekens zijn.";
  - `accessOrganisationIds`: "Kies minstens één organisatie, of kies ‘Alleen eigen
    organisatie’." / onbekende organisatie (ook: de eigenaar zelf kiezen).
- `404 not_found` ("Niet gevonden."): video bestaat niet of is verwijderd (FR-014).
- Bij succes met een echte verandering: één `AdminActionLog`-regel `videoUpdate` in dezelfde
  transactie (FR-013, data-model.md).
- `409 video_in_use_warning` met `organisationCount`, en `acknowledgedOrganisationCount` in het
  verzoek: zoals bij de eigenaar (gewijzigd door spec 026, zie
  [../../026-manual-check-improvements/contracts/api.md](../../026-manual-check-improvements/contracts/api.md)).

## `DELETE /api/admin/videos/:id`

- `204`: zacht verwijderd, precies als door de eigenaar (`deletedAt = UTC_TIMESTAMP()`); de
  bestanden volgen de opruimregel van spec 002 FR-020a (FR-011). Eén `AdminActionLog`-regel
  `videoDelete` in dezelfde transactie.
- `404 not_found`: video bestaat niet of is al verwijderd.

## `GET /api/admin/videos/:id/thumbnail`

- `200` via `X-Accel-Redirect` (nginx levert de bytes, constitution III), `Content-Type:
  image/jpeg`, `Cache-Control: private, max-age=3600`. Ook voor verwijderde video's uit
  `deletedHeldVideos` en video's van verwijderde organisaties.
- `404 not_found` zonder thumbnail of als het bestand al is opgeruimd.

## Gewijzigd: `GET /api/admin/action-log`

Geen nieuwe velden. `action` kan nu ook `videoUpdate` of `videoDelete` zijn; `organisation` is de
eigenaar van de video; `details` volgt data-model.md § AdminActionLog.
