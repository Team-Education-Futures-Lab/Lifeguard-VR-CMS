---
description: "Takenlijst voor de feature Verbeteringen na de handmatige controle, deel 1"
---

# Tasks: Verbeteringen na de handmatige controle, deel 1

**Input**: Design documents from `/specs/026-manual-check-improvements/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md),
[contracts/api.md](contracts/api.md), [contracts/ui.md](contracts/ui.md), [quickstart.md](quickstart.md)

**Tests**: horen erbij, zoals in eerdere specs. Schrijf ze vóór de implementatie en controleer dat ze eerst falen. Vitest voor
gedrag en teksten, Playwright voor plek, maat en hele handelingen.

**Conventies**: code, commentaar en `data-test`-namen in het Engels; schermteksten in het Nederlands, letterlijk uit
[contracts/ui.md](contracts/ui.md). "§" verwijst naar dat bestand, "R" naar [research.md](research.md).

**Kernregels**:

- **De hele testsuite draait pas na akkoord van de gebruiker** (FR-052, CLAUDE.md). Draai tot en met Phase 11 alleen de testbestanden die
  een taak noemt. Push niet vóór het akkoord in T051, want een push start de hele suite in CI.
- **Alleen aantallen naar de browser**, nooit namen of id's van organisaties of cursussen (FR-005).
- **De cursuseditor en de beschikbaarheid van een cursus veranderen niet**, behalve via `InlineTextField` en het uploadvenster.
- **Alles werkt met het toetsenbord en mislukken wordt voorgelezen** (FR-051): elke taak die een scherm wijzigt, houdt zich hieraan.
- Geen migratie, geen nieuwe routes en geen nieuwe dependencies.
- Eisen in oudere specs krijgen "gewijzigd door spec 026" bij het onderdeel dat ze verandert.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: kan parallel (andere bestanden, geen afhankelijkheden van open taken)
- **[Story]**: de user story van de taak (US1–US8)

---

## Phase 1: Setup

- [X] T001 Maak de omgeving klaar zonder de hele testsuite te draaien: start de testdatabase met `docker compose --profile test up -d db-test`, draai als proef `npm --prefix backend test -- videoEdit` en `npm --prefix frontend test -- inline-text-field`, en noteer de uitkomst onder deze taak in `specs/026-manual-check-improvements/tasks.md`. De startlijn voor T052 is de uitkomst van T029 in `specs/025-usability-improvements/tasks.md`.

---

## Phase 2: Foundational

Er is geen gedeelde basis nodig. US1 tot en met US6 kunnen na T001 in elke volgorde. US7 komt na US1, want beide wijzigen `AdminVideoDialog.vue`.

---

## Phase 3: User Story 1 - Alleen waarschuwen als een video echt gebruikt wordt (Priority: P1) 🎯 MVP

**Goal**: een vraag bij het beperken van een video, alleen als een organisatie die de toegang verliest hem in een eigen cursus gebruikt (FR-001 t/m FR-007).

**Independent Test**: beperk een video die niemand anders gebruikt (geen vraag) en een die B in een cursus gebruikt (vraag met "1 organisatie"), als eigenaar en als beheerder.

### Tests

- [X] T002 [P] [US1] Schrijf `backend/tests/integration/videoInUseWarning.test.js` (eerst falend) volgens [contracts/api.md](contracts/api.md) en de tabellen in [data-model.md](data-model.md), voor `PATCH /api/organisation/videos/:id` en `PATCH /api/admin/videos/:id`. Wel `409 video_in_use_warning`: B gebruikt de video in haar concept, in haar live versie, of in een eigen kopie; van Publiek naar Privé, van Publiek naar Selectief zonder B, en B uit een bestaande lijst halen. Geen 409: B houdt toegang, B had geen toegang, alleen de eigenaar gebruikt hem, alleen een verwijderde cursus, een oude versie, een overgenomen cursus (`createReferenceRow`) of een verwijderde organisatie; de video zelf is van een verwijderde organisatie (als beheerder), ook als B hem in een cursus heeft; en een wijziging van alleen de naam. Controleer verder: B met twee cursussen telt één keer; B en C samen geven 2 met de meervoudstekst; bij 409 is niets bewaard, ook de naam uit hetzelfde verzoek niet, en staat er geen regel in `AdminActionLog`; `acknowledgedOrganisationCount` van 1 slaagt bij 1 en geeft opnieuw 409 bij 2; een ongeldige waarde ("1", -1, 1.5) telt als 0; alleen dit veld sturen geeft `400`; het antwoord bevat behalve `code`, `message` en `organisationCount` niets, dus geen naam of id; `400`, `403` en `404` gaan voor.
- [X] T003 [P] [US1] Pas `frontend/tests/availability-dialog.test.js` en `frontend/tests/video-card.test.js` aan (eerst falend) volgens § 1: bij een video zonder 409 geen vraag en meteen bewaard, bij Selectief en bij Privé; bij de 409 de tekst uit `message` in `restrict-question`; "Wijzigen" stuurt hetzelfde verzoek met `acknowledgedOrganisationCount`; een tweede 409 met een hoger aantal toont de vraag opnieuw; "Annuleren" sluit bij Privé en gaat bij Selectief terug naar de lijst met de keuzes er nog in; bij een andere fout blijft de oude beschikbaarheid staan. De tests voor cursussen blijven ongewijzigd.
- [X] T004 [P] [US1] Pas `frontend/tests/admin-video-dialog.test.js` aan (eerst falend) volgens § 1: `confirmDialog` alleen na de 409, met de tekst uit `message`; bevestigen stuurt alle wijzigingen opnieuw met het aantal; annuleren laat het formulier open met de ingevulde waarden.
- [X] T005 [P] [US1] Pas `frontend/tests/video-access.test.js` en `frontend/tests/api-client.test.js` aan (eerst falend): `countLosingAccess` en `confirmationText` alleen nog voor cursussen, met de teksten van nu; `ApiError` heeft `organisationCount` als de server het meestuurt.

### Implementatie

- [X] T006 [US1] Voeg `organisationsUsingVideo(videoId, trx)` toe aan `backend/src/modules/adminVideos/videoUsage.js` volgens R2: de id's van niet verwijderde organisaties met een rij `isOwner = true` in `OrganisationCourse` bij een niet verwijderde cursus die de video in het concept of in de live versie heeft. Gebruik `videoStepVersions` en `liveVersions`, niet `referencedVersionIds`. `usageByVideo` en `coursesForVideo` veranderen niet.
- [X] T007 [US1] Voeg `videoInUseWarning(organisationCount)` toe aan `backend/src/lib/errors.js` (409, code `video_in_use_warning`, enkelvoud en meervoud uit [contracts/api.md](contracts/api.md)) en geef `organisationCount` door in `backend/src/middleware/errorHandler.js`, zonder de andere antwoorden te veranderen.
- [X] T008 [US1] Controleer in `applyVideoChanges` in `backend/src/modules/videos/videoService.js` vóór het schrijven, in dezelfde transactie, wie de toegang verliest en de video gebruikt (R1, R2). Is de eigenaar van de video verwijderd, dan is dat niemand. Alleen als `visibility` of `accessOrganisationIds` is meegestuurd, en na de validatie. Is het aantal hoger dan `acknowledgedOrganisationCount`, gooi dan de waarschuwing. Geef het veld door in `backend/src/modules/videos/videoRoutes.js` en `backend/src/modules/adminVideos/adminVideoRoutes.js` (alleen een geheel getal vanaf 0, anders 0). T002 slaagt; draai ook `videoEdit`, `videoVisibility`, `adminVideosUpdate`, `adminVideosUsage` en `actionLog`.
- [X] T009 [US1] Zet `organisationCount` op `ApiError` in `frontend/src/api/client.js` en werk `frontend/src/components/AvailabilityDialog.vue` om volgens R3: bij een video niets zelf tellen, de vraag tonen bij de 409. Beperk `frontend/src/lib/videoAccess.js` tot cursussen. Voor cursussen verandert er niets. T003 en T005 slagen; draai ook `course-availability` en `videos-view`.
- [X] T010 [US1] Laat `save()` in `frontend/src/components/AdminVideoDialog.vue` eerst versturen en pas bij de 409 `confirmDialog` tonen (R3). T004 slaagt.
- [X] T011 [US1] Pas de e2e-tests aan die de oude vraag verwachten: in `e2e/tests/003-central-video-library/video-visibility.spec.js` (scenario 8), `e2e/tests/023-video-library-cards/video-card.spec.js` en `e2e/tests/014-admin-video-overview/admin-video-edit-delete.spec.js` komt er geen vraag meer, want niemand gebruikt de video. In `e2e/tests/004-course-steps-draft/course-unavailable-video.spec.js` blijft de vraag, met de nieuwe tekst. Draai deze vier bestanden.
- [X] T012 [US1] Schrijf `e2e/tests/026-manual-check-improvements/video-in-use.spec.js`: B heeft de video van A in een eigen cursus; A maakt hem Privé, leest "1 organisatie gebruikt deze video in een cursus en kan hem daarna niet meer zien.", annuleert (B ziet hem nog) en bevestigt daarna (B ziet hem niet meer); met Selectief en B erbij komt er geen vraag; als de beheerder hetzelfde doet, geldt dezelfde regel. Lees in de browser het antwoord van de server uit: de naam van B en van haar cursus staan er niet in. Bedien de vraag één keer met alleen het toetsenbord.
- [X] T013 [P] [US1] Werk de eisen bij: FR-017a in `specs/003-central-video-library/spec.md`, FR-009a in `specs/014-admin-video-overview/spec.md` en FR-037 in `specs/023-video-library-cards/spec.md`. Werk ook de `PATCH` van een video bij in `specs/003-central-video-library/contracts/api.md` en `specs/014-admin-video-overview/contracts/api.md`, en de tekst van de waarschuwing in `contracts/ui.md` van de specs 003, 014 en 023.

**Checkpoint**: beperken waarschuwt alleen als het ertoe doet, voor eigenaar en beheerder.

---

## Phase 4: User Story 2 - Titels en beschrijvingen rustig aanpassen op de kaart (Priority: P1)

**Goal**: Enter laat niets gemarkeerd achter, een lege titel komt stil terug, er zijn geen potloodjes en een ontbrekende verbinding wordt genoemd (FR-008 t/m FR-015).

**Independent Test**: wijzig op een videokaart en een cursuskaart een titel met Enter, maak een titel leeg, en wijzig een tekst zonder netwerk.

### Tests

- [X] T014 [P] [US2] Pas `frontend/tests/inline-text-field.test.js` aan (eerst falend) volgens § 2: geen potlood, wel de naam en tooltip van nu; na Enter heeft de titelknop de focus en heeft `<html>` het attribuut `data-unmarked`, ook zonder wijziging en met een lege titel; het attribuut verdwijnt bij een toets en bij een `pointermove` naar een andere plek, maar niet bij een `pointermove` op dezelfde plek; een Enter met `repeat: true` op de titelknop opent niets en laat het attribuut staan; een lege titel, of alleen spaties, geeft de oude titel terug zonder `text-problem` en zonder verzoek; een lege verplichte beschrijving houdt de uitleg; zonder `status` én met `navigator.onLine === false` staat de tekst "geen internetverbinding" op de kaart en in de korte melding; zonder `status` maar online, en met `status` 500 terwijl de browser offline zegt te zijn, staat de algemene tekst er. De tests over verlaten, Escape, "Opnieuw proberen", "Annuleren", maximale lengte en "Opgeslagen" blijven.
- [X] T015 [P] [US2] Pas `frontend/tests/video-card.test.js`, `frontend/tests/videos-view.test.js`, `frontend/tests/course-card.test.js`, `frontend/tests/course-library-view.test.js` en `frontend/tests/video-library-accessibility.test.js` aan waar ze een potlood of de melding bij een lege titel verwachten (eerst falend). Controleer in `videos-view.test.js` dat na Enter en opnieuw sorteren de focus op de titelknop van dezelfde video staat en `data-unmarked` er nog is.

### Implementatie

- [X] T016 [P] [US2] Maak `frontend/src/lib/unmarked.js` volgens R4: een functie die `data-unmarked` op `<html>` zet en het weghaalt bij de eerstvolgende `keydown` (in de capture-fase, zodat de focuslijn er bij Tab meteen is; niet bij `event.repeat`) of een `pointermove` met andere coördinaten dan de eerste. Browsers sturen na het verschuiven van de pagina zelf een beweging zonder nieuwe plek; die telt niet. Twee keer achter elkaar aanroepen laat geen losse luisteraars achter.
- [X] T017 [P] [US2] Maak `frontend/src/lib/connection.js` met `isOffline(error)` volgens R6.
- [X] T018 [US2] Pas `frontend/src/components/InlineTextField.vue` aan volgens R4, R5, R6 en § 2: het potlood, de ruimte ervoor en de bijbehorende stijlen weg; een licht vlak bij aanwijzen op beide soorten kaarten; na Enter de markering onderdrukken; stijlen die bij `data-unmarked` geen vlak en geen focuslijn tonen; een lege titel stil terug; de meldingen zonder netwerk, bepaald op het moment van mislukken; `role="alert"` op de foutmelding blijft. `frontend/src/editor/CourseMenu.vue` verandert niet. Pas `frontend/src/components/CourseCard.vue` alleen aan als de focusrand van de kaart ook na Enter te zien is. T014 en T015 slagen; draai ook `course-menu` en `long-video-names`.
- [X] T019 [US2] Pas de e2e-tests aan: in `e2e/tests/023-video-library-cards/video-card.spec.js` komt een lege naam zonder `text-problem` terug, en in `e2e/tests/024-course-library-cards/edit-on-card.spec.js` is er geen `.pencil`. Draai beide, en ook `e2e/tests/003-central-video-library/video-edit.spec.js`.
- [X] T020 [US2] Schrijf `e2e/tests/026-manual-check-improvements/text-on-card.spec.js`, op een video- en een cursuskaart: laat de muis op de titel staan, wijzig hem zodat de videokaart verplaatst, en druk op Enter, één keer kort en één keer met Enter ingedrukt gehouden (twee keer `keyboard.down` geeft een herhaling); geen enkele titel heeft een achtergrondvlak of focuslijn, ook niet de titel die nu onder de muis ligt; Tab gaat naar het volgende onderdeel van dezelfde kaart met een zichtbare focuslijn, en Shift+Tab terug; bewegen met de muis geeft weer een vlak. Met `context.setOffline(true)` staat er "geen internetverbinding" en werkt "Opnieuw proberen" daarna; met een antwoord 500 staat de algemene melding er. Nergens een potlood, ook niet bij aanwijzen en focus.
- [X] T021 [P] [US2] Werk de eisen bij: FR-027, FR-030, FR-045 en FR-047 in `specs/023-video-library-cards/spec.md` en FR-026 in `specs/024-course-library-cards/spec.md`, en de regels over potlood, lege titel en mislukt bewaren in `contracts/ui.md` van beide specs.

**Checkpoint**: teksten op video- en cursuskaarten zijn klaar.

---

## Phase 5: User Story 3 - Eén fout bestand overslaan (Priority: P2)

**Goal**: "Annuleren" haalt bij een fout bestand alleen dat bestand weg (FR-016 t/m FR-019).

**Independent Test**: kies goede en foute bestanden door elkaar en gebruik "Annuleren" bij beide soorten.

- [X] T022 [P] [US3] Pas `frontend/tests/upload-dialog.test.js` aan (eerst falend) volgens de tabel in § 3: afgekeurd met een bestand erna toont het volgende; afgekeurd als laatste sluit; bij een afgekeurd bestand heet de knop "Annuleren", ook als er al een upload gestart is; bij een goed bestand en tijdens de controle sluit de knop het venster, met de tekst van nu; de focus staat daarna in de nieuwe stap; de tweede klik van een dubbelklik (`detail` hoger dan 1) doet niets; prullenbak, kruisje en Escape blijven zoals ze zijn.
- [X] T023 [US3] Pas de knop `upload-cancel` in `frontend/src/components/UploadDialog.vue` aan volgens R12: bij `invalid` de bestaande `next()`, anders `close`. T022 slaagt; draai ook `upload-in-editor`.
- [X] T024 [US3] Schrijf `e2e/tests/026-manual-check-improvements/skip-wrong-file.spec.js`: een goed bestand, `corrupt.mp4` en een goed bestand; start de eerste, sla de tweede over met "Annuleren" en start de derde; beide goede video's komen in de bibliotheek. Daarna drie goede bestanden: start de eerste en kies "Sluiten"; alleen die ene komt erbij. Doe het overslaan ook vanuit een videoblok in de editor.
- [X] T025 [P] [US3] Werk FR-014 bij in `specs/023-video-library-cards/spec.md` en § 4 in `specs/023-video-library-cards/contracts/ui.md`.

**Checkpoint**: een fout bestand kost geen goede bestanden meer.

---

## Phase 6: User Story 4 - Zien wat er geüpload is (Priority: P2)

**Goal**: de uploadknop toont altijd de uploads en gelukte uploads blijven staan, tot verversen of uitloggen (FR-020 t/m FR-026).

**Independent Test**: upload een video, wacht tot het uploadvenster sluit en klik op de uploadknop.

### Tests

- [X] T026 [P] [US4] Pas `frontend/tests/upload-indicator.test.js` aan (eerst falend) volgens § 4 en de tabel "Uploadvenster" in [data-model.md](data-model.md): een klik opent nooit de bestandskiezer; zonder uploads staat `uploads-empty` er; na 5 seconden sluit het venster en staan de gelukte uploads er bij een klik nog; een zelf geopend venster blijft open; zelf sluiten tijdens het aftellen stopt de klok; een nieuwe upload tijdens het aftellen ook; op een andere pagina dan `/videos` is de knop er bij een upload die niet gelukt is of zolang het venster open is, en anders niet; namen en `aria-expanded` volgens § 4.
- [X] T027 [P] [US4] Pas `frontend/tests/uploads-store.test.js`, `frontend/tests/organisation-layout.test.js` en `frontend/tests/video-picker.test.js` aan (eerst falend): `clearDone` bestaat niet meer; `claim(id)` maakt de lijst leeg bij een andere organisatie en laat hem staan bij dezelfde; uitloggen maakt de lijst altijd leeg, ook zonder lopende upload; gelukte uploads tellen niet mee in de voortgangsring en de waarschuwing bij het sluiten van het tabblad; een upload die klaar was vóór het openen van een videoblok staat daar nooit tussen de video's, ook niet tijdens het laden; een upload die daarna klaar komt wel, zoals nu.

### Implementatie

- [X] T028 [US4] Pas `frontend/src/stores/uploads.js` aan volgens R7: `clearDone` weg en `claim(organisationId)` erbij. Roep in `frontend/src/components/OrganisationLayout.vue` `claim` aan zodra de organisatie bekend is en bij elk uitloggen `abortAll()`; de vraag bij een lopende upload blijft.
- [X] T029 [US4] Laat `frontend/src/editor/VideoPicker.vue` beginnen met de al gelukte uploads als afgehandeld (R7). T027 slaagt; draai ook `upload-in-editor`, `upload-rows` en `uploads-resume`.
- [X] T030 [US4] Pas `frontend/src/components/UploadIndicator.vue` aan volgens R7 en § 4, en werk het commentaar bovenin bij. T026 slaagt.
- [X] T031 [US4] Pas de e2e-tests aan: in `e2e/tests/002-video-library/video-upload.spec.js` opent scenario 16 het venster met de lege tekst in plaats van de bestandskiezer, en heet de knop in scenario 19 na annuleren "Uploads tonen"; in `e2e/tests/023-video-library-cards/upload-progress.spec.js` staan de twee gelukte uploads er na het sluiten nog. Draai beide, en ook `e2e/tests/022-editor-sidebar-blocks/upload-in-editor.spec.js` en `e2e/tests/023-video-library-cards/same-upload.spec.js`.
- [X] T032 [US4] Schrijf `e2e/tests/026-manual-check-improvements/upload-history.spec.js`: na het vanzelf sluiten opent een klik de geschiedenis, en die staat er na 6 seconden nog; de geschiedenis blijft bij wisselen van pagina binnen het CMS; na verversen is ze leeg; na uitloggen en inloggen als een andere organisatie in hetzelfde tabblad is ze leeg; in een videoblok staat de oude upload één keer, als gewone video; openen, een regel sluiten en het venster sluiten lukt met alleen het toetsenbord.
- [X] T033 [P] [US4] Werk de eisen bij: FR-006a in `specs/002-video-library/spec.md` en FR-016 en FR-019 in `specs/023-video-library-cards/spec.md`. Werk ook `contracts/ui.md` van beide specs bij, scenario 16 in `specs/002-video-library/quickstart.md` en rij 16 in `docs/e2e plans/e2e-plan-spec-002.md`.

**Checkpoint**: de uploadknop doet altijd hetzelfde.

---

## Phase 7: User Story 5 - Inloggen zonder verspringen (Priority: P2)

**Goal**: beide inlogblokken zijn altijd even groot, op dezelfde plek, en zonder melding na uitloggen (FR-027 t/m FR-030).

**Independent Test**: meet het blok en de knoppen op beide schermen, met en zonder melding, op 375 en 1366 px breed.

- [X] T034 [P] [US5] Pas `frontend/tests/login-pages.test.js` en `frontend/tests/router.test.js` aan (eerst falend) volgens § 5: `auth.logout()` geeft een adres zonder `reason`; `?reason=logout` toont niets; `?reason=expired` toont "Je sessie is verlopen. Log opnieuw in." met `role="status"`; `auth-message` en `auth-hint` staan er altijd, op beide schermen; een fout vervangt de melding over de sessie en heeft `role="alert"`; "Wachtwoord vergeten? …" staat alleen bij de organisatie; het inloggen zelf blijft gelijk.
- [X] T035 [US5] Maak `frontend/src/components/AuthCard.vue` volgens R8 en § 5 en gebruik het in `frontend/src/views/LoginView.vue` en `frontend/src/views/AdminLoginView.vue`. Zet de vaste hoogtes van twee regels bij de andere `.auth-`-stijlen in `frontend/src/styles.css`; laat de lege plekken geen inhoud voorlezen. Haal de reden uit `logout()` in `frontend/src/stores/auth.js`. T034 slaagt; draai ook `organisation-layout`.
- [X] T036 [US5] Schrijf `e2e/tests/026-manual-check-improvements/login-stable.spec.js`, uitgelogd, op 1366 × 650 en 375 × 667: lees de plek en maat van het blok, het logo, beide velden, "Inloggen" en de onderste knop; ze zijn gelijk (0 px verschil) op beide schermen, na een verkeerd wachtwoord, bij te veel pogingen (bootst de server na met `page.route` en 429), bij een verlopen sessie, en als de fout weer weg is. De langste melding past binnen haar plek. Na uitloggen staat er geen melding, bij organisatie en beheerder.
- [X] T037 [US5] Draai `e2e/tests/001-organisation-accounts-login/admin-login.spec.js`, `organisation-login.spec.js` en `login-throttling.spec.js` in dezelfde map, en `e2e/tests/025-usability-improvements/login-screen.spec.js`. Pas ze alleen aan waar de nieuwe indeling dat vraagt.
- [X] T038 [P] [US5] Werk het scherm "Inloggen" bij in `specs/001-organisation-accounts-login/contracts/ui.md`, met "gewijzigd door spec 026".

**Checkpoint**: de inlogschermen staan stil.

---

## Phase 8: User Story 6 - Huisstijl instellen en herstellen (Priority: P2)

**Goal**: twee vaste herstelknoppen en niets dat verspringt (FR-031 t/m FR-037).

**Independent Test**: wijzig beide kleuren en het logo, zet ze terug, en controleer dat er niets verspringt.

- [X] T039 [P] [US6] Schrijf `frontend/tests/style-settings-view.test.js` (eerst falend) volgens § 6: `reset-colours` en `reset-logo` staan er altijd; uitgeschakeld volgens de tabel, en `reset-colours` ingeschakeld bij een ingevulde maar niet bewaarde kleur, ook als die code ongeldig is; `reset-colours` stuurt één verzoek met beide kleuren `null`, zet de velden terug en laat het logo staan; `reset-logo` verandert de kleuren niet, ook niet ingevulde; geen vraag, wel de korte melding; een fout staat op de plek van de uitleg met `role="alert"` en verdwijnt bij de volgende poging; "Standaardkleur gebruiken", "Logo verwijderen" en "Terug naar standaard" bestaan niet meer.
- [X] T040 [US6] Bouw `frontend/src/views/StyleSettingsView.vue` om volgens R9 en § 6, en haal `resetStyle` uit `frontend/src/stores/style.js`. De route op de server blijft. T039 slaagt.
- [X] T041 [US6] Schrijf `e2e/tests/026-manual-check-improvements/house-style.spec.js` met een eigen organisatie, op 1366 en 375 px breed: de plek en maat van alle velden, knoppen en blokken op de pagina zijn gelijk (0 px verschil) na kiezen, opslaan en terugzetten van een kleur, na een ongeldige kleurcode, na een breed, een smal en een geweigerd logo, en na "Terug naar NRZ-logo". Die knop staat rechts in de rij van het logo. Na terugzetten zijn alleen de kleuren, of alleen het logo, weer standaard. Bedien beide knoppen één keer met het toetsenbord. Draai ook `e2e/tests/001-organisation-accounts-login/branding.spec.js`.
- [X] T042 [US6] Werk het scherm "Huisstijl" bij in `specs/001-organisation-accounts-login/contracts/ui.md`, met "gewijzigd door spec 026". Doe dit na T038, want het is hetzelfde bestand.

**Checkpoint**: "Huisstijl" is klaar.

---

## Phase 9: User Story 7 - Beheer in dezelfde vormgeving (Priority: P3)

**Goal**: beschikbaarheid met icoon, kleur en naam aan de beheerkant, en één waarschuwing bij een bestaande organisatie (FR-038 t/m FR-041).

**Independent Test**: bekijk een Privé, Selectieve en Publieke video in de lijst, het venster en het logboek, en open een nieuwe en een bestaande organisatie.

- [X] T043 [P] [US7] Pas `frontend/tests/admin-video-filters.test.js`, `frontend/tests/admin-videos-view.test.js`, `frontend/tests/admin-video-dialog.test.js` en `frontend/tests/action-log-view.test.js` aan (eerst falend) volgens § 7: op alle vier de plekken een `AvailabilityBadge` met icoon en zichtbare naam, voor elk van de drie waarden; de extra gegevens erachter; in het logboek een badge voor oud, een pijl en een badge voor nieuw, ook bij een bestaande regel en bij een regel die ook de naam wijzigt; een schermlezer leest de naam één keer.
- [X] T044 [P] [US7] Pas `frontend/tests/organisation-form-view.test.js` aan (eerst falend): `handover-warning` staat bij een bestaande organisatie één keer, direct vóór "Wachtwoord instellen", en bij een nieuwe één keer, direct vóór "Aanmaken".
- [X] T045 [US7] Gebruik de badge aan de beheerkant volgens R10: `frontend/src/lib/adminVideoFilters.js` (`availabilityText` wordt `availabilityDetail`), `frontend/src/views/admin/AdminVideosView.vue`, `frontend/src/components/AdminVideoDialog.vue`, `frontend/src/components/AvailabilityPicker.vue` en `frontend/src/views/admin/ActionLogView.vue`. T043 slaagt; draai ook `availability-badge`, `availability-dialog` en `upload-dialog`.
- [X] T046 [US7] Toon het bovenste `HandoverWarning` in `frontend/src/views/admin/OrganisationFormView.vue` alleen bij een nieuwe organisatie (R11). T044 slaagt. Pas daarna `e2e/tests/025-usability-improvements/organisation-form.spec.js` aan (één waarschuwing in plaats van twee) en draai het.
- [X] T047 [US7] Schrijf `e2e/tests/026-manual-check-improvements/admin-availability.spec.js`: de achtergrondkleur en het icoon bij Privé, Selectief en Publiek zijn in de videolijst, het venster (bekijken en wijzigen) en het logboek gelijk aan die op de videokaart van de organisatie; op 375 px valt er niets buiten beeld. Draai ook de twee bestanden in `e2e/tests/014-admin-video-overview/`.
- [X] T048 [P] [US7] Werk de videolijst, het videovenster en het logboek bij in `specs/014-admin-video-overview/contracts/ui.md`, en FR-026 in `specs/025-usability-improvements/spec.md` met § 5 van `specs/025-usability-improvements/contracts/ui.md`.

**Checkpoint**: alles wat te zien is, is gebouwd.

---

## Phase 10: User Story 8 - Administratie, deel 1: wat al vaststaat (Priority: P3)

**Goal**: de documenten laten eerlijk zien wat gecontroleerd is (FR-042 t/m FR-050). Kan los van de andere user stories.

**Independent Test**: vergelijk het controledocument, de backlog en de twee taken met FR-042 t/m FR-050.

- [X] T049 [US8] Werk `docs/handmatige-controle-ui-specs.md` bij:
  - Vink in deel 1 tot en met 6 alles af, behalve 3.7, 4.8, 4.10, 4.11, 4.13, 4.15, 4.16, 5.4, 5.21, 5.25, 6.10, 6.11 en 6.18. Dat zijn 72 controles.
  - Open tot goedkeuring van deze spec: 4.8, 4.10, 4.11, 4.13, 4.15, 4.16 en 6.18, elk met "wacht op spec 026". Open voor spec 027: 5.21, 5.25, 6.10 en 6.11, elk met een verwijzing.
  - 3.7: vervallen, er was geen foutmelding te zien en die is niet nodig. 5.4: niet van toepassing, het project wordt nog niet gebruikt en er zijn geen oude cursussen. Geef beide een eigen teken en leg dat bovenaan uit, zodat ze niet als afgevinkt lezen.
  - Pas de tekst aan de nieuwe werking aan bij 2.5, 4.8, 4.10, 4.11, 4.13, 4.15, 4.16, 4.17 en 6.18, en bij 6.3: een al overgenomen cursus opent meteen het venster van de overgenomen cursus. Zet bij 2.5 en 4.17 "tekst gewijzigd door spec 026, nog te bevestigen" (FR-045, FR-050).
  - Verwijder deel 7 en 8. Deel 9 houdt zijn nummer en blijft open. Loop de inleiding, "Niet met de hand te doen" en "Na afloop" na op verwijzingen naar deel 7 en 8.
- [X] T050 [US8] Werk `docs/backlog.md`, `specs/023-video-library-cards/tasks.md` en `specs/025-usability-improvements/tasks.md` bij:
  - Backlog: bij elk van de specs 021 tot en met 025 wat gedaan is en wat open is (spec 026, spec 027 of deel 9), en welke controles met alleen het toetsenbord en op andere schermbreedtes niet gedaan zijn; geen verwijzing meer naar deel 7 en 8; deel 9 als open punt; spec 026 als "in opbouw"; en het nieuwe idee uit FR-049, met wat uit te zoeken is.
  - T030 (spec 025): de uitkomst, met wat niet gedaan is: controle 7 (9.1, scannen met een Quest 3), 6 vervallen (3.7) en 11 niet van toepassing (5.4). Deel 7 en 8 bevatten geen controles van deze spec; het toetsenbord is gecontroleerd bij 2.3. Vink hem af, want van deze spec wacht geen controle op goedkeuring.
  - T044 (spec 023): dezelfde soort uitkomst. Niet gedaan: controle 23 (7.1, alleen het toetsenbord), 24 (9.2, schermlezer), 25 (8.4, op 1024 en 800 px) en slepen in Firefox en Edge (9.4). Alleen automatisch getest: 9 en 10. Laat hem open: 4.8, 4.10, 4.11, 4.13, 4.15, 4.16 en 6.18 wachten op goedkeuring.
  - Noteer niets als gecontroleerd wat niet is gecontroleerd (FR-050).

**Checkpoint**: klaar om te laten zien.

---

## Phase 11: Laten zien en feedback

**De hele testsuite is hier nog niet gedraaid. Zeg dat erbij.**

- [ ] T051 Laat het resultaat zien: werk de omgeving bij met `docker compose up -d --build`, maak schermafbeeldingen van elk onderdeel op 1366 en 375 px, en geef de tabel uit stap 2 van [quickstart.md](quickstart.md) om het zelf te bekijken. Vraag om feedback, ook over de lege ruimte boven "Inloggen". Verwerk de feedback, draai alleen de tests van het geraakte onderdeel, noteer de feedback als nieuwe taken onder "Feedback van de gebruiker" in `specs/026-manual-check-improvements/tasks.md`, en laat het opnieuw zien tot de gebruiker zegt dat er geen feedback meer is. Vink deze taak pas dan af.

---

## Phase 12: Afronden, na akkoord van de gebruiker

- [ ] T052 Draai alle tests: `npm test` en `npm run lint` in `frontend/` en `backend/`, en `npm run test:local` in `e2e/`. Vergelijk met de startlijn uit T001 en noteer de uitkomst onder deze taak in `specs/026-manual-check-improvements/tasks.md`. Niet afvinken zolang er iets faalt.
  - 2026-12-23: de hele testsuite is geslaagd bij het afronden van spec 027, met de code van spec 026 erin. Blijft open tot de gebruiker de
    quickstart heeft gedaan; draai alles opnieuw als daar feedback uit komt.
- [ ] T053 [US8] Vink in `docs/handmatige-controle-ui-specs.md` van 4.8, 4.10, 4.11, 4.13, 4.15, 4.16 en 6.18 af wat de gebruiker heeft goedgekeurd. Haal bij 2.5, 4.17 en 6.15 "nog te bevestigen" weg als de gebruiker de nieuwe werking heeft goedgekeurd. Tel na: 83 afgevinkt (met de vier van spec 027), 1 vervallen en 1 niet van toepassing (SC-010). Vink daarna T044 in `specs/023-video-library-cards/tasks.md` af, als alle zeven zijn goedgekeurd, en werk de specs 023 en 026 bij in `docs/backlog.md`.

---

## Feedback van de gebruiker

Ronde 1 (2026-12-23). Ook gevraagd: geen schermafbeeldingen maken; de gebruiker bekijkt het zelf.

- [X] F01 [US1] Cursussen: alleen een vraag als een organisatie die de cursus heeft overgenomen de toegang verliest, met een nieuwe tekst (FR-054). `AvailabilityDialog.vue`, `CourseEditor.vue`, `lib/videoAccess.js`, `lib/courseReference.js`; specs 009 en 010.
- [X] F02 [US3] Venster "Video toevoegen": knop "Annuleren"/"Sluiten" weg; het kruisje sluit, de prullenbak slaat één bestand over (FR-016, FR-017). `UploadDialog.vue`; spec 023.
- [X] F03 [US7] Beheerder: video's wijzigen op dezelfde kaart als in de videobibliotheek; het formulier in het venster is weg (FR-053). `VideoCard.vue`, `AdminVideosView.vue`, `AdminVideoDialog.vue`, nieuw `lib/videoCards.js` (gedeeld met `VideosView.vue`); spec 014.
- [X] F04 [US5] Inlogschermen: geen vrijgehouden lege ruimte in het blok; "Wachtwoord vergeten?" en meldingen onder het blok (FR-028 t/m FR-030). `AuthCard.vue`, `styles.css`; spec 001.

---

## Dependencies & Execution Order

```text
T001 ─┬─ US1 (T002–T013) ── US7 (T043–T048) ─┐
      ├─ US2 (T014–T021) ────────────────────┤
      ├─ US3 (T022–T025) ────────────────────┤
      ├─ US4 (T026–T033) ────────────────────┼─ T051 ── akkoord ── T052 ── T053
      ├─ US5 (T034–T038) ─ T038 vóór T042 ───┤
      ├─ US6 (T039–T042) ────────────────────┤
      └─ US8, deel 1 (T049, T050) ───────────┘
```

- **US1**: T002, T006 en T007 → T008; T003, T005 en T008 → T009; T004 en T009 → T010 → T011 → T012. T013 kan altijd.
- **US2**: T014, T015, T016 en T017 → T018 → T019 → T020. T021 kan altijd.
- **US3**: T022 → T023 → T024.
- **US4**: T027 → T028 → T029; T026 en T028 → T030 → T031 → T032.
- **US5**: T034 → T035 → T036 en T037.
- **US6**: T039 → T040 → T041.
- **US7**: T043 → T045 → T047; T044 → T046. Pas na US1, vanwege `AdminVideoDialog.vue` en zijn tests.
- **Gedeelde testbestanden**: `video-card.test.js` en `video-card.spec.js` (US1 en US2), `upload-in-editor` (US3 en US4) en `spec.md` en `contracts/ui.md` van spec 023 (US1 tot en met US4). Werk daar niet tegelijk in.
- **T052 nooit vóór het akkoord in T051.**

## Parallel Example

```text
US1: T002, T003, T004 en T005 tegelijk
US2: T014, T015, T016 en T017 tegelijk
US4: T026 en T027 tegelijk
US7: T043 en T044 tegelijk
Tussen user stories: US5, US6 en US8 deel 1 raken geen broncode van de andere
```

## Implementation Strategy

1. **MVP**: T001 en US1. Dit is het enige deel met een wijziging op de server en lost de waarschuwing op die niets meer zegt.
2. **US2**, daarna **US3** en **US4** na elkaar (ze delen uploadtests), dan **US5**, **US6** en **US7**.
3. **US8, deel 1** kan op elk moment.
4. Na elke user story slagen de tests die haar taken noemen. De hele suite volgt pas in T052.
