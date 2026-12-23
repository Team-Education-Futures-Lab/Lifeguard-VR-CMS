# Feature Specification: Kleine verbeteringen na de gebruikerstest

**Feature Branch**: `Development` (spec-map: `specs/025-usability-improvements`)

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "Voer de volgende kleine verbeteringen door in het bestaande systeem. De onderdelen staan los
van elkaar; houd de taken per onderdeel gescheiden, zodat elk apart te testen is." Het gaat om: een nieuwe cursus die leeg
begint, het inlogscherm, de pagina "Quest koppelen" en het beheerformulier voor een organisatie. De volledige wensen zijn
verwerkt in de requirements hieronder.

**Bronnen**: `docs/requirements.docx` NFR-03 (eenvoudige taal) en de bevindingen van testers in de gebruikerstest.

**Indeling**: elk onderdeel is één user story met eigen requirements. Geen story heeft een andere nodig; ze kunnen in
elke volgorde gebouwd, getest en opgeleverd worden.

| Onderdeel | User story | Requirements |
|-----------|------------|--------------|
| Quest koppelen | US1 | FR-001 t/m FR-011 |
| Nieuwe cursus | US2 | FR-012 t/m FR-016 |
| Inlogscherm | US3 | FR-018 t/m FR-020 |
| Organisatie aanmaken en wijzigen | US4 | FR-021 t/m FR-027 |

**Past eerder gedrag aan**:

| Feature | Onderdeel | Wat verandert |
|---------|-----------|---------------|
| 005 | FR-028 | Een nieuwe cursus begint leeg in plaats van met het voorbeeld van één vraag en twee videoblokken. |
| 013 | FR-001 | De QR-code staat boven de koppelcode in plaats van ernaast of eronder. |
| 013 | FR-006, FR-012 | De knop "Kopiëren" vervalt. |
| 013 | FR-007 | De zin over het inloggen krijgt een nieuwe tekst, zonder "CMS". |
| 017 | FR-040 | Alleen het woord "CMS" verdwijnt uit het blok over casten; de rest blijft gelijk. |

Bij het bouwen van een onderdeel worden de genoemde eisen in die specs aangepast, met "gewijzigd door spec 025".

## Begrippen

- **Koppelcode**: de code waarmee een Quest aan een organisatie gekoppeld wordt. Niet de organisatiecode.
- **Organisatiecode**: de code waarmee een organisatie inlogt op de website.
- **Breed scherm**: een venster van minstens 1024 pixels breed. Alles daaronder is een **smal scherm**.
- **Gewoon laptopscherm**: een scherm van 1366 × 768 pixels op standaardzoom, met ongeveer 1366 × 650 pixels zichtbaar
  voor de pagina.
- **Castuitleg**: het bestaande uitklapbare blok "Beeld van de Quest op het schoolscherm" op de pagina "Quest koppelen".

## Clarifications

### Session 2026-12-23

- Q: Waar staat de waarschuwing over het doorgeven bij een bestaande organisatie? → A: Boven beide knoppen: "Opslaan" en
  "Wachtwoord instellen" (FR-026).
- Feedback na het bekijken van het resultaat (2026-12-23): de tip op het inlogscherm verdwijnt (FR-017); de beheerderslogin
  krijgt dezelfde knop terug naar het inlogscherm voor organisaties (FR-018); de namen in de hint op het canvas zijn knoppen
  die het blok toevoegen (FR-013); "Uitloggen" wordt neutraal (FR-030).
- Bovenbalk: een hele balk in de hoofdkleur is te fel en een witte balk is te kaal. Gekozen: de balk in de tweede kleur, met
  schuine vlakken in de hoofdkleur bij het logo en bij het actieve menu-item (FR-029).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Een Quest koppelen met de QR-code (Priority: P1)

Een docent opent "Quest koppelen" en ziet meteen de QR-code en de uitleg naast elkaar. De eerste stap zegt dat de docent
de QR-code scant. Alleen als dat niet kan, typt de docent de koppelcode in.

**Why this priority**: zonder gekoppelde Quest kan een organisatie geen cursussen gebruiken. Testers kozen nu de lastige
weg en misten de uitleg.

**Independent Test**: open "Quest koppelen" op een gewoon laptopscherm en op een telefoonbreedte. Controleer de indeling,
de volgorde van de stappen en de teksten, en maak een nieuwe koppelcode.

**Acceptance Scenarios**:

1. **Given** een breed scherm, **When** de docent "Quest koppelen" opent, **Then** staat links de QR-code met daaronder de
   koppelcode, en rechts de uitleg.
2. **Given** een smal scherm, **When** de docent de pagina opent, **Then** staan onder elkaar: QR-code, koppelcode, uitleg.
3. **Given** een gewoon laptopscherm, **When** de pagina geladen is, **Then** zijn de hele QR-code, de koppelcode en de hele
   uitleg zichtbaar zonder te scrollen.
4. **Given** de uitleg, **When** de docent de stappen leest, **Then** is de QR-code scannen de eerste stap en staat de
   code intypen erna als alternatief.
5. **Given** de pagina, **When** de docent bij de koppelcode kijkt, **Then** staat daar "Met deze code log je niet in op
   deze website." en is er geen knop "Kopiëren".
6. **Given** de pagina met de castuitleg uitgeklapt, **When** de docent alle tekst leest, **Then** komt het woord "CMS"
   nergens voor.
7. **Given** de pagina, **When** de docent "Nieuwe koppelcode maken" kiest en bevestigt, **Then** tonen de QR-code en de
   koppelcode direct de nieuwe code, met dezelfde bevestiging en melding als nu.

---

### User Story 2 - Beginnen met een lege cursus (Priority: P2)

Een docent maakt een nieuwe cursus en krijgt een leeg canvas. Een korte hint vertelt met welke knoppen de docent begint.

**Why this priority**: elke docent begint hier. Het voorbeeld verwarde testers, maar hield hen niet tegen.

**Independent Test**: maak een nieuwe cursus, controleer dat het canvas leeg is en de hint toont, en voeg een blok toe.

**Acceptance Scenarios**:

1. **Given** de cursusbibliotheek, **When** de docent een nieuwe cursus maakt, **Then** opent de editor zonder blokken en
   staat op het canvas een hint die "+ Videoblok" en "+ Vraagblok" noemt.
2. **Given** een leeg canvas met de hint, **When** de docent een videoblok of vraagblok toevoegt, **Then** verdwijnt de
   hint en is dat blok het startonderdeel.
3. **Given** een cursus met één blok, **When** de docent dat blok verwijdert, **Then** staat de hint er weer.
4. **Given** een cursus die vóór deze wijziging met het voorbeeld is gemaakt, **When** de docent hem opent, **Then** is de
   inhoud ongewijzigd.

---

### User Story 3 - Weten hoe je inlogt (Priority: P2)

Een beheerder ziet op het inlogscherm meteen de knop naar de beheerderslogin. Wie daar verkeerd zit, gaat met dezelfde soort
knop terug.

**Why this priority**: iedereen komt langs dit scherm. Testers twijfelden, maar het inloggen zelf werkt.

**Independent Test**: open het inlogscherm, ga met de knop naar de beheerderslogin en terug, en log op beide schermen in.

**Acceptance Scenarios**:

1. **Given** het inlogscherm voor organisaties, **When** het opent, **Then** staat er geen uitleg over accounts.
2. **Given** hetzelfde scherm, **When** een beheerder kijkt, **Then** is er een knop met een beheerdericoon en de tekst
   "Beheerder? Log hier in", die minder opvalt dan "Inloggen".
3. **Given** het inlogscherm, **When** de beheerder op die knop klikt, **Then** opent de bestaande beheerderslogin, met
   daar de knop "Organisatie? Log hier in" om terug te gaan.
4. **Given** ingevulde inloggegevens, **When** de docent op Enter drukt, **Then** logt de docent in als organisatie, net
   als nu.

---

### User Story 4 - Een organisatie aanmaken of wijzigen zonder fouten (Priority: P3)

Een beheerder controleert het ingetypte wachtwoord met een oogje. Vóór het opslaan ziet de beheerder een opvallende
waarschuwing dat hij of zij de gegevens zelf moet doorgeven.

**Why this priority**: weinig mensen gebruiken dit scherm, maar een gemiste waarschuwing betekent dat een organisatie
niet kan inloggen.

**Independent Test**: maak een organisatie aan en wijzig er een. Toon en verberg het wachtwoord en controleer het vak met de
waarschuwing op beide schermen.

**Acceptance Scenarios**:

1. **Given** het formulier voor een nieuwe organisatie, **When** de beheerder een wachtwoord typt, **Then** is het verborgen.
2. **Given** een ingetypt wachtwoord, **When** de beheerder op het oogje klikt, **Then** is het leesbaar; na nog een klik is
   het weer verborgen. De ingetypte tekst verandert niet.
3. **Given** een bestaande organisatie, **When** de beheerder haar opent, **Then** is het veld "Nieuw wachtwoord" leeg en is
   het huidige wachtwoord nergens te zien, ook niet na een klik op het oogje.
4. **Given** het formulier voor een nieuwe organisatie, **When** de beheerder naar "Aanmaken" gaat, **Then** staat daar direct
   boven een vak met een rode rand, een waarschuwingsicoon en de tekst "Geef de organisatiecode en het wachtwoord zelf door
   aan de organisatie."
5. **Given** het formulier voor een bestaande organisatie, **When** de beheerder naar "Opslaan" gaat, **Then** staat hetzelfde
   vak direct boven die knop.
6. **Given** het blok "Wachtwoord opnieuw instellen" bij een bestaande organisatie, **When** de beheerder naar "Wachtwoord
   instellen" gaat, **Then** staat hetzelfde vak ook direct boven die knop.

---

### Edge Cases

**Quest koppelen**

- **Koppelcode niet geladen**: de bestaande foutmelding staat op de plek van de QR-code en de koppelcode; de uitleg blijft
  zichtbaar.
- **QR-code kan niet gemaakt worden**: de bestaande melding staat op de plek van de QR-code; de koppelcode blijft zichtbaar.
- **Nieuwe koppelcode maken mislukt**: de huidige QR-code en koppelcode blijven staan, met de bestaande foutmelding.
- **Link naar de castuitleg** (vanuit "Klassikale les"): opent de pagina nog steeds met de castuitleg uitgeklapt en in beeld.
- **Heel smal scherm of ingezoomd**: niets valt buiten beeld aan de zijkant; naar beneden scrollen mag dan wel.

**Nieuwe cursus**

- **Publiceren van een lege cursus**: kan niet. De bestaande controle meldt "Voeg een onderdeel toe".
- **Lege cursus sluiten en later openen**: de cursus blijft bestaan en toont de hint opnieuw.
- **Ongedaan maken**: komt een verwijderd blok terug, dan verdwijnt de hint; wordt het canvas weer leeg, dan komt hij terug.
- **Kopie van een cursus**: houdt de inhoud van het origineel en begint dus niet leeg.

**Inlogscherm**

- **Melding op het scherm** ("Je sessie is verlopen" of een inlogfout): de knop blijft staan.
- **Smal scherm**: de tekst van de knop blijft helemaal leesbaar.

**Organisatie**

- **Foutmelding na opslaan**: het ingetypte wachtwoord en de keuze voor tonen of verbergen blijven staan.
- **Nieuw wachtwoord ingesteld**: het veld is daarna leeg en weer verborgen.

## Requirements *(mandatory)*

### Functional Requirements

**Onderdeel 1: Quest koppelen (US1)**

- **FR-001**: Op een breed scherm MUST de pagina twee kolommen tonen: links de QR-code met daaronder de koppelcode, rechts
  de uitleg.
- **FR-002**: Op een smal scherm MUST alles onder elkaar staan, in deze volgorde: QR-code, koppelcode, uitleg.
- **FR-003**: Op een gewoon laptopscherm MUST de hele QR-code, de koppelcode en de hele uitleg zichtbaar zijn zonder
  scrollen. De castuitleg hoort hier niet bij en MUST onder deze onderdelen staan.
- **FR-004**: De QR-code MUST minstens zo groot blijven als spec 013 FR-005 eist (ongeveer 8 cm breed), zodat scannen blijft
  werken.
- **FR-005**: QR-code scannen MUST de eerste genummerde stap van de uitleg zijn. De app LifeGuard VR openen hoort bij die
  stap. De koppelcode intypen MUST daarna staan, herkenbaar als alternatief.
- **FR-006**: De uitleg MUST blijven zeggen wat koppelen is, dat scannen alleen op een Quest 3 of Quest 3S kan, en dat de
  code intypen ook op een Quest 2 werkt. De knopnaam "QR-code scannen" MUST gelijk blijven aan die in de Quest-app.
- **FR-007**: Verwijzingen in de uitleg naar de plek van de code (nu "hieronder") MUST kloppen op brede en smalle schermen.
- **FR-008**: Bij de koppelcode MUST staan: "Met deze code log je niet in op deze website." Deze zin vervangt "Dit is niet
  de code waarmee je inlogt in het CMS."
- **FR-009**: Het woord "CMS" MUST NOT op de pagina staan, ook niet in de castuitleg, meldingen of bevestigingen.
- **FR-010**: De knop "Kopiëren" MUST verdwijnen. De koppelcode MUST gewone, leesbare tekst blijven.
- **FR-011**: "Nieuwe koppelcode maken" MUST blijven werken zoals nu, met dezelfde bevestiging, meldingen en gevolgen.

**Onderdeel 2: Nieuwe cursus (US2)**

- **FR-012**: Een nieuwe cursus MUST zonder blokken beginnen. Naam en beschrijving invullen blijft zoals nu.
- **FR-013**: Op een canvas zonder blokken MUST een korte hint staan: "Begin met + Videoblok of + Vraagblok" De namen MUST
  gelijk zijn aan die op de knoppen. De twee namen in de hint MUST zelf knoppen zijn, die hetzelfde doen als de knoppen
  linksonder.
- **FR-014**: De hint MUST er staan zolang de cursus geen blokken heeft, en verdwijnen zodra er een blok is.
- **FR-015**: De hint MUST NOT in de weg zitten: alle knoppen en het canvas blijven bruikbaar.
- **FR-016**: Bestaande cursussen MUST NOT veranderen, ook niet als het voorbeeld er nog in staat.

**Onderdeel 3: Inlogscherm (US3)**

- **FR-017**: Vervallen na feedback: de tip over het account van de organisatie komt niet op het inlogscherm.
- **FR-018**: De link "Inloggen als beheerder" MUST een knop worden met een beheerdericoon en de tekst "Beheerder? Log hier
  in". De knop opent de bestaande beheerderslogin. Daar MUST een knop in dezelfde stijl staan, met een gebouw als icoon en de
  tekst "Organisatie? Log hier in", die teruggaat.
- **FR-019**: De beheerdersknop MUST herkenbaar zijn als knop, maar minder opvallen dan "Inloggen": "Inloggen" is de enige
  knop met een gevulde hoofdkleur en staat boven de beheerdersknop.
- **FR-020**: Het inloggen zelf MUST NOT veranderen: velden, controles, foutmeldingen, sessies en de pagina waar iemand na
  het inloggen uitkomt blijven gelijk.

**Onderdeel 4: Organisatie aanmaken en wijzigen (US4)**

- **FR-021**: Het veld "Wachtwoord" bij een nieuwe organisatie en het veld "Nieuw wachtwoord" bij een bestaande organisatie
  MUST een oogje krijgen dat het ingetypte wachtwoord toont en verbergt.
- **FR-022**: Het wachtwoord MUST standaard verborgen zijn, elke keer dat het formulier opent en nadat een nieuw wachtwoord
  is ingesteld.
- **FR-023**: Een opgeslagen wachtwoord MUST NOT getoond of opgehaald worden (spec 001 FR-013). Het oogje toont alleen wat
  de beheerder zelf net heeft ingetypt.
- **FR-024**: Het oogje MUST werken en eruitzien zoals op de inlogschermen, ook met het toetsenbord en een schermlezer, en
  MUST NOT het formulier versturen.
- **FR-025**: De tekst "Geef de organisatiecode en het wachtwoord zelf door aan de organisatie." MUST in een apart vak staan
  met een rode waarschuwingsrand en een waarschuwingsicoon.
- **FR-026**: Dit vak MUST altijd zichtbaar zijn, direct boven "Aanmaken" bij een nieuwe organisatie, en bij een bestaande
  organisatie alleen direct boven "Wachtwoord instellen", met dezelfde tekst (gewijzigd door spec 026).
- **FR-027**: De huidige zin over het doorgeven onder het wachtwoordveld MUST verdwijnen, zodat de boodschap alleen nog in
  het vak staat. "Minimaal 10 tekens." blijft.

**Onderdeel 5: Bovenbalk (na feedback)**

- **FR-029**: De bovenbalk MUST de tweede kleur van de huisstijl hebben. Het logo met de naam en het actieve menu-item MUST
  op een schuin vlak in de hoofdkleur staan. Is het eerste item actief, dan lopen die twee door als één vlak. De kleuren zijn
  precies zoals de organisatie ze koos. De beheeromgeving heeft dezelfde balk in de standaardkleuren; het menu op een smal
  scherm heeft dezelfde kleuren.
- **FR-030**: "Uitloggen" MUST een neutrale knop zijn, zonder huisstijlkleur.

**Algemeen**

- **FR-028**: Elk onderdeel MUST apart gebouwd en getest kunnen worden; de taken MUST per onderdeel gegroepeerd zijn.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Op een gewoon laptopscherm is 100% van de QR-code, de koppelcode en de uitleg zichtbaar zonder scrollen.
- **SC-002**: Bij een nieuwe test met een Quest 3 of 3S kiest minstens 4 van de 5 testers uit zichzelf voor de QR-code.
- **SC-003**: Het woord "CMS" komt 0 keer voor in de tekst van de pagina "Quest koppelen".
- **SC-004**: Minstens 4 van de 5 testers voegt in een nieuwe cursus binnen 30 seconden het eerste blok toe, zonder hulp.
- **SC-005**: Vervallen, samen met FR-017.
- **SC-006**: Een beheerder vindt de beheerderslogin vanaf het inlogscherm binnen 5 seconden.
- **SC-007**: Minstens 4 van de 5 beheerders kan na het aanmaken van een organisatie zeggen dat zij de gegevens zelf moeten
  doorgeven.
- **SC-008**: Inloggen, een nieuwe koppelcode maken en een organisatie opslaan geven dezelfde resultaten als voor deze
  wijziging.

## Assumptions

- **Castuitleg**: blijft op de pagina, onder de twee kolommen. De wens "zonder scrollen" geldt er niet voor.
- **"CMS" in de titel van het browsertabblad**: hoort niet bij de tekst van de pagina en geldt voor de hele website; die
  blijft gelijk. Ook "CMS" op andere pagina's blijft staan.
- **"Nieuwe koppelcode maken"**: hoort bij de koppelcode in de linkerkolom, maar hoeft op een gewoon laptopscherm niet zonder
  scrollen zichtbaar te zijn.
- **Exacte hinttekst op het canvas**: er was geen vaste tekst gevraagd; FR-013 legt een voorstel vast.
- **Testgegevens**: testcursussen die met opzet inhoud hebben, houden die. Bestaande tests die uitgaan van het voorbeeld in
  een nieuwe cursus moeten aangepast worden.

**Buiten scope**: de app op de Quest, de inhoud van de QR-code, het koppelen zelf, de rechten en regels voor wachtwoorden, en
andere pagina's dan de genoemde.
