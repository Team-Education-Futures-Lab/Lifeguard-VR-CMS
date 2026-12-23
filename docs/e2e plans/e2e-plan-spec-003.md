# E2E-plan spec 003: centrale videobibliotheek

> **Bijgewerkt voor spec 023** (2026-12-23): het videovenster is weg; aanpassen gaat op de card. De beschikbaarheid heet Privé,
> Selectief en Publiek. De nieuwe tests staan in `e2e/tests/023-video-library-cards/`.

Bron: `specs/003-central-video-library/quickstart.md`. Dit document zegt per scenario of het met Playwright wordt geautomatiseerd, hoe, en in welk bestand. Opgebouwd zoals het plan voor spec 002 (`e2e-plan-spec-002.md`); de uitgangspunten en helpers daar gelden ook hier.

> Sinds spec 021 (`specs/021-publish-title-menu`) staan titel en beschrijving van een cursus in het titelmenu van de
> editor; voor video's verandert er niets.

## Legenda

| Label | Betekenis |
|---|---|
| **A** | Automatiseren met Playwright |
| **A+H** | Een deel automatiseren, het uiterlijk (kleur van pillen of tellers) blijft handmatig |
| **H** | Handmatig laten (omgevingsvariabele wijzigen, scrollpositie, "er gebeurt niets") |
| **B** | Al gedekt door de backendtests of de frontendtests; niet nog eens in Playwright |

## Uitgangspunten

- Mapnaam: `e2e/tests/003-central-video-library/`.
- Alle uitgangspunten van spec 002 gelden: eigen organisaties per test via `createTracker()`, inloggen via het scherm met `loginViaScreen` in een eigen `t.browserContext(browser)`, expliciete lege `storageState`, `uniqueName('E2E-003-SC<nummer>')`, testvideo's via `videoFixture(...)`, uploadtimeouts van 30 s.
- De meeste tests hebben **twee of drie organisaties** nodig (A, B en C), elk met een eigen `t.browserContext(browser)` en een eigen pagina. Een directe API-aanroep als B of C gaat met `t.login(loginCode)`.
- Video's klaarzetten gaat via het uploadvenster, zoals in spec 002: bestand kiezen, beschikbaarheid kiezen, "Uploaden" klikken en wachten tot de naam in `main` staat.
- Het uploadvenster begint altijd op Privé, wat er ook in `VIDEO_DEFAULT_VISIBILITY` staat (spec 023).
- In een test met een zoekterm op de organisatienaam (scenario 12) moet de naam van de organisatie de zoekterm bevatten, bijvoorbeeld `uniqueName('E2E-Zwembad A')`.

## Selectors uit de app

| Wat | Locator |
|---|---|
| Beschikbaarheid in het uploadvenster en op de card | `[data-test="availability-button"]` en daarna `[data-test="pick-public"]`, `[data-test="pick-selective"]` of `[data-test="pick-private"]` |
| Organisatie kiezen bij "Selectief" | `[data-test="organisation-<id>"]` (id uit `t.organisation`) |
| Melding bij "Selectief" zonder organisatie | `[data-test="no-organisation"]` |
| Tekst aanpassen op de card | `[data-test="edit-name"]` en `[data-test="name-input"]`, `[data-test="edit-description"]` en `[data-test="description-input"]`; uitkomst in `[data-test="save-state"]` |
| Zoekveld, sortering, eigen/andere | `[data-test="search"]`, `[data-test="sort"]`, `[data-test="ownership-<sleutel>"]` |
| Label "Organisatie: … ✕" | `[data-test="owner-filter"]` |
| "Geen video's gevonden" | `[data-test="no-results"]` |
| Eén video in de lijst | `[data-test="video"]`; daarin `[data-test="availability-button"]` (alleen bij eigen video's) en `[data-test="description"]` |

Beperken vraagt eerst een bevestiging (`restrict-question`, `restrict-confirm`, `restrict-cancel`).

## Scenario's

| # | Wat | Label | Aanpak in Playwright | Bestand |
|---|---|---|---|---|
| 1 | Uploadvenster: begint op Privé, met de velden bij de video | A | Eigen organisatie; bestand kiezen; het keuzemenu staat op "Privé"; het veld Beschrijving staat bij de video | `video-upload-availability.spec.js` |
| 2 | Drie video's met drie beschikbaarheden uploaden | A | Organisaties A en B; drie bestanden, een stap per video: Publiek met beschrijving, Selectief voor B, Privé; alle drie in de lijst van A met de pil "Eigen" en het icoon van de beschikbaarheid | `video-upload-availability.spec.js` |
| 3 | Selectief zonder organisatie | A | `pick-selective` zonder organisatie: melding "Kies minstens één organisatie" en "Uploaden" uit; daarna een organisatie kiezen en "Uploaden" aan | `video-upload-availability.spec.js` |
| 4 | B ziet de publieke en selectieve video's van A, niet de privé; niets aan te passen bij andermans video's | A+H | Samen met 5 in één test. Wat wie ziet en het ontbreken van potlood, beschikbaarheid en "Verwijderen" is A. De kleur van de iconen is handmatig | `video-visibility.spec.js` |
| 5 | C ziet alleen de publieke video | A | Zelfde test als 4 (A, B en C) | `video-visibility.spec.js` |
| 6 | C vraagt de selectieve video en de miniatuur op: `404` | B | `videoVisibility.test.js`, de test "answers 200 for visible and 404 for every other video" | n.v.t. |
| 7 | B stuurt `PATCH` en `DELETE` naar A's video: `403 not_owner` | B | `videoEdit.test.js` (PATCH) en `videoDelete.test.js` (DELETE) | n.v.t. |
| 8 | A beperkt een publieke video tot B | A | A kiest op de card Selectief en dan B; waarschuwing "1 organisatie kan deze video daarna niet meer zien."; "Wijzigen"; na herladen ziet C hem niet meer en B wel | `video-visibility.spec.js` |
| 9 | A maakt dezelfde video weer publiek | A | Geen bevestiging; na herladen ziet C hem weer. Mag in dezelfde test als 8 | `video-visibility.spec.js` |
| 10 | Naam en beschrijving wijzigen, met een tweede regel | A | A wijzigt op de card (`edit-name`, `edit-description`) en wacht op "Opgeslagen"; B ziet de nieuwe naam en beide regels | `video-edit.spec.js` |
| 11 | Beschrijving van 1001 tekens | A+H | In het uploadvenster en op de card: 1001 tekens plakken, de tekst is afgekapt op 1000 met een melding; één teken weg en de melding is weg; de API geeft `400` (via `t.login` en `request`). De rode kleur van de teller is handmatig | `video-edit.spec.js` |
| 12 | Zoeken op beschrijving, op "zwembad a" en op "cafe" bij "Café" | A | B met video's van A en van zichzelf; zoekterm ingeven en de juiste video's controleren; hoofdletters en accenten maken niet uit | `video-library-search.spec.js` |
| 13 | Sorteren op grootte, filter "Van andere organisaties" en zoekterm tegelijk | A | Drie video's van verschillende grootte (twee van A, één van B zelf); zoekterm, filter en sortering gelden samen. Sorteren op duur vervalt: alle testvideo's duren 2 s en het sorteren zelf wordt al getest in `frontend/tests/video-library.test.js` | `video-library-search.spec.js` |
| 14 | Zoeken zonder resultaat | A | `no-results` met de knop "Zoekterm en filter wissen"; die wist ook het organisatiefilter | `video-library-search.spec.js` |
| 15 | (vervallen in spec 023: er is geen videovenster meer) | – | – | n.v.t. |
| 16 | Beheerder verwijdert A | A | A heeft een publieke video; admin verwijdert A via `t.admin()`; B en C zien de video niet meer | `video-visibility.spec.js` |
| 17 | Geen videofuncties in de beheeromgeving | H | Een controle op iets wat niet bestaat is zwak | n.v.t. |
| 18 | `VIDEO_DEFAULT_VISIBILITY` wijzigen en API herstarten | H | Omgevingsvariabele wijzigen en herstarten kan Playwright niet | n.v.t. |
| 19 | Pil "Zwembad A" aanklikken | A | C met publieke video's van A en B; klik op de pil van A: alleen A's video's, het label `owner-filter` staat naast het zoekveld en er opent geen venster | `video-library-search.spec.js` |
| 20 | Dat filter samen met zoekterm, sortering en "Eigen video's" | B | `frontend/tests/video-library.test.js` test `filterVideos` en `libraryView` met `ownerId`, `query` en `ownership` samen | n.v.t. |
| 21 | Label "Organisatie: … ✕" wegklikken | A | Na een filter, zoekterm en sortering: alleen het organisatiefilter vervalt; de rest blijft staan. Mag in dezelfde test als 19 | `video-library-search.spec.js` |
| 22 | (vervallen in spec 023: er is geen videovenster meer; zie 19) | – | – | n.v.t. |
| 23 | Pil "Eigen" aanklikken: er gebeurt niets | H | Een controle op "er gebeurt niets" is zwak | n.v.t. |
| P | 500 video's binnen 2 s zichtbaar | H | Vraagt het script `seed-videos.js` met `NODE_ENV=development`; niet voor CI. Eventueel B als er al een test is | n.v.t. |

> **Let op:** Scenario 19 uit de quickstart (B wordt verwijderd tijdens de upload) is geen e2e-test meer: het is een race tussen verwijderen en afronden en dus backend-logica (bij het afronden vallen verwijderde organisaties uit de keuze; blijft er niemand over, dan wordt de video Privé). Dat hoort in een backendtest. De scenario's 20 t/m 24 uit de quickstart staan hier als 19 t/m 23.

## Samenvatting

| Label | Aantal |
|---|---|
| A (automatiseren) | 13 (1, 2, 3, 5, 8, 9, 10, 12, 13, 14, 16, 19, 21) |
| A+H | 2 (4, 11) |
| B | 3 (6, 7, 20) |
| H | 4 (17, 18, 23, P) |

Scenario 4 en 5 zijn één test; 8 en 9, 19 en 21, en 1 en 3 mogen elk in één test. Dan zijn er ongeveer 12 tests.

## Risico's en aandachtspunten

- **Meerdere organisaties per test:** elke extra organisatie is een extra login via het scherm. Houd de aantallen laag; hergebruik waar mogelijk één organisatie per test voor twee scenario's.
- **Naam van de organisatie in de pil:** de pil toont de naam van de organisatie. Scenario 12 en 19 gebruiken die naam. Geef de organisaties een herkenbare naam via `uniqueName(...)` zodat de tests ze uit elkaar kunnen houden.
- **Verwijderde organisatie:** `t.cleanup()` verwijdert organisaties die de test al verwijderde zonder fout (404 wordt genegeerd). Bij scenario 16 is dat bedoeld.
- **Afhankelijkheid van spec 002:** de uploadhelpers (`holdUploads`, `startHalfUpload`) zijn gemaakt voor spec 002. Wijzigt het uploadvenster, dan kunnen ze meebewegen.
- **Grootte van de fixtures:** scenario 13 sorteert op grootte met `valid-max-5760x2880.mp4` (168 KB) tegenover `valid-opus-audio-512x256.mp4` (19 KB). Alle testvideo's duren 2 s, dus sorteren op duur is niet te testen met deze fixtures.

## Open punten

- Scenario 11: de rode kleur van de teller blijft handmatig.
