# Data model: Videobeheer door de beheerder

**Feature**: [spec.md](spec.md) | **Research**: [research.md](research.md)

Er komen geen tabellen of kolommen bij. Eén migratie breidt een bestaande `ENUM` uit. Het ERD
(`docs/Diagrams.simp`) verandert niet: het noemt geen vaste lijst van logboekacties.

## Bestaande entiteiten (gebruikt, niet gewijzigd)

### Video (spec 002, 003, 012)

| Veld | Gebruik in deze feature |
| --- | --- |
| `id`, `name`, `description`, `durationSeconds`, `fileSizeBytes`, `uploadedAt`, `videoMode`, `thumbnailStorageKey` | getoond in lijst en venster |
| `ownerOrganisationId` | eigenaar; met `Organisation.name` en `Organisation.deletedAt` (label "Organisatie verwijderd") |
| `visibility` | getoond; de beheerder kan hem wijzigen (FR-009a) met de regels van spec 003 |
| `deletedAt` | `NULL` = actief (lijst); gevuld = verwijderd. Verwijderd én verwezen door een `CourseStep` = "Verwijderd, nog op de server" (R3) |

Validatie bij wijzigen door de beheerder: precies die van spec 003 (gedeelde kern, R2):
- `name`: getrimd, 1–255 tekens, niet alleen spaties → anders veldfout `name`.
- `description`: getrimd; leeg of alleen spaties = `NULL`; > 1000 tekens → veldfout.
- `visibility`: `public` | `selective` | `private`.
- `accessOrganisationIds` (bij `selective`): ≥ 1, alle actief, nooit de eigenaar.
- Alleen een video met `deletedAt IS NULL` kan gewijzigd of verwijderd worden; anders 404.

Niet wijzigbaar door de beheerder (FR-012): `ownerOrganisationId`, `videoMode`, bestanden,
`deletedAt` terugzetten.

### VideoAccess (spec 003)

Gekozen organisaties bij "Selectief beschikbaar". Wordt door de gedeelde kern vervangen of
geleegd, precies zoals bij de eigenaar. In de lijst en het venster alleen actieve organisaties.

### Course, CourseVersion, CourseStep, OrganisationCourse (specs 004–011)

Alleen gelezen om "in gebruik" af te leiden (R4, R5). Niets wordt geschreven.

## Gewijzigde entiteit

### AdminActionLog (spec 001)

Migratie `20261204000001_admin_action_log_video_actions.js`:

| Veld | Oud | Nieuw |
| --- | --- | --- |
| `action` | `ENUM('create','update','delete','passwordReset')` | `ENUM('create','update','delete','passwordReset','videoUpdate','videoDelete')` |

`down` zet de `ENUM` terug en faalt als er al regels met de nieuwe waarden zijn (bewust: die
regels mogen niet stil verdwijnen, spec 001 FR-028).

Een regel voor een video (R7):

| Veld | Waarde |
| --- | --- |
| `administratorId` | de ingelogde beheerder (sessie) |
| `organisationId` | de eigenaar van de video |
| `action` | `videoUpdate` of `videoDelete` |
| `details` (`videoUpdate`) | `{ "videoId": 12, "videoName": "<naam na de wijziging>", "changes": { "name": { "old": "…", "new": "…" }, "description": { "old": null, "new": "…" }, "visibility": { "old": "public", "new": "selective" }, "accessOrganisations": { "old": [], "new": ["Org B", "Org C"] } } }` — alleen velden die echt veranderden |
| `details` (`videoDelete`) | `{ "videoId": 12, "videoName": "…", "courseCount": 3 }` |
| `createdAt` | databaseklok (UTC) |

Geschreven in dezelfde transactie als de wijziging; mislukt de wijziging, dan is er geen regel.
Een opslag zonder echte verandering schrijft geen regel.

## Afgeleide gegevens (niet opgeslagen)

### Gebruikte versie (R4)

Een `CourseVersion` van een cursus met `Course.deletedAt IS NULL` die:
1. het concept is (`publishedAt IS NULL`), of
2. de live versie is (`courseRepository.liveVersions`), of
3. gekozen is door een verwijzing (`OrganisationCourse.isOwner = false`, `courseVersionId`) van een
   organisatie met `deletedAt IS NULL`.

### Gebruik van een video

`courseCount(video)` = het aantal verschillende `courseId`'s met een `CourseStep.videoId = video.id`
in een gebruikte versie. `0` = "Niet in gebruik".

### Cursus die een video vasthoudt (venster, R5)

Per `courseId` met minstens één `CourseStep` naar de video (in welke versie ook):

| Veld | Bron |
| --- | --- |
| `id` | `Course.id` |
| `name` | `CourseVersion.name` van het concept |
| `ownerName`, `ownerDeleted` | `OrganisationCourse` met `isOwner = true` → `Organisation` |
| `courseDeleted` | `Course.deletedAt IS NOT NULL` |
| `usage` | `current` als de video in een gebruikte versie zit, anders `oldVersionOnly` |

Actieve video: alleen `courseDeleted = false` en `usage = current`. Verwijderde video: alle.

### Opslagruimte (R6)

| Veld | Bron |
| --- | --- |
| `totalBytes` | `statfs(VIDEOS_DIR)`: `blocks × bsize` |
| `usedBytes` | `(blocks − bfree) × bsize` |
| `freeBytes` | `bavail × bsize` (zelfde als de uploadcontrole) |
| `activeVideosBytes` | som `fileSizeBytes` van video's met `deletedAt IS NULL` |
| `deletedHeldVideosBytes` | som `fileSizeBytes` van verwijderde video's die nog op de server staan |
| `status` | `full` als `freeBytes < VIDEO_MIN_FREE_SPACE_BYTES`; anders `low` als `freeBytes < VIDEO_MIN_FREE_SPACE_BYTES + VIDEO_MAX_SIZE_BYTES`; anders `ok` |

Bij een fout van `statfs` is de hele opslagruimte `null` (FR-017).

## Toestanden van een video voor de beheerder

```text
actief ──(beheerder of eigenaar verwijdert)──▶ verwijderd, nog op de server   (een CourseStep verwijst ernaar)
   │                                                   │
   └──(verwijderd, geen verwijzing)──▶ opgeruimd ◀─────┘ (laatste verwijzing weg; opruimtaak, spec 002 FR-020a)
```

- **actief**: in de lijst; bekijken, wijzigen, verwijderen.
- **verwijderd, nog op de server**: alleen met het filter; alleen-lezen.
- **opgeruimd**: nergens in het overzicht (de rij bestaat nog, de bestanden niet).
