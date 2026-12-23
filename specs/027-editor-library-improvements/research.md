# Research: Verbeteringen na de handmatige controle, deel 2

**Feature**: [spec.md](spec.md) | **Date**: 2026-12-23

Alle keuzes gaan uit van de bestaande code. Er zijn geen open vragen en geen nieuwe dependencies.

## Bevindingen van de gebruiker, nagekeken

| Bevinding | Uitkomst |
|---|---|
| 5.21: de server negeert posities al | Klopt: `canonicalContent` in `courseContent.js` laat id's en posities weg. Na opslaan en herladen blijft de status `published`. |
| 5.21: de knop wordt oranje door elke niet-opgeslagen wijziging | Klopt: `publishState` krijgt `ed.dirty`, en die vergelijkt `snapBlocks`, met `x` en `y` erin. |
| `hasCopy` komt alleen mee met één cursus | Klopt: `getLibraryCourse` wel, `listLibraryCourses` niet. |
| 6.10: de tooltip is een `title` | Klopt: in `AvailabilityMenu.vue`, gedeeld door de kaart en de editor. |

Ook gevonden:

- "Canvas ordenen" wijzigt alleen `x` en `y`, dus dat maakt de knop nu ook oranje (R2).
- Het formulier in de zijbalk heeft `:key="node.id"`. Een nieuw blok krijgt bij de eerste keer opslaan een andere sleutel, en dan begint
  het hele formulier opnieuw, met "Video's laden…" (R1).
- Het venster van een cursus staat verticaal in het midden. Verdwijnt er iets, dan schuift de overneemknop onder de muis vandaan (R4).
- De bibliotheek laadt haar lijsten één keer per bezoek. Na het verwijderen van een kopie klopt `hasCopy` dus niet meer (R3).

## R1. Vaste takenlijst in de zijbalk

**Decision**: `context.js` houdt bij welk blok open is en welke taken het had bij het openen: `openBlock = { key, tasks: [{ id, msg }] }`. Een
klein, puur bestand `lib/taskList.js` maakt daar de regels van: een taak is opgelost als haar id niet meer in de huidige controle zit.

Vernieuwen gebeurt op deze momenten, en op geen ander:

| Moment | Waar |
|---|---|
| Een ander blok, of een blok terwijl er geen open is | `select(id)` als `id` anders is |
| Een taak kiezen in de lijst in de bovenbalk of in het venster "Nog niet klaar" | `open(id)`, altijd |
| Publiceren of bijwerken geweigerd | waar `publishIssues` wordt gezet (twee plekken) |
| Het open blok komt terug na "Ongedaan maken" of "Opnieuw" | als het gekozen blok er eerst niet was en nu wel |

Bij opslaan van nieuwe blokken krijgen de id's van de taken hun nieuwe sleutel, met dezelfde regel als `flaggedIssueIds`. Die regel wordt
één hulpfunctie. Het formulier krijgt `openBlock.key` als `:key` in plaats van `node.id`, zodat het bij opslaan niet opnieuw begint.

**Rationale**: de lijst moet het opslaan overleven (FR-006), en dat kan niet in een onderdeel dat dan opnieuw begint. De id's van taken zijn
stabiel (`<code>:<blok>:<antwoord>`), dus terugkomen is vanzelf hetzelfde id (FR-003). Bovenbalk, blokken en publiceren blijven
`ed.issues` gebruiken, zodat daar niets verandert (FR-008).

**Tekst**: een open taak toont de actuele tekst, want de letter van een antwoord kan veranderen. Een opgeloste taak houdt haar laatste tekst.

**Verspringen**: het vinkje komt op de plek van het bolletje, met een vaste breedte, en de tekst blijft staan. Elke regel houdt zo dezelfde
hoogte, ook over twee regels.

**Alternatives considered**: de lijst onderaan of zwevend tonen (minder goed te vinden, of bedekt velden); plek vrijhouden voor extra taken
(onbekend aantal, lege ruimte); de lijst in `NodeEditForm.vue` bijhouden (gaat verloren bij opslaan).

## R2. Publiceerknop bij verplaatsen

**Decision**: naast `blocksDirty` komt `contentDirty` in `context.js`: waar als de titel of beschrijving is gewijzigd, of als de blokken
zonder `x` en `y` verschillen van wat is opgeslagen. `PublishButton.vue` geeft `contentDirty` door aan `publishState`. De nieuwe functie
`snapContent` staat naast `snapBlocks` in `lib/history.js`.

**Rationale**: `snapBlocks` blijft gelijk, want "Opslaan", "Ongedaan maken" en de vraag bij weggaan moeten een verplaatsing blijven zien
(FR-012). De inhoud wordt alleen vergeleken als er iets niet is opgeslagen, dus typen wordt niet trager. De server hoeft niet te veranderen.

**Gevolg**: bij alleen een verplaatsing is de knop blauwgroen en opent hij het menu. Bijwerken kan dan niet, en hoeft ook niet.

**Alternatives considered**: posities uit `snapBlocks` halen (dan is een verplaatsing niet meer op te slaan of ongedaan te maken); posities
vanzelf opslaan (andere werking dan gevraagd).

## R3. Bestaande kopie in de lijst

**Decision**: `loadLibrary` geeft bij elke cursus van een ander `hasCopy` mee, met één extra query voor de hele lijst. `getLibraryCourse`
gebruikt dezelfde waarde, zodat er één bron is. De regel "niet verwijderd, eigen, met dit origineel" staat op één plek in
`courseRepository.js`, ook voor `findOwnCopyOf`.

In de browser blijft de waarde actueel:

- Wordt in "Mijn cursussen" een kopie verwijderd, of blijkt ze al weg, dan haalt de pagina de publieke cursussen stil opnieuw op. De lijst
  blijft zolang staan. Lukt het niet, dan blijft de oude lijst staan.
- Bij het openen van een cursus komt `hasCopy` vers van de server. De pagina neemt die waarde over op de kaart, zodat label en venster
  elkaar niet tegenspreken (FR-019).
- Blijkt bij "Aanpassen" dat een collega al een kopie maakte, dan wordt de lijst ook stil opnieuw opgehaald.
- Een kopie maken opent de editor; daarna laadt de bibliotheek vanzelf opnieuw.

**Rationale**: zelf bijhouden in de browser gaat mis als er meer kopieën zijn. De server weet het zeker, en het aantal query's blijft vast.
Alleen de eigen organisatie krijgt de waarde, uit de sessie (FR-020).

**Alternatives considered**: het id van het origineel meesturen met eigen cursussen en in de browser vergelijken (het label hangt dan af van
een tweede lijst en verschijnt later); per kaart de details ophalen (een verzoek per cursus).

## R4. Label en melding

**Decision**:

- **Kaart**: een gevuld label met het kopie-icoon, wit op `--todo` (contrast 5,0 op 1). "Al overgenomen" blijft groene tekst zonder vlak.
  Is de cursus overgenomen, dan staat alleen dat er.
- **Venster**: de melding staat onderaan, in het vaste deel met de knoppen, boven de overneemknop. Dat deel scrolt niet mee. De knop verwijst
  er met `aria-describedby` naar.
- **Na overnemen in dat venster** wordt de melding onzichtbaar, maar houdt haar plek tot het venster sluit.

**Rationale**: spec 024 eist dat de knop na het overnemen op dezelfde plek groen wordt (6.1). Zou de melding echt weggaan, dan wordt het
venster lager en schuift de knop. Bij opnieuw openen is de lege plek er niet, want dan opent het venster van de overgenomen cursus.

**Alternatives considered**: een vraag vóór het overnemen (de spec wil geen extra vraag); de melding laten staan (klopt dan niet meer).

## R5. Herkomst: icoon en naam

**Decision**: `lib/courseCard.js` geeft `origin` als alleen de naam van de organisatie, en `originMeaning` als de woorden die een schermlezer ervoor leest. Die
teksten komen op één plek in `lib/origin.js`:

| Soort | Icoon | Tekst voor schermlezers |
|---|---|---|
| Gedeeld | wereldbol | "Gedeeld door [organisatie]" |
| Overgenomen | link | "Overgenomen van [organisatie]" |
| Eigen kopie | kopie | "Gebaseerd op een cursus van [organisatie]" |

De tooltip op het hele label, ook op de knop om te filteren, is alleen de naam. De knop om te filteren krijgt een naam voor schermlezers
die ook zegt wat hij doet. `basedOnText` vervalt. Is er geen naam bekend, dan staat er geen herkomst.

**Rationale**: het icoon alleen zegt een schermlezer niets, dus de betekenis blijft daar als tekst (FR-025). De server blijft `courseName`
meesturen; dat veld weghalen levert niets op.

## R6. Snelle uitleg bij een kopie

**Decision**: een nieuw onderdeel `components/QuickTooltip.vue`, voorlopig alleen gebruikt door `AvailabilityMenu.vue` als er een
`lockedReason` is. Het vervangt daar het `title`-attribuut.

| Onderwerp | Keuze |
|---|---|
| Tonen | na 100 ms aanwijzen; meteen bij focus en bij klikken of tikken |
| Verbergen | 100 ms nadat de muis knop én uitleg verlaat, als de knop geen focus heeft; bij verlies van focus; bij klikken of tikken ernaast; bij Escape |
| Plek | in `<body>`, `position: fixed`, onder de knop; erboven als daar geen plek is; altijd minstens 8 px van de rand |
| Bij scrollen of een ander formaat | schuift mee met de knop |
| Hoeveel tegelijk | één; een nieuwe sluit de vorige |
| Schermlezer | `role="tooltip"`, altijd in de pagina, met `aria-describedby` vanaf de knop |
| Escape | alleen de uitleg sluit; de toets gaat niet verder, zodat in de editor het blok open blijft |

**Rationale**: 100 ms voorkomt geflikker als de muis over kaarten beweegt, en blijft ruim onder 0,2 seconde. In `<body>` valt de uitleg niet
achter een andere kaart weg, en verspringt er niets. De verwijzing werkt ook als de uitleg niet zichtbaar is, dus een schermlezer leest hem
één keer, bij focus.

**Alternatives considered**: alleen CSS met `:hover` (kan niet binnen het venster blijven en niet met Escape dicht); de popover-functie van de
browser (nog steeds eigen code voor plek en vertraging, en niet te testen in jsdom); alle tooltips vervangen (buiten de spec).

## R7. Titelknop en titelmenu

**Decision**: het potlood, zijn ruimte en `AvailabilityButton` gaan uit `CourseMenu.vue`. In `CourseEditor.vue` vervallen `fromMenu`, het
terugzetten van de focus op de titel en het sluiten van het menu bij een vraag; de knop in de bovenbalk is de enige ingang. De tooltip van
de titel blijft de beschikbaarheid noemen (aanname in de spec).

**Nagekeken**: de knop in de bovenbalk staat er op elke breedte. Onder 1100 px wordt hij smaller, maar hij verdwijnt niet (FR-034).

**Focus**: na het sluiten van een venster over de beschikbaarheid gaat de focus terug naar de knop, met het bestaande `dialogFocus`. Een
test controleert dat, omdat de oude code dit voor het titelmenu apart regelde.

## R8. Eigen blok in "Gaat naar"

**Decision**: `NodeEditForm.vue` zet het eigen blok achteraan in de opties, met `hint: 'Dit is hetzelfde blok'`. `BlockSelect.vue` gebruikt
`hint` als tooltip op die regel, en zet hem voor schermlezers achter de naam. De gesloten keuze houdt de volledige naam als tooltip.

**Rationale**: `BlockSelect` hoeft niet te weten welk blok open is. Alleen vraagblokken krijgen zichzelf als keuze; bij een videoblok wordt
het eigen blok al weggelaten.

## R9. Werkwijze en tests

**Decision**: volg CLAUDE.md. Tijdens het bouwen alleen de tests van het onderdeel. Daarna laten zien en feedback verwerken, en pas na akkoord
de hele testsuite. Tests die het oude gedrag controleren, worden bij hun onderdeel aangepast.

| Onderdeel | Frontend- en backendtests | E2e-tests |
|---|---|---|
| US1 | `question-node`, `course-dirty`, `issue-colours`, `course-check-parity` (alleen draaien); nieuw `task-list` | `005/route-issues`; nieuw |
| US2 | `course-dirty`, `publish-state`, `publish-button` | `021/publish-button`; nieuw |
| US3 | `course-library-view`, `course-library-details-dialog`; backend `courseLibrary`, `courseLibraryIsolation`, `courseLibraryPerformance` | `011/original-unchanged`; nieuw |
| US4 | `course-card`, `course-reference`, `course-library-view`, `course-library-details-dialog`, `taken-over-course-dialog`, `course-menu`, `origin` | `009/course-library`, `010/owner-deleted`, `010/taken-over-course`, `011/copy-course`, `011/copy-videos`, `015/course-cards`, `016/discover`, `018/delete-from-editor` |
| US5 | `availability-button`, `availability-menu`, `course-availability`; nieuw `quick-tooltip` | `011/copy-is-own-course`; nieuw |
| US6 | `course-menu`, `editor-bar-accessibility`, `course-sharing-editor` | `011/copy-is-own-course`, `020/availability`, `021/bar-layout` |
| US7 | `block-select`, `course-connections` | `022/block-select` |

Verspringen en de snelheid van de uitleg worden met Playwright gemeten, want jsdom kent geen hoogtes.

Een push naar GitHub start de hele testsuite in CI. Push daarom pas na het akkoord.

**Afhankelijkheid van spec 026**: de hele testsuite is voor spec 026 nog niet gedraaid (T052). Draai die eerst, of samen met die van spec
027. Bij een fout is anders niet meteen duidelijk van welke spec hij komt.
