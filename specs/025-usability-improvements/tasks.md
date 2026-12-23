---
description: "Takenlijst voor de feature Kleine verbeteringen na de gebruikerstest"
---

# Tasks: Kleine verbeteringen na de gebruikerstest

**Input**: Design documents from `/specs/025-usability-improvements/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md),
[contracts/ui.md](contracts/ui.md), [quickstart.md](quickstart.md)

**Tests**: horen erbij, zoals in eerdere specs. Schrijf ze vóór de implementatie en controleer dat ze eerst falen. Vitest voor
gedrag en teksten, Playwright voor plek, maat en hele handelingen.

**Conventies**: code en `data-test`-namen in het Engels; schermteksten in het Nederlands, letterlijk uit
[contracts/ui.md](contracts/ui.md).

**Kernregels**:

- **De onderdelen blijven los** (FR-028): een taak wijzigt nooit een bronbestand van een andere user story.
- **De QR-code wordt niet kleiner** (FR-004) en **het inloggen zelf verandert niet** (FR-020).
- **Bestaande cursussen veranderen niet** (FR-016): geen migratie.
- Geen nieuwe dependencies of API-routes.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: kan parallel (andere bestanden, geen afhankelijkheden)
- **[Story]**: de user story van de taak (US1–US4)

---

## Phase 1: Setup

- [X] T001 Leg de startlijn vast: draai `npm test` in `frontend/` en `backend/`, daarna `npm run test:local` in `e2e/`, en noteer de aantallen geslaagd en gefaald onder deze taak in `specs/025-usability-improvements/tasks.md`.
  - Uitkomst 2026-12-23: frontend 941 geslaagd, backend 850 geslaagd, e2e 233 geslaagd en 2 gefaald (`023…/video-card.spec.js`
    en `024…/edit-on-card.spec.js`). Los herhaald (3×) slaagde de eerste steeds en faalde de tweede 1 keer.

---

## Phase 2: Foundational

Er is geen gedeelde basis nodig. Elke user story kan na T001 beginnen, in elke volgorde.

---

## Phase 3: User Story 1 - Een Quest koppelen met de QR-code (Priority: P1) 🎯 MVP

**Goal**: QR-code, koppelcode en uitleg in één oogopslag, met scannen als eerste stap (FR-001 t/m FR-011).

**Independent Test**: open "Quest koppelen" op 1366 × 650 en op 375 px breed; controleer indeling, stappen en teksten, en maak een nieuwe koppelcode.

- [X] T002 [P] [US1] Pas `frontend/tests/quest-link-view.test.js` aan (eerst falend) volgens [contracts/ui.md](contracts/ui.md) § 2: `quest-code` staat in de HTML vóór `quest-explanation` en die vóór `#casten`; binnen `quest-code` staat de QR-code vóór de koppelcode en staat "Met deze code log je niet in op deze website."; precies twee stappen, met scannen in de eerste en intypen in de tweede; de zin over Quest 3, 3S en 2 blijft; geen knop "Kopiëren" (vervang de test "still copies the code"); geen "CMS" en geen "hieronder" in de tekst van de pagina; ook geen "CMS" in de teksten die aan `confirmDialog` en `toast` worden gegeven, en niet in de foutmeldingen bij laden en vernieuwen; tijdens het laden staat de lege plek voor de QR-code er, bij een laadfout niet. De tests over vernieuwen, "camera" en "toestemming" blijven.
- [X] T003 [P] [US1] Pas `frontend/tests/casting-help.test.js` aan (eerst falend): de nieuwe zin "Daar hoef je op deze website niets voor in te stellen."; geen "CMS"; met `#casten` wordt `scrollIntoView` één keer aangeroepen, zonder `#casten` niet.
- [X] T004 [US1] Pas `frontend/src/components/CastingHelp.vue` aan volgens R3: de nieuwe zin, en in `onMounted` naar zichzelf scrollen als het blok via `#casten` open is (`scrollIntoView?.()`, want jsdom kent het niet). T003 slaagt.
- [X] T005 [US1] Bouw `frontend/src/views/QuestLinkView.vue` om volgens R1, R2 en § 2: een raster met `quest-code` en `quest-explanation`, twee kolommen vanaf 1024 px, `CastingHelp` eronder; `narrow` weg; 20 px boven de titel in plaats van 32 px; een lege plek van 348 px hoog tijdens het laden; `copy`, `copied`, de timer en de knop weg; vernieuwen ongewijzigd. Verklein de QR-code niet. T002 slaagt.
- [X] T006 [US1] Schrijf `e2e/tests/025-usability-improvements/quest-link.spec.js`: op 1366 × 650 liggen de QR-code, de koppelcode, de zin eronder en de hele uitleg binnen het venster zonder scrollen, en is de QR-code 348 px breed; op 1024 px staat de uitleg rechts van de QR-code; op 1023 en 375 px is de volgorde van boven naar beneden QR-code, koppelcode, uitleg en scrolt de pagina niet opzij; na "Nieuwe koppelcode maken" staat er een andere code; de link bij "Klassikale les" opent de castuitleg in beeld.
- [X] T007 [P] [US1] Werk de eisen bij met "gewijzigd door spec 025": FR-001, FR-006, FR-007 en FR-012 in `specs/013-quest-link-qr-code/spec.md` en FR-040 in `specs/017-classroom-session/spec.md`. Pas in spec 013 ook het scenario aan dat zegt dat kopiëren "werkt zoals nu". Werk daarnaast de oude teksten en de knop "Kopiëren" bij in `specs/013-quest-link-qr-code/contracts/ui.md` en `specs/007-quest-api/contracts/organisation-api.md`.

**Checkpoint**: "Quest koppelen" is klaar en los te leveren.

---

## Phase 4: User Story 2 - Beginnen met een lege cursus (Priority: P2)

**Goal**: een nieuwe cursus is leeg en het canvas vertelt hoe je begint (FR-012 t/m FR-016).

**Independent Test**: maak een nieuwe cursus, zie het lege canvas met de hint, voeg een blok toe en verwijder het weer.

- [X] T008 [P] [US2] Laat `createCourse` in `e2e/helpers/course.js` na het aanmaken het voorbeeld opslaan met `saveCourse` en dat concept teruggeven (R6): startvraag "Wat doe je?" op (0, 0) met "Ik grijp in" (goed) en "Ik wacht af", elk naar een eigen videoblok zonder video op (-130, 260) en (130, 260). Stuur geen id's mee, zodat het vóór en na T012 werkt. Met `{ empty: true }` wordt er niets opgeslagen. Werk het commentaar bij.
- [X] T009 [P] [US2] Pas `backend/tests/integration/courseCrud.test.js` aan (eerst falend): een nieuwe cursus geeft `steps: []`, heeft geen rijen in `CourseStep` en telt in de lijst 0 videoblokken en 0 vragen; publiceren van die cursus wordt geweigerd met "Voeg een onderdeel toe". De controles op `Course`, `OrganisationCourse` en `CourseVersion` blijven.
- [X] T010 [P] [US2] Laat `putRoute` in `backend/tests/integration/courseCopyVideos.test.js` ook werken bij een cursus zonder onderdelen: neem de id's van onderdelen en antwoorden alleen mee als ze bestaan.
- [X] T011 [P] [US2] Schrijf `frontend/tests/canvas-hint.test.js` (eerst falend) volgens § 3, met de opzet van `canvas-tools.test.js`: zonder blokken staat `canvas-hint` er met "Begin met + Videoblok of + Vraagblok."; na een klik op `add-video` of `add-question` is de hint weg en is dat blok het startonderdeel; na verwijderen van het laatste blok staat hij er weer; met een blok bij het openen staat hij er niet.
- [X] T012 [US2] Haal het voorbeeld uit `insertCourse` in `backend/src/modules/courses/courseRepository.js` (R4) en werk het commentaar bij. Geen migratie. T009 en T010 slagen; draai alle backendtests.
- [X] T013 [US2] Voeg de hint toe in `frontend/src/editor/CanvasEditor.vue` volgens R5: namen uit `BLOCK_TYPES`, midden op het canvas, `pointer-events: none`, onder de knoppen in de stapelvolgorde. T011 slaagt.
- [X] T014 [US2] Pas de e2e-tests over het begin van een cursus aan: scenario 3 in `e2e/tests/004-course-steps-draft/course-list.spec.js` (leeg canvas met hint; in de lijst "0 video’s · 0 vragen") en scenario 1 in `e2e/tests/005-course-step-branching/route-new-course.spec.js` (het voorbeeld is nu testinhoud; pas titel en commentaar aan, de controles blijven).
- [X] T015 [US2] Schrijf `e2e/tests/025-usability-improvements/empty-course.spec.js`: maak een cursus via het scherm; de hint ligt binnen het canvas en overlapt de knoppen niet, ook op 375 px; een klik op "Videoblok" laat hem verdwijnen en toont "Start"; opslaan en herladen houdt het blok; verwijderen toont de hint weer en ongedaan maken haalt hem weg. Open ook een cursus van `createCourse` met het voorbeeld: drie blokken en geen hint.
- [X] T016 [P] [US2] Werk FR-028 en de randgevallen "Lege cursus" en "Nieuwe cursus" in `specs/005-course-step-branching/spec.md` bij met "gewijzigd door spec 025". Doe hetzelfde bij `POST /courses` in `specs/005-course-step-branching/contracts/api.md` en `specs/004-course-steps-draft/contracts/api.md`, en bij "Nieuwe cursus" in `specs/005-course-step-branching/data-model.md`.

**Checkpoint**: nieuwe cursussen beginnen leeg; de hele e2e-suite is groen.

---

## Phase 5: User Story 3 - Weten hoe je inlogt (Priority: P2)

**Goal**: duidelijk welk account je gebruikt en waar de beheerder inlogt (FR-017 t/m FR-020).

**Independent Test**: open het inlogscherm, lees de tip, ga met de knop naar de beheerderslogin en log op beide schermen in.

- [X] T017 [P] [US3] Pas `frontend/tests/login-pages.test.js` aan (eerst falend) volgens § 4: `login-tip` met de hele tekst, ook naast de melding van `?reason=expired` en na een mislukte inlogpoging, waarbij ook de beheerdersknop blijft staan; `admin-login-link` met "Beheerder? Log hier in", het icoon `admin` en de klasse `btn` maar niet `btn-primary`, en hij opent `/admin/login`; er is precies één `btn-primary`; de beheerderslogin heeft geen tip. De overige tests blijven ongewijzigd.
- [X] T018 [US3] Voeg het icoon `admin` (schild met een poppetje, lijnen op het raster van 24 px) toe aan `frontend/src/components/Icon.vue`.
- [X] T019 [US3] Pas `frontend/src/views/LoginView.vue` aan volgens R7 en § 4: de tip in de stijl `notice` onder de titel en een eventuele melding, en de link als knop `btn` over de volle breedte. Laat het script en `frontend/src/views/AdminLoginView.vue` ongemoeid. T017 slaagt.
- [X] T020 [US3] Schrijf `e2e/tests/025-usability-improvements/login-screen.spec.js`: tip en knop zijn zichtbaar op 1366 × 650 en 375 px, zonder afgekapte tekst; de beheerdersknop staat onder "Inloggen"; de knop opent de beheerderslogin; inloggen als organisatie met Enter komt uit in de cursusbibliotheek.

**Checkpoint**: het inlogscherm is klaar en los te leveren.

---

## Phase 6: User Story 4 - Een organisatie aanmaken of wijzigen zonder fouten (Priority: P3)

**Goal**: het ingetypte wachtwoord controleren en niet vergeten het door te geven (FR-021 t/m FR-027).

**Independent Test**: maak een organisatie aan en wijzig er een; toon en verberg het wachtwoord en controleer de waarschuwing op beide schermen.

- [X] T021 [P] [US4] Schrijf `frontend/tests/password-input.test.js` (eerst falend) volgens de tabel in § 5: begint verborgen; het oogje wisselt type, icoon, label en `aria-pressed` zonder de waarde te wijzigen; het is `type="button"` en verstuurt een formulier niet; `id`, `invalid` en `autocomplete="new-password"` komen op het veld.
- [X] T022 [P] [US4] Schrijf `frontend/tests/organisation-form-view.test.js` (eerst falend) volgens § 5: bij een nieuwe organisatie staat `handover-warning` met de hele tekst en het icoon `alert` direct vóór de knoppen met "Aanmaken"; bij wijzigen staat hij direct vóór "Opslaan" en direct vóór "Wachtwoord instellen"; de hint is "Minimaal 10 tekens." zonder zin over doorgeven; het veld "Nieuw wachtwoord" is leeg na het laden en blijft dat na een klik op het oogje; na een fout blijven waarde en zichtbaarheid staan; na "Wachtwoord instellen" is het veld leeg en verborgen; de verzoeken aan de server zijn gelijk aan nu.
- [X] T023 [US4] Maak `frontend/src/components/PasswordInput.vue` volgens R8: `v-model` voor de waarde en `v-model:visible` voor tonen of verbergen, met de bestaande stijlen `password-field` en `password-toggle`. T021 slaagt.
- [X] T024 [P] [US4] Maak `frontend/src/components/HandoverWarning.vue` volgens R9: vaste tekst, icoon `alert`, rand `--err`, achtergrond `--err-soft`, donkere tekst, geen `role="alert"`.
- [X] T025 [US4] Gebruik beide in `frontend/src/views/admin/OrganisationFormView.vue`: `PasswordInput` bij `org-password` en `org-new-password`; `HandoverWarning` direct boven de knoppen van beide formulieren, met een foutmelding erboven; na een geslaagde "Wachtwoord instellen" weer verborgen; kort de hint in. T022 slaagt.
- [X] T026 [US4] Schrijf `e2e/tests/025-usability-improvements/organisation-form.spec.js`, met opruimen zoals in `e2e/tests/001-organisation-accounts-login/organisation-create.spec.js`: een te kort wachtwoord tonen en met het toetsenbord versturen, de fout zien, verbeteren en aanmaken; daarna bij wijzigen een nieuw wachtwoord instellen terwijl het zichtbaar is en controleren dat het veld leeg en verborgen is; de waarschuwing heeft een zichtbare rand en valt op 375 px niet buiten beeld.

**Checkpoint**: alle user stories werken.

---

## Phase 7: Afronden

- [X] T027 [P] Zet spec 025 als gebouwd in `docs/backlog.md`, met als open punt de nieuwe gebruikerstest voor SC-002 en SC-004 t/m SC-007.
- [X] T028 [P] Loop `README.md`, `docs/usability-testomgeving.md` en `docs/e2e plans/` na op "Kopiëren", "Inloggen als beheerder" als link en het voorbeeld in een nieuwe cursus, en werk ze bij waar ze het huidige gedrag beschrijven.
- [X] T029 Draai `npm test` en `npm run lint` in `frontend/`, `npm test` in `backend/` en `npm run test:local` in `e2e/`. Vergelijk met T001 en noteer de uitkomst onder deze taak in `specs/025-usability-improvements/tasks.md`.
  - Uitkomst 2026-12-23: frontend 958 geslaagd, lint schoon, backend 850 geslaagd, e2e 247 geslaagd. Daarna is alleen de
    bovenbalk nog veranderd; op verzoek van de gebruiker zijn daarna alleen de tests gedraaid die daarbij horen: alle geslaagd.
- [X] T030 Voer de handmatige controle 1 tot en met 21 uit [quickstart.md](quickstart.md) uit in een echte browser en noteer de uitkomst onder deze taak in `specs/025-usability-improvements/tasks.md`. Controle 7 vraagt een Quest 3; noteer het als die niet gedaan is.
  - Uitkomst (2026-12-23, [handmatige-controle-ui-specs.md](../../docs/handmatige-controle-ui-specs.md)): 1 t/m 5, 8 t/m 10 en 12 t/m 21 zijn goed.
    Het wachtwoordveld is ook met alleen het toetsenbord gecontroleerd (20).
  - Niet gedaan: 7, de QR-code scannen met een Quest 3. Dat staat open in de backlog.
  - Vervallen: 6, want er was geen foutmelding te zien en die is niet nodig. Niet van toepassing: 11, want er zijn geen oude cursussen.
  - Bij 19 staat de waarschuwing sinds spec 026 alleen nog boven "Wachtwoord instellen"; dat is nog niet bevestigd.

## Feedback van de gebruiker (2026-12-23)

- [X] T031 Haal de tip van `frontend/src/views/LoginView.vue` en geef `frontend/src/views/AdminLoginView.vue` de knop "Organisatie? Log hier in" (FR-017, FR-018).
- [X] T032 Maak van de namen in de hint knoppen in `frontend/src/editor/CanvasEditor.vue` (FR-013).
- [X] T033 Geef de bovenbalk de tweede kleur met schuine vlakken in de hoofdkleur, en maak "Uitloggen" neutraal, in `frontend/src/styles.css`, `OrganisationLayout.vue` en `AdminLayout.vue` (FR-029, FR-030).
- [X] T035 Schrijf `e2e/tests/025-usability-improvements/top-bar.spec.js`: de kleuren, de hoogte en een lange naam op brede en smalle schermen (FR-029, FR-030).
- [X] T034 Laat `e2e/tests/024-course-library-cards/edit-on-card.spec.js` en `e2e/tests/023-video-library-cards/video-card.spec.js` wachten tot de tekst bewaard is.

---

## Dependencies & Execution Order

```text
T001 ─┬─ US1 (T002–T007)
      ├─ US2 (T008–T016)
      ├─ US3 (T017–T020)
      └─ US4 (T021–T026)
US1 + US2 + US3 + US4 ── Afronden (T027–T030)
```

- **US1**: T003 → T004; T002 en T004 → T005 → T006. T007 kan altijd.
- **US2**: T008, T009 en T010 → T012; T011 → T013; T012 en T013 → T014 → T015. T016 kan altijd. T008 werkt ook met de oude server; doe hem altijd vóór of samen met T012, nooit erna.
- **US3**: T017 → T018 → T019 → T020.
- **US4**: T021 → T023; T022, T023 en T024 → T025 → T026.
- Geen enkel bestand komt in twee user stories voor.

## Parallel Example

```text
Na T001: US1, US2, US3 en US4 tegelijk
US1: T002, T003 en T007 tegelijk
US2: T008, T009, T010, T011 en T016 tegelijk
US4: T021, T022 en T024 tegelijk
Afronden: T027 en T028 tegelijk
```

## Implementation Strategy

1. **MVP**: T001 en US1. Dit lost het grootste probleem uit de test op: testers kozen de lange code en misten de uitleg.
2. **US2**, **US3** en **US4** daarna, in elke volgorde. Lever elk onderdeel apart op.
3. Draai na US2 de hele e2e-suite: ongeveer 30 testbestanden gebruiken de helper uit T008.
4. Na elke user story: de tests van die story en alle bestaande tests groen vóór de volgende.
