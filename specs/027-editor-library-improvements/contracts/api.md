# API-contract: Verbeteringen na de handmatige controle, deel 2

**Feature**: [../spec.md](../spec.md) | **Research**: [../research.md](../research.md) R3 | **Data**: [../data-model.md](../data-model.md)

Geen nieuwe routes. Eén bestaand antwoord krijgt een extra veld.

## `GET /api/organisation/course-library`

Elke cursus van een **andere** organisatie krijgt `hasCopy`, naast het bestaande `takenOver`:

```json
{
  "courses": [
    {
      "id": 41,
      "name": "Redden",
      "owner": { "id": 7, "name": "Brandweer Noord", "isOwn": false, "logoUrl": null },
      "takenOver": false,
      "hasCopy": true
    }
  ]
}
```

(De andere velden zijn weggelaten en veranderen niet.)

| Veld | Type | Betekenis |
|---|---|---|
| `hasCopy` | boolean, altijd aanwezig bij een cursus van een ander | De organisatie uit de sessie heeft minstens één niet verwijderde eigen kopie van deze cursus. |

- Bij een eigen cursus ontbreekt `hasCopy`, net als `takenOver`. De eigenaar komt dus niets te weten over kopieën van anderen (FR-020).
- Het aantal query's is vast en hangt niet af van het aantal cursussen.

## `GET /api/organisation/course-library/:id`

Ongewijzigd: `hasCopy` bestaat al (spec 011, FR-021). De waarde komt uit dezelfde berekening als in de lijst.

## Ongewijzigd

- `basedOn` bij een eigen kopie houdt `courseName` en `ownerName`; het scherm gebruikt alleen `ownerName`.
- Overnemen, "Aanpassen" en publiceren. Een kopie wordt nog steeds meteen gepubliceerd.
- Opslaan en `status`: posities tellen op de server al niet mee als inhoud.
