# Data model: Eén cursusbibliotheek

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md)

Geen wijziging aan de database: geen nieuwe tabellen, kolommen of migraties. Het ERD verandert niet.

## Bestaande gegevens, nieuwe plek

| Gegeven | Bron | Tabblad |
| --- | --- | --- |
| Eigen cursus, eigen kopie | `GET /api/organisation/courses` (spec 004/015) | Mijn cursussen |
| Overgenomen cursus | `GET /api/organisation/course-references` (spec 010/015) | Overgenomen |
| Gedeelde cursus van een andere organisatie | `GET /api/organisation/course-library` (spec 009), alleen `owner.isOwn === false` | Ontdekken |

## Nieuwe velden in bestaande antwoorden

Zie [contracts/api.md](contracts/api.md).

- Bibliotheekcursus: `owner.logoUrl` (string of `null`), `videoStepCount` en `questionStepCount`
  (getallen ≥ 0, van de live versie).
- Eigen cursus in de lijst: `receivers` (lijst `{ id, name }` van organisaties die hem overnamen; leeg bij
  geen). `receiverCount` blijft en is gelijk aan `receivers.length`.

## Alleen in de browser: onthouden keuze

Store `courseLibraryView`, bewaard in `sessionStorage` onder `courseLibrary:<organisationId>`:

```text
{
  lastTab: 'mine' | 'taken-over' | 'discover',
  tabs: {
    mine:         { query: string, videoMode: 'all'|'360'|'flat', status: 'all'|'draft'|'published'|'changed' },
    'taken-over': { query: string, videoMode: 'all'|'360'|'flat', owner: { id, name } | null },
    discover:     { query: string, videoMode: 'all'|'360'|'flat', owner: { id, name } | null, sort: 'newest'|'oldest'|'name-asc'|'name-desc' }
  }
}
```

Regels:
- Onbekende of beschadigde waarden worden genegeerd (terug naar de standaard: `mine`, lege zoekterm,
  `all`, sortering `newest`).
- `auth.logout()` en een nieuwe login wissen de sleutel (FR-024).
- Een `tab` in de link wint van `lastTab`; het gekozen tabblad wordt daarna `lastTab`.

## Afgeleide waarden

- **Aantal per tabblad**: lengte van de ongefilterde lijst van dat tabblad; geen aantal zolang die laadt
  of bij een fout.
- **Al overgenomen**: een bibliotheekcursus waarvan `courseId` voorkomt in de store `courseReferences`
  (R5).
- **Status voor het filter**: `draft` als de cursus nooit of niet meer gepubliceerd is; `published` als hij
  gepubliceerd is zonder wijzigingen; `changed` als hij gepubliceerd is met ongepubliceerde wijzigingen
  (dezelfde regel als `statusLabel`).
- **Teller van meldingen**: `courseReferences.noticeCount` (spec 010), op het menu en het tabblad.
