# API-contract: beschikbaarheid vóór het publiceren

**Feature**: [spec.md](../spec.md) | **Research**: [research.md](../research.md) (R3)

Eén wijziging op `specs/009-course-sharing-library/contracts/api.md`. Opslaan, publiceren, onpubliceren en
verwijderen houden hun contract.

## `PUT /api/organisation/courses/:id/availability`

**Body** (ongewijzigd): `{ visibility, accessOrganisationIds?, acknowledgedVideoIds? }`

| Situatie | Was | Wordt |
|----------|-----|-------|
| Cursus is live | `200` met het conceptdocument | ongewijzigd |
| Nooit gepubliceerd of onpubliceerd | `409 course_not_live` | `200`; de keuze is opgeslagen |
| Niet live, met beperkte video's | `409 course_not_live` | `200`, zonder waarschuwing; die volgt bij publiceren |
| Live, met beperkte video's en een groter publiek | `409 shared_videos_warning` | ongewijzigd |
| Eigen kopie, niet `private` | `400 validation_failed` | ongewijzigd, ook als de kopie niet live is |
| Ongeldige keuze | `400 validation_failed` | ongewijzigd |
| Cursus van een ander | `404` | ongewijzigd |

- Het wijzigen maakt geen versie en verandert status en `Course.updatedAt` niet.
- Een niet-live cursus staat nooit in de cursusbibliotheek, ook niet met `public`.
- De foutcode `course_not_live` vervalt.

## `POST /api/organisation/courses/:id/publish`

Ongewijzigd. Zonder `visibility` geldt de opgeslagen beschikbaarheid. Was de cursus niet live, dan komt
`409 shared_videos_warning` ook als de beschikbaarheid al eerder gekozen was.
