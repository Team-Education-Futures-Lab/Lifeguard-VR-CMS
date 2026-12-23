# Data model: Kleine verbeteringen na de gebruikerstest

**Feature**: [spec.md](spec.md) | **Research**: [research.md](research.md)

Het datamodel verandert niet: geen migratie en geen ERD-wijziging.

## Nieuwe cursus

| Tabel | Vóór | Na |
|---|---|---|
| `Course`, `OrganisationCourse`, `CourseVersion` | één rij per tabel | gelijk |
| `CourseStep` | 1 vraag en 2 videoblokken | geen rijen |
| `Answer` | 2 antwoorden | geen rijen |

Een concept zonder `CourseStep` was al geldig. Bestaande rijen worden niet aangepast.

## Toestand op het scherm (niet bewaard)

| Gegeven | Waar | Regel |
|---|---|---|
| Hint op het canvas | editor | zichtbaar zolang de cursus geen blokken heeft, ook na verwijderen of ongedaan maken |
| Wachtwoord zichtbaar | formulier voor organisaties | begint op verborgen; blijft staan na een fout; weer verborgen na "Wachtwoord instellen" |
