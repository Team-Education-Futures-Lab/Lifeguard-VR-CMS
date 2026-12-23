# Implementation Plan: Videobibliotheek: slepen, uploaden en aanpassen op de card

**Branch**: `Development` (feature `023-video-library-cards`) | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/023-video-library-cards/spec.md`, met de technische wensen van de gebruiker:
bestaande techstack, componenten en stijlen, geen nieuwe UI-library; eerst de uploadlogica, cards en rechten onderzoeken; de
beschikbaarheidscomponent en iconen uit de cursuseditor hergebruiken; één gedeeld venster met één uploadlogica, ook in de
sidebar van de editor; een videocard waarvan de cursuscard later hetzelfde gedrag kan krijgen.

## Summary

1. **Eén uploader** op layoutniveau voor de videobibliotheek en de cursuseditor, met een venster dat per video een stap toont
   (R1, R2, R4).
2. **Slepen** met een sleepvlak in de videobibliotheek (R3).
3. **Voortgang** die open blijft tot alles gelukt is of de gebruiker sluit, met dezelfde regels in de editor (R5).
4. **Beschikbaarheid** met het menu en de vragen uit de cursuseditor, nu algemeen bruikbaar (R6).
5. **Videocard** met teksten die je ter plekke aanpast; het videovenster vervalt (R7–R9).
6. **Namen** Privé, Selectief en Publiek in het hele CMS, uit één lijst (R10).

Op de server veranderen alleen drie teksten. Er is geen migratie en geen nieuwe route (R11). Details staan in
[research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (ES modules), Vue 3.5 en Express.js 5 (bestaande stack)

**Primary Dependencies**: Vue, Pinia, tus-js-client en mp4box (bestaand). Geen nieuwe dependencies.

**Storage**: MariaDB 11.8. Geen wijziging.

**Testing**: Vitest en Vue Test Utils (frontend), Vitest (backend), Playwright (e2e)

**Target Platform**: Linux-VPS met Docker Compose; moderne desktopbrowsers

**Project Type**: webapplicatie (frontend + backend)

**Performance Goals**: de volgende stap in het venster verschijnt zonder te wachten op het netwerk; een wijziging op een card laadt
de lijst niet opnieuw

**Constraints**: cards in een rij blijven even hoog, ook tijdens aanpassen; het voortgangsvenster bedekt geen venster of sidebar;
rechten blijven op de server afgedwongen

**Scale/Scope**: ongeveer 25 bronbestanden in de frontend en 3 in de backend; 28 bestaande testbestanden en 4 e2e-hulpbestanden
noemen geraakte teksten of onderdelen en moeten worden nagelopen

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Toets | Uitkomst |
|----------|-------|----------|
| I. Vaste technologiestack | Vue en CSS; slepen met wat de browser biedt. Geen nieuwe dependencies. | ✅ |
| II. Docker op één VPS | Geen wijziging aan containers of deploy. | ✅ |
| III. Video's via nginx | Uploaden gebruikt de bestaande route. | ✅ |
| IV. Geen geheimen in git | Niet geraakt. | ✅ |
| V. Zachte verwijdering | "Verwijderen" gebruikt de bestaande zachte verwijdering. | ✅ |
| VI. Taalconventies | Code in het Engels, schermteksten in het Nederlands. | ✅ |
| Bronnen en domeinregels | Geen datamodelwijziging, dus geen ERD-wijziging. Afwijkingen van FR-09 en FR-14 (namen, sorteren op datum) staan benoemd in de spec. | ✅ |
| Ontwikkelworkflow | Spec Kit-flow, branch `Development`. | ✅ |

**Na Phase 1 (opnieuw getoetst)**: het ontwerp voegt geen routes, tabellen, containers of dependencies toe. `docs/requirements.docx`
noemt nog de oude namen en sorteren op uploaddatum; dat document moet door de gebruiker worden bijgewerkt.

## Project Structure

### Documentation (this feature)

```text
specs/023-video-library-cards/
├── plan.md              # Dit bestand
├── research.md          # Huidige werking en keuzes (R1–R11)
├── data-model.md        # Gebruikte gegevens en toestanden; geen datamodelwijziging
├── quickstart.md        # Tests en handmatige controle
├── contracts/
│   └── ui.md            # Pagina, venster, card, voortgang, teksten en data-test
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
frontend/src/
├── stores/uploads.js                 # koppeling met de uploader, weigeringen, tellers
├── lib/
│   ├── fileDrop.js                   # nieuw: slepen van bestanden
│   ├── videoLibrary.js               # sorteren zonder datum, standaard Naam (A–Z)
│   ├── availability.js               # enige bron van de namen
│   ├── adminVideoFilters.js          # namen
│   ├── publication.js                # AVAILABILITY_LABEL weg
│   └── uploadFlow.js                 # weg
├── components/
│   ├── VideoUploader.vue             # nieuw: bestandskiezer en venster, één keer in de layout
│   ├── UploadDialog.vue              # stap per video, dropdown, prullenbak
│   ├── UploadRefusals.vue            # nieuw: geweigerde bestanden
│   ├── UploadIndicator.vue           # nieuwe regels voor open en dicht
│   ├── UploadRows.vue                # uit editor/, voor beide lijsten
│   ├── DropZone.vue                  # nieuw: sleepvlak
│   ├── VideoCard.vue                 # nieuw
│   ├── InlineTextField.vue           # nieuw: tekst ter plekke aanpassen
│   ├── AvailabilityMenu.vue          # nieuw: uit AvailabilityButton
│   ├── AvailabilityDialog.vue        # uit editor/CourseAvailabilityDialog.vue
│   ├── AvailabilityPicker.vue        # namen en uitleg
│   ├── OrganisationLayout.vue        # VideoUploader erbij, losse melding weg
│   ├── SharedVideosWarningDialog.vue # naam
│   ├── AdminVideoDialog.vue          # namen
│   ├── UploadRejectedDialog.vue      # weg
│   └── VideoDetailsDialog.vue        # weg
├── views/
│   ├── VideosView.vue                # sleepvlak, VideoCard, rustige lijst
│   └── admin/ActionLogView.vue       # namen
├── library/MyCoursesTab.vue          # namen
└── editor/
    ├── Inspector.vue                 # eigen uploadafhandeling weg
    ├── VideoPicker.vue               # roept de store aan, gedeelde regels
    ├── AvailabilityButton.vue        # dunne laag om AvailabilityMenu
    └── CourseEditor.vue              # gebruikt AvailabilityDialog

backend/src/
├── lib/errors.js, lib/videoChoices.js          # twee teksten
└── modules/videos/videoService.js              # één tekst

frontend/tests/, backend/tests/                 # bijgewerkt en nieuw
e2e/helpers/, e2e/tests/023-video-library-cards/ # helpers per stap, nieuwe tests
docs/backlog.md, docs/e2e plans/, docs/usability-testomgeving.md, frontend/README.md   # bij het afronden
```

**Structure Decision**: de bestaande webapplicatie. Wat meer dan één scherm gebruikt, staat in `components/` of `lib/`; in `editor/`
blijft alleen wat bij een cursus hoort.

## Volgorde van bouwen

1. **Basis**: namen uit één lijst (R10), `AvailabilityMenu` en `AvailabilityDialog` uit de editor halen. De tests van de
   cursuseditor blijven slagen, op verplaatste importregels na.
2. **US1**: `VideoUploader` en de stappen in `UploadDialog`; sluit de videobibliotheek en de editor in dezelfde stap aan, zodat er
   nooit twee uploaders zijn. Pas `uploadVideos` in de e2e-helpers meteen aan. Daarna `DropZone` en weigeringen.
3. **US2**: voortgangsvenster, gedeelde regels, losse melding weg.
4. **US3**: `InlineTextField`, `VideoCard`, beschikbaarheid op de card, rustige lijst; als laatste het videovenster weg.
5. **US4**: uploaden in de editor naast de bibliotheek controleren, plek naast de sidebar.
6. **Afronden**: overige tests en documenten, quickstart, alle tests.

US2 hangt af van US1. De losse onderdelen van US3 kunnen na de basis worden gebouwd; de
aansluiting op de pagina en de e2e-tests komen na US1. US4 komt na US1 en US2.

## Risico's

- **Dubbel starten**: na "Uploaden" staat de knop van de volgende video op dezelfde plek. Test dubbelklikken en Enter ingedrukt
  houden (R2).
- **Beperken zonder waarschuwing**: zonder lijst met organisaties is niet te zien wie toegang verliest. Dan mag er niets worden
  bewaard (R6). Leg dit vast met een test.
- **Tekst kwijt tijdens het typen**: een voltooide upload laadt de lijst opnieuw. Test dit terwijl een card wordt aangepast (R8).
- **Focus kwijt**: de browser verliest de focus als een card verhuist. Controleer dit in een echte browser; jsdom toont het niet.
- **Slepen verschilt per browser**: controleer in Chrome, Edge en Firefox met echte bestanden; Playwright bootst slepen alleen na.
- **Menu valt buiten beeld**: het venster knipt af wat uitsteekt, en een card kan aan de rand staan. Meet op 1024 en 800 px.
- **Teksten in tests**: ongeveer 30 bestanden zoeken op oude namen of het oude venster. Werk ze bij in dezelfde stap als de tekst.

## Complexity Tracking

Geen schendingen van de constitution; niets te verantwoorden.
