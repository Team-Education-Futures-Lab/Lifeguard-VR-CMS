---
description: "Takenlijst voor de feature Duidelijke topbar in de cursuseditor"
---

# Tasks: Duidelijke topbar in de cursuseditor

**Input**: Design documents from `/specs/020-editor-topbar/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/ui.md](contracts/ui.md), [contracts/api.md](contracts/api.md),
[quickstart.md](quickstart.md)

**Tests**: horen erbij (research R10). Schrijf ze vóór de implementatie en controleer dat ze eerst falen.
Vitest voor gedrag en teksten, Playwright voor plek en hoogte.

**Conventies**: code, klassen en `data-test`-namen in het Engels; schermteksten in het Nederlands, letterlijk uit
[contracts/ui.md](contracts/ui.md).

**Kernregels**:

- **Niet aanpassen (FR-006)**: `frontend/src/editor/PublishMenu.vue`, `PublishDialog.vue`, `CourseMenu.vue`,
  `frontend/src/components/PublicationStatus.vue`, `VideoModePill.vue` en `publish()` in
  `frontend/src/editor/context.js`.
- **Bibliotheken niet aanpassen**: `AVAILABILITY_LABEL` in `frontend/src/lib/publication.js` en de namen bij
  video's blijven gelijk. Alleen de gedeelde verwijderbevestiging verandert ook in "Mijn cursussen".
- Geen nieuwe dependencies en geen migratie.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: kan parallel (andere bestanden, geen afhankelijkheden)
- **[Story]**: de user story van de taak (US1–US6)

---

## Phase 1: Setup

- [X] T001 Leg de startlijn vast: draai `npm test` in `backend/` en `frontend/` tegelijk, daarna `npm run test:local` in `e2e/`, en noteer de aantallen geslaagd en gefaald onder deze taak in `specs/020-editor-topbar/tasks.md`.
  - Resultaat (23 december 2026): frontend 644 geslaagd (63 bestanden), backend 834 geslaagd (107 bestanden), e2e 173 geslaagd (inclusief de meting van T002); 0 gefaald.
- [X] T002 Meet vóór elke wijziging de hoogte van `header.bar` in de editor met `e2e/tests/020-editor-topbar/helpers.js` (nieuw), bij 1024, 1280, 1440 en 1920 px, voor vier gevallen: titel van 5 en van 255 tekens, elk als concept en als gepubliceerde cursus met wijzigingen. Leg de waarden vast als `BASELINE_HEIGHTS` in dat bestand, samen met `WIDTHS` en een functie `measureBar(page)` (plek en grootte per onderdeel, naar het voorbeeld van `measure` in `e2e/tests/018-editor-library-polish/header-stable.spec.js`).
  - Resultaat: vastgelegd als `BASELINE_HEIGHTS` in `e2e/tests/020-editor-topbar/helpers.js`.
- [X] T003 Kopieer de aangeleverde iconen naar `frontend/src/assets/availability/` onder Engelse namen (constitution VI): `iconen/svg/prive.svg` → `private.svg`, `iconen/svg/selectief.svg` → `selective.svg`, `iconen/svg/publiek.svg` → `public.svg`, met `iconen/LICENSE-tabler.txt` als `LICENSE-tabler.txt` (MIT, moet mee). Vraag de gebruiker daarna of de map `frontend/src/assets/iconen/` weg mag; verwijder of commit hem niet zonder antwoord.

---

## Phase 2: Foundational (blokkeert alle user stories)

**Doel**: één weergave in de editor (FR-028, R8), zodat elke story op dezelfde editor bouwt.

- [X] T004 Schrijf in `frontend/tests/editor-single-view.test.js` (eerst falend): de editor toont geen `role="radiogroup"` "Weergave"; een oude waarde `list` of `popover` in `localStorage` onder `cms:editor-variant` verandert niets; `ed.open(id)` selecteert het blok en zet `focusRequest`.
- [X] T005 Verwijder in `frontend/src/editor/context.js` `variant`, `lastCanvas`, `modalId` en de import van `editorPreference`; `open(id)` doet alleen nog `select(id)` en `focusRequest`. Laat `publish()` ongemoeid.
- [X] T006 Verwijder in `frontend/src/editor/CanvasEditor.vue` de prop `mode`, `NodeModal` en alle `popover`-takken; het paneel (`Inspector`) staat er altijd bij een geselecteerd blok.
- [X] T007 Verwijder in `frontend/src/editor/CourseEditor.vue` `VARIANTS`, de weergaveknoppen (`.seg`) met hun CSS, ook in de media query van 900 px, en `OverviewList`; geef `.right` `margin-left: auto`, zodat de groep rechts blijft staan.
- [X] T008 Verwijder `frontend/src/editor/OverviewList.vue`, `RouteTree.vue`, `NodeModal.vue`, `frontend/src/lib/editorPreference.js` en `frontend/tests/route-overview.test.js`, nadat een zoekactie in `frontend/src` en `frontend/tests` bevestigt dat niets ze nog gebruikt. Haal de stub `OverviewList` weg uit `frontend/tests/publishHarness.js` en `frontend/tests/editor-round-one.test.js`. Verwijder functies in `frontend/src/lib/` die alleen de lijst gebruikte. T004 slaagt.
- [X] T009 Pas `e2e/helpers/course.js` aan: `openCourse(page, id)` kiest geen weergave meer, en `openStep` klikt op een blok en geeft het paneel (`.side`) terug in plaats van een `dialog`. Haal `{ view: … }` weg bij alle aanroepen in `e2e/tests/` en pas tests aan die het venster sluiten of er als `dialog` naar zoeken (`e2e/tests/004-course-steps-draft/` en `e2e/tests/012-flat-video-mode/flat-course.spec.js`). Verwijder alleen de delen die de weergaven "Canvas" en "Lijst" zelf testen (`e2e/tests/005-course-step-branching/route-views.spec.js`, `e2e/tests/018-editor-library-polish/long-video-name.spec.js`); wat ze nog meer controleren, gaat via het paneel. Draai de geraakte e2e-bestanden.

**Checkpoint**: de editor heeft één weergave; frontendtests en de geraakte e2e-tests zijn groen.

---

## Phase 3: User Story 1 - Opslaan zonder twijfel (Priority: P1) 🎯 MVP

**Goal**: één knop "Opslaan" die altijd groen is (FR-007, FR-008).

**Independent Test**: open de editor bij een organisatie met een opvallende huisstijl, wijzig een cursus en sla op.

- [X] T010 [P] [US1] Pas `frontend/tests/editor-round-one.test.js` aan (eerst falend): de knop toont "Opslaan", "Opslaan…" of "Opgeslagen" en heeft altijd de klasse `btn-save`, nooit `btn-primary`; de verborgen labels zijn deze drie teksten; de melding is "Opgeslagen" of "Opgeslagen, nog N punten open"; de tekst "Opslaan als concept" komt nergens in de editor voor.
- [X] T011 [P] [US1] Voeg `.btn-save` toe aan `frontend/src/styles.css` (R7): achtergrond en rand `--ok` met witte tekst, een donkerdere hover, en een uitgeschakelde stand die groen en leesbaar blijft (`opacity: 1`, lichtere tint, contrast minstens 4,5:1).
- [X] T012 [US1] Pas in `frontend/src/editor/CourseEditor.vue` `SAVE_LABELS`, `saveLabel` en de melding in `onSave` aan, gebruik `btn-save` en verwijder `just-saved` met zijn CSS. Verwijder in `frontend/src/editor/CompletenessStatus.vue` de kopregel "Nog te doen voordat de cursus af is. Opslaan als concept kan altijd." (FR-026). T010 slaagt.
- [X] T013 [US1] Pas de verwachte teksten aan in `e2e/tests/004-course-steps-draft/course-editing.spec.js`, `e2e/tests/006-course-publishing/republish.spec.js`, `e2e/tests/018-editor-library-polish/delete-from-editor.spec.js` en `header-stable.spec.js`, en in elk ander bestand in `e2e/tests/` dat "Opslaan als concept" of "Concept opgeslagen" verwacht.
- [X] T014 [P] [US1] Schrijf `e2e/tests/020-editor-topbar/save-button.spec.js`: bij een organisatie met een rode huisstijl is de achtergrondkleur van `[data-test="save"]` vóór en na opslaan groen; de publiceerknop en het menu werken nog als voorheen ("Sla eerst je wijzigingen op" bij open wijzigingen).

**Checkpoint**: US1 werkt en is los te tonen.

---

## Phase 4: User Story 2 - De beschikbaarheid zien en aanpassen (Priority: P1)

**Goal**: een eigen knop met icoon, tekst en kleur, ook te gebruiken vóór het publiceren (FR-013 t/m FR-020).

**Independent Test**: zet een nieuwe cursus op Publiek, controleer dat een andere organisatie hem nog niet ziet, publiceer en controleer dat ze hem dan wel ziet.

### Backend

- [X] T015 [P] [US2] Pas `backend/tests/integration/courseAvailabilityChange.test.js` aan (eerst falend), volgens [contracts/api.md](contracts/api.md): een nooit gepubliceerde en een onpubliceerde cursus geven `200` met de nieuwe beschikbaarheid; de cursus staat niet in de bibliotheek van B en C; `updatedAt` en het aantal versies blijven gelijk; met een beperkte video komt er geen waarschuwing; publiceren zonder `visibility` geeft daarna `409 shared_videos_warning` en na bevestiging ziet C de cursus; een eigen kopie die niet live is, geeft `400` bij `public`.
- [X] T016 [US2] Laat `changeAvailability` in `backend/src/modules/courses/courseService.js` ook werken zonder live versie: roep `checkSharingWarning` alleen aan als er een live versie is en verwijder `courseNotLive` daar en in `backend/src/lib/errors.js`. Werk het commentaar bij, ook in `backend/src/modules/courses/courseRoutes.js`. T015 slaagt.

### Gedeelde status en icoon

- [X] T017 [P] [US2] Schrijf `frontend/tests/availability-badge.test.js` (eerst falend): `AVAILABILITY_STATUS` in `lib/availability.js` geeft `private` → "Privé", `#3f434a`; `selective` → "Selectief", `#1e4570`; `public` → "Publiek", `#24533a`, elk met een icoon. `AvailabilityBadge` toont icoon en tekst; met `iconOnly` alleen het icoon, met de naam als `title` en `aria-label` en `role="img"`.
- [X] T018 [US2] Maak `frontend/src/lib/availability.js` met `AVAILABILITY_STATUS` en de imports van de drie SVG's uit `frontend/src/assets/availability/` (de enige plek die deze bestandsnamen noemt).
- [X] T019 [US2] Maak `frontend/src/components/AvailabilityBadge.vue` (props `visibility`, `iconOnly`): witte tekst op de statuskleur, het icoon als CSS-`mask` met `background: currentColor` (R4). T017 slaagt.

### Knop en venster

- [X] T020 [P] [US2] Schrijf `frontend/tests/availability-button.test.js` (eerst falend): de knop heet "Beschikbaarheid: Privé" (of Selectief, Publiek), heeft een pijltje en vraagt het venster aan, ook bij een cursus die niet live is; na opslaan toont hij de nieuwe status; bij een eigen kopie geen pijltje, `aria-disabled="true"`, te focussen, met `COPY_NOT_SHARED` als uitleg, en een klik opent niets.
- [X] T021 [P] [US2] Pas `frontend/tests/course-sharing-editor.test.js` aan (eerst falend): de keuzes heten Publiek, Selectief en Privé; bij Selectief staat dat de eigen organisatie altijd toegang houdt; de melding zonder organisatie noemt "Privé"; bij een niet-live cursus staat `availability-not-live` in het venster en komt er geen vraag over organisaties die toegang verliezen; het publiceervenster is vooraf ingevuld met een eerder gekozen beschikbaarheid; `change-availability` staat nog in het publiceermenu en opent hetzelfde venster. `frontend/tests/upload-dialog.test.js` en `video-details-dialog.test.js` blijven ongewijzigd slagen.
- [X] T022 [US2] Pas `frontend/src/components/AvailabilityPicker.vue` aan: bij `subject="course"` komen de namen uit `lib/availability.js` en de uitleg uit [contracts/ui.md](contracts/ui.md) §3; de melding zonder organisatie noemt per onderwerp de juiste naam. Bij `video` en `adminVideo` verandert niets.
- [X] T023 [US2] Voeg aan `frontend/src/editor/CourseAvailabilityDialog.vue` een prop `live` toe: is die onwaar, toon dan "Andere organisaties zien deze cursus pas nadat je hem publiceert." (`data-test="availability-not-live"`) en sla de vraag over verlies van toegang over.
- [X] T024 [US2] Maak `frontend/src/editor/AvailabilityButton.vue` (`data-test="availability-button"`) met `AvailabilityBadge`-stijl, pijltje en `.stack-labels`, zodat hij altijd zo breed is als "Selectief". T020 slaagt.
- [X] T025 [US2] Zet `AvailabilityButton` in `frontend/src/editor/CourseEditor.vue` direct na `.publication-bar`; de knop en het menu-item openen allebei `openWithOrganisations('availability')`; geef `live` door aan het venster. T021 slaagt.
- [X] T026 [US2] Schrijf `e2e/tests/020-editor-topbar/availability.spec.js`: nieuwe cursus toont "Privé"; op Publiek zetten blijft staan na herladen; B ziet de cursus pas na publiceren. Pas de keuzenamen aan in `e2e/tests/009-course-sharing-library/` waar het om het venster van een cursus gaat, niet in de bibliotheek.

**Checkpoint**: US2 werkt volledig, met de oude ingang in het publiceermenu erbij.

---

## Phase 5: User Story 3 - Weten wat de prullenbak verwijdert (Priority: P1)

**Goal**: prullenbak links, met teksten over de hele cursus (FR-021 t/m FR-024).

**Independent Test**: selecteer een blok, klik op de prullenbak en controleer dat tooltip en bevestiging over de hele cursus gaan.

- [X] T027 [P] [US3] Pas `frontend/tests/course-delete.test.js`, `editor-delete.test.js` en `course-library-view.test.js` aan (eerst falend) met de teksten uit [contracts/ui.md](contracts/ui.md) §4; de zin over andere organisaties komt niet bij een cursus met status `draft`, ook niet als hij op Publiek staat; annuleren laat blok en wijzigingen staan.
- [X] T028 [US3] Pas `deleteConfirmation` in `frontend/src/lib/courseDelete.js` aan: titel "Hele cursus verwijderen?", tekst "De hele cursus “<naam>” wordt verwijderd, met alle blokken.", knop "Cursus verwijderen", en de zin over de bibliotheek alleen als de cursus gepubliceerd én gedeeld is.
- [X] T029 [US3] Verplaats in `frontend/src/editor/CourseEditor.vue` de knop `delete-course` naar links: na `AvailabilityButton`, of na `.publication-bar` als die er nog niet is. Zet `title` en `aria-label` op "Hele cursus verwijderen" en geef hem `--err` op `--err-soft`. T027 slaagt.
- [X] T030 [US3] Pas de titel en knoptekst van de bevestiging aan in `e2e/tests/018-editor-library-polish/delete-from-editor.spec.js`, `e2e/tests/004-course-steps-draft/course-list.spec.js` en andere bestanden in `e2e/tests/` die een cursus verwijderen, ook als ze alleen op de knop "Verwijderen" klikken: `e2e/tests/010-course-reference-takeover/owner-withdraws.spec.js` (zoekt exact op "Verwijderen") en `e2e/tests/006-course-publishing/unpublish.spec.js`.

**Checkpoint**: alle P1-stories werken.

---

## Phase 6: User Story 5 - In één oogopslag zien wat nog moet (Priority: P2)

**Goal**: een vinkje of een rode cirkel met het aantal (FR-025, FR-026).

**Independent Test**: open een cursus met drie open punten, los ze op en volg de indicator.

US5 en US6 komen vóór US4, omdat US4 de definitieve topbar meet.

- [X] T031 [P] [US5] Pas `frontend/tests/issue-colours.test.js`, `editor-round-one.test.js` en `unpublish-dialog.test.js` aan (eerst falend): zonder punten alleen een vinkje met `role="img"`, `title` en `aria-label` "Cursus is compleet"; met punten het aantal, "99+" vanaf 100, en als naam "1 punt nog te doen" of "N punten nog te doen"; altijd rood, ook vóór opslaan; Escape sluit de lijst en zet de focus terug. De kleuren van meldingen op de blokken veranderen niet.
- [X] T032 [US5] Pas `frontend/src/editor/CompletenessStatus.vue` aan volgens [contracts/ui.md](contracts/ui.md) §5; beide toestanden zijn even breed en `aria-expanded` volgt de lijst. T031 slaagt.
- [X] T033 [US5] Pas e2e-tests aan die "N nog te doen" of "Cursus is compleet" als tekst verwachten, in `e2e/tests/005-course-step-branching/` en `e2e/tests/006-course-publishing/`: controleer de toegankelijke naam.

---

## Phase 7: User Story 6 - Canvasacties bij het canvas (Priority: P3)

**Goal**: "Canvas ordenen" als kleine knop bij de zoomknoppen (FR-027).

**Independent Test**: versleep blokken, klik rechtsonder op "Canvas ordenen" en maak het ongedaan.

- [X] T034 [P] [US6] Schrijf `frontend/tests/canvas-tools.test.js` (eerst falend): de groep rechtsonder heeft vier icoonknoppen met `title` en `aria-label` ("Inzoomen", "Uitzoomen", "Alles in beeld", "Canvas ordenen"); `[data-test="tidy"]` roept `ed.tidyCanvas()` aan; in de topbar staat hij niet meer.
- [X] T035 [US6] Voeg de knop toe aan `.tools.right` in `frontend/src/editor/CanvasEditor.vue`, geef alle vier de knoppen een `aria-label`, en verwijder de knop en `.btn-tidy` uit `frontend/src/editor/CourseEditor.vue`. T034 slaagt; `route-views.spec.js` en `republish.spec.js` vinden de knop nog op naam.

---

## Phase 8: User Story 4 - Een rustige topbar met vaste knoppen rechts (Priority: P2)

**Goal**: opslaan, "nog te doen", undo en redo staan vast; de topbar wordt niet hoger (FR-001 t/m FR-005).

**Independent Test**: meet de plek van de knoppen vóór, tijdens en na opslaan, en bij een korte en een lange titel.

- [X] T036 [US4] Schrijf `e2e/tests/020-editor-topbar/bar-layout.spec.js` met `measureBar` uit T002: bij elke breedte in `WIDTHS` verschuift niets meer dan 1 px bij opslaan, een ander aantal open punten en een andere beschikbaarheid; op 1920 px staan de knoppen rechts gelijk bij een titel van 5 en van 255 tekens; de hoogte is nergens groter dan `BASELINE_HEIGHTS`, met 1 px marge.
- [X] T037 [US4] Rond de volgorde af in `frontend/src/editor/CourseEditor.vue`: links na de publiceerknop beschikbaarheid en verwijderen; rechts undo, redo, "nog te doen" en opslaan. Geef undo en redo een `aria-label` en los op wat T036 meet, zonder iets links van de beschikbaarheidsknop te wijzigen.
  - Gemeten: de langere status na publiceren drukte op 1280 px ook de knoppen rechts naar een tweede regel. Opgelost met een groep `.left` die als enige kan omslaan; `.right` blijft op de eerste regel. De bestanden buiten scope zijn niet gewijzigd.
- [X] T038 [US4] Pas `e2e/tests/018-editor-library-polish/header-stable.spec.js` aan de nieuwe onderdelen aan; bij publiceren mogen naast `publication-status` en `publish-menu` ook `availability-button` en `delete-course` meeschuiven.
  - De test meet nu op 1440 px: op 1280 px kan de langere status het linkerdeel op een tweede regel zetten. `bar-layout.spec.js` controleert op alle breedtes dat de knoppen rechts dan blijven staan.
- [X] T039 [P] [US4] Schrijf `frontend/tests/editor-bar-accessibility.test.js`: elke knop in `header.bar` met alleen een icoon heeft een `title` en een toegankelijke naam; Ctrl+Z, Ctrl+Y en Ctrl+Shift+Z werken, en in een tekstveld grijpt de editor niet in; elke knop in de balk is met Tab te bereiken (geen `tabindex="-1"`), en de knop voor beschikbaarheid, de prullenbak en "nog te doen" zijn echte `<button>`s die met Enter en spatie werken (FR-031).

---

## Phase 9: Afronden

- [X] T040 [P] Vervang "Opslaan als concept" door "Opslaan" in het commentaar van `frontend/src` en `backend/src`, en controleer met `git diff --stat` dat `PublishMenu.vue`, `PublishDialog.vue`, `CourseMenu.vue`, `PublicationStatus.vue` en `VideoModePill.vue` niet gewijzigd zijn.
- [X] T041 [P] Zet verwijzingen naar spec 020 in `specs/009-course-sharing-library/contracts/api.md` (`course_not_live` vervalt), `specs/009-course-sharing-library/contracts/ui.md` en `specs/018-editor-library-polish/contracts/ui.md` §1.
- [X] T042 [P] Werk `docs/backlog.md` bij onder "UI-refactor van de cursus-editor": markeer wat gebouwd is en zet als vervolg de publiceerknop en alles links daarvan (publiceren slaat eerst op, knopteksten, vaste titelbreedte, het dubbele menu-item) en de namen en iconen in de bibliotheken. Werk ook `docs/usability-testomgeving.md` (onthouden weergave) en de geraakte plannen in `docs/e2e plans/` bij.
- [X] T043 Draai lint en tests van `frontend/` en de tests van `backend/` tegelijk, daarna alle e2e-tests, en vergelijk met de startlijn van T001. Noteer het resultaat onder deze taak.
  - Resultaat (23 december 2026): frontend 662, backend 837 en e2e 176 geslaagd, 0 gefaald; lint van frontend en backend schoon.
- [X] T044 Loop de handmatige controle uit `specs/020-editor-topbar/quickstart.md` na en noteer afwijkingen onder deze taak.
  - Resultaat: alle 13 punten nagelopen met een tijdelijk Playwright-script en de geautomatiseerde tests, geen afwijkingen. Niet door een persoon bekeken; de usabilitytest voor SC-001 tot en met SC-003 staat nog open.

### Aanpassing na het bekijken (23 december 2026)

- [X] T045 [US2] Laat de beschikbaarheidsknop een dropdown met de drie statussen openen in `frontend/src/editor/AvailabilityButton.vue`; alleen Selectief opent een venster om organisaties te kiezen (`CourseAvailabilityDialog.vue`, prop `to`; `AvailabilityPicker.vue`, prop `organisationsOnly`). Werk de tests, `spec.md` FR-016 en `contracts/ui.md` §3 bij.
  - Resultaat: frontend 669 en e2e 176 geslaagd, 0 gefaald; lint schoon. De backend is niet gewijzigd.

---

## Dependencies & Execution Order

- **Setup**: T002 moet vóór elke wijziging aan de editor. T003 staat los van de andere taken.
- **Foundational** (T004–T009): blokkeert alle stories.
- **US1, US3, US5 en US6**: onafhankelijk van elkaar. US5 past dezelfde test- en componentbestanden aan als
  US1 (T010, T012), dus voer US1 eerst uit.
- **US2**: het frontenddeel heeft T003 nodig, de backend niet. Volgorde: T015 → T016, T017 → T018 → T019, daarna T020–T026.
- **US4**: na alle andere stories, want die bepalen wat er in de topbar staat.
- **Afronden**: als laatste.

```text
Setup → Foundational → US1 ─┐
                     → US2 ─┤
                     → US3 ─┼→ US4 → Afronden
                     → US5 ─┤
                     → US6 ─┘
```

US1, US2, US3, US4 en US6 wijzigen allemaal `CourseEditor.vue`. Laat de taken in dat bestand (T012, T025,
T029, T035, T037) na elkaar lopen, ook als de rest parallel gaat.

## Parallel Example

- **US1**: T010 en T011.
- **US2**: T015 (backend), T017, T020 en T021 (frontendtests).
- **Na Foundational**: T015 en T016, T027 en T028, en T031 en T032 raken andere bestanden.
- **Afronden**: T040, T041 en T042.

## Implementation Strategy

- **MVP**: Setup, Foundational en US1: één weergave en een duidelijke, groene opslaanknop.
- **Stap voor stap**: stop na elke fase bij het checkpoint, draai de tests van die story en laat het zien.
