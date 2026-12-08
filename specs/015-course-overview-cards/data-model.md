# Data model: Cursusoverzicht – elke cursus als dezelfde kaart

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md) | **Datum**: 2026-12-08

## Database

Geen wijzigingen. Geen migratie, geen nieuwe tabellen of kolommen; het ERD (`docs/Diagrams.simp`) blijft
gelijk. Alles wat de kaart nodig heeft, wordt afgeleid uit bestaande gegevens:

| Gegeven | Bron |
| --- | --- |
| Thumbnail eigen cursus | `CourseStep`/`CourseAnswer` van de live versie (anders het concept) + `Video.thumbnailStorageKey`, via `thumbnailVideoId` (spec 008) |
| Thumbnail overgenomen cursus | ongewijzigd: de gekozen versie (spec 010, research R11) |
| Logo eigen organisatie | `OrganisationStyle.logoImage` via de bestaande stijl-API |
| Logo eigenaar | `OrganisationStyle.logoImage` van `Organisation` van de eigenaar (`OrganisationCourse.isOwner = TRUE`); `null` als `Organisation.deletedAt` gevuld is |
| Tellers overgenomen cursus | `CourseStep.stepType` van de gekozen versie |
| Standaardlogo en -kleuren | configuratie (`config/defaultStyle.js`), geen database |

## Afgeleide objecten

### Eigen cursus in de lijst (`GET /api/organisation/courses`)

Bestaand object, één veld erbij:

| Veld | Type | Regel |
| --- | --- | --- |
| `thumbnailUrl` | string \| null | `/api/organisation/courses/:id/thumbnail?v=<videoId>`; `null` als de regel geen video met thumbnail vindt. Versie: live versie als die er is, anders het concept (FR-013). |

### Overgenomen cursus in de lijst (`GET /api/organisation/course-references`)

Bestaand object, velden erbij:

| Veld | Type | Regel |
| --- | --- | --- |
| `owner.logoUrl` | string \| null | `/media/logos/<logoImage>` als de eigenaar een eigen logo heeft en niet verwijderd is; anders `null` (FR-016, FR-017). |
| `version.videoStepCount` | number | aantal stappen met `stepType = 'video'` in de gekozen versie |
| `version.questionStepCount` | number | aantal stappen met `stepType = 'question'` in de gekozen versie |

### Kaartobject (alleen in de browser, `lib/courseCard.js`)

Eén vorm voor elke soort, zodat `CourseCard.vue` geen onderscheid hoeft te maken:

| Veld | Eigen cursus | Eigen kopie | Overgenomen cursus |
| --- | --- | --- | --- |
| `kind` | `'own'` | `'copy'` (als `basedOn` gevuld is) | `'takenOver'` |
| `name`, `videoMode` | uit de lijst | uit de lijst | uit de gekozen versie |
| `origin` | "Eigen" | `basedOnText(basedOn)` | "Overgenomen van <owner.name>" |
| `icon` | `building` | `copy` | `link` |
| `thumbnailUrl` | `thumbnailUrl` | `thumbnailUrl` | `thumbnailUrl` |
| `logoUrl` | logo van de eigen organisatie (stijl-store; standaardlogo als die geen eigen logo heeft) | idem | `owner.logoUrl ?? defaultStyle.logoUrl` |
| `logoAlt` | "Logo <eigen organisatie>" | idem | "Logo <owner.name>" |
| `description` | `description` | `description` | `description` van de gekozen versie |
| `videoStepCount`, `questionStepCount` | uit de lijst | uit de lijst | uit `version` |

Een logo of thumbnail dat niet laadt, wordt in de kaart vervangen door het standaardlogo of de
vervangende afbeelding (FR-014, FR-017); dat is weergave, geen gegeven.

**Let op**: de eigen lijst stuurt nu geen `description` mee (`listCourses` selecteert hem wel uit
`cv.description`, maar geeft hem niet terug). Die komt erbij in het antwoord (contracts/api.md).

### Standaardhuisstijl (configuratie)

| Sleutel | Oud (Yonder) | Nieuw (NRZ) |
| --- | --- | --- |
| `primaryColour` | `#2C4A6E` | `#0E4194` |
| `secondaryColour` | `#9AA9BC` | `#009FE3` |
| `logoUrl` (klein, ook in de API) | `/default-logo.svg` | `/default-logo.png` (schild) |
| `fullLogoUrl` (alleen frontend, inlogpagina's) | – | `/default-logo-full.png` |

Organisaties zonder eigen waarden hebben geen rij of `NULL`-velden in `OrganisationStyle` en volgen
dus vanzelf de nieuwe standaard; er hoeft niets omgezet te worden.
