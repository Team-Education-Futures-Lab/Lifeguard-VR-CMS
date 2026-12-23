# Implementation Plan: Verbeteringen na de handmatige controle, deel 1

**Branch**: `Development` (feature `026-manual-check-improvements`) | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/026-manual-check-improvements/spec.md`

## Summary

1. **Video beperken**: de server antwoordt met een waarschuwing en een aantal, alleen als een organisatie die de toegang verliest de video in
   een eigen cursus gebruikt. Geldt voor eigenaar en beheerder (R1–R3).
2. **Teksten op de kaart**: na Enter blijft de focus op de titel maar is niets gemarkeerd; een lege titel komt stil terug; geen potloodjes;
   een eigen melding zonder netwerk (R4–R6).
3. **"Video toevoegen"**: de prullenbak slaat één bestand over en alleen het kruisje sluit het venster (R12).
4. **Uploads**: gelukte uploads blijven staan en de knop toont ze altijd; leeg na uitloggen (R7).
5. **Inloggen**: één gedeeld blok, met de meldingen eronder (R8).
6. **Huisstijl**: twee vaste herstelknoppen en niets dat verschijnt of verdwijnt (R9).
7. **Beheer**: dezelfde videokaarten als in de videobibliotheek (R14), de bestaande badge voor beschikbaarheid, en één waarschuwing bij een organisatie (R10, R11).
8. **Administratie**: controledocument, backlog en de open taken T030 en T044.

Alleen onderdeel 1 raakt de server. Er is geen migratie en geen nieuwe route. Details staan in [research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (ES modules), Vue 3.5 en Express 5 (bestaande stack)

**Primary Dependencies**: Vue, Vue Router, Pinia, tus-js-client en Knex (bestaand). Geen nieuwe dependencies.

**Storage**: MariaDB 11.8. Geen schemawijziging; het gebruik van een video wordt per verzoek afgeleid.

**Testing**: Vitest en Vue Test Utils (frontend), Vitest met een testdatabase (backend), Playwright (e2e, ook voor verspringen)

**Target Platform**: Linux-VPS met Docker Compose; moderne browsers, vanaf 375 px breed

**Project Type**: webapplicatie (frontend + backend)

**Performance Goals**: hooguit een paar extra query's bij het wijzigen van een beschikbaarheid, los van het aantal cursussen; geen bij een
titel of beschrijving

**Constraints**: 0 px verspringen op de inlogschermen en "Huisstijl"; alleen aantallen naar de browser; de cursuseditor verandert niet, behalve
waar hij een gedeeld onderdeel gebruikt

**Scale/Scope**: ongeveer 20 bestaande en 3 nieuwe bronbestanden, en 4 documenten

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Toets | Uitkomst |
|----------|-------|----------|
| I. Vaste technologiestack | Vue, Express en Knex. Geen nieuwe dependencies. | ✅ |
| II. Docker op één VPS | Geen wijziging aan containers of deploy. | ✅ |
| III. Video's via nginx | Niet geraakt; alleen metadata. | ✅ |
| IV. Geen geheimen in git | Geen nieuwe instellingen. Tests gebruiken de bestaande testaccounts. | ✅ |
| V. Zachte verwijdering | Verwijderde cursussen en organisaties tellen niet mee als gebruik; er wordt niets verwijderd. | ✅ |
| VI. Taalconventies | Code, foutcode en velden in het Engels; `message` en schermteksten in het Nederlands; documenten in het Nederlands. | ✅ |
| Bronnen en domeinregels | Geen datamodelwijziging, dus geen ERD-wijziging. NFR-03 is de aanleiding. Gewijzigde eisen van oudere specs staan in de spec. | ✅ |
| Ontwikkelworkflow | Spec Kit-flow, branch `Development`. | ✅ |

**Na Phase 1 (opnieuw getoetst)**: het ontwerp voegt één antwoord (`409`) toe aan twee bestaande routes, en geen tabellen, containers of
dependencies. Alles blijft ✅.

## Project Structure

### Documentation (this feature)

```text
specs/026-manual-check-improvements/
├── plan.md              # Dit bestand
├── research.md          # Nagekeken bevindingen en keuzes (R1–R13)
├── data-model.md        # Afgeleid gebruik en toestand op het scherm
├── quickstart.md        # Tests per onderdeel, laten zien, en daarna alles
├── contracts/
│   ├── api.md           # 409 video_in_use_warning
│   └── ui.md            # Teksten, knoppen en data-test
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
# US1 Beschikbaarheid beperken
backend/src/modules/adminVideos/videoUsage.js    # organisationsUsingVideo
backend/src/modules/videos/videoService.js       # controle in applyVideoChanges
backend/src/modules/videos/videoRoutes.js        # acknowledgedOrganisationCount doorgeven
backend/src/modules/adminVideos/adminVideoRoutes.js
backend/src/lib/errors.js, middleware/errorHandler.js
frontend/src/api/client.js                       # organisationCount op ApiError
frontend/src/components/AvailabilityDialog.vue
frontend/src/components/AdminVideoDialog.vue     # ook US7
frontend/src/lib/videoAccess.js                  # alleen nog voor cursussen

# US2 Teksten op de kaart
frontend/src/components/InlineTextField.vue
frontend/src/components/CourseCard.vue           # alleen als de rand van de kaart na Enter te zien is
frontend/src/lib/unmarked.js                     # nieuw
frontend/src/lib/connection.js                   # nieuw: isOffline

# US3 Venster "Video toevoegen"
frontend/src/components/UploadDialog.vue

# US4 Uploadknop en geschiedenis
frontend/src/components/UploadIndicator.vue
frontend/src/stores/uploads.js
frontend/src/components/OrganisationLayout.vue   # altijd leegmaken bij uitloggen
frontend/src/editor/VideoPicker.vue

# US5 Inloggen
frontend/src/components/AuthCard.vue             # nieuw
frontend/src/views/LoginView.vue, AdminLoginView.vue
frontend/src/stores/auth.js
frontend/src/styles.css

# US6 Huisstijl
frontend/src/views/StyleSettingsView.vue
frontend/src/stores/style.js                     # resetStyle vervalt

# US7 Beheer
frontend/src/views/admin/AdminVideosView.vue, ActionLogView.vue, OrganisationFormView.vue
frontend/src/components/AvailabilityPicker.vue
frontend/src/lib/adminVideoFilters.js

# US8 Administratie
docs/handmatige-controle-ui-specs.md, docs/backlog.md
specs/023-video-library-cards/tasks.md, specs/025-usability-improvements/tasks.md

# Tests en oudere specs
frontend/tests/, backend/tests/integration/      # bijgewerkt en nieuw
e2e/tests/                                       # bijgewerkt, zie research R13
e2e/tests/026-manual-check-improvements/         # nieuw
specs/001, 002, 003, 014, 023, 024, 025          # gewijzigde eisen, per onderdeel
```

**Structure Decision**: de bestaande webapplicatie. Alleen `AdminVideoDialog.vue` hoort bij twee onderdelen (US1 en US7); die twee wijzigingen
gebeuren na elkaar.

## Volgorde van bouwen

1. **US1**: eerst de server met tests, dan de twee vensters.
2. **US2**: `InlineTextField` en de twee hulpbestanden.
3. **US3** en **US4**: het uploadgedeelte.
4. **US5**, **US6** en **US7**: los van elkaar.
5. **US8, deel 1**: wat al vaststaat: de 72 geslaagde controles, 3.7, 5.4, 6.3, deel 7 en 8, de backlog en T030.
6. **Laten zien**: schermafbeeldingen en feedback, tot er geen feedback meer is.
7. **Na akkoord**: de hele testsuite en lint, dan **US8, deel 2**: de zeven overige controles, de gewijzigde teksten en T044.

De eisen in oudere specs worden aangepast bij het onderdeel dat ze verandert.

## Risico's

- **Lege ruimte op het inlogscherm**: boven "Inloggen" is altijd plek voor twee regels. Kan er leeg uitzien; beoordelen bij het laten zien.
- **De waarschuwing verraadt gebruik**: wie organisaties één voor één weghaalt, kan uit het aantal afleiden of die ene organisatie de video
  gebruikt. Dat hoort bij de gekozen regel en staat als aanname in de spec. Namen van cursussen zijn nooit te achterhalen.
- **Waarschuwing zonder gevolg**: een eigen kopie telt mee, ook al blijft die met de video werken (keuze bij clarify).
- **Open tabblad tijdens een update**: een oude pagina kent de 409 niet. De gebruiker ziet dan de tekst als korte melding en er verandert niets;
  na verversen werkt het.
- **Onderdrukte focus**: wordt het attribuut niet weggehaald, dan mist een toetsenbordgebruiker de focuslijn. Tests controleren dat elke toets
  het weghaalt.
- **CI**: een push start de hele testsuite. Push daarom pas na het akkoord.

## Complexity Tracking

Geen schendingen van de constitution; niets te verantwoorden.
