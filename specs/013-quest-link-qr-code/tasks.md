---
description: "Takenlijst voor de feature QR-code en uitleg bij Quest koppelen"
---

# Tasks: QR-code en uitleg bij "Quest koppelen"

**Input**: Design documents from `/specs/013-quest-link-qr-code/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/qr-content.md](contracts/qr-content.md),
[contracts/ui.md](contracts/ui.md), [quickstart.md](quickstart.md)

**Tests**: zoals in de vorige features, frontend met Vitest + Vue Test Utils (`frontend/tests/`,
jsdom, `globalThis.fetch` gemockt via `frontend/tests/helpers.js`). Schrijf de tests vóór de
implementatie en controleer dat ze eerst falen. Geen e2e-tests tot de release (de e2e-suite draait
later, als de Quest-app kan scannen; daarvoor is T019.

**Organization**: gegroepeerd per user story uit spec.md: US1 en US2 (P1), daarna US3 (P2).

**Conventies** (constitutie VI):
- **Engels**: code, commentaar, bestanden, component
  `QuestLinkQr`, constanten `QR_PREFIX`, `MODULE_PX`, `QUIET_ZONE`.
- **Nederlands**: alle teksten op de pagina, letterlijk uit [contracts/ui.md](contracts/ui.md).

**Kernregels**:
- **QR-inhoud** is precies `'LIFEGUARDVR:' + code` (20 tekens, geen spatie of regeleinde;
  [contracts/qr-content.md](contracts/qr-content.md)). Matrix met `qrcode(0, 'M')`,
  `addData(content, 'Alphanumeric')`, `make()` → 21 vakjes (research R3).
- **Tekenen**: inline `<svg viewBox="0 0 29 29">` (21 vakjes + `QUIET_ZONE` 4 aan elke kant), witte
  `<rect>` over 29×29, zwarte vakjes; `width`/`height` = 29 × `MODULE_PX` (12) = 348,
  `style="max-width: 100%; height: auto"`, `shape-rendering="crispEdges"`, `role="img"`,
  `aria-label="QR-code van de koppelcode"`. Geen `v-html`, `<img>`, `data:`-URL of canvas (FR-003).
- **Nooit de code loggen**: geen `console.*` met de code of de QR-inhoud, ook niet in `catch`
  (FR-003).
- **Eén bron**: de QR-code komt altijd uit de bestaande `code`-ref van `QuestLinkView.vue` (R5).

**Bestaande code**: `frontend/src/views/QuestLinkView.vue` (laden, kopiëren, vernieuwen),
`frontend/src/api/questLink.js` (`getQuestLink`, `renewQuestLink`), `frontend/src/lib/ui.js`
(`confirmDialog`, `toast`), `frontend/tests/helpers.js` (`jsonResponse`), `frontend/tests/setup.js`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: kan parallel (andere bestanden, geen afhankelijkheid van open taken)
- **[Story]**: US1–US3 uit spec.md

---

## Phase 1: Setup

- [x] T001 Voeg `"qrcode-generator": "2.0.4"` (exacte versie, geen `^`) toe aan `dependencies` in `frontend/package.json`, draai `npm install` in `frontend/` zodat `frontend/package-lock.json` bijgewerkt is, en controleer dat `npm audit` in `frontend/` geen nieuwe meldingen geeft
- [x] T002 [P] ~~Vlag `QUEST_QR_RELEASED` in `frontend/src/config/features.js`~~ — gemaakt en daarna op verzoek weer weggehaald (2026-12-02, research R7): de QR-code en uitleg staan er altijd in

---

## Phase 2: Foundational

Geen blokkerende basistaken buiten Phase 1: er is geen backend-, database- of API-werk (FR-010).

---

## Phase 3: User Story 1 - De koppelcode als QR-code zien (Priority: P1) 🎯 MVP

**Goal**: naast de koppelcode staat een QR-code met `LIFEGUARDVR:` + de code, leesbaar voor een
Quest-camera; geen QR-code als de code niet geladen is.

**Independent Test**: `npm run dev`, open "Quest koppelen" en scan de QR-code met een telefoon: de
tekst is precies `LIFEGUARDVR:` + de code op de pagina (quickstart Q1, Q2, Q5, Q6, Q8).

### Tests for User Story 1

- [x] T003 [P] [US1] Schrijf `frontend/tests/quest-link-qr.test.js` voor `QuestLinkQr` met prop `code: 'QZ7K2M9X'`: (a) de SVG heeft `viewBox="0 0 29 29"`, `width`/`height` `348`, `role="img"`, `aria-label="QR-code van de koppelcode"` en `shape-rendering="crispEdges"`; (b) de achtergrond-`rect` is `#fff` en dekt 29×29, alle vakjes zijn `#000` en liggen binnen `x`/`y` 4..24 (witte rand van 4); (c) de vakjes komen overeen met `qrcode-generator` voor `'LIFEGUARDVR:QZ7K2M9X'` (`'M'`, `'Alphanumeric'`, 21 vakjes; vergelijk `isDark(r, c)` met de getekende posities); (d) na `setProps({ code: 'ABCDEFGH' })` volgen de vakjes de nieuwe inhoud; (e) bij een code die niet alfanumeriek kan (bijv. `'abc!'`) staat er geen SVG maar de tekst `De QR-code kan niet getoond worden. Typ de code in op de Quest.` en is `console.error`/`console.warn` niet aangeroepen met de code; (f) `globalThis.fetch` is niet aangeroepen en de HTML bevat geen `<img`, `data:` of `http`
- [x] T004 [P] [US1] Schrijf `frontend/tests/quest-link-view.test.js` (US1-deel), met `vi.mock('../src/lib/ui')` en `vi.mock('../src/config/features', () => ({ questQrEnabled: true }))` en `fetch` gemockt via `jsonResponse` voor `GET /api/organisation/quest-link` (`{ questLinkCode: 'QZ7K2M9X' }`): (a) na laden staan de code en een `QuestLinkQr` met prop `code` `'QZ7K2M9X'`; (b) zolang het laden loopt (fetch-promise nog niet opgelost) is er geen `QuestLinkQr`; (c) bij een laadfout staat de bestaande foutmelding en geen `QuestLinkQr`; (d) `Kopiëren` werkt nog (`navigator.clipboard.writeText` met `'QZ7K2M9X'`, knoptekst `Gekopieerd`)

### Implementation for User Story 1

- [x] T005 [US1] Maak `frontend/src/components/QuestLinkQr.vue` volgens de kernregels hierboven en [contracts/ui.md](contracts/ui.md) § QR-code: prop `code` (String, required); constanten `QR_PREFIX = 'LIFEGUARDVR:'`, `MODULE_PX = 12`, `QUIET_ZONE = 4`; een `computed` die in `try/catch` de matrix maakt (`qrcode(0, 'M')`, `addData(QR_PREFIX + code, 'Alphanumeric')`, `make()`) en een lijst donkere vakjes `{ x, y }` (al verschoven met `QUIET_ZONE`) teruggeeft, of `null` bij een fout zonder iets te loggen; template met de SVG (witte `rect` 29×29, per donker vakje een `rect` van 1×1 `fill="#000"`) of anders `<p class="error">De QR-code kan niet getoond worden. Typ de code in op de Quest.</p>`; scoped CSS die het element op wit houdt ongeacht de huisstijl. Zorg dat T003 slaagt
- [x] T006 [US1] Pas `frontend/src/views/QuestLinkView.vue` aan: importeer `questQrEnabled` uit `../config/features` en `QuestLinkQr`; als `questQrEnabled` is, toon in de kaart met de code de `QuestLinkQr` met `:code="code"` alleen als `code` niet leeg is en er geen `loadError` is, naast de `code-row` in een flex-wrapper die op een smal venster (onder ~600 px) onder elkaar valt (`flex-wrap: wrap`; quickstart Q8). Als `questQrEnabled` false is, blijft de pagina exact zoals nu. Zorg dat T004 slaagt

**Checkpoint**: US1 werkt in `npm run dev`; quickstart Q1, Q2, Q5, Q6 en Q8.

---

## Phase 4: User Story 2 - De QR-code verandert mee met een nieuwe koppelcode (Priority: P1)

**Goal**: na "Nieuwe koppelcode maken" toont de QR-code direct de nieuwe code; mislukt het, dan blijft
de QR-code van de oude (nog geldige) code staan.

**Independent Test**: noteer de QR-inhoud, maak een nieuwe code: de QR-code bevat zonder herladen de
nieuwe code (quickstart Q3, Q4).

### Tests for User Story 2

- [x] T007 [US2] Breid `frontend/tests/quest-link-view.test.js` uit (na T004) met `confirmDialog` gemockt op `true` en `POST /api/organisation/quest-link/renew`: (a) antwoordt de server `{ questLinkCode: 'NEWC0DE1' }`, dan hebben de getoonde code en de `QuestLinkQr`-prop beide `'NEWC0DE1'`, zonder opnieuw te mounten; (b) zolang het verzoek loopt, heeft de `QuestLinkQr` nog de oude code; (c) bij een `500` staat de bestaande melding `Het maken van een nieuwe code is niet gelukt. Probeer het opnieuw.` en hebben code en `QuestLinkQr` nog `'QZ7K2M9X'`; (d) bij `confirmDialog` → `false` verandert er niets

### Implementation for User Story 2

- [x] T008 [US2] Controleer in `frontend/src/views/QuestLinkView.vue` dat `renew()` alleen bij succes `code.value` vervangt en de QR-code daarom vanzelf meegaat (research R5); pas alleen aan als T007 faalt (bijv. als `code` ergens tijdelijk leeg gemaakt wordt). Geen extra state voor de QR-code toevoegen

**Checkpoint**: US1 + US2 werken; quickstart Q3 en Q4.

---

## Phase 5: User Story 3 - Uitleg over koppelen op de pagina (Priority: P2)

**Goal**: een korte uitleg in eenvoudige taal over wat koppelen is en hoe het werkt, ook zichtbaar
als de code niet laadt.

**Independent Test**: open "Quest koppelen" en lees de uitleg uit [contracts/ui.md](contracts/ui.md)
§ Opbouw punt 2; laat het laden mislukken: de uitleg blijft (quickstart Q1, Q5, Q10).

### Tests for User Story 3

- [x] T009 [US3] Breid `frontend/tests/quest-link-view.test.js` uit (na T007): (a) met `questQrEnabled: true` staan de koppen `Wat is koppelen?` en `Zo koppel je een Quest`, de zinnen `Als je een Quest koppelt, hoort de bril daarna bij jullie organisatie. De bril kan dan jullie cursussen downloaden.`, de drie stappen met `QR-code scannen`, en `Scannen kan alleen op een Quest 3 of Quest 3S. De code intypen werkt altijd, ook op een Quest 2.`; (b) de kaart met de code zegt `Dit is niet de code waarmee je inlogt in het CMS.` en niet meer `Vul hem in op de Quest.`; (c) bij een laadfout staat de uitleg er nog; (d) de tekst noemt geen camera of toestemming; (e) met `vi.mock('../src/config/features', () => ({ questQrEnabled: false }))` (apart `describe` met `vi.resetModules()` of een eigen testbestand `frontend/tests/quest-link-view-flag-off.test.js`) is de pagina zoals nu: de oude zin `Met deze code koppel je een Quest aan jullie organisatie. Vul hem in op de Quest. Dit is niet de code waarmee je inlogt in het CMS.`, geen uitleg-kaart en geen `QuestLinkQr`

### Implementation for User Story 3

- [x] T010 [US3] Voeg in `frontend/src/views/QuestLinkView.vue` boven de kaart met de code een kaart met de uitleg toe, letterlijk volgens [contracts/ui.md](contracts/ui.md) § Opbouw punt 2 (koppen als `<h2>`, de stappen als `<ol>`, `QR-code scannen` vet), alleen als `questQrEnabled` is en los van `loadError`/`code`; vervang onder dezelfde voorwaarde de oude zin in de kaart met de code door `Dit is niet de code waarmee je inlogt in het CMS.`. Zonder `questQrEnabled` blijft de oude zin. Zorg dat T009 slaagt
- [x] T011 [P] [US3] Controleer de stijl van de uitleg-kaart in `frontend/src/views/QuestLinkView.vue` tegen bestaande kaarten (`.card`, `.muted`, koppen in `frontend/src/styles.css`); geen nieuwe globale CSS, alleen scoped regels als het nodig is

**Checkpoint**: alle drie de stories werken in `npm run dev`.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T012 Draai in `frontend/` `npm test` en `npm run lint`; los alle fouten op
- [x] T013 [P] Controleer met een zoekactie dat in `frontend/src/components/QuestLinkQr.vue` en `frontend/src/views/QuestLinkView.vue` geen `console.`, `v-html`, `<img`, `data:` of externe URL staat (FR-003)
- [ ] T014 Doorloop quickstart Q1–Q6, Q8 en Q9 handmatig ([quickstart.md](quickstart.md)); Q9: ook de Docker-stack (`docker compose up -d --build`) toont uitleg en QR-code
- [x] T015 [P] Werk `docs/backlog.md` § "QR-code bij Quest koppelen" bij: gebouwd in spec 013 achter `QUEST_QR_RELEASED`, wacht op de Quest-app; noem het formaat `LIFEGUARDVR:` + code en [contracts/qr-content.md](contracts/qr-content.md)
- [x] T016 [P] Werk `docs/backlog-quest-app.md` § "Koppelen met een QR-code (passthrough)" bij met het vastgestelde formaat (`LIFEGUARDVR:` + 8 tekens, alleen dit formaat accepteren), de knopnaam `QR-code scannen` (FR-008), dat de app de cameratoestemming zelf uitlegt, en een verwijzing naar `specs/013-quest-link-qr-code/contracts/qr-content.md` in de CMS-repo
- [x] T017 [P] Controleer in de Quest-app (of met de maker ervan) dat de app op de bril "LifeGuard VR" heet zoals in de uitleg (bevestigd in spec Clarifications 2026-12-02, geen aanpassing nodig); pas anders de tekst aan in [contracts/ui.md](contracts/ui.md), `frontend/src/views/QuestLinkView.vue` en `frontend/tests/quest-link-view.test.js`

---

## Phase 7: Release (pas als de Quest-app met "QR-code scannen" uit is; FR-013)

- [ ] T018 Gezamenlijke test met de Quest-app op een Quest 3: quickstart Q7 (30, 45 en 60 cm, 10× per afstand, ≥ 9/10 binnen 5 s; SC-002) en SC-003 (< 1 minuut). Faalt 60 cm, zet `MODULE_PX` in `frontend/src/components/QuestLinkQr.vue` op 14 (research R4), pas de verwachte `width`/`height` (406) in `frontend/tests/quest-link-qr.test.js` en [contracts/ui.md](contracts/ui.md) aan en test opnieuw
- [ ] T019 Voeg e2e-tests toe in `e2e/tests/013-quest-link-qr-code/quest-link-qr.spec.js` (met de bestaande helpers in `e2e/helpers/` voor inloggen als organisatie): uitleg zichtbaar; QR-code zichtbaar naast de code; na "Nieuwe koppelcode maken" verandert de QR-code (bijv. het `<svg>`-HTML verschilt en de getoonde code is nieuw); geen netwerkverzoek buiten de eigen host tijdens laden en vernieuwen
- [ ] T020 Draai na T018 en T019 `npm test` in `frontend/` en de e2e-suite, en werk `docs/backlog.md` § "QR-code bij Quest koppelen" bij (afgerond)

---

## Dependencies & Execution Order

- **Setup (T001, T002)**: eerst; T001 en T002 kunnen parallel.
- **US1 (T003–T006)**: na Setup. T003 en T004 parallel; T005 na T003 (en T001); T006 na T004, T005 en T002.
- **US2 (T007–T008)**: na US1 (zelfde testbestand en view; de QR-code moet er zijn).
- **US3 (T009–T011)**: na T007 (zelfde testbestand); T010 na T009; T011 na T010. Inhoudelijk los van US2: zonder US2 is US3 ook te testen.
- **Polish (T012–T017)**: na de stories die je wilt opleveren; T015–T017 kunnen parallel met T012–T014.
- **Release (T018–T020)**: pas na de release van de Quest-app; T018 → T019 → T020.

### Parallel Opportunities

```text
# Setup
T001 qrcode-generator in frontend/package.json

# US1 tests
T003 frontend/tests/quest-link-qr.test.js
T004 frontend/tests/quest-link-view.test.js

# Polish
T013 zoekcontrole FR-003
T015 docs/backlog.md
T016 docs/backlog-quest-app.md
T017 app-naam controleren
```

## Implementation Strategy

### MVP (User Story 1)

1. T001–T002 (Setup).
2. T003–T006: QR-code naast de code.
3. **Stop en valideer**: quickstart Q1, Q2, Q5, Q6, Q8 in `npm run dev`.

### Incremental Delivery

1. US1 → QR-code zichtbaar (alleen in dev/Vitest).
2. US2 → vernieuwen volgt de QR-code (vooral tests; de code kan al kloppen).
3. US3 → uitleg op de pagina.
4. Polish → klaar voor `main` (gaat dan met de volgende release live).
5. Phase 7 → na de Quest-app: gezamenlijke test en e2e.

## Notes

- Backend, database en `specs/007-quest-api/contracts/quest-api.md` blijven ongewijzigd (FR-010).
- Gebruik in tests een verzonnen koppelcode (zoals `QZ7K2M9X`), nooit een echte (constitutie IV).
- Commit na elke taak of logische groep, op `Development`.
- 2026-12-02: de vlag `QUEST_QR_RELEASED`/`questQrEnabled` is na de bouw weggehaald (research R7). Waar afgeronde taken (T004, T006, T009, T010, T015) de vlag noemen, is dat historisch; `frontend/tests/quest-link-view-flag-off.test.js` bestaat niet meer.
