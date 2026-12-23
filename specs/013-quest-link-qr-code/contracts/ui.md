# Contract: pagina "Quest koppelen" (UI)

**Feature**: `specs/013-quest-link-qr-code` | **Route**: `/quest` (bestaand,
`frontend/src/views/QuestLinkView.vue`)

Alle teksten hieronder zijn letterlijk (constitutie VI: Nederlands voor wat de klant ziet). Teksten uit
spec 007 die niet genoemd worden, blijven zoals ze zijn.

## Zichtbaarheid (FR-013)

Altijd, in elke build; er is geen schakelaar.

> **Gewijzigd door spec 025**: de indeling, de uitleg en de zin bij de code staan nu in
> [025 contracts/ui.md](../../025-usability-improvements/contracts/ui.md) § 2. De knop "Kopiëren" is vervallen. Hieronder staat
> de oude opbouw; het deel over de QR-code zelf geldt nog.

## Opbouw (van boven naar beneden)

1. Kop `Quest koppelen` (bestaand).
2. Kaart **uitleg** (altijd zichtbaar, ook als de code niet laadt; FR-009):

   > **Wat is koppelen?**
   > Als je een Quest koppelt, hoort de bril daarna bij jullie organisatie. De bril kan dan jullie
   > cursussen downloaden.
   >
   > **Zo koppel je een Quest**
   > 1. Zet de bril op en open de app LifeGuard VR.
   > 2. Kies **QR-code scannen** en houd de bril voor dit scherm, tot de QR-code goed in beeld is.
   > 3. Of typ de koppelcode hieronder in op de bril.
   >
   > Scannen kan alleen op een Quest 3 of Quest 3S. De code intypen werkt altijd, ook op een Quest 2.

   De knopnaam **QR-code scannen** MUST gelijk zijn aan de knop in de Quest-app (FR-008). Geen tekst
   over cameratoestemming (Clarifications).
3. Kaart **koppelcode**:
   - Tekst: `Dit is niet de code waarmee je inlogt in het CMS.` (vervangt de oude zin "Met deze code
     koppel je een Quest aan jullie organisatie. Vul hem in op de Quest. Dit is niet de code waarmee
     je inlogt in het CMS."; het eerste deel staat nu in de uitleg).
   - Rij met de code en de knop `Kopiëren`/`Gekopieerd` (bestaand).
   - De **QR-code** (component `QuestLinkQr`): naast de code-rij als er ruimte is, anders eronder.
   - Knop `Nieuwe koppelcode maken` met de bestaande bevestiging en toast (ongewijzigd, FR-012).

## QR-code (component `QuestLinkQr`)

| Eigenschap | Waarde |
|---|---|
| Prop | `code` (string, de koppelcode zoals getoond) |
| Inhoud | `LIFEGUARDVR:` + `code`, zie [qr-content.md](qr-content.md) |
| Element | inline `<svg>`, `viewBox="0 0 29 29"`, `width`/`height` 348, `max-width: 100%`, `shape-rendering="crispEdges"` |
| Kleuren | achtergrond `#fff` over de hele 29×29 (rand van 4 vakjes), vakjes `#000`; niet uit de huisstijl |
| Toegankelijkheid | `role="img"`, `aria-label="QR-code van de koppelcode"` |
| Netwerk | geen; geen `<img src>`, geen `v-html`, geen `data:`-URL |

## Toestanden

| Toestand | Uitleg | Code-rij | QR-code |
|---|---|---|---|
| Code laadt nog | zichtbaar | leeg | niet getoond |
| Code laden mislukt | zichtbaar | bestaande foutmelding | niet getoond (FR-006) |
| Code geladen | zichtbaar | code | QR-code van die code |
| Nieuwe code wordt gemaakt | zichtbaar | oude code | QR-code van de oude code |
| Nieuwe code gemaakt | zichtbaar | nieuwe code | direct de QR-code van de nieuwe code (FR-004) |
| Nieuwe code mislukt | zichtbaar | oude code + bestaande foutmelding | QR-code van de oude code |
| QR-code maken mislukt | zichtbaar | code | in plaats van de QR-code de melding hieronder |

Melding als de QR-code niet gemaakt kan worden (FR-006):

> De QR-code kan niet getoond worden. Typ de code in op de Quest.
