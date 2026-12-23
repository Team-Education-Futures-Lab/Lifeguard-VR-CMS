# Research: Cursusbibliotheek: duidelijk overnemen en beschikbaarheid op de card

**Feature**: [spec.md](spec.md) | **Date**: 2026-12-23

Alle keuzes gaan uit van de bestaande code. Er zijn geen open vragen en geen nieuwe dependencies.

## Huidige werking

| Onderdeel | Nu |
|---|---|
| Card | `CourseCard.vue` voor alle drie de tabbladen, met plekken (slots) voor status, meta en acties. De kolom met de status knipt af wat uitsteekt. Breed is elke card 150 px hoog. |
| Overnemen | `CourseLibraryDetailsDialog.vue` vraagt eerst om bevestiging en toont daarna een losse melding. De knop verdwijnt en er komt een grijs label "Al overgenomen" voor in de plaats. |
| Aanpassen | `TakenOverCourseDialog.vue` toont `copyConfirmation` (`lib/courseReference.js`): vijf zinnen. |
| Beschikbaarheid | Op de card kleine tekst, alleen bij gepubliceerde eigen cursussen. Wijzigen kan alleen in de editor. |
| Bouwstenen | `AvailabilityMenu.vue` en `AvailabilityDialog.vue` zijn sinds feature 023 algemeen; de dialoog kent al `subject="course"`. |
| Server | `PUT /courses/:id/availability` werkt los van publiceren en laat `updatedAt`, versies en status met rust. De server weigert een cursus van een ander (404) en het delen van een eigen kopie (400), en vraagt zo nodig om bevestiging (409). |
| Versie-informatie | Eigen cursus: ook in het titelmenu van de editor. Andere cursussen: ook in het cursusvenster. |

## R1. Overnemen loopt door als het venster sluit

**Decision**: de handeling verhuist van het cursusvenster naar `lib/takeOver.js`. Die functie vraagt de server, werkt de store bij en
geeft een uitkomst terug: `done`, `already`, `unavailable` of `failed` met een tekst. Het venster toont de uitkomst. Is het
venster dan al dicht, dan toont `DiscoverTab` alleen bij `failed` en `unavailable` een korte melding.

**Wie doet wat**: `DiscoverTab` voert het overnemen uit en houdt per cursus bij of het bezig is. Het geeft het venster twee props:
`takeOver` (functie zonder argumenten die de uitkomst belooft) en `busy`. Het venster roept `takeOver` aan en toont de uitkomst. Een
venster dat tijdens het overnemen opnieuw opent, krijgt `busy` en toont dus "Bezig met toevoegen…".

**Rationale**: een gesloten Vue-component kan geen gebeurtenissen meer doorgeven; een fout zou dan verdwijnen (FR-006). De store
`courseReferences` leeft door, dus lijst, aantal en label kloppen altijd (FR-008).

**Alternatives considered**: het venster openhouden zolang het bezig is (houdt de docent tegen); alles in de store zetten (die kent nu
alleen gegevens, geen teksten).

## R2. Eén knop met toestanden

**Decision**: een nieuw `components/TakeOverButton.vue` is steeds hetzelfde `<button>`-element, met de toestand `idle`, `busy` of
`done`. Bij `busy` en `done` krijgt het `aria-disabled`, niet `disabled`. De knop is altijd zo breed als de langste tekst en staat
links in de voet van het venster. "Bekijken" en "Sluiten" staan rechts.

**Rationale**: een knop die `disabled` wordt of vervangen wordt, verliest de focus. Rechts zou de knop verspringen zodra "Bekijken"
erbij komt; FR-003 vraagt dezelfde plek. De hint over een eigen kopie verhuist om dezelfde reden naar de inhoud van het venster.

**Kleur**: wit op `--ok` (#2e7a4e) heeft een contrast van ongeveer 5,2:1 (FR-024).

## R3. Animatie

**Decision**: alleen CSS: de knop veert één keer licht op en het vinkje tekent zich, samen 600 ms. De regels staan in
`@media (prefers-reduced-motion: no-preference)`. De klasse komt er alleen bij als het overnemen in dit venster net gelukt is
(uitkomst `done`), dus niet bij `already` of bij opnieuw openen.

**Rationale**: zo is "geen animatie" de basis en volgt de browser een wijziging van de instelling vanzelf. De bestaande algemene regel
in `styles.css` zet alleen `transition` uit, geen `animation`.

**Alternatives considered**: confetti of een bibliotheek (afleidend, extra dependency); de instelling in JavaScript lezen, zoals het
voortgangsvenster (hier niet nodig).

## R4. Fouten

**Decision**: de uitleg staat in de voet van het venster, boven de knoppen, met `role="alert"`. Teksten in
[contracts/ui.md](contracts/ui.md). Valt de verbinding weg, dan heeft de fout geen `status`; dan komt er een eigen Nederlandse tekst. Nu
zou daar de Engelse tekst van de browser staan. Hetzelfde geldt bij "Kopie maken".

Zegt de server `course_already_added`, dan was een collega eerder. De store wordt dan opnieuw geladen, zodat ook de card en het
aantal kloppen. Dat gebeurt nu niet.

## R5. Beschikbaarheid op de card

**Decision**: een nieuw `components/CourseAvailability.vue` combineert `AvailabilityMenu` en `AvailabilityDialog`. Na een keuze haalt het
eerst de cursus (`GET /courses/:id`) en de andere organisaties op, zoals `VideoCard` dat doet. Lukt dat niet, dan wordt er niets
bewaard. De editor houdt zijn eigen aansluiting: die heeft de gegevens al en stuurt ook het titelmenu aan.

**Rationale**: `AvailabilityDialog` heeft de actuele gekozen organisaties, ontvangers en publicatie nodig om te weten wie toegang
verliest. De lijst met cursussen heeft de gekozen organisaties niet. `GET /courses/:id` geeft alles al; een nieuwe route is niet nodig.

- **Klik op de card**: de plek van de beschikbaarheid houdt klikken tegen (`@click.stop`), ook tussen de keuzes in het menu. De card
  negeert nu alleen klikken op knoppen en links.
- **Eigen kopie**: `lockedReason` met de bestaande tekst `COPY_NOT_SHARED`, zoals in de editor.
- **Verwijderd door een collega**: `AvailabilityDialog` geeft `gone` nu alleen bij video's. Dat gaat ook voor cursussen gelden; de
  editor sluit dan de dialoog en meldt het.
- **Geen andere organisaties**: `MyCoursesTab` haalt de lijst één keer op voor alle cards, zoals de videobibliotheek.

**Alternatives considered**: gekozen organisaties in de lijst meesturen (kan verouderd zijn, FR-015); de code uit `VideoCard` kopiëren.

## R6. Indeling van de card

**Decision**: de statuskolom krijgt drie delen onder elkaar: beschikbaarheid, labels, aantallen. Alleen de labels mogen afgekapt worden;
de beschikbaarheid staat buiten het deel dat afknipt, anders is het menu niet te zien. De brede card gaat van 150 naar 164 px hoog.
Twee kolommen mogen smaller worden (264 en 188 px), omdat de card op 901 px 48 px breder was dan het scherm.
Het informatieblok (`course-counts`) bevat alleen de aantallen.

**Rationale**: het langste geval ("Gepubliceerd · wijzigingen nog niet gepubliceerd" over twee regels, met "Overgenomen door …")
vraagt met een knop van 36 px ongeveer 130 px; er is nu 126 px. Een eigen kolom past niet: bij 901 px is de rij al vol.

## R7. Versie weg van de card

**Decision**: de regels met "Op de Quest" in `DiscoverTab` en `TakenOverTab` vervallen. `PublicationStatus` wordt alleen in "Mijn
cursussen" gebruikt en toont voortaan alleen de titel van de status. `statusLabel` levert dan geen `detail` meer.

Ook de meldingen op de card noemen geen versienummer: `newVersionLabel` verliest het nummer, en een nieuwe `withdrawnCardText` eindigt
met "Jullie houden de huidige versie." Het venster houdt `withdrawnText` met het nummer.

**Gevolg**: als het concept een ander soort video heeft dan de versie op de Quest, stond dat in deze regel ("· Plat", feature 012,
FR-012). Dat is dan nergens in de bibliotheek meer te zien. De pil toont nog wel het soort van het concept. Dit volgt uit de spec
("de versie-informatie verdwijnt"). De eisen van 006, 009, 010, 012, 015 en 016 zijn daarop aangepast.

## R8. Korte melding bij aanpassen

**Decision**: `copyConfirmation` krijgt de titel "Cursus aanpassen", de vaste tekst uit FR-009 en de knop "Kopie maken".
`confirmDialog` heeft "Annuleren", Escape en de beginfocus op "Annuleren" al. `addConfirmationBody` vervalt.
