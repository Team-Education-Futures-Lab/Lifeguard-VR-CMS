# Research: QR-code en uitleg bij "Quest koppelen"

**Feature**: `specs/013-quest-link-qr-code` | **Datum**: 2026-12-02

Alle punten uit de Technical Context zijn hieronder opgelost; er staan geen NEEDS CLARIFICATION meer
open.

## R1. Bibliotheek voor de QR-code

- **Decision**: `qrcode-generator` **2.0.4** (MIT, geen dependencies, ES-module via `exports.import`),
  als vaste versie in `frontend/package.json`. We gebruiken alleen het rekenwerk (`qrcode(type, ecc)`,
  `addData`, `make`, `getModuleCount`, `isDark`) en tekenen de QR-code zelf als SVG in een
  Vue-component.
- **Rationale**:
  - Werkt helemaal in de browser zonder netwerkverkeer (FR-003); geen externe dienst.
  - Oud en veelgebruikt (sinds 2009, zelfde auteur), MIT, geen dependencies: weinig kans op
    kwetsbaarheden in `npm audit` (CI heeft een `audit`-job).
  - Ondersteunt expliciet de **alfanumerieke** modus, nodig voor de kleine QR-code uit R3.
  - Zelf tekenen als SVG-elementen in de template: geen `v-html`, geen `data:`-URL, geen canvas;
    scherp op elke schermschaal en goed te testen (de vlakjes staan in de DOM).
- **Alternatives considered**:
  - `qrcode` 1.5.4 (node-qrcode): populair, maar trekt `pngjs`, `yargs` en `dijkstrajs` mee (voor de
    browser overbodig) en rendert bij voorkeur naar canvas of een `data:`-URL.
  - `lean-qr` 2.7.4: klein en actief, met een Vue-extra; prima, maar minder breed gebruikt. Geen reden
    om af te wijken van de bekendste dependency-vrije optie.
  - `uqr` 0.1.3: nog 0.x; API kan nog breken.
  - Een externe dienst (zoals een QR-API via een `<img src>`): verboden, dan staat de koppelcode in een
    URL bij een derde partij (FR-003).
  - Zelf een QR-encoder schrijven: Reed-Solomon en maskers zelf onderhouden is onnodig risico.

## R2. Inhoud van de QR-code

- **Decision**: precies `LIFEGUARDVR:` + de koppelcode zoals de API hem geeft (al hoofdletters,
  8 tekens uit `0123456789ABCDEFGHJKMNPQRSTVWXYZ`), 20 tekens zonder spaties of regeleinde
  (spec FR-002, Clarifications). Vastgelegd in [contracts/qr-content.md](contracts/qr-content.md)
  voor de Quest-app.
- **Rationale**: besluit van de gebruiker (2026-12-02). Het voorvoegsel laat de app andere QR-codes
  negeren. Alle tekens vallen in de alfanumerieke tekenset van QR (`0-9`, `A-Z`, spatie, `$%*+-./:`),
  dus de QR-code blijft klein (R3).
- **Alternatives considered**: alleen de 8 tekens; voorvoegsel plus ook losse codes accepteren
  (afgewezen in de spec).

## R3. Versie, foutcorrectie en modus

- **Decision**: alfanumerieke modus, foutcorrectie **M**, QR-versie automatisch. Met 20 alfanumerieke
  tekens is dat precies **versie 1 (21×21 vakjes)**: de capaciteit van 1-M is 20 alfanumerieke tekens.
  Een unittest bewaakt dat `getModuleCount()` 21 is.
- **Geverifieerd** (2026-12-02, `qrcode-generator` 2.0.4 in een losse map): `LIFEGUARDVR:QZ7K2M9X`
  met `'M'` en `'Alphanumeric'` geeft 21 vakjes; met `'Byte'` 25. Kleine letters in de alfanumerieke
  modus geven een fout (`illegal char`), wat R6 opvangt. `npm audit`: 0 kwetsbaarheden.
- **Rationale**: hoe minder vakjes, hoe groter elk vakje bij dezelfde breedte, en dat helpt een
  camera op afstand meer dan extra foutcorrectie. Een scherm geeft geen vlekken of scheuren zoals
  papier; M (±15% herstel) is genoeg tegen glans en reflectie.
- **Alternatives considered**: foutcorrectie Q of H geeft versie 2 (25×25), dus vakjes die ~16% kleiner
  zijn. Bytemodus (`'Byte'`) geeft ook versie 2 bij M. Beide slechter voor leesbaarheid op afstand.

## R4. Maat en contrast

- **Decision**:
  - 21 vakjes + een witte rand van 4 vakjes aan elke kant = 29 vakjes breed.
  - **12 CSS-pixels per vakje → 348 × 348 CSS-pixels**, nooit breder dan het beschikbare venster
    (`max-width: 100%`, vierkant via `viewBox`), met `shape-rendering="crispEdges"`.
  - Altijd zwart `#000` op wit `#fff`, ook de rand; geen kleuren uit de huisstijl en geen logo.
- **Rationale** (FR-005, SC-002):
  - Op gangbare laptopinstellingen is 348 CSS-pixels ongeveer 7–8,5 cm (Windows 14"/15" full-HD op
    de standaardschaal 125–150%, MacBook op standaardschaal); dat haalt de "minstens ongeveer 8 cm"
    uit de spec op de meeste laptops.
  - Schatting voor de camera: de Passthrough Camera API levert beelden van ongeveer 1280×960 met een
    beeldhoek van grofweg 80° horizontaal. Op 60 cm is het beeld dan ~1 m breed, ~0,8 mm per
    beeldpixel. Een vakje van ~2,7 mm is dan ~3,5 beeldpixels; QR-lezers (zoals ZXing) hebben er
    ongeveer 2–3 nodig. Op 30 cm is het ~7 beeldpixels.
  - Een geheel aantal pixels per vakje voorkomt vage randen tussen vakjes.
  - Een witte rand van 4 vakjes is de norm (ISO/IEC 18004) en voorkomt dat de rand van de kaart of
    de pagina als deel van de code gelezen wordt.
- **Risico en terugvaloptie**: de cameracijfers zijn een schatting. Leest een Quest 3 in de
  gezamenlijke test (SC-002) niet betrouwbaar op 60 cm, dan gaat de vakmaat naar 14 px (406 px
  breed), wat op de pagina van 640 px nog past. Dat is één constante in het component.
- **Alternatives considered**: maat in CSS-`cm` (is in browsers geen echte centimeter); breedte
  relatief aan het venster (wordt op grote schermen onnodig groot en op kleine onscherp).

## R5. Wanneer de QR-code verandert

- **Decision**: het component krijgt de koppelcode als prop en berekent de vakjes met `computed`. De
  pagina geeft de prop alleen door als `code` niet leeg is. Na een geslaagde "Nieuwe koppelcode
  maken" wordt `code` (bestaande ref in `QuestLinkView.vue`) vervangen en volgt de QR-code direct;
  bij een fout blijft `code` staan en dus ook de QR-code (FR-004).
- **Rationale**: er is maar één bron (de tekst op de pagina), dus code en QR-code kunnen niet uit
  elkaar lopen (SC-001). Geen opslag, geen cache.
- **Alternatives considered**: de QR-code als afbeelding van de server (afgewezen: FR-010, geen
  backendwijziging).

## R6. Fouten en toegankelijkheid

- **Decision**:
  - Het maken van de matrix staat in een `try/catch`. Bij een fout (bijv. een onverwachte code die
    niet in de alfanumerieke set past) toont het component de tekst uit
    [contracts/ui.md](contracts/ui.md) in plaats van de QR-code (FR-006). De fout gaat niet naar de
    console met de code erin (FR-003): alleen een vaste tekst zonder de waarde.
  - De SVG heeft `role="img"` en `aria-label="QR-code van de koppelcode"`; de code zelf staat al als
    tekst op de pagina.
- **Rationale**: de pagina blijft bruikbaar; de koppelcode komt nergens in logs.

## R7. Geen schakelaar (FR-013)

- **Decision**: geen vlag of instelling; de QR-code en de uitleg staan altijd op de pagina, in elke
  build.
- **Rationale**: besluit van de gebruiker in de bouwfase (2026-12-02): tijdens het ontwikkelen moet
  het er gewoon in staan, ook in de lokale Docker-stack. Wanneer het naar productie gaat, is een
  keuze bij het mergen naar `main`, niet iets in de code.
- **Eerder gekozen en teruggedraaid**: een vlag `QUEST_QR_RELEASED` in `frontend/src/config/features.js`
  die alleen `npm run dev` en Vitest de nieuwe pagina liet zien. Nadeel bleek: de lokale Docker-stack
  (een productiebuild) toonde niets.
