# API-contract: Eén cursusbibliotheek

**Feature**: [../spec.md](../spec.md) | **Plan**: [../plan.md](../plan.md)

Geen nieuwe routes. Twee bestaande antwoorden krijgen velden erbij; bestaande velden blijven ongewijzigd
(andere clients en tests blijven werken). Geen wijziging aan de Quest-API.

## `GET /api/organisation/course-library` (spec 009)

Per cursus komt erbij:

```json
{
  "owner": { "id": 7, "name": "Reddingsbrigade Zandvoort", "isOwn": false, "logoUrl": "/media/logos/7-a1b2.png" },
  "videoStepCount": 3,
  "questionStepCount": 2
}
```

- `owner.logoUrl`: `/media/logos/<logoImage>` als de eigenaar een eigen logo heeft, anders `null` (de
  frontend toont dan het standaardlogo). Zelfde regel als `owner.logoUrl` bij overgenomen cursussen
  (spec 015). Voor eigen cursussen (`isOwn: true`) ook gevuld.
- `videoStepCount`, `questionStepCount`: aantal stappen van het type video en vraag in de live versie.
- `stepCount`, `videoCount` en de andere velden blijven zoals ze zijn.
- De lijst bevat nog steeds de eigen gedeelde cursussen; de frontend toont ze niet in "Ontdekken" (R3).
- Aantal queries: gelijk aan nu (de logo-join zit in de bestaande hoofdquery).

`GET /api/organisation/course-library/:id` (het venster) krijgt dezelfde velden; verder ongewijzigd.

## `GET /api/organisation/courses` (spec 004/015)

Per cursus komt erbij:

```json
{
  "receiverCount": 2,
  "receivers": [
    { "id": 12, "name": "Zwemclub De Dolfijn" },
    { "id": 15, "name": "Reddingsbrigade Noordwijk" }
  ]
}
```

- `receivers`: de organisaties die deze cursus nu overgenomen hebben (zelfde bron als `receiverCount`,
  `receiversOf`), op naam gesorteerd; `[]` als niemand. Verwijderde organisaties staan er niet in (zoals
  nu bij `receiverCount`).
- Alleen de eigenaar krijgt dit antwoord (de route geeft alleen eigen cursussen), dus spec 010 FR-019
  ("alleen de eigenaar ziet wie overnam") blijft gelden.
- Aantal queries: gelijk aan nu.

## Tests (backend)

- `courseLibraryCard.test.js`: `owner.logoUrl` met en zonder logo, na verwijderen van het logo `null`;
  `videoStepCount`/`questionStepCount` van de live versie (niet van het concept); het aantal queries is
  hetzelfde voor 1 en 20 cursussen.
- `courseListReceivers.test.js`: `receivers` leeg, met één en twee organisaties, zonder verwijderde
  organisatie; `receiverCount === receivers.length`; een andere organisatie ziet de namen niet (krijgt
  de cursus niet in haar lijst).
