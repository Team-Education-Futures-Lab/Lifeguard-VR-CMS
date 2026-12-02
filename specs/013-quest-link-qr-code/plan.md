# Implementation Plan: QR-code en uitleg bij "Quest koppelen"

**Branch**: `Development` (feature `013-quest-link-qr-code`) | **Date**: 2026-12-02 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/013-quest-link-qr-code/spec.md`

## Summary

Op de pagina "Quest koppelen" komt naast de koppelcode een QR-code met `LIFEGUARDVR:` + de code, zodat
een Quest 3/3S hem met de camera kan scannen, en een korte uitleg over koppelen. Alles gebeurt in de
frontend; backend, database en Quest-API blijven gelijk.

Technisch:
- **Bibliotheek**: `qrcode-generator` 2.0.4 (MIT, geen dependencies) voor de matrix; het component
  tekent zelf een inline SVG (R1).
- **QR-code**: alfanumeriek, foutcorrectie M → versie 1 (21×21), 12 px per vakje + witte rand van
  4 vakjes = 348 px, zwart op wit (R2–R4).
- **Meeveranderen**: de QR-code is een `computed` uit de bestaande `code`-ref; vernieuwen vervangt
  beide tegelijk (R5).
- **Fouten**: geen QR-code als de code niet laadt; een vaste melding als de matrix niet gemaakt kan
  worden; de code komt nergens in logs (R6).
- **Geen schakelaar**: de QR-code en de uitleg staan in elke build (R7, FR-013; eerst was er een vlag,
  die is in de bouwfase op verzoek weggehaald).

Zie [research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (ES modules), Vue 3.5 met Vite 6 (bestaande stack)

**Primary Dependencies**:
- frontend: Vue 3, Vite, Vue Router (bestaand) en **nieuw** `qrcode-generator` 2.0.4 (vaste versie);
- backend: geen wijziging.

**Storage**: N.v.t. Geen migratie, geen ERD-wijziging (zie [data-model.md](data-model.md)).

**Testing**:
- frontend: Vitest en Vue Test Utils (`frontend/tests/`);
- e2e: Playwright (later, T019); tot dan de handmatige scenario's in
  [quickstart.md](quickstart.md);
- gezamenlijke test met de Quest-app voor SC-002 (quickstart Q7).

**Target Platform**: moderne desktopbrowsers op een laptop; de Quest 3/3S leest het scherm

**Project Type**: webapplicatie (frontend + backend); alleen de frontend verandert

**Performance Goals**: de QR-code staat er direct met de code (rekenen aan 21×21 vakjes is
verwaarloosbaar); een nieuwe code geeft direct een nieuwe QR-code, zonder herladen (FR-004).

**Constraints**:
- Geen netwerkverkeer, `v-html` of `data:`-URL voor de QR-code; de code niet in logs (FR-003).
- Altijd zwart op wit met witte rand, ±8 cm op een laptop (FR-005).
- Backend, database en `specs/007-quest-api/contracts/quest-api.md` ongewijzigd (FR-010).
- Geen schakelaar; altijd zichtbaar (FR-013).

**Scale/Scope**:
- 1 nieuwe dependency, 1 nieuw component (`QuestLinkQr.vue`), 1 aangepaste view
  (`QuestLinkView.vue`), 2 nieuwe testbestanden.
- Zie [contracts/ui.md](contracts/ui.md) en [contracts/qr-content.md](contracts/qr-content.md).

Er zijn geen open NEEDS CLARIFICATION-punten.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Toets | Status |
| --- | --- | --- |
| I. Vaste technologiestack | Vue 3-frontend; één kleine frontend-library zonder dependencies, geen andere taal of framework | ✅ |
| II. Docker op één VPS | Geen nieuwe container of dienst; geen externe QR-dienst | ✅ |
| III. Video's via nginx | Niet geraakt | ✅ |
| IV. Geen geheimen in git | De koppelcode staat niet in code of tests (tests gebruiken een verzonnen code); geen `.env`-wijziging; de code komt niet in URL's of logs | ✅ |
| V. Zachte verwijdering | Niet geraakt | ✅ |
| VI. Taalconventies | Code en bestandsnamen in het Engels; teksten op de pagina in het Nederlands (contracts/ui.md); documentatie Nederlands | ✅ |
| Bronnen en domeinregels | Geen datamodelwijziging; afwijking: de QR-code staat niet in `requirements.docx` (wens stakeholder 2026-11-30, genoemd in de spec) | ✅ |
| Ontwikkelworkflow | Werk op `Development`; naar `main` via een pull request | ✅ |

**Na Phase 1**: opnieuw getoetst met de contracten en de quickstart; geen afwijkingen.

## Project Structure

### Documentation (this feature)

```text
specs/013-quest-link-qr-code/
├── plan.md              # Dit bestand
├── research.md          # Phase 0: R1–R7
├── data-model.md        # Phase 1: geen datawijziging, afgeleide waarden
├── quickstart.md        # Phase 1: tests en handmatige scenario's Q1–Q10
├── contracts/
│   ├── qr-content.md    # Inhoud van de QR-code (koppelvlak met de Quest-app)
│   └── ui.md            # Pagina "Quest koppelen": opbouw, teksten, toestanden
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
frontend/
├── package.json                      # + "qrcode-generator": "2.0.4"
├── src/
│   ├── components/
│   │   └── QuestLinkQr.vue           # NIEUW: prop code → inline SVG, foutmelding (R1–R6)
│   └── views/
│       └── QuestLinkView.vue         # uitleg-kaart, QR-code naast de code
└── tests/
    ├── quest-link-qr.test.js         # NIEUW: inhoud, 21 vakjes, kleuren/rand, aria, fout, geen netwerk
    └── quest-link-view.test.js       # NIEUW: uitleg, laadfout, vernieuwen (gelukt/mislukt)

backend/                              # geen wijziging
specs/007-quest-api/contracts/        # geen wijziging
```

**Structure Decision**: bestaande webapplicatie-indeling; alleen `frontend/` verandert. De QR-matrix
blijft in het component (één plek, klein); een losse `lib/` is niet nodig.

## Complexity Tracking

Geen afwijkingen van de constitution.
