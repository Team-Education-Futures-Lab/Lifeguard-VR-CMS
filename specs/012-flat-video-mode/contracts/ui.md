# UI-contract: Platte video's naast 360°-video's

Alle teksten Nederlands, eenvoudige taal, zonder "2:1", "equirectangulair" of "pancake" (FR-017).

## Label (`VideoModePill.vue`)

- Tekst "360°" of "Plat"; neutrale stijl, los van de eigenaar-pil (specs/003, 009). Geen label
  bij `null`.
- Staat bij: videobibliotheek (lijst en videovenster), videokeuze van de editor, cursusoverzicht
  (eigen cursussen, kopieën, overgenomen cursussen), editorkop, cursusbibliotheek (lijst en
  venster), venster van een overgenomen cursus.

## Uploadvenster (`UploadDialog.vue`)

Na het lezen van het bestand, als alle controles goed zijn, onder de bestandsgegevens:

| Situatie | Tekst |
| --- | --- |
| 360° | **360°-video** — In de VR-bril kijk je er helemaal omheen. |
| plat | **Platte video** — In de VR-bril zie je hem op een scherm, zoals een gewone video. |
| bestand niet te lezen | Het soort video (360° of plat) wordt na het uploaden bepaald. |

- Geen keuzeknop voor het type. De voorvertoning toont het beeld in zijn geheel
  (`object-fit: contain`).
- De melding "Dit is geen 360°-video …" bestaat niet meer.
- Te hoge resolutie bij een platte video: de tekst uit [api.md](api.md).

## Videobibliotheek (`VideosView.vue`)

- Filter "Soort video" (een keuzelijst naast "Sorteren"): "Alle soorten" (standaard), "360°", "Plat". Werkt samen met zoeken,
  sorteren, eigen/andere en het organisatiefilter, en wordt bewaard zoals die (specs/003).
- Lege uitkomst: de bestaande "Geen video's gevonden" met de knop om filters te wissen (wist ook
  dit filter).

## Editor

- **Kop**: label van het concepttype; zonder video's geen label. *(Bij de bouw aangepast: de uitleg
  "Je kunt 360°-video's of platte video's kiezen. Een cursus gebruikt één soort." staat boven de
  videokeuze, op het moment van kiezen, en alleen als de bibliotheek beide soorten heeft; de kop van
  de editor was al vol, zie `docs/backlog.md`, "UI-refactor van de cursus-editor".)*
- **Videokeuze** (`VideoPicker.vue`): passende video's bovenaan; daaronder de andere video's, grijs en
  niet te kiezen, met alleen hun label "360°" of "Plat". De reden staat als tooltip: in een 360°-cursus
  "Platte video: deze cursus gebruikt 360°-video's.", in een platte cursus "360°-video: deze cursus
  gebruikt platte video's." Het onderdeel waarvoor gekozen wordt, telt niet mee voor het type.
  *(Aangepast na de handmatige test van 2026-11-30: de tussenkop "Past niet in deze cursus" en de
  zin bij elke video zijn weg; alleen het label, meer tekst is niet nodig.)*
- **Compleetheidscontrole** (`CompletenessStatus.vue`/`IssueGroups.vue`): de melding
  `mixedVideoModes` als algemene melding, zoals "Voeg een onderdeel toe".
- **Opslaan geweigerd** (400 met `fields.steps`): de bestaande foutmelding bij opslaan, met de
  tekst uit [api.md](api.md).

## Cursusoverzicht (`CoursesView.vue`)

- Label van het concepttype (overgenomen cursus: gekozen versie).
- Als `liveVideoMode` verschilt van `videoMode` en beide gevuld zijn: in de status
  "Op de Quest: versie 3 · 360°".

## Cursusbibliotheek (`CourseLibraryView.vue`, `CourseLibraryDetailsDialog.vue`)

- Label bij elke cursus; filter "Soort video" zoals in de videobibliotheek, samen met de bestaande
  filters en bewaard zoals die (specs/009).

## Overgenomen cursus (`TakenOverCourseDialog.vue`, melding nieuwe versie)

- Als het type van de nieuwe versie verschilt van de gekozen versie, onder de melding en bij
  "Nieuwe versie gebruiken": "Let op: de nieuwe versie gebruikt platte video's in plaats van
  360°-video's." (of andersom). Anders geen extra zin (FR-016a).

## Thumbnails

- Platte video's krijgen een 2:1-thumbnail met donkere balken (research R10); de bestaande 2:1-
  vakken blijven gelijk.
