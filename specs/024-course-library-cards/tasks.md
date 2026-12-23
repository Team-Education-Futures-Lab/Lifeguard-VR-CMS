---
description: "Takenlijst voor de feature Cursusbibliotheek: duidelijk overnemen en beschikbaarheid op de card"
---

# Tasks: Cursusbibliotheek: duidelijk overnemen en beschikbaarheid op de card

**Input**: Design documents from `/specs/024-course-library-cards/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md),
[contracts/ui.md](contracts/ui.md), [quickstart.md](quickstart.md)

**Tests**: horen erbij, zoals in spec 020 tot en met 023; het plan noemt ze per laag. Schrijf ze vóór de implementatie en controleer
dat ze eerst falen. Vitest voor gedrag en teksten, Playwright voor plek, focus, beweging en hele handelingen.

**Conventies**: code en `data-test`-namen in het Engels; schermteksten in het Nederlands, letterlijk uit
[contracts/ui.md](contracts/ui.md).

**Kernregels**:

- **Alleen groen als het echt gelukt is**: de knop wordt nooit groen vóór het antwoord van de server (FR-004, SC-006).
- **Nooit beperken zonder te weten wie toegang verliest**: laden de cursus of de organisaties niet, dan wordt er niets bewaard (R5).
- **Een klik op de beschikbaarheid opent nooit de editor** (FR-012).
- **Tests met oude teksten** werk je bij in dezelfde taak als de tekst zelf, of in de taak die ernaar verwijst.
- Geen wijziging in `backend/`, geen nieuwe dependencies, API-routes of migratie.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: kan parallel (andere bestanden, geen afhankelijkheden)
- **[Story]**: de user story van de taak (US1–US4)

---

## Phase 1: Setup

- [X] T001 Leg de startlijn vast: draai `npm test` in `frontend/` en `backend/`, daarna `npm run test:local` in `e2e/`, en noteer de aantallen geslaagd en gefaald onder deze taak in `specs/024-course-library-cards/tasks.md`.
  - Uitkomst (2026-12-23), alles geslaagd: frontend 883, backend 850, e2e 223.

---

## Phase 2: Foundational

Er is geen gedeelde basis nodig: `AvailabilityMenu`, `AvailabilityDialog`, `confirmDialog` en de store `courseReferences` bestaan al.
Elke user story kan na T001 beginnen.

---

## Phase 3: User Story 1 - Overnemen en zien dat het gelukt is (Priority: P1) 🎯 MVP

**Goal**: één klik neemt een cursus over; de knop zelf laat zien dat het gelukt of mislukt is (FR-001 t/m FR-008).

**Independent Test**: neem een gedeelde cursus over, met en zonder "minder beweging". Herhaal dit terwijl de server niet bereikbaar is.

- [X] T002 [P] [US1] Schrijf `frontend/tests/take-over.test.js` (eerst falend) volgens R1 en R4: gelukt geeft `done` en zet de cursus in de store; `409 course_already_added` geeft `already` en laadt de store opnieuw; `404` geeft `unavailable`; een fout zonder `status` geeft `failed` met "Overnemen is niet gelukt. Controleer je internetverbinding en probeer het opnieuw."; een andere fout geeft `failed` met "Overnemen is niet gelukt. Probeer het later opnieuw."; `401` geeft geen tekst.
- [X] T003 [P] [US1] Schrijf `frontend/tests/take-over-button.test.js` (eerst falend) volgens [contracts/ui.md](contracts/ui.md) § 2: de drie toestanden met tekst en `data-state`; bij `busy` en `done` staat er `aria-disabled` en niet `disabled`, en geeft een klik niets door; het element blijft hetzelfde en houdt de focus; `celebrate` staat er alleen als dat is meegegeven; `done` heeft een vinkje.
- [X] T004 [P] [US1] Breid `frontend/tests/course-library-details-dialog.test.js` uit (eerst falend), met de props `takeOver` en `busy` uit R1: klikken roept `takeOver` één keer aan zonder `ui.confirm`; met `busy` opent het venster met de knop op `busy`; na uitkomst `done` met `celebrate`, "Bekijken" en `role="status"` met "“{cursus}” is overgenomen."; bij `already` en bij opnieuw openen geen `celebrate`; bij `failed` staat `add-error` met `role="alert"` er en is de knop weer `idle`; opnieuw proberen haalt de fout weg; `has-copy-hint` staat in de inhoud van het venster.
- [X] T005 [US1] Maak `frontend/src/lib/takeOver.js` met de vier uitkomsten uit R1. T002 slaagt.
- [X] T006 [US1] Maak `frontend/src/components/TakeOverButton.vue` volgens R2 en R3: één `<button data-test="add-course">`, vaste breedte (zoals `stack-labels` in `AvailabilityMenu.vue`), groen met `--ok`, animatie van hooguit 600 ms alleen binnen `@media (prefers-reduced-motion: no-preference)`; ook een kleurovergang staat daarbinnen. T003 slaagt.
- [X] T007 [US1] Pas de overneemtests in `frontend/tests/course-library-view.test.js` aan (eerst falend): geen bevestiging; label en aantal kloppen meteen; venster dicht vóór een fout geeft de melding met de naam; opnieuw openen tijdens het overnemen toont `busy`; een andere cursus geopend vóór het antwoord blijft zoals hij is; `already` werkt label en aantal bij; `unavailable` laadt de lijst opnieuw.
- [X] T008 [US1] Sluit het overnemen in één keer aan, volgens "Wie doet wat" in R1. In `frontend/src/library/DiscoverTab.vue`: voer het uit met `lib/takeOver.js`, houd bij welke cursussen bezig zijn en geef `takeOver` en `busy` aan het venster; is het venster van die cursus al dicht, toon dan bij `failed` "“{cursus}”: {uitleg}"; bij `unavailable` venster dicht, "Deze cursus is niet meer beschikbaar." en de lijst opnieuw laden. In `frontend/src/components/CourseLibraryDetailsDialog.vue` volgens § 2: `TakeOverButton` links in de voet (`margin-right: auto`), "Bekijken" en "Sluiten" rechts, `add-error` over de hele breedte erboven, de hint in de inhoud. De bevestiging, de melding "Cursus toegevoegd aan jouw cursussen" en het label "Al overgenomen" in het venster vervallen. Verwijder `addConfirmationBody` uit `frontend/src/lib/courseReference.js` en zijn test uit `frontend/tests/course-reference.test.js`. T004 en T007 slagen.
- [X] T009 [US1] Pas `e2e/tests/010-course-reference-takeover/take-over.spec.js` en `e2e/tests/016-unified-course-library/discover.spec.js` aan: geen bevestiging, geen losse melding, en in het venster `[data-test="add-course"][data-state="done"]` met "Overgenomen" in plaats van `already-taken-over`. Het label op de card blijft. Laat `e2e/tests/011-course-reference-copy/original-unchanged.spec.js` bij het opnieuw toevoegen `data-state="idle"` controleren; alleen "zichtbaar" bewijst niets meer.
- [X] T010 [US1] Schrijf `e2e/tests/024-course-library-cards/take-over.spec.js` (en zo nodig `helpers.js` in dezelfde map): overnemen met de muis en met Enter; de knop staat vóór en na op dezelfde plek en houdt de focus; met `reducedMotion: 'reduce'` is er geen lopende animatie en wel de groene status; zonder die instelling duurt de animatie hooguit 1 seconde; een afgebroken verzoek toont de uitleg en daarna lukt het alsnog; een dubbelklik stuurt één verzoek; de groene knop heeft een gemeten contrast van minstens 4,5:1 (FR-024).

**Checkpoint**: overnemen werkt volledig en is los te leveren.

---

## Phase 4: User Story 2 - De beschikbaarheid zien en aanpassen op de card (Priority: P1)

**Goal**: de card van een eigen cursus toont wie hem ziet en laat dat daar wijzigen (FR-011 t/m FR-017).

**Independent Test**: zet een eigen cursus op de card op Publiek, Selectief en Privé, ververs de pagina en controleer als andere organisatie wat er zichtbaar is.

- [X] T011 [P] [US2] Schrijf `frontend/tests/course-availability.test.js` (eerst falend) volgens R5 en § 4: na een keuze worden de cursus en de organisaties opgehaald; lukt een van beide niet, dan wordt er niets bewaard en volgt "Aanpassen lukt nu niet. Probeer het later opnieuw."; dezelfde keuze doet niets; Publiek bewaart meteen; Selectief toont de aangevinkte organisaties en "Jouw organisatie houdt altijd toegang." en bewaart pas met minstens één organisatie; verliest iemand toegang bij een gepubliceerde cursus, dan eerst de bevestiging, ook als de card een oude stand had; `409 shared_videos_warning` toont de bestaande vraag; mislukt bewaren laat de oude stand staan; een eigen kopie is vast op Privé met `COPY_NOT_SHARED`; `404` geeft `gone`; de toegankelijke naam noemt de cursus.
- [X] T012 [P] [US2] Breid `frontend/tests/availability-dialog.test.js` en `frontend/tests/course-sharing-editor.test.js` uit (eerst falend): `404` bij `subject="course"` geeft `gone` zonder tweede melding, en de editor sluit dan de dialoog met "Deze cursus is niet meer beschikbaar."
- [X] T013 [US2] Geef `gone` in `frontend/src/components/AvailabilityDialog.vue` ook bij een cursus, en vang dat op in `frontend/src/editor/CourseEditor.vue`. T012 slaagt.
- [X] T014 [US2] Maak `frontend/src/components/CourseAvailability.vue` met `AvailabilityMenu` en `AvailabilityDialog` (`subject="course"`, `receivers` en `live` uit `getCourse`), `changeCourseAvailability` voor het bewaren, en de gebeurtenissen `changed` en `gone`. T011 slaagt.
- [X] T015 [US2] Geef `frontend/src/components/CourseCard.vue` een slot `availability` bovenaan de statuskolom, buiten het deel dat afknipt, met `@click.stop`; laat het slot leeg weg. Breid eerst `frontend/tests/course-card.test.js` uit: een klik in dit slot, ook naast een knop, opent de card niet; zonder inhoud is er geen lege ruimte.
- [X] T016 [US2] Zet `CourseAvailability` (`course-availability`) op elke card in `frontend/src/library/MyCoursesTab.vue`, ook bij een concept, en verwijder de oude tekst. Haal de andere organisaties één keer op voor `selectiveDisabled`. Geef `changed` en `gone` door aan `frontend/src/views/CourseLibraryView.vue`, die alleen `visibility` van die cursus wijzigt of de cursus weghaalt met een melding; na weghalen gaat de focus naar een card ernaast. Pas eerst `frontend/tests/course-library-view.test.js` aan: ook een concept toont de beschikbaarheid, de volgorde blijft gelijk, en cards in de andere tabbladen tonen niets.
- [X] T017 [US2] Schrijf `e2e/tests/024-course-library-cards/card-availability.spec.js`: Privé → Publiek → Selectief → Privé op de card zonder de bibliotheek te verlaten, met controle als andere organisatie; annuleren bij de bevestiging verandert niets; het hele menu is zichtbaar bij de eerste en de onderste card op 1280, 901 en 375 px; klikken in menu en vensters opent de editor niet; alles met het toetsenbord, met de focus terug op de knop; een eigen kopie is niet te wijzigen.

**Checkpoint**: US1 en US2 werken los van elkaar.

---

## Phase 5: User Story 3 - Pas bij aanpassen lezen dat er een kopie komt (Priority: P2)

**Goal**: de korte melding verschijnt pas bij "Aanpassen" (FR-009, FR-010).

**Independent Test**: kies bij een overgenomen cursus "Aanpassen", annuleer, en maak daarna wel een kopie.

- [X] T018 [P] [US3] Pas `frontend/tests/course-reference.test.js` en `frontend/tests/taken-over-course-dialog.test.js` aan (eerst falend) volgens § 3: titel "Cursus aanpassen", exact "Deze cursus is van {organisatie}. Wil je hem aanpassen, dan maak je een eigen kopie.", knop "Kopie maken"; annuleren stuurt geen verzoek; zonder verbinding volgt "Kopie maken is niet gelukt. Controleer je internetverbinding en probeer het opnieuw." en blijft de cursus staan.
- [X] T019 [US3] Pas `copyConfirmation` in `frontend/src/lib/courseReference.js` en de foutafhandeling van `copy` in `frontend/src/components/TakenOverCourseDialog.vue` aan. T018 slaagt.
- [X] T020 [US3] Vervang de bevestigingsknop "Aanpassen" door "Kopie maken" in `e2e/helpers/references.js` en `e2e/tests/011-course-reference-copy/original-unchanged.spec.js`, en de verwachte tekst in `e2e/tests/011-course-reference-copy/copy-course.spec.js`.

**Checkpoint**: aanpassen toont overal de korte melding.

---

## Phase 6: User Story 4 - Een rustige card (Priority: P2)

**Goal**: geen versie, datum of "bewerkt" op de card; labels en aantallen staan apart (FR-018 t/m FR-021).

**Independent Test**: bekijk in elk tabblad een card en vergelijk hem met FR-018 en FR-019. Klik daarna op de card.

**Na US2**: beide wijzigen `CourseCard.vue`, `MyCoursesTab.vue` en `course-library-view.test.js`.

- [X] T021 [US4] Pas de tests aan (eerst falend): `frontend/tests/course-card.test.js` (`course-labels` los van `course-counts`, en `course-counts` bevat alleen de aantallen), `frontend/tests/publication-status.test.js` (alleen de titel), `frontend/tests/course-reference.test.js` (`newVersionLabel` zonder nummer; `withdrawnCardText` met "Jullie houden de huidige versie."; `withdrawnText` voor het venster blijft) en `frontend/tests/course-library-view.test.js` (nergens "Op de Quest", een versienummer, een datum of "bewerkt"; status, "Overgenomen door …", "Al overgenomen", nieuwe versie en ingetrokken staan er nog, zonder nummer; een klik op de card doet hetzelfde als nu).
- [X] T022 [US4] Haal `detail` uit `statusLabel` in `frontend/src/lib/publication.js` en vereenvoudig `frontend/src/components/PublicationStatus.vue` (`publication`, `videoMode`, `liveVideoMode` en `compact` vervallen); geef ze in dezelfde taak niet meer mee in `frontend/src/library/MyCoursesTab.vue`. Haal het nummer uit `newVersionLabel` en voeg `withdrawnCardText` toe in `frontend/src/lib/courseReference.js`, en gebruik die in `frontend/src/library/TakenOverTab.vue`.
- [X] T023 [US4] Verdeel de statuskolom van `frontend/src/components/CourseCard.vue` in beschikbaarheid, `course-labels` en `course-counts` volgens R6, met een vaste hoogte van 164 px op een breed scherm; vervang het slot `meta`. Pas `frontend/src/library/MyCoursesTab.vue`, `TakenOverTab.vue` en `DiscoverTab.vue` in dezelfde map aan: versieregel en "bewerkt" weg, labels in het nieuwe deel, met een tooltip als een label wordt afgekapt. T021 slaagt.
- [X] T024 [US4] Haal de versieregel uit de verwachtingen van `e2e/tests/006-course-publishing/course-list-status.spec.js`, `e2e/tests/009-course-sharing-library/course-library.spec.js`, `e2e/tests/010-course-reference-takeover/taken-over-course.spec.js`, `e2e/tests/012-flat-video-mode/flat-course.spec.js` en `e2e/tests/016-unified-course-library/discover.spec.js`. Controleer de versie waar dat nodig blijft in het cursusvenster of via de API. Pas ook de meldingen op de card aan in `new-version.spec.js`, `owner-deleted.spec.js` en `owner-withdraws.spec.js` in `e2e/tests/010-course-reference-takeover/`.
- [X] T025 [US4] Schrijf `e2e/tests/024-course-library-cards/calm-card.spec.js`: cards zijn even hoog met en zonder labels op 1280 en 901 px; het langste geval (wijzigingen nog niet gepubliceerd, met "Overgenomen door …") valt niet buiten de card; op 375 px is niets breder dan het scherm; met een organisatienaam van 255 tekens blijven tekst en knoppen van de melding bij "Aanpassen" in beeld. Klopt 164 px niet, pas dan de hoogte aan in `CourseCard.vue`, [research.md](research.md) R6 en [contracts/ui.md](contracts/ui.md) § 4.

**Checkpoint**: alle user stories werken.

---

## Phase 7: Afronden

- [X] T026 [P] Werk `docs/backlog.md` bij: spec 024 als gebouwd, het punt "De cursuscard op dezelfde manier" (beschikbaarheid klaar, titel en beschrijving op de card nog open), de usabilitytest voor SC-001 en SC-002, en dat het afwijkende soort video op de Quest niet meer in de bibliotheek staat (R7).
- [X] T027 [P] Loop `docs/e2e plans/`, `docs/usability-testomgeving.md` en `frontend/README.md` na op de oude bevestiging, "Op de Quest: versie" en de knop "Aanpassen" in de bevestiging, en werk ze bij waar ze het huidige gedrag beschrijven.
- [X] T028 Draai `npm test` en `npm run lint` in `frontend/`, `npm test` in `backend/` en `npm run test:local` in `e2e/`, plus de controle op oude teksten uit [quickstart.md](quickstart.md). Vergelijk met T001 en noteer de uitkomst onder deze taak in `specs/024-course-library-cards/tasks.md`.
  - Uitkomst (2026-12-23), alles geslaagd: frontend 928, backend 850, e2e 232; lint schoon; geen oude teksten meer in `frontend/src`.
  - De eerste e2e-ronde had twee fouten, allebei in bestaande tests: `publish.spec.js` verwachtte nog de versie op de card, en scenario 13b in `organisation-manage.spec.js` wachtte niet tot de bibliotheek geladen was.
- [X] T029 Voer de handmatige controle 1 tot en met 19 uit [quickstart.md](quickstart.md) uit in een echte browser en noteer de uitkomst onder deze taak in `specs/024-course-library-cards/tasks.md`. Controle 18 vraagt een schermlezer; noteer het als die niet gedaan is.
  - Uitkomst (2026-12-23): 1 tot en met 17 en 19 nagelopen met Playwright in Chromium, plus schermafbeeldingen op 1280, 901 en 375 px. Niet door een mens met de hand.
  - Gevonden en opgelost: de tekst "Overgenomen" was donker in plaats van wit (contrast 3,16), en op 901 px was de card 48 px te breed.
  - **Controle 18 (schermlezer) is niet gedaan.** Alleen de meldingen in de code (`role="status"` en `role="alert"`) zijn getest.

---

## Phase 8: Aanpassingen na het bouwen (2026-12-23)

- [X] T030 [US1] Open bij een al overgenomen publieke cursus meteen `TakenOverCourseDialog` in `frontend/src/library/DiscoverTab.vue` (FR-007).
- [X] T031 [US4] Kort de verwijdervraag in `frontend/src/components/TakenOverCourseDialog.vue` in (FR-025) en haal "Eigen" uit `frontend/src/lib/courseCard.js` (FR-019).
- [X] T032 [US5] Maak titel en beschrijving te wijzigen in `frontend/src/components/CourseCard.vue` met `InlineTextField` (`quiet`); bewaar ze in `frontend/src/views/CourseLibraryView.vue` (FR-026 t/m FR-029).
- [X] T033 [US5] Schrijf `e2e/tests/024-course-library-cards/edit-on-card.spec.js` en pas de bestaande tests aan.
- [X] T034 [US5] Zet een nieuwe tekst meteen live (FR-030), toon de hele beschrijving (FR-021) en lijn de status, "Overgenomen door …" en de aantallen uit.
  - Uitkomst, alles geslaagd: frontend 941, backend 850, e2e 235; lint schoon.

---

## Dependencies & Execution Order

```text
T001 ─┬─ US1 (T002–T010)
      ├─ US2 (T011–T017) ── US4 (T021–T025)
      └─ US3 (T018–T020)
US1 + US2 + US3 + US4 ── Afronden (T026–T029)
```

- **US1**: T002 → T005; T003 → T006; T004, T005, T006 en T007 → T008 → T009 → T010.
- **US2**: T012 → T013; T011 en T013 → T014; T014 en T015 → T016 → T017.
- **US3**: T018 → T019 → T020.
- **US4**: na US2. T021 → T022 → T023 → T024 → T025.
- **Gedeelde bestanden**, dus niet tegelijk bewerken: `course-library-view.test.js` (T007, T016, T021), `courseReference.js` en
  `course-reference.test.js` (T008, T018, T019, T021, T022), `DiscoverTab.vue` (T008, T023), `discover.spec.js` (T009, T024),
  `original-unchanged.spec.js` (T009, T020).

## Parallel Example

```text
US1: T002, T003 en T004 tegelijk (drie testbestanden)
US2: T011 en T012 tegelijk
Afronden: T026 en T027 tegelijk
```

## Implementation Strategy

1. **MVP**: T001 en US1. Dit lost de aanleiding op: duidelijk zien dat overnemen gelukt is.
2. **US3** daarna is klein. Lever US1 en US3 bij voorkeur samen: na US1 staat de uitleg over een kopie alleen nog bij "Aanpassen".
3. **US2**, daarna **US4**, na elkaar vanwege de gedeelde bestanden.
4. Na elke user story: de tests van die story en de bestaande frontendtests groen vóór de volgende.
