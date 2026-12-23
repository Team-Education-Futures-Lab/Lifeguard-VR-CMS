# Research: Kleine verbeteringen na de gebruikerstest

**Feature**: [spec.md](spec.md) | **Date**: 2026-12-23

Alle keuzes gaan uit van de bestaande code. Er zijn geen open vragen en geen nieuwe dependencies.

## Huidige werking

| Onderdeel | Nu |
|---|---|
| Quest koppelen | `QuestLinkView.vue`: één smalle kolom (640 px) met eerst de code, "Kopiëren" en de QR-code, dan de uitleg en `CastingHelp.vue`. "CMS" staat in de zin bij de code en in `CastingHelp`. |
| Nieuwe cursus | `insertCourse` (`courseRepository.js`) voegt op de server een vraag, twee videoblokken en twee antwoorden toe. |
| Leeg canvas | Kan al: een docent mag alle blokken verwijderen en opslaan. Het canvas is dan leeg, zonder hint. |
| Inlogscherm | `LoginView.vue`: "Inloggen als beheerder" is een onderstreepte link onderaan. |
| Organisatie | `OrganisationFormView.vue`: wachtwoordveld zonder oogje; het doorgeven staat in de hint eronder. Bij wijzigen is "Wachtwoord opnieuw instellen" een eigen formulier. |

## R1. Indeling van "Quest koppelen"

**Decision**: een raster met twee kaarten. Links: QR-code, koppelcode, de zin over inloggen en "Nieuwe koppelcode maken".
Rechts: de uitleg. Vanaf 1024 px breed naast elkaar, daaronder in één kolom. De volgorde in de HTML is al QR-code,
koppelcode, uitleg, dus er is geen aparte volgorde voor smalle schermen nodig. `CastingHelp` staat onder het raster.

**Hoogte** bij 1366 × 650 zichtbaar, berekend uit de bestaande stijlen:

| Deel | Hoogte | Onderkant |
|---|---|---|
| Bovenbalk | 56 | 56 |
| Ruimte boven de titel (32), titel (30) en tussenruimte (24) | 86 | 142 |
| Binnenruimte van de kaart | 20 | 162 |
| QR-code | 348 | 510 |
| Tussenruimte en koppelcode | 14 + 66 | 590 |
| Tussenruimte en de zin | 14 + 22 | 626 |

Dat past met 24 px over. Voor meer speling krijgt deze pagina boven de titel 20 px in plaats van 32 px. "Nieuwe koppelcode
maken" valt daar net onder; dat mag volgens de spec. Een e2e-test meet dit, want jsdom kent geen hoogtes.

**Rationale**: de QR-code blijft 348 px (12 px per blokje). Dat is ongeveer 8 cm op een laptop (spec 013 research R4), dus
scannen op afstand verandert niet.

**Alternatives considered**: een kleinere QR-code (scant slechter op 60 cm, FR-004); de koppelcode naast de QR-code (tegen
FR-001); de castuitleg in de rechterkolom (maakt de uitleg weer lang).

## R2. Tekst van de uitleg

**Decision**: twee genummerde stappen. Stap 1 is de app openen en scannen, stap 2 is het alternatief: "Lukt scannen niet? Typ
dan de koppelcode in op de bril." Zonder "hieronder", zodat de zin klopt op elk scherm (FR-007).

**Rationale**: FR-005 wil scannen als eerste stap; de app openen kan niet worden weggelaten.

## R3. Castuitleg in beeld

**Decision**: `CastingHelp` scrolt bij het openen naar zichzelf als het adres op `#casten` eindigt. De plek van de QR-code
houdt tijdens het laden al de juiste hoogte.

**Rationale**: de router scrolt nu niet naar een `#`-adres. Door de nieuwe indeling staat de castuitleg onder de rand van het
scherm, dus de link vanuit "Klassikale les" zou niets lijken te doen. Zonder vaste hoogte schuift het blok weg zodra de
code geladen is.

**Alternatives considered**: scrollen in de router instellen (raakt alle pagina's).

## R4. Lege cursus

**Decision**: `insertCourse` maakt alleen nog de cursus, de eigenaar en het concept aan. Geen migratie: bestaande cursussen
blijven zoals ze zijn. Kopieën lopen via andere code en houden hun inhoud.

**Gecontroleerd**: een concept zonder blokken is al geldig. De server accepteert `steps: []`, de controle meldt "Voeg een
onderdeel toe", publiceren wordt geweigerd, "Alles in beeld" doet niets bij een leeg canvas, en het eerste blok wordt vanzelf
het startonderdeel.

**Alternatives considered**: het voorbeeld in de editor weghalen (dan staat het nog in de database); een keuze "met
voorbeeld" (niet gevraagd).

## R5. Hint op het canvas

**Decision**: een tekst midden op het canvas in `CanvasEditor.vue`, zichtbaar als `ed.course.nodes` leeg is. De namen komen
uit `BLOCK_TYPES`, net als op de knoppen. De hint heeft `pointer-events: none`, dus klikken en slepen werken eronder door.

**Rationale**: de voorwaarde hangt alleen af van de blokken. Toevoegen, verwijderen en ongedaan maken kloppen dan vanzelf.

## R6. Tests die op het voorbeeld rekenen

**Decision**: de e2e-helper `createCourse` slaat na het aanmaken standaard hetzelfde voorbeeld op via `saveCourse`. Met
`{ empty: true }` blijft de cursus leeg. Tests die juist het begin van een nieuwe cursus controleren, worden aangepast.

**Rationale**: ongeveer 30 e2e-bestanden gebruiken deze helper en gaan over iets anders dan het begin. Het voorbeeld wordt
daar gewone testinhoud. De app zelf krijgt geen testinstelling.

**Aan te passen**: `courseCrud.test.js` (aanmaken en tellen), `courseCopyVideos.test.js` (vult het voorbeeld via `putRoute`),
e2e `004/course-list` scenario 3 en `005/route-new-course` scenario 1.

## R7. Knop naar de beheerderslogin

**Decision**: het blijft een `RouterLink` naar `/admin/login`, met de bestaande stijl `btn`: witte achtergrond en een rand. Er
komt een nieuw icoon `admin` (schild met een poppetje) in `Icon.vue`. De `data-test`-naam blijft. "Inloggen" blijft de
enige `btn-primary`. De tip staat onder de titel, boven de velden, in de stijl `notice`.

**Rationale**: een link hoort bij het openen van een andere pagina, werkt met "openen in nieuw tabblad" en kan het formulier
nooit versturen. De terugweg op de beheerderslogin blijft gelijk (FR-020).

## R8. Wachtwoord tonen en verbergen

**Decision**: een nieuw component `PasswordInput.vue` met het veld en het oogje, met de stijlen `password-field` en
`password-toggle` en de labels van de inlogschermen. Het formulier voor organisaties gebruikt het twee keer. Tonen of
verbergen is een tweede `v-model`, zodat het formulier het na "Wachtwoord instellen" weer op verborgen zet.

**Rationale**: zonder component komen er een derde en vierde kopie van dezelfde code. De inlogschermen gaan nu niet over op
het component: dan zou onderdeel 4 onderdeel 3 raken.

**Veiligheid**: de server geeft nooit een wachtwoord terug; het veld bevat alleen wat net is ingetypt.

## R9. Vak met de waarschuwing

**Decision**: een klein component `HandoverWarning.vue` met de vaste tekst, het bestaande icoon `alert`, een rand in `--err` en
achtergrond `--err-soft`. Het staat direct boven "Aanmaken", "Opslaan" en "Wachtwoord instellen". Een foutmelding van de
server komt boven het vak. De tekst is gewone tekst, geen `role="alert"`.

**Rationale**: drie plekken met dezelfde tekst. Het vak staat er altijd, dus een schermlezer hoeft het niet als nieuwe
melding voor te lezen. De tekst zelf is donker, zodat hij niet op een foutmelding lijkt en goed leesbaar is.
