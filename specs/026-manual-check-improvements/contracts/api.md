# API-contract: Verbeteringen na de handmatige controle, deel 1

**Feature**: [../spec.md](../spec.md) | **Research**: [../research.md](../research.md) R1, R2 | **Data**: [../data-model.md](../data-model.md)

Geen nieuwe routes. Twee bestaande routes krijgen hetzelfde extra antwoord:

- `PATCH /api/organisation/videos/:id` (eigenaar, spec 003)
- `PATCH /api/admin/videos/:id` (beheerder, spec 014)

## Nieuw veld in het verzoek

| Veld | Type | Betekenis |
|---|---|---|
| `acknowledgedOrganisationCount` | geheel getal, optioneel | Het aantal uit de waarschuwing dat de gebruiker heeft bevestigd. Ontbreekt het of is het ongeldig, dan telt het als 0. |

Het is geen gegeven van de video: een verzoek met alleen dit veld is nog steeds `400 validation_failed`.

## Nieuw antwoord: `409 video_in_use_warning`

Als het aantal organisaties dat de toegang verliest en de video gebruikt (data-model.md) hoger is dan `acknowledgedOrganisationCount`:

```json
{
  "error": {
    "code": "video_in_use_warning",
    "message": "1 organisatie gebruikt deze video in een cursus en kan hem daarna niet meer zien.",
    "organisationCount": 1
  }
}
```

- `message` bij meer organisaties: "3 organisaties gebruiken deze video in een cursus en kunnen hem daarna niet meer zien."
- Er is niets gewijzigd, ook geen naam of beschrijving uit hetzelfde verzoek, en er komt geen regel in het logboek.
- Het antwoord bevat nooit namen of id's van organisaties of cursussen (FR-005), ook niet voor de beheerder.
- Bij een video van een verwijderde organisatie komt deze 409 nooit (alleen de beheerder kan die wijzigen).
- Controles gaan voor: een ongeldig verzoek is `400`, een video van een ander `403`, een onbekende video `404`.

## Ongewijzigd

- `200` met de video, zoals nu.
- Een verzoek zonder `visibility` en `accessOrganisationIds` geeft nooit deze 409.
- `GET` van een video zegt niets over gebruik door anderen.
- `PUT /api/organisation/courses/:id/availability` en `shared_videos_warning` veranderen niet.
- `PUT /api/organisation/style` met `{ "primaryColour": null, "secondaryColour": null }` bestaat al en zet beide kleuren terug.
