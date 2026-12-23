# Research: Publiceerknop, titelmenu en terugknop

**Feature**: [spec.md](spec.md) | **Datum**: 2026-12-23

## Hoe het nu werkt (na deel 1)

| Onderdeel | Nu | Gevolg |
|-----------|----|--------|
| Opslaan | `context.js` → `saveDraft()` stuurt titel, beschrijving en alle blokken in één `PUT /courses/:id` | Titel en beschrijving zijn niet los op te slaan (R1) |
| Niet-opgeslagen | `dirty` vergelijkt `snapCourse()`: titel, beschrijving en blokken samen | Moet gesplitst worden (R2) |
| Ongedaan maken | `useCourseHistory` bewaart dezelfde `snapCourse()` | Draait nu ook de titel terug (R2) |
| Publiceren | Weigert bij `dirty`; venster met keuze voor beschikbaarheid; `POST /publish` met die keuze | R4 |
| Publiceren op de server | Zonder `visibility` geldt de opgeslagen beschikbaarheid; `acknowledgedVideoIds` mag los mee | Geen serverwijziging nodig |
| Status | De server vergelijkt concept en live versie, met titel en beschrijving | "Niet bijgewerkt" na een nieuwe titel werkt al |
| Beschikbaarheid | Eigen `PUT /availability`; geldt meteen; `AvailabilityButton`, `AvailabilityBadge` en `CourseAvailabilityDialog` | Alles herbruikbaar (R6) |
| Na publiceren | Nieuw concept met nieuwe id's; `EditorView` laadt de editor opnieuw | Wijzigingen tijdens het publiceren gaan verloren (R4) |
| Verlaten | `confirmDialog` met twee keuzes; `App.vue` kent geen Escape of focus | R7 |
| Hoogte topbar | 57 px op één regel, tot 151 px als het linkerdeel omloopt (gemeten in deel 1) | R8 |

## R1. Titel en beschrijving los opslaan

**Decision**: een nieuw verzoek `PUT /api/organisation/courses/:id/details` met `draftVersionNumber`, `name` en
`description`. Het gebruikt de bestaande `validateCourseFields`, `lockDraft`, `updateDraftFields` en `touchCourse`, en
geeft het conceptdocument terug. Zie [contracts/api.md](contracts/api.md).

**Rationale**: FR-024 verbiedt dat automatisch opslaan blokwijzigingen meeneemt. Het volgt de vorm van
`/availability`. Er is geen migratie nodig.

**Alternatives considered**: het volledige `PUT` met de laatst opgeslagen blokken: de editor moet dan een tweede kopie
met id's bijhouden, en een oud tabblad zet blokken van een collega terug. Het volledige `PUT` met optionele `steps`:
maakt een bestaand, streng contract vager.

## R2. Cursusgegevens en blokken uit elkaar

**Decision**: `snapCourse` wordt `snapBlocks` (alleen `startId` en `nodes`) voor de geschiedenis en
`blocksDirty`. Titel en beschrijving krijgen een eigen opgeslagen waarde. `dirty` is `blocksDirty` of
`detailsDirty`.

- Vergelijken gebeurt op de getrimde waarde, want de server trimt. Het antwoord van de server overschrijft nooit de tekst
  in het veld.
- Een leeg veld telt niet als niet-opgeslagen wijziging: de laatst opgeslagen waarde blijft gelden.
- "Opslaan" is te gebruiken bij `blocksDirty` of als automatisch opslaan mislukte. Tijdens gewoon typen in de titel
  verandert de knop niet.

**Rationale**: één splitsing lost FR-024, FR-028 en FR-029a samen op.

**Alternatives considered**: titel in de geschiedenis laten en bij ongedaan maken overslaan: geeft lege stappen, waarbij
een klik niets lijkt te doen.

## R3. Moment en volgorde van automatisch opslaan

**Decision**: een kleine module `lib/autosave.js` zonder Vue-onderdelen: 800 ms na de laatste toetsaanslag, en
direct (`flush`) bij het verlaten van een veld, sluiten van het menu, publiceren, opslaan en teruggaan.

- Er loopt altijd hooguit één schrijfverzoek voor het concept. "Opslaan" wacht op een lopend automatisch verzoek en
  andersom. Is er tijdens een verzoek verder getypt, dan volgt er nog een met de nieuwste tekst.
- Elk veld staat op zichzelf: is de beschrijving leeg, dan gaat de nieuwe titel mee met de laatst opgeslagen beschrijving.
- "Opslaan" stuurt voor een leeg veld ook de laatst opgeslagen waarde.
- Bij een fout blijft de tekst staan. Er is geen herhaling op de achtergrond; een volgende wijziging of "Opslaan"
  probeert het opnieuw (FR-028).
- `409 draft_replaced` opent het bestaande venster; daarna stopt het automatisch opslaan.
- Bij het verwijderen van de cursus wordt eerst een gepland verzoek geannuleerd en een lopend verzoek afgewacht. Mislukt het
  verwijderen, dan wordt het opslaan opnieuw gepland als er nog iets niet is opgeslagen.
- De antwoorden op "Opslaan" en automatisch opslaan werken nooit de beschikbaarheid op het scherm bij. Die heeft een eigen verzoek,
  en een laat antwoord zou anders een net gekozen status terugzetten (FR-018).

**Rationale**: 800 ms plus het verzoek blijft onder de 2 seconden van FR-023. Eén rij voorkomt dat een oud antwoord een
nieuwere titel overschrijft.

**Alternatives considered**: opslaan bij elke toetsaanslag (te veel verzoeken); alleen bij het verlaten van het veld
(voldoet niet aan FR-023).

## R4. Publiceren en bijwerken

**Decision**: één functie voor beide:

1. Is er iets niet opgeslagen, sla dan alles op. Mislukt dat, stop.
2. Zijn er open punten, toon dan "Nog niet klaar om te publiceren".
3. Is de cursus live en is er na het opslaan niets nieuws, stop dan met "Alles is al bijgewerkt".
4. Niet live: korte bevestiging. Live: direct door.
5. `POST /publish` zonder `visibility`. Bij `409 shared_videos_warning` de bestaande waarschuwing; "Doorgaan" stuurt
   alleen `acknowledgedVideoIds` mee, "Annuleren" stopt.

Tijdens stap 1 en 5 is het canvas met het paneel `inert` en zijn de knoppen links uitgeschakeld.

**Rationale**: na publiceren wordt de editor opnieuw geladen. Wat in de tussentijd getypt wordt, zou anders verdwijnen.
De knop "Bijwerken" bestaat nu uit twee verzoeken, dus dat venster is langer dan voorheen.

**Alternatives considered**: opslaan en publiceren in één serververzoek: atomair, maar verandert de datalogica meer dan
nodig. Een opgeslagen concept zonder publicatie is onschadelijk.

## R5. Toestand van de publiceerknop

**Decision**: een pure functie `publishState({ status, dirty })` in `lib/publication.js`: `off`, `outdated` of
`current`. Tekst en kleur staan in dezelfde module. Zie [data-model.md](data-model.md).

De knop is een groep met een vaste breedte (`stack-labels`). Bij `outdated` zijn het twee echte knoppen: de actie en het
pijltje. Bij `current` is het één knop met menu, bij `off` één knop zonder menu. De ruimte van het pijltje blijft altijd
bestaan. Het bestaande icoon `headset` is het VR-brilicoon.

**Rationale**: een knop in een knop is ongeldig HTML en niet toegankelijk. De bestaande `statusLabel` blijft voor
"Mijn cursussen".

## R6. Titelknop, titelmenu en beschikbaarheid

**Decision**: `CourseMenu.vue` wordt het titelmenu. Omdat er velden in staan, is het een niet-modaal
`role="dialog"` en geen `role="menu"`.

- **Icoon**: `AvailabilityBadge` met `iconOnly`: wit icoon op de statuskleur, zoals in deel 1. Een nieuwe prop
  `decorative` haalt de eigen tooltip weg, want de titelknop heeft er al een.
- **Beschikbaarheid**: dezelfde `AvailabilityButton` nog een keer in het menu, met dezelfde `pick`. Beide lezen
  `ed.availability` en zijn dus altijd gelijk.
- **Escape**: `AvailabilityButton` luistert nu op `window`. Dat wordt het eigen element, met stoppen van de
  gebeurtenis, zodat Escape eerst de opties sluit en pas daarna het titelmenu.
- **Velden**: het bestaande `DescriptionField` met een nieuwe prop `placeholder`; de tellers en grenzen blijven.
- **Potlood**: krijgt altijd ruimte en wordt zichtbaar bij `:hover` en `:focus-visible`.

**Alternatives considered**: het lijnicoon zelf in de statuskleur: #3f434a, #1e4570 en #24533a zijn op wit nauwelijks uit
elkaar te houden, en het ziet er anders uit dan de knop ernaast.

## R7. Vraag bij het verlaten

**Decision**: `confirmDialog` krijgt een optionele derde keuze (`extraLabel`), die `'extra'` teruggeeft. Bestaande
aanroepen blijven `true` of `false` krijgen. `App.vue` krijgt Escape (annuleren), beginfocus en teruggezette focus,
voor elk bevestigingsvenster.

De route-bewaker maakt eerst het automatisch opslaan af en vraagt daarna alleen iets als er nog wijzigingen zijn.
Lukt "Opslaan en terug" niet, dan gaat de navigatie niet door.

**Rationale**: FR-035 geldt ook voor dit venster en voor verwijderen, en die missen nu Escape en focus. Escape stopt daar
de gebeurtenis, omdat anders ook een `Modal` eronder sluit.

**Alternatives considered**: een eigen venster in de editor: dubbel werk naast een gedeeld venster dat toch beter moet.

## R8. Vaste plekken en hoogte

> Gewijzigd op 23 december 2026, na het bekijken: het titelvak is `flex: 0 1 auto` (nog steeds maximaal 420 px), zodat de
> knoppen direct na de titel staan. Ze schuiven dus mee met de titel, niet met de publicatietoestand.

**Decision**: de topbar loopt niet meer om en is altijd één regel (57 px). De titel krijgt een eigen vak met
`flex: 1 1 0` en een maximum van 420 px; de titelknop en het label 360°/Plat staan daarbinnen. Alle andere onderdelen
hebben een vaste breedte.

Schatting bij 1024 px: 992 px bruikbaar, ongeveer 830 px voor de andere onderdelen en tussenruimte, dus rond 160 px voor
de titel. Dat past, maar krap. Is het te krap, dan gaan eerst de tussenruimte en de zijmarge van de knoppen omlaag.

**Rationale**: de breedte van het vak hangt niet van de inhoud af, dus een andere titel verschuift niets. Het label
360°/Plat gaat alleen van de titelruimte af.

## R9. Meldingen

**Decision**: is het titelmenu open, dan staat de melding op een vaste regel in het menu ("Opslaan…", "Opgeslagen",
"Niet opgeslagen. Probeer het opnieuw."). Is het dicht, dan komt "Opgeslagen" in de bestaande melding onder "Opslaan" en
een fout als toast. Nooit op twee plekken tegelijk. Voor de beschikbaarheid blijven de bestaande toasts uit deel 1 ("Beschikbaarheid
opgeslagen" of de foutmelding), ook bij een keuze in het titelmenu.

**Rationale**: de docent kijkt naar het menu, en een schermlezer leest de melding één keer voor.
