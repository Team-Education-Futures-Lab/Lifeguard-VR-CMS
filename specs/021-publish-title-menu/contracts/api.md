# API-contract: titel en beschrijving los opslaan

**Feature**: [spec.md](../spec.md) | **Research**: [research.md](../research.md) (R1, R4)

Eén nieuw verzoek. Opslaan, publiceren, onpubliceren, beschikbaarheid en verwijderen houden hun contract.

## `PUT /api/organisation/courses/:id/details`

Slaat alleen de titel en beschrijving van het concept op. Zelfde sessie- en CSRF-regels als de andere cursusroutes.

**Body**: `{ draftVersionNumber, name, description }`, alle drie verplicht. Andere velden, zoals `steps`, worden genegeerd.

| Situatie | Antwoord |
|----------|----------|
| Geldig | `200` met het conceptdocument; `name` en `description` getrimd, `status` opnieuw bepaald |
| Titel of beschrijving leeg of te lang | `400 validation_failed` met `fields.name` en/of `fields.description` |
| `draftVersionNumber` ontbreekt of is ongeldig | `400 validation_failed`, zelfde melding als bij opslaan |
| Het concept is intussen gepubliceerd | `409 draft_replaced` |
| Onbekend, verwijderd of van een andere organisatie | `404` |
| Niet ingelogd | `401` |

- Blokken, antwoorden, verbindingen, beschikbaarheid en gepubliceerde versies veranderen niet.
- Bij een live cursus wordt de status `published_changed`, of weer `published` als de inhoud gelijk is aan de live versie.
- `Course.updatedAt` wordt bijgewerkt.
- Bij een fout is er niets opgeslagen.

## `POST /api/organisation/courses/:id/publish`

Ongewijzigd. De editor stuurt voortaan geen `visibility` en `accessOrganisationIds` meer, alleen `acknowledgedVideoIds`
na de waarschuwing. De opgeslagen beschikbaarheid geldt dan. De velden blijven bestaan in de API.
