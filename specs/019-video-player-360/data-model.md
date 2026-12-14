# Data model: Video's afspelen in het CMS, met rondkijken in 360°

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md)

Geen wijziging aan de database: geen nieuwe tabellen, kolommen of migraties. Het ERD verandert niet.
Gebruikt worden de bestaande kolommen `Video.storageKey`, `Video.videoMode`, `Video.ownerOrganisationId`,
`Video.deletedAt`, `Video.visibility`, `VideoAccess`, `CourseStep.videoId` en `Organisation.name`.

## Toegang per toegangsplek (bestaande regels, hergebruikt)

| Toegangsplek | Wie | Video afspeelbaar als | Bron van de regel |
|---|---|---|---|
| Bibliotheek / videokeuze | ingelogde organisatie | niet verwijderd, organisatie van de eigenaar niet verwijderd, en eigen of `visibility = 'public'` of `'selective'` met een rij in `VideoAccess` | `videoRepository.visibleVideosQuery` |
| Cursus-editor | ingelogde organisatie | de video staat in een videostap (`CourseStep.stepType = 'video'`) van het **concept** van een eigen, niet verwijderde cursus (ook een eigen kopie), met het opgegeven onderdeel-id; verder geen filter op de video | `courseRepository.findStepVideoThumbnailKey` (`ownCoursesQuery`) |
| Beheer | ingelogde beheerder | de video bestaat; is hij zacht verwijderd, dan alleen zolang een cursusonderdeel hem nog gebruikt (`isHeld`) | `adminVideoService.getThumbnailKey` |

Een video die aan geen regel voldoet, of niet bestaat, of waarvan het bestand niet meer op schijf staat,
geeft overal hetzelfde: 404 `not_found` (FR-023, R1).

## Nieuwe velden in bestaande antwoorden van de API

| Antwoord | Veld | Type | Waarde |
|---|---|---|---|
| Video in de bibliotheek (`toVideoDto`) | `fileUrl` | string | `/api/organisation/videos/<id>/file` |
| Video in een onderdeel van het concept (`toStepVideo`) | `fileUrl` | string | `/api/organisation/courses/<courseId>/steps/<stepId>/videos/<videoId>/file` |
| Video in een onderdeel van het concept (`toStepVideo`) | `owner` | `{ id: number, name: string, isOwn: boolean }` | eigenaar van de video, zoals `owner` in de bibliotheek (zonder `visibility`) |
| Video in het beheer (`toAdminVideoDto`) | `fileUrl` | string | `/api/admin/videos/<id>/file` |

Alle bestaande velden blijven gelijk. De Quest-API verandert niet. Details: [contracts/api.md](contracts/api.md).

## In de browser

### `stepVideos` in de editor (`lib/courseMapping.js`, `editor/context.js`)

Per video-id, buiten het cursusmodel (dus niet in ongedaan maken of "niet opgeslagen", specs/005 research
R5b). Twee velden komen erbij:

| Veld | Bron na laden (`toEditor`) | Bron na kiezen (`rememberVideo`) |
|---|---|---|
| `fileUrl` | `step.video.fileUrl` (adres van het onderdeel) | `video.fileUrl` uit de bibliotheek (R2) |
| `owner` | `step.video.owner` | `video.owner` uit de bibliotheek |

### Spelerstoestand (`lib/videoPlayer.js`)

| Veld | Type | Betekenis |
|---|---|---|
| `current` | object of `null` | De video in de speler; `null` = speler dicht. Maximaal één (FR-008). |
| `current.name` | string | Naam voor de inforegel |
| `current.videoMode` | `'360' \| 'flat'` | Bepaalt rondkijkweergave of gewone video |
| `current.fileUrl` | string | Adres van het bestand voor deze toegangsplek |
| `current.origin` | `{ icon: string \| null, text: string }` | Herkomst: `videoOrigin(owner)` (spec 018), of `{ icon: null, text: owner.name }` bij de beheerder |
| `opener` | element of `null` | De afspeelknop; krijgt de focus terug bij sluiten (FR-007) |

Overgangen: `null` → `openVideo(video, opener)` → video; video → `closeVideo()` (knop, Escape, routewissel)
→ `null`. `openVideo` terwijl `current` gezet is: geen effect.

### Toestand binnen de speler (`VideoPlayer.vue`, niet bewaard)

| Toestand | Betekenis | Uitgang |
|---|---|---|
| `loading` | wacht op data (na openen, spoelen of "Opnieuw") | `playing`/`paused`, of een fout |
| `playing` / `paused` | normaal | elkaar, `loading`, of een fout |
| `unavailable` | "Deze video is niet (meer) beschikbaar." | alleen sluiten |
| `failed` | "De video kon niet worden geladen. …" + "Opnieuw" | `loading` (Opnieuw) of sluiten |
| `unsupported` | "Deze video kan in deze browser niet worden afgespeeld." | alleen sluiten |

Daarnaast, alleen bij 360°: `yaw` (graden, modulo 360), `pitch` (−89…89), `fov` (30…100, start 75) en
`flatFallback` (boolean, FR-017). Bij elke keer openen: 0:00, yaw 0, pitch 0, fov 75 (spec Assumptions).

### Onthouden in de browsersessie (`sessionStorage`)

| Sleutel | Type | Standaard |
|---|---|---|
| `videoPlayer.volume` | getal 0…1 | 1 |
| `videoPlayer.muted` | `'true' \| 'false'` | `'false'` |
