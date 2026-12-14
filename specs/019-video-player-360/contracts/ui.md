# UI-contract: de videospeler en de afspeelknop

**Feature**: [spec.md](../spec.md) | **Plan**: [plan.md](../plan.md) | **Research**: R4–R11

Alle teksten hieronder zijn letterlijk; ze zijn op elke plek gelijk (FR-002). `data-test`-namen in het
Engels (constitutie VI).

## Afspeelknop (`PlayButton.vue`)

| Eigenschap | Waarde |
|---|---|
| Uiterlijk | ronde, half doorzichtige donkere cirkel met wit `play`-icoon, midden op de thumbnail; altijd zichtbaar; zichtbare focusring |
| Maat | `large` 40 px (icoon 18 px) of `small` 24 px (icoon 12 px) |
| Tooltip | `Afspelen` |
| `aria-label` | `<naam van de video> afspelen` |
| `data-test` | `play-video` |
| Gedrag | klik, Enter of Spatie → `openVideo(video, knop)`; stopt `pointerdown`, `mousedown` en `click` (geen selectie, slepen of keuze eronder) |
| Plaats in de DOM | zusje van de bestaande knop of het blok, nooit erin (R8) |

### Per plek (inventaris uit de spec)

| # | Plek | Bestand | Maat | `fileUrl` / herkomst uit |
|---|---|---|---|---|
| 1 | Kaart in de videobibliotheek | `views/VideosView.vue` | large | `video.fileUrl`, `video.owner` |
| 2 | Venster van een video | `components/VideoDetailsDialog.vue` | large | idem |
| 3 | Videoblok op het canvas ("Canvas", "Canvas + paneel") | `editor/VideoNode.vue` (klassen `nodrag nopan`) | small | `ed.stepVideos[node.videoId]` |
| 4 | Gekozen video in paneel en venster van een onderdeel | `editor/VideoPicker.vue` (`.current`) | large | idem |
| 5 | Rij in de weergave "Lijst" | `editor/RouteTree.vue` | small | idem |
| 6 | Keuze in de videokeuze, ook uitgeschakelde | `editor/VideoPicker.vue` (`.opt`, `.opt.off`) | small | `v.fileUrl`, `v.owner` (bibliotheek) |
| 7 | Rij in het videooverzicht van de beheerder | `views/admin/AdminVideosView.vue` | small | `video.fileUrl`, `video.owner.name` |
| 8 | Venster van een video in het beheer | `components/AdminVideoDialog.vue` | large | idem |

Geen afspeelknop: afbeelding van een cursus (kaart en vensters in de cursusbibliotheek), uploadvenster,
waarschuwing over niet-gedeelde video's, onbereikbare onderdelen in "Lijst", videostap zonder video, video
zonder `fileUrl` of thumbnail.

## Speler (`VideoPlayer.vue`, één keer in `App.vue`)

- **Venster**: `role="dialog"`, `aria-modal="true"`, `aria-label` = naam van de video; `data-test="video-player"`.
  Donkere achtergrond over de hele pagina, boven elk ander venster (ook boven `Modal.vue`). Breedte `min(1200px,
  100vw - 48px)`, beeld 16:9 (360°) of in de verhouding van de video (plat, `object-fit: contain`). Een klik
  op de achtergrond sluit niet.
- **Inforegel** (boven het beeld, één regel, `data-test="player-info"`):
  1. naam, afgekapt met "…" (`.truncate`), volledige naam als `title` (`data-test="player-name"`);
  2. `VideoModePill` (`360°` of `Plat`);
  3. herkomst: `OriginIcon` (gebouw of wereldbol) + `Eigen` of de naam van de organisatie; bij de beheerder
     alleen de naam, zonder icoon (`data-test="player-origin"`); niet klikbaar;
  4. rechts de sluitknop (icoon `x`, tooltip en `aria-label` `Sluiten`, `data-test="player-close"`).
- **Beeld**: gewone `<video>` (plat, of 360° met terugval) of `PanoramaView` (360°). Geen eigen bediening
  van de browser (`controls` uit). Een klik op de `<video>` wisselt afspelen/pauzeren (FR-013). Laadindicator midden in beeld tijdens `loading`, met `aria-label`
  `Laden…`.
- **Bediening** (onder het beeld, van links naar rechts):

| Onderdeel | Icoon | Tooltip / `aria-label` | `data-test` | Gedrag |
|---|---|---|---|---|
| Afspelen/pauzeren | `play` / `pause` | `Afspelen` / `Pauzeren` | `player-toggle` | wisselt |
| Tijdbalk | — | `Tijd in de video` (`aria-valuetext` = de tijd, bijv. `1:23 van 4:56`) | `player-seek` | `<input type="range">`, `step="any"`: klik of slepen spoelt precies; ←/→ gaan 5 s terug/vooruit |
| Tijd | — | — | `player-time` | `m:ss / m:ss`, vanaf een uur `u:mm:ss / u:mm:ss` (`formatPlayerTime`) |
| Geluid | `volume` / `volumeoff` | `Geluid uit` / `Geluid aan` | `player-mute` | wisselt |
| Volume | — | `Volume` | `player-volume` | `<input type="range">` 0–100, stap 10 |
| Vooruit kijken (alleen 360°, niet bij terugval) | `compass` | `Vooruit kijken` | `player-reset-view` | yaw 0, pitch 0, beeldhoek 75° |
| Uitzoomen (alleen 360°) | `zoomout` | `Uitzoomen` | `player-zoom-out` | beeldhoek +10° (max 100°) |
| Inzoomen (alleen 360°) | `zoomin` | `Inzoomen` | `player-zoom-in` | beeldhoek −10° (min 30°) |
| Volledig scherm | `fullscreen` / `fullscreenexit` | `Volledig scherm` / `Volledig scherm sluiten` | `player-fullscreen` | Fullscreen API op het spelerelement |

## Rondkijkweergave (`PanoramaView.vue`)

- Canvas met `tabindex="0"`, `role="application"`, `aria-label` `360°-beeld. Sleep met de muis of gebruik
  de pijltjestoetsen om rond te kijken.`, `data-test="player-panorama"`; cursor `grab` / `grabbing`.
- Slepen: het beeld volgt de muis (graden per pixel = beeldhoek / hoogte van het canvas); pitch ±89°, yaw
  rond. Minder dan 4 px beweging = klik = afspelen/pauzeren.
- Toetsen met focus op het beeld: `←` `→` yaw ∓/± 10°, `↑` `↓` pitch ± 10°, `+`/`=` inzoomen, `-`
  uitzoomen, Spatie afspelen/pauzeren.
- Muiswiel: per stap 10° in- of uitzoomen; de pagina scrolt niet.
- Terugval (FR-017): `<video>` met het hele beeld en daarboven de melding `Rondkijken werkt niet in deze
  browser. Je ziet de hele video plat.` (`data-test="player-flat-fallback"`, `role="status"`); geen knoppen
  voor rondkijken en zoom.

## Toetsen in de speler

| Toets | Waar | Effect |
|---|---|---|
| Tab / Shift+Tab | overal | volgende/vorige knop; blijft binnen de speler |
| Enter / Spatie | op een knop | knop |
| Spatie | op het beeld (plat of 360°) | afspelen/pauzeren |
| ← / → | tijdbalk | 5 s terug/vooruit |
| ← / → | volume | zachter/harder |
| pijltjes, +, − | rondkijkweergave | zie hierboven |
| Escape | overal | volledig scherm: de browser verlaat volledig scherm; anders: speler sluiten |

Geen toets in de speler bereikt de pagina eronder (R7).

## Meldingen in het beeld (FR-026)

Midden in het beeld, `role="alert"`, `data-test="player-message"`; de bediening (behalve sluiten) is dan
uitgeschakeld.

| Situatie (R4) | Tekst | Knop |
|---|---|---|
| Niet (meer) beschikbaar | `Deze video is niet (meer) beschikbaar.` | — |
| Laden mislukt | `De video kon niet worden geladen. Controleer je verbinding en probeer het opnieuw.` | `Opnieuw` (`data-test="player-retry"`) |
| Browser kan het niet | `Deze video kan in deze browser niet worden afgespeeld.` | — |

## Openen en sluiten

- Openen: speler verschijnt, focus op `player-toggle`, video start bij 0:00 met het onthouden volume.
  Weigert de browser automatisch afspelen, dan staat hij op `Afspelen` zonder melding.
- Sluiten (knop, Escape, routewissel): geluid stopt, laden stopt, focus terug op de afspeelknop waarmee
  geopend werd (als die nog bestaat), pagina en vensters eronder ongewijzigd (FR-007).
- In de editor: geen wijziging aan cursus, ongedaan maken, "niet opgeslagen", selectie of plek van een
  blok (FR-009).
