# API-contract: Cursusoverzicht – elke cursus als dezelfde kaart

**Feature**: [../spec.md](../spec.md) | **Plan**: [../plan.md](../plan.md)

Alle routes vallen onder de bestaande afscherming van organisaties (`/api/organisation`, sessie en
CSRF, feature 001). Alleen uitbreidingen: bestaande velden veranderen niet, zodat de editor, het
venster van een overgenomen cursus en de cursusbibliotheek blijven werken. De Quest-API
(`/api/quest/v1`) verandert niet (FR-022).

## GET /api/organisation/courses (gewijzigd)

Per cursus komen er twee velden bij:

```json
{
  "courses": [
    {
      "id": 12,
      "name": "Redden bij stroming",
      "description": "Herken een muistroom en haal een zwemmer veilig uit het water.",
      "thumbnailUrl": "/api/organisation/courses/12/thumbnail?v=87",
      "updatedAt": "2026-12-07T14:03:11.000Z",
      "videoStepCount": 2,
      "questionStepCount": 1,
      "status": "published",
      "publication": { "…": "ongewijzigd (spec 006)" },
      "lastPublishedVersionNumber": 3,
      "videoMode": "360",
      "liveVideoMode": "360",
      "visibility": "public",
      "receiverCount": 2,
      "basedOn": null
    }
  ]
}
```

- `description` (string): de beschrijving van het concept, zoals de editor hem toont.
- `thumbnailUrl` (string | null): zie research R1. Versie: de live versie als die er is, anders het
  concept. `v` is het id van de video die de afbeelding levert; de server negeert het. `null` als de
  route geen video met thumbnail heeft.
- Sortering, filtering en alle andere velden blijven gelijk.
- Aantal queries: één meer dan nu (`videoFiles` voor de video's in concept en live versie), onafhankelijk
  van het aantal cursussen.

## GET /api/organisation/courses/:id/thumbnail (nieuw)

- Alleen voor een eigen, niet verwijderde cursus van de organisatie in de sessie (eigen cursus en eigen
  kopie). Anders `404 notFound`, ook voor een cursus van een andere organisatie.
- Kiest de video met dezelfde regel als `thumbnailUrl` in de lijst (live versie, anders concept).
  Geen video met thumbnail: `404 notFound`.
- Antwoord: `X-Accel-Redirect` naar het thumbnailbestand (`sendStoredFile`), `Content-Type: image/jpeg`,
  `Cache-Control: private, max-age=3600`. De API stuurt zelf geen bytes (constitution III).
- Query-parameter `v` wordt genegeerd.

## GET /api/organisation/course-references (gewijzigd)

En evenzo `GET /api/organisation/course-references/:courseId` en elk antwoord dat een referentieobject
teruggeeft (spec 010 contracts/api.md § Gedeeld). Erbij:

```json
{
  "owner": { "id": 4, "name": "Reddingsbrigade Zandvoort", "logoUrl": "/media/logos/6f1c…9a.png" },
  "version": {
    "versionNumber": 2,
    "publishedAt": "2026-11-30T09:12:00.000Z",
    "stepCount": 5,
    "videoCount": 2,
    "videoStepCount": 3,
    "questionStepCount": 2
  }
}
```

- `owner.logoUrl` (string | null): het eigen logo van de eigenaar; `null` als de eigenaar geen eigen logo
  heeft of verwijderd is. De browser toont dan het standaardlogo.
- `version.videoStepCount`, `version.questionStepCount` (number): stappen per soort in de gekozen versie,
  met dezelfde betekenis als bij eigen cursussen.
- Geen extra query: `OrganisationStyle` wordt in `referencesQuery` gejoind; de stappen zijn al geladen.

## GET /api/organisation/style (alleen andere standaardwaarden)

Vorm ongewijzigd. Voor een organisatie zonder eigen waarden:

```json
{
  "primaryColour": { "value": "#0E4194", "isDefault": true },
  "secondaryColour": { "value": "#009FE3", "isDefault": true },
  "logo": { "url": "/default-logo.png", "isDefault": true }
}
```

Hetzelfde na "Standaard" terugzetten (`DELETE /api/organisation/style`, `DELETE
/api/organisation/style/logo`).
