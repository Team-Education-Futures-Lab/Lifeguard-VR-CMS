# API-contract: videobestanden voor de speler

**Feature**: [spec.md](../spec.md) | **Plan**: [plan.md](../plan.md) | **Research**: R1, R2, R4

Drie nieuwe leesroutes, elk naast de bestaande thumbnail-route van dezelfde toegangsplek en met precies
dezelfde toegangsregel ([data-model.md](../data-model.md)). Geen body; alleen `GET`. De CSRF-controle geldt
niet voor `GET`, de sessiecookie wel.

## Gemeenschappelijk

**Verzoek**: `GET <route>`, optioneel met `Range: bytes=<start>-[<eind>]` (de browser stuurt dat zelf).

**Antwoord met toegang**:

| | Productie (nginx) | Zonder nginx (ontwikkeling, tests) |
|---|---|---|
| Status | `200` met het hele bestand, of `206 Partial Content` bij `Range` (door nginx) | idem, door Express `res.sendFile` |
| `Content-Type` | `video/mp4` | `video/mp4` |
| `Cache-Control` | `private, max-age=0, must-revalidate` | idem |
| `Accept-Ranges` | `bytes` | `bytes` |
| Wie levert de bytes | nginx na `X-Accel-Redirect: /internal/videos/<storageKey>` (de API stuurt een lege `200` met die header) | Express |

**Antwoord zonder toegang**:

| Situatie | Status | Body |
|---|---|---|
| Niet ingelogd of sessie verlopen | `401` | zoals nu bij elke route onder `/api/organisation` of `/api/admin` |
| Geen toegang volgens de regel, onbekende video, onbekend onderdeel, verkeerde cursus, ongeldig id, of het bestand staat niet meer op schijf | `404` | precies dezelfde body als `GET …/thumbnail` voor een video die niet bestaat (`not_found`) |
| Docent op een `/api/admin/…`-route, of beheerder op een `/api/organisation/…`-route | zoals nu bij de thumbnail-routes (`401`/`403` van `requireAdmin`/`requireOrganisation`) | zoals nu |

Er is geen antwoord dat verraadt dat een video bestaat maar niet toegankelijk is (FR-023).
`/internal/videos/…` rechtstreeks: `404` (nginx `internal`, FR-024).

## Routes

### `GET /api/organisation/videos/:id/file`

Bibliotheek en videokeuze. Regel: `videoRepository.findVisible(id, organisationId)` (eigen, algemeen, of
selectief gedeeld; niet verwijderd; eigenaar niet verwijderd). Zelfde regel als
`GET /api/organisation/videos/:id/thumbnail`.

### `GET /api/organisation/courses/:id/steps/:stepId/videos/:videoId/file`

Cursus-editor. Regel: `:videoId` staat in videostap `:stepId` van het concept van eigen cursus `:id`
(`ownCoursesQuery`), ook als de video intussen beperkt of zacht verwijderd is of uit het origineel van een
eigen kopie komt. Zelfde regel als `GET …/steps/:stepId/videos/:videoId/thumbnail`.

### `GET /api/admin/videos/:id/file`

Beheer. Regel: de video bestaat; zacht verwijderd alleen zolang een cursusonderdeel hem gebruikt.
Zelfde regel als `GET /api/admin/videos/:id/thumbnail`.

## Nieuwe velden in bestaande antwoorden

Toevoegingen; bestaande velden ongewijzigd. Clients die de velden niet kennen, blijven werken.

### Video in de bibliotheek (alle antwoorden met `toVideoDto`: lijst, details, na wijzigen)

```json
{
  "id": 12,
  "name": "Strand overzicht",
  "videoMode": "360",
  "thumbnailUrl": "/api/organisation/videos/12/thumbnail",
  "fileUrl": "/api/organisation/videos/12/file",
  "owner": { "id": 3, "name": "Zwemclub West", "isOwn": false }
}
```

(Ingekort; overige velden zoals in specs/003 contracts/api.md.)

### Video in een onderdeel van het concept (`GET /api/organisation/courses/:id`, `steps[].video`)

```json
{
  "id": 12,
  "name": "Strand overzicht",
  "durationSeconds": 95,
  "thumbnailUrl": "/api/organisation/courses/7/steps/41/videos/12/thumbnail",
  "fileUrl": "/api/organisation/courses/7/steps/41/videos/12/file",
  "videoMode": "360",
  "owner": { "id": 3, "name": "Zwemclub West", "isOwn": false },
  "available": true,
  "keptByLiveVersion": false,
  "keptFromOriginal": false
}
```

`owner` en `fileUrl` zijn nieuw (specs/004 contracts/api.md). Ook in het antwoord na opslaan, omdat dat
hetzelfde concept-document teruggeeft.

### Video in het beheer (`toAdminVideoDto`: lijst en venster)

```json
{
  "id": 12,
  "thumbnailUrl": "/api/admin/videos/12/thumbnail",
  "fileUrl": "/api/admin/videos/12/file",
  "owner": { "id": 3, "name": "Zwemclub West", "deleted": false }
}
```

(Ingekort; overige velden zoals in specs/014 contracts/api.md.)

## Niet gewijzigd

- De Quest-API (`/api/quest/v1`), inclusief `GET /videos/:videoId`.
- De thumbnail-routes en hun regels.
- De cursusbibliotheek, overgenomen cursussen en de afbeelding van een cursus (geen `fileUrl`; geen speler,
  spec Clarifications).
