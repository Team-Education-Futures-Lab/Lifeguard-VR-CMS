# Data model: QR-code en uitleg bij "Quest koppelen"

**Feature**: `specs/013-quest-link-qr-code`

## Geen wijziging aan de database of het ERD

Deze feature voegt geen tabellen, kolommen, migraties of API-velden toe (FR-010). `docs/Diagrams.simp`
blijft ongewijzigd.

## Gebruikte bestaande gegevens

| Gegeven | Bron | Regels |
|---|---|---|
| `Organisation.questLinkCode` | `GET /api/organisation/quest-link` en `POST /api/organisation/quest-link/renew` (spec 007, `contracts/organisation-api.md`) | 8 tekens uit `0123456789ABCDEFGHJKMNPQRSTVWXYZ`, hoofdletters (`backend/src/lib/codes.js`) |

## Afgeleide waarde in de browser (niet opgeslagen)

| Waarde | Afleiding | Levensduur |
|---|---|---|
| QR-inhoud | `'LIFEGUARDVR:' + questLinkCode` ([contracts/qr-content.md](contracts/qr-content.md)) | zolang de pagina open is; wordt opnieuw berekend als de code verandert |
| QR-matrix | 21×21 booleans uit de QR-inhoud (versie 1, M, alfanumeriek; research R3) | idem |

Niets hiervan gaat naar `localStorage`, een URL, de server of een log (FR-003).
