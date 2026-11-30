# Data model: Platte video's naast 360°-video's

Eén nieuwe kolom; alle andere typen worden afgeleid (research R4).

## Video (bestaat; gewijzigd)

| Veld | Type | Regels |
| --- | --- | --- |
| `videoMode` | `ENUM('360','flat') NOT NULL DEFAULT '360'` | Bepaald door de server bij het verifiëren van de upload (R1). Wordt **nooit** gewijzigd: geen route of service schrijft het veld na het invoegen (FR-004). |

- **Migratie** `backend/src/db/migrations/20261130000001_video_mode.js`: kolom toevoegen met standaardwaarde `'360'`; alle
  bestaande rijen, ook zacht verwijderde, krijgen zo `'360'` (FR-005). `down` verwijdert de kolom.
- **Waarden**: `'360'` = precies twee keer zo breed als hoog met vierkante pixels; `'flat'` = elk
  ander beeld (R1).
- **ERD** `docs/Diagrams.simp`: veld `videoMode` bij `Video` toevoegen (R12).

## Afgeleid: type van een concept of versie

Geen kolom. `versionVideoMode(steps, videoModeById)` in `backend/src/lib/videoMode.js`:

| Video's in de video-onderdelen | Resultaat |
| --- | --- |
| geen (alleen vraag-onderdelen of onderdelen zonder video) | `null` |
| alleen `'360'` | `'360'` |
| alleen `'flat'` | `'flat'` |
| beide | `'mixed'` (alleen tijdens controles; wordt nooit opgeslagen, R5/R6) |

- **Wat telt mee**: elke `CourseStep.videoId` van de versie, ook naar zacht verwijderde,
  beperkte of meegekregen video's (spec, Beslissing 2).
- **Concepttype**: `versionVideoMode` van de conceptversie → editor, cursusoverzicht, videokeuze.
- **Versietype**: `versionVideoMode` van een gepubliceerde versie. Omdat een gepubliceerde
  versie (spec 006) en het type van een video nooit veranderen, ligt het versietype vast
  (FR-010).
- **Voor de Quests en de cursusbibliotheek**: `null` wordt `'360'` (FR-014, Beslissing 5).
- **Videokeuze**: het concepttype zonder het onderdeel waarvoor gekozen wordt (Beslissing 3).

## Toestandsovergangen

```text
Concept zonder video's ──kies 360°-video──▶ concepttype 360°
        ▲                                         │
        └──── laatste video weggehaald ◀──────────┘   (zelfde voor plat)

Publiceren: concepttype (null → "360" voor de Quests) wordt het vaste versietype.
Volgende versie mag een ander type hebben als het concept niet gemengd is (FR-010).
```

## Ongewijzigd

- `Course`, `CourseVersion`, `CourseStep`, `OrganisationCourse`, `VideoAccess`: geen nieuwe
  velden. Overgenomen cursussen (spec 010) en kopieën (spec 011) krijgen hun type via hun
  versie.
