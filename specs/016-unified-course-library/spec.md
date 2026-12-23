# Feature Specification: Eén cursusbibliotheek – menu en cursuspagina's samenvoegen

**Feature Branch**: `Development` (spec-map: `specs/016-unified-course-library`)

**Created**: 2026-12-08

**Status**: Draft

**Input**: User description: "Spec 016: Eén cursusbibliotheek – menu en cursuspagina's samenvoegen. In de
menubalk staan nu Cursussen, Cursusbibliotheek, Video's, Huisstijl, Quest koppelen. "Video's" wordt
"Videobibliotheek"; "Cursussen" verdwijnt uit het menu en alles komt in de Cursusbibliotheek, met een
duidelijke indeling in eigen cursussen (met eigen kopieën), overgenomen cursussen en de gedeelde cursussen om
over te nemen. Erbij: (1) drie tabbladen met aantallen, het tabblad in de link; (2) oude links naar
/courses blijven werken, de editor blijft waar hij is; (3) dezelfde kaart (spec 015) ook voor de gedeelde
cursussen; (4) 'Al overgenomen' met 'Bekijken' bij een gedeelde cursus die je al hebt; (5) lege tabbladen
die verder helpen; (6) zoeken en filters op elk tabblad, bij eigen cursussen ook op status; (7) een melding
op het tabblad Overgenomen bij een nieuwe versie; (8) laatste tabblad en filters onthouden tijdens de
sessie; (9) de menubalk past op een smal scherm. Gedrag (klikken, nieuwe cursus, verwijderen, sortering,
laden, fouten, kaart en huisstijl van spec 015) blijft hetzelfde. Niet: Huisstijl en Quest koppelen
samenvoegen, eigen cursussen voor andere organisaties tonen, alleen-lezen inhoud van een gedeelde cursus,
de videobibliotheek zelf, de Quest-API, de editor en het beheer. Succescriteria: alles op één pagina met de
drie groepen en hun aantallen in één oogopslag; menubalk past op 375 px; oude links werken."

**Bronnen**: `docs/Requirements.docx` FR-12 (delen en overnemen), NFR-03 (eenvoudige taal, docenten zonder
technische kennis). Bouwt voort op feature 004 (cursusoverzicht, nieuwe cursus, verwijderen), feature 006
(publicatiestatus), feature 009 (cursusbibliotheek: zoeken, filteren, sorteren, het cursusvenster),
feature 010 (overgenomen cursussen, het venster van een overgenomen cursus, de teller van nieuwe versies in
het menu), feature 011 (eigen kopie), feature 012 (360° en plat) en feature 015 (de kaart, de
NRZ-huisstijl). `docs/backlog.md`: "Eigen cursussen in de cursusbibliotheek tonen, apart van de rest" (raakt
deze spec, zie Aannames).

## Begrippen

- **Cursusbibliotheek**: na deze feature de ene pagina voor alle cursussen van een organisatie en voor de
  cursussen die andere organisaties delen. Ze vervangt de pagina "Cursussen".
- **Tabblad**: een van de drie delen van de cursusbibliotheek:
  - **Mijn cursussen**: de eigen cursussen en eigen kopieën (wat nu op "Cursussen" bovenaan staat);
  - **Overgenomen**: de overgenomen cursussen (wat nu op "Cursussen" onder "Overgenomen cursussen" staat);
  - **Ontdekken**: de cursussen die andere organisaties delen en die je kunt overnemen (wat nu de
    cursusbibliotheek is).
- **Kaart**: de weergave van één cursus uit feature 015.
- **Al overgenomen**: een gedeelde cursus waarvan de organisatie op dit moment een overgenomen cursus heeft.
- **Sessie**: de tijd dat de docent is ingelogd in hetzelfde browsertabblad.

## Clarifications

### Session 2026-12-08

- Q: Moeten de eigen cursussen die de organisatie deelt ook in "Ontdekken" staan, of alleen in "Mijn
  cursussen"? → A: Alleen in "Mijn cursussen"; "Ontdekken" toont alleen cursussen van andere organisaties
  (FR-008, Edge Cases).
- Q: Hoe moet de menubalk werken op een smal scherm? → A: Een menuknop (☰) die de menu-items en
  "Uitloggen" onder elkaar openklapt; logo, naam en teller blijven zichtbaar (User Story 8, FR-025).
- Q: Wat gebeurt er in "Ontdekken" met gedeelde cursussen die de organisatie al heeft overgenomen? → A:
  Ze blijven op hun gewone plek in de lijst met "Al overgenomen" en "Bekijken", en tellen mee in het
  aantal van "Ontdekken" (FR-013).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Alle cursussen op één pagina, in drie tabbladen (Priority: P1)

Een docent klikt in het menu op "Cursusbibliotheek" en ziet drie tabbladen: "Mijn cursussen", "Overgenomen"
en "Ontdekken", elk met het aantal cursussen erachter als klein label (zonder haakjes). Het menu heeft geen apart item "Cursussen" meer. Alles
wat nu op de pagina "Cursussen" kan, kan nu in de tabbladen "Mijn cursussen" en "Overgenomen": een cursus
openen, een nieuwe cursus maken, een cursus verwijderen, de meldingen van overgenomen cursussen zien. Het
tabblad "Ontdekken" doet wat de cursusbibliotheek nu doet.

**Why this priority**: dit is de kern van de vraag: één plek voor alle cursussen, met een duidelijke
indeling. Zonder dit is er niets.

**Independent Test**: log in als organisatie met een eigen cursus, een eigen kopie en een overgenomen
cursus, terwijl een andere organisatie twee cursussen deelt; open de Cursusbibliotheek en controleer de drie
tabbladen, hun aantallen en wat erin staat.

**Acceptance Scenarios**:

1. **Given** een ingelogde docent, **When** hij naar de menubalk kijkt, **Then** staan er precies
   "Cursusbibliotheek", "Videobibliotheek", "Huisstijl" en "Quest koppelen", in die volgorde.
2. **Given** een organisatie met 2 eigen cursussen, 1 eigen kopie, 1 overgenomen cursus en 4 gedeelde
   cursussen van anderen, **When** de docent de Cursusbibliotheek opent, **Then** ziet hij de tabbladen
   "Mijn cursussen" met aantal 3, "Overgenomen" met 1 en "Ontdekken" met 4, en staat "Mijn cursussen" open.
3. **Given** het tabblad "Mijn cursussen", **When** de docent op een eigen cursus of eigen kopie klikt,
   **Then** opent de editor, zoals nu.
4. **Given** het tabblad "Mijn cursussen", **When** de docent op "Nieuwe cursus" klikt, **Then** opent
   hetzelfde venster als nu en na aanmaken de editor.
5. **Given** het tabblad "Mijn cursussen", **When** de docent een cursus verwijdert, **Then** krijgt hij
   dezelfde bevestiging als nu en daalt het aantal op het tabblad met één.
6. **Given** het tabblad "Overgenomen", **When** de docent op een overgenomen cursus klikt, **Then** opent
   het venster van de overgenomen cursus, zoals nu.
7. **Given** het tabblad "Ontdekken", **When** de docent een cursus opent en "Toevoegen aan mijn
   organisatie" kiest, **Then** gebeurt dat zoals nu, en staat de cursus daarna ook in "Overgenomen" met
   het aantal één hoger, zonder de pagina te herladen.
8. **Given** een eigen cursus die twee andere organisaties hebben overgenomen, **When** de docent de kaart
   in "Mijn cursussen" bekijkt, **Then** staat er "Overgenomen door 2 organisaties", en ziet hij de namen
   van die organisaties als hij de muis erop houdt of een schermlezer gebruikt.
9. **Given** de pagina "Videobibliotheek", **When** de docent hem opent, **Then** heet het menu-item en de
   kop van de pagina "Videobibliotheek"; de pagina werkt verder zoals nu.

---

### User Story 2 - Tabblad in de link, oude links blijven werken (Priority: P1)

Het gekozen tabblad staat in de link van de pagina. De terugknop van de browser brengt de docent terug naar
het vorige tabblad, een bladwijzer opent het juiste tabblad, en een link (bijvoorbeeld uit een melding) kan
naar een tabblad wijzen. Wie een oude link of bladwijzer naar de pagina "Cursussen" gebruikt, komt in het
tabblad "Mijn cursussen". De editor van een cursus blijft op zijn eigen link.

**Why this priority**: zonder dit breken bladwijzers, de terugknop uit de editor en de bestaande links in de
applicatie; dat zou het samenvoegen slechter maken dan nu.

**Independent Test**: open elk tabblad via zijn link, gebruik de terugknop na wisselen van tabblad, en open
de oude link naar "Cursussen".

**Acceptance Scenarios**:

1. **Given** de docent staat op "Mijn cursussen", **When** hij op "Ontdekken" klikt en daarna op de
   terugknop van de browser, **Then** staat hij weer op "Mijn cursussen".
2. **Given** een link naar het tabblad "Overgenomen", **When** de docent die opent (ook na opnieuw
   inloggen), **Then** staat dat tabblad open.
3. **Given** een oude link of bladwijzer naar de pagina "Cursussen", **When** de docent die opent, **Then**
   staat hij in de Cursusbibliotheek op "Mijn cursussen".
4. **Given** een link naar de editor van een cursus, **When** de docent die opent, **Then** opent de editor
   zoals nu; met "terug" uit de editor komt hij in de Cursusbibliotheek.
5. **Given** een link met een onbekend tabblad, **When** de docent die opent, **Then** staat "Mijn
   cursussen" open, zonder foutmelding.
6. **Given** de startpagina na inloggen, **When** de docent inlogt, **Then** komt hij in de
   Cursusbibliotheek op "Mijn cursussen" (nu: de pagina "Cursussen").

---

### User Story 3 - Dezelfde kaart in Ontdekken, met "Al overgenomen" (Priority: P2)

In "Ontdekken" staat elke gedeelde cursus in dezelfde kaart als in de andere tabbladen (feature 015):
thumbnail met naam en herkomst, logo van de eigenaar, het aantal video's en vragen (zonder versie en datum;
gewijzigd door spec 024), en de beschrijving. Een cursus die de organisatie al heeft overgenomen, toont
"Al overgenomen" met een knop "Bekijken", die naar die cursus in "Overgenomen" gaat. Zo neemt niemand per
ongeluk een cursus twee keer over.

**Why this priority**: maakt de pagina rustig en eenduidig (NFR-03) en voorkomt een vergissing, maar de
samenvoeging werkt ook zonder.

**Independent Test**: deel een cursus vanuit organisatie A, neem hem over in B, en bekijk de kaart van die
cursus en van een andere gedeelde cursus in "Ontdekken" van B.

**Acceptance Scenarios**:

1. **Given** het tabblad "Ontdekken", **When** de docent ernaar kijkt, **Then** heeft elke gedeelde cursus
   dezelfde kaartindeling en hoogte als de kaarten in "Mijn cursussen" en "Overgenomen", met als herkomst
   "Gedeeld door <organisatie>" en het logo van die organisatie.
2. **Given** een gedeelde cursus die de organisatie al heeft overgenomen, **When** de docent de kaart
   bekijkt, **Then** staat er "Al overgenomen" en een knop "Bekijken".
3. **Given** die kaart, **When** de docent op "Bekijken" klikt, **Then** staat het tabblad "Overgenomen"
   open en opent het venster van die overgenomen cursus.
4. **Given** een gedeelde cursus die de organisatie nog niet heeft, **When** de docent op de kaart klikt,
   **Then** opent het cursusvenster van de bibliotheek zoals nu, met "Toevoegen aan mijn organisatie".
5. **Given** een kaart in "Ontdekken", **When** de docent op de naam van de eigenaar klikt (of het
   bijbehorende filter kiest), **Then** filtert de lijst op die organisatie, zoals nu.

---

### User Story 4 - Zoeken en filteren in elk tabblad (Priority: P2)

Elk tabblad heeft een zoekveld en filters die bij dat tabblad passen. In "Mijn cursussen" kan de docent ook
filteren op status: Concept, Gepubliceerd of Gepubliceerd met wijzigingen die nog niet gepubliceerd zijn.

**Why this priority**: met alle cursussen op één pagina worden de lijsten langer; zoeken en filteren
houden ze bruikbaar.

**Independent Test**: maak in elk tabblad cursussen met verschillende namen, soorten video en statussen;
zoek en filter, en controleer wat er overblijft.

**Acceptance Scenarios**:

1. **Given** een tabblad, **When** de docent een zoekterm typt, **Then** blijven alleen de cursussen over
   waarvan de naam, de beschrijving of (in "Overgenomen" en "Ontdekken") de naam van de eigenaar de
   zoekterm bevat, zonder onderscheid tussen hoofd- en kleine letters.
2. **Given** een tabblad, **When** de docent kiest voor "360°" of "Plat", **Then** blijven alleen de
   cursussen van die soort over (zoals in feature 012).
3. **Given** "Mijn cursussen", **When** de docent filtert op "Concept", "Gepubliceerd" of "Gepubliceerd
   met wijzigingen", **Then** blijven alleen de cursussen met die status over; "Gepubliceerd" toont alleen
   cursussen zonder ongepubliceerde wijzigingen.
4. **Given** "Overgenomen" of "Ontdekken", **When** de docent op een organisatie filtert, **Then** blijven
   alleen de cursussen van die organisatie over, met een knop om dat filter te wissen.
5. **Given** een zoekterm of filter zonder resultaten, **When** de lijst leeg is, **Then** staat er "Geen
   cursussen gevonden" met een knop "Zoekterm en filters wissen".
6. **Given** filters in één tabblad, **When** de docent naar een ander tabblad gaat, **Then** gelden die
   filters daar niet; elk tabblad heeft zijn eigen zoekterm en filters.
7. **Given** een zoekterm of filter, **When** de docent naar de tabbladen kijkt, **Then** blijven de
   aantallen op de tabbladen het totaal van dat tabblad; boven de gefilterde lijst staat hoeveel er
   overblijven ("3 van 12 cursussen").

---

### User Story 5 - Lege tabbladen die verder helpen (Priority: P2)

Een tabblad zonder cursussen zegt wat de docent kan doen, met een knop die hem verder helpt.

**Why this priority**: een nieuwe organisatie begint met lege tabbladen; zonder hulp weet een docent
zonder technische kennis niet waar te beginnen (NFR-03).

**Independent Test**: log in met een nieuwe organisatie zonder cursussen en zonder gedeelde cursussen;
bekijk de drie tabbladen en klik op de knoppen.

**Acceptance Scenarios**:

1. **Given** "Mijn cursussen" zonder cursussen, **When** de docent het opent, **Then** staat er "Er zijn
   nog geen eigen cursussen." met de knoppen "Nieuwe cursus" (opent het venster voor een nieuwe cursus) en
   "Ontdek cursussen" (opent "Ontdekken").
2. **Given** "Overgenomen" zonder cursussen, **When** de docent het opent, **Then** staat er "Je hebt nog
   geen cursussen van andere organisaties overgenomen." met de knop "Ontdek cursussen".
3. **Given** "Ontdekken" zonder gedeelde cursussen van anderen, **When** de docent het opent, **Then**
   staat er "Er zijn nog geen cursussen die andere organisaties delen."
4. **Given** een tabblad dat niet kon laden, **When** de docent het opent, **Then** staat er een
   foutmelding met "Opnieuw", zoals nu; de andere tabbladen werken gewoon.

---

### User Story 6 - Melding bij een nieuwe versie op het tabblad (Priority: P2)

Heeft een overgenomen cursus een nieuwe versie of een andere melding die nu in het menu geteld wordt
(feature 010), dan staat die teller op het menu-item "Cursusbibliotheek" en op het tabblad "Overgenomen".

**Why this priority**: zonder dit is de bestaande teller van feature 010 kwijt (die stond op "Cursussen"),
en weet de docent niet in welk tabblad hij moet kijken.

**Independent Test**: publiceer bij organisatie A een nieuwe versie van een cursus die B heeft overgenomen,
en kijk bij B naar het menu en de tabbladen.

**Acceptance Scenarios**:

1. **Given** één overgenomen cursus met een nieuwe versie, **When** de docent naar het menu kijkt, **Then**
   staat bij "Cursusbibliotheek" de teller "1", met dezelfde tekst voor schermlezers als nu.
2. **Given** dezelfde situatie, **When** de docent de Cursusbibliotheek opent, **Then** staat de teller
   "1" ook op het tabblad "Overgenomen".
3. **Given** de docent handelt de melding af zoals in feature 010, **When** de melding verdwijnt, **Then**
   verdwijnt de teller op het menu en op het tabblad tegelijk.
4. **Given** geen meldingen, **When** de docent kijkt, **Then** staat er nergens een teller.

---

### User Story 7 - Laatste keuze onthouden (Priority: P3)

De cursusbibliotheek onthoudt tijdens de sessie welk tabblad de docent het laatst open had en welke
zoekterm en filters hij per tabblad gebruikte. Komt hij terug uit de editor of van een andere pagina in het
menu, dan staat alles weer zoals hij het verliet.

**Why this priority**: prettig bij het werken aan meerdere cursussen achter elkaar, maar de pagina werkt
ook zonder.

**Independent Test**: kies "Overgenomen" met een zoekterm, ga naar de Videobibliotheek en weer terug; open
vanuit "Mijn cursussen" met een statusfilter een cursus in de editor en ga terug.

**Acceptance Scenarios**:

1. **Given** de docent stond op "Overgenomen" met een zoekterm, **When** hij via het menu naar een andere
   pagina gaat en terug op "Cursusbibliotheek" klikt, **Then** staat "Overgenomen" open met dezelfde
   zoekterm.
2. **Given** de docent opende een cursus vanuit "Mijn cursussen" met een statusfilter, **When** hij terug
   gaat uit de editor, **Then** staat "Mijn cursussen" open met hetzelfde filter.
3. **Given** een link met een tabblad erin, **When** de docent die opent, **Then** wint het tabblad uit de
   link van het onthouden tabblad.
4. **Given** de docent logt uit en weer in, **When** hij de Cursusbibliotheek opent, **Then** staat "Mijn
   cursussen" open zonder zoekterm of filters.

---

### User Story 8 - Menubalk op een smal scherm (Priority: P3)

Op een smal scherm (vanaf 375 px breed) past de menubalk binnen het scherm. Alle menu-items en "Uitloggen"
zijn bereikbaar, en de docent ziet op welke pagina hij is.

**Why this priority**: nu loopt de menubalk op 375 px buiten het scherm (gezien bij feature 015); de
pagina's zelf zijn al geschikt voor een smal scherm.

**Independent Test**: open elke pagina van de organisatie op 375 × 812 en 768 × 1024; controleer dat er
niet horizontaal gescrold kan worden en dat elk menu-item en "Uitloggen" met muis, aanraking en
toetsenbord te bereiken zijn.

**Acceptance Scenarios**:

1. **Given** een scherm van 375 px breed, **When** de docent een pagina opent, **Then** is de pagina niet
   breder dan het scherm en is de naam van de organisatie (afgekapt als die te lang is) zichtbaar.
2. **Given** een scherm van 375 px breed, **When** de docent naar de menubalk kijkt, **Then** ziet hij het
   logo, de naam van de organisatie, de teller van User Story 6 (als die er is) en een menuknop (☰).
3. **Given** die menuknop, **When** de docent erop klikt of tikt (of hem met het toetsenbord kiest),
   **Then** klapt een menu open met de vier menu-items en "Uitloggen" onder elkaar, met zichtbaar welk item
   actief is; een keuze sluit het menu, net als Escape, nog eens op de knop klikken of buiten het menu
   klikken.
4. **Given** een scherm van 1280 px breed, **When** de docent kijkt, **Then** ziet de menubalk eruit zoals
   nu, met de nieuwe namen en zonder menuknop.

---

### Edge Cases

- **Gedeelde cursus waarvan de organisatie een eigen kopie heeft** (feature 011): na "Aanpassen" is de
  overgenomen cursus een eigen kopie geworden. In "Ontdekken" telt die cursus dan niet als "Al
  overgenomen"; de docent kan hem opnieuw overnemen, zoals nu.
- **Overgenomen cursus die de eigenaar niet meer deelt of heeft verwijderd** (feature 010): blijft in
  "Overgenomen" met de bestaande melding, en staat niet in "Ontdekken".
- **Eigen gedeelde cursussen** ("Algemeen" of "Selectief beschikbaar"): staan alleen in "Mijn cursussen",
  met hun beschikbaarheid op de kaart; niet in "Ontdekken" en niet in het aantal van "Ontdekken".
- **Overnemen terwijl het tabblad "Overgenomen" al geladen is**: na "Toevoegen aan mijn organisatie" in
  "Ontdekken" staan de nieuwe cursus in "Overgenomen" en het aantal op het tabblad direct goed, zonder
  herladen.
- **Gedeelde cursus verdwijnt terwijl de docent kijkt** (niet meer gedeeld, verwijderd): bij openen de
  bestaande melding "Deze cursus is niet meer beschikbaar." en de cursus verdwijnt uit de lijst en het
  aantal, zoals nu.
- **Heel lange namen van organisaties en cursussen**: tabbladen en menu breken niet af buiten het scherm;
  de kaart kapt af zoals in feature 015.
- **Veel cursussen** (honderden in "Ontdekken"): de pagina blijft bruikbaar; zoeken en filteren gaan net zo
  snel als nu in de cursusbibliotheek.
- **Een tabblad laadt niet** (bijvoorbeeld de gedeelde cursussen): de andere twee tabbladen werken en tonen
  hun aantal; het tabblad dat niet laadde toont de foutmelding met "Opnieuw" en geen aantal.
- **De docent wisselt snel van tabblad terwijl er nog geladen wordt**: hij ziet "Cursussen laden…" in het
  tabblad dat nog laadt, nooit de inhoud van een ander tabblad.

## Requirements *(mandatory)*

### Functional Requirements

**Menu en pagina's**

- **FR-001**: De menubalk van een organisatie MOET bestaan uit "Cursusbibliotheek", "Videobibliotheek",
  "Huisstijl" en "Quest koppelen", in die volgorde. Het item "Cursussen" verdwijnt.
- **FR-002**: "Cursusbibliotheek" MOET actief (gemarkeerd) zijn op de cursusbibliotheek en in de editor
  van een cursus.
- **FR-003**: De pagina van de videobibliotheek MOET als kop "Videobibliotheek" hebben; verder verandert
  die pagina niet.
- **FR-004**: Na inloggen en bij het openen van de startpagina MOET de docent in de Cursusbibliotheek op
  "Mijn cursussen" komen.

**Tabbladen**

- **FR-005**: De Cursusbibliotheek MOET drie tabbladen hebben, in deze volgorde: "Mijn cursussen",
  "Overgenomen" en "Ontdekken". Elk tabblad toont achter zijn naam het totale aantal cursussen erin.
- **FR-006**: "Mijn cursussen" MOET de eigen cursussen en eigen kopieën tonen, met alles wat de pagina
  "Cursussen" daarvoor nu doet: sortering (laatst bewerkt eerst), openen in de editor, "Nieuwe cursus",
  verwijderen met dezelfde bevestiging, laden en foutmelding.
- **FR-007**: "Overgenomen" MOET de overgenomen cursussen tonen, met alles wat de pagina "Cursussen"
  daarvoor nu doet: sortering op naam, de meldingen (nieuwe versie, ingetrokken, nieuwere versie) en het
  venster van de overgenomen cursus.
- **FR-008**: "Ontdekken" MOET alleen de cursussen tonen die andere organisaties met deze organisatie delen
  (geen eigen cursussen, ook niet als ze gedeeld zijn), met
  alles wat de cursusbibliotheek nu doet: het cursusvenster, "Toevoegen aan mijn organisatie", zoeken,
  filteren op organisatie en soort video, en sorteren.
- **FR-009**: Elk tabblad MOET een eigen link hebben. Wisselen van tabblad MOET een stap in de
  browsergeschiedenis zijn, zodat de terugknop naar het vorige tabblad gaat. Een link met een onbekend of
  ontbrekend tabblad MOET "Mijn cursussen" openen (of het onthouden tabblad, FR-024).
- **FR-010**: Een oude link naar de pagina "Cursussen" MOET naar "Mijn cursussen" leiden. De link van de
  editor van een cursus MOET hetzelfde blijven.
- **FR-011**: Na overnemen in "Ontdekken" MOETEN de lijst en het aantal van "Overgenomen" direct
  bijgewerkt zijn; na verwijderen in "Mijn cursussen" het aantal van dat tabblad.

**Kaart en "Al overgenomen"**

- **FR-012** *(gewijzigd door spec 027: als herkomst alleen het icoon en de naam van de organisatie)*: Alle cursussen in de drie tabbladen MOETEN dezelfde kaart gebruiken (feature 015). Voor een
  gedeelde cursus in "Ontdekken": herkomst "Gedeeld door <organisatie>", het logo van die organisatie
  (anders het standaardlogo), het aantal video's en vragen, en de beschrijving. Versienummer, datum en
  "bewerkt" MUST NOT op de kaart staan (gewijzigd door spec 024, FR-018). Beschikbaarheid en verwijderen staan alleen bij eigen cursussen en kopieën.
- **FR-013**: Een gedeelde cursus die de organisatie op dit moment heeft overgenomen, MOET op de kaart "Al
  overgenomen" tonen, met een knop "Bekijken" die "Overgenomen" opent en daar het venster van die
  overgenomen cursus opent. Dit vervangt het label "Toegevoegd". Zo'n cursus blijft op zijn gewone plek in
  de lijst (dezelfde sortering) en telt mee in het aantal van "Ontdekken".
- **FR-014**: In "Ontdekken" MOET het klikken op de naam van de eigenaar blijven filteren op die
  organisatie (zoals de pil van de eigenaar nu doet).

**Zoeken en filteren**

- **FR-015**: Elk tabblad MOET een zoekveld hebben dat zoekt in de naam en de beschrijving van de cursus,
  en in "Overgenomen" en "Ontdekken" ook in de naam van de eigenaar; zonder onderscheid tussen hoofd- en
  kleine letters.
- **FR-016**: Elk tabblad MOET filteren op soort video: alle, "360°" of "Plat".
- **FR-017**: "Mijn cursussen" MOET filteren op status: alle, "Concept", "Gepubliceerd" (zonder
  ongepubliceerde wijzigingen) en "Gepubliceerd met wijzigingen".
- **FR-018**: "Overgenomen" en "Ontdekken" MOETEN filteren op organisatie (eigenaar), met een zichtbaar
  filter dat met één klik te wissen is.
- **FR-019**: Elk tabblad MOET zijn eigen zoekterm en filters hebben. Is er een zoekterm of filter
  actief, dan MOET boven de lijst staan hoeveel cursussen overblijven ("3 van 12 cursussen"); levert het
  niets op, dan "Geen cursussen gevonden" met de knop "Zoekterm en filters wissen". De aantallen op de
  tabbladen blijven het totaal.

**Lege tabbladen**

- **FR-020**: Een leeg tabblad MOET een uitleg met een knop tonen:
  - "Mijn cursussen": "Er zijn nog geen eigen cursussen." met "Nieuwe cursus" en "Ontdek cursussen";
  - "Overgenomen": "Je hebt nog geen cursussen van andere organisaties overgenomen." met "Ontdek
    cursussen";
  - "Ontdekken": "Er zijn nog geen cursussen die andere organisaties delen."

**Melding van nieuwe versies**

- **FR-021**: De teller van meldingen bij overgenomen cursussen (feature 010) MOET op het menu-item
  "Cursusbibliotheek" staan en op het tabblad "Overgenomen", met dezelfde tekst voor schermlezers als nu.
  Beide tellers MOETEN altijd hetzelfde getal tonen en verdwijnen bij 0.

**Onthouden**

- **FR-022**: De Cursusbibliotheek MOET tijdens de sessie onthouden welk tabblad het laatst open was, en
  per tabblad de zoekterm en filters.
- **FR-023**: Terugkomen in de Cursusbibliotheek (via het menu, de terugknop of "terug" uit de editor) MOET
  het onthouden tabblad met zijn zoekterm en filters tonen.
- **FR-024**: Een tabblad in de link MOET voorgaan op het onthouden tabblad. Na uitloggen MOET niets meer
  onthouden zijn.

**Smal scherm**

- **FR-025**: Vanaf 375 px breed MOET elke pagina van een organisatie binnen het scherm passen, zonder
  horizontaal scrollen. Op een scherm tot 900 px breed MOETEN de menu-items en "Uitloggen" achter een
  menuknop (☰) staan die ze onder elkaar openklapt; logo, naam van de organisatie (afgekapt als die te lang
  is) en de teller blijven in de balk zichtbaar. Het menu MOET te bedienen zijn met muis, aanraking en
  toetsenbord, tonen welk item actief is, en sluiten na een keuze, met Escape, met de knop of bij een klik
  buiten het menu. Breder dan 900 px blijft de menubalk zoals nu.
- **FR-026**: De tabbladen van de Cursusbibliotheek MOETEN op 375 px leesbaar en bruikbaar zijn (naam en
  aantal zichtbaar, niet buiten het scherm).

**Toegankelijkheid en taal**

- **FR-027**: De tabbladen MOETEN met het toetsenbord te bedienen zijn, en een schermlezer MOET horen welk
  tabblad gekozen is en hoeveel cursussen erin zitten.
- **FR-028**: Alle nieuwe teksten MOETEN eenvoudig Nederlands zijn (NFR-03).

**Wat hetzelfde blijft**

- **FR-029**: De kaart, de NRZ-huisstijl, het venster van een overgenomen cursus, het cursusvenster van de
  bibliotheek, de editor, de videobibliotheek, het beheer en de Quest-API MOETEN verder werken zoals nu.
  Uitzondering: het cursusvenster van de bibliotheek toont alleen nog cursussen van andere organisaties,
  dus het deel voor eigen cursussen (wie de cursus overnam, met wie hij gedeeld is) verdwijnt daaruit; zie
  FR-031.
- **FR-030**: De bestaande geautomatiseerde tests van features 004, 006, 009, 010, 011, 012 en 015 MOETEN
  blijven slagen, of mee bijgewerkt worden waar ze de oude pagina "Cursussen" of het oude menu gebruiken;
  het geteste gedrag blijft hetzelfde.
- **FR-031**: Op de kaart van een eigen cursus in "Mijn cursussen" die door andere organisaties is
  overgenomen, MOET staan "Overgenomen door 1 organisatie" of "Overgenomen door N organisaties", met de
  namen van die organisaties in een tooltip en voor schermlezers. Alleen de eigen organisatie ziet dit
  (zoals spec 010 FR-019). Zonder ontvangers staat er niets.

### Key Entities *(include if feature involves data)*

Er komen geen nieuwe gegevens bij; deze feature toont bestaande gegevens anders.

- **Cursus (eigen of eigen kopie)**: zoals in features 004, 006 en 011; nu in "Mijn cursussen".
- **Overgenomen cursus**: zoals in feature 010; nu in "Overgenomen". Bepaalt of een gedeelde cursus "Al
  overgenomen" is.
- **Gedeelde cursus**: zoals in feature 009; nu in "Ontdekken".
- **Onthouden keuze**: per sessie het laatste tabblad en per tabblad de zoekterm en filters; alleen in de
  browser, niet opgeslagen bij de organisatie.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Een docent vindt elke eigen cursus, overgenomen cursus en gedeelde cursus vanaf één
  menu-item, in hoogstens twee klikken (menu-item en tabblad).
- **SC-002**: Bij het openen van de Cursusbibliotheek ziet de docent zonder scrollen de drie groepen met
  hun aantallen, op 1280 × 800 en op 375 × 812.
- **SC-003**: Op 375 px breed is geen enkele pagina van een organisatie breder dan het scherm, en is elk
  menu-item bereikbaar.
- **SC-004**: 100% van de oude links naar de pagina "Cursussen" en naar de editor van een cursus komt op de
  juiste plek uit.
- **SC-005**: Een docent die een gedeelde cursus wil overnemen die zijn organisatie al heeft, ziet dat
  voordat hij het venster opent ("Al overgenomen" op de kaart).
- **SC-006**: In een handmatige test vinden 4 van de 5 docenten zonder uitleg binnen 30 seconden: een eigen
  cursus om te bewerken, de overgenomen cursus met een nieuwe versie, en een cursus om over te nemen.
- **SC-007**: Terug uit de editor staat de docent in hetzelfde tabblad met dezelfde zoekterm en filters, in
  100% van de gevallen binnen dezelfde sessie.

## Assumptions

- "Mijn cursussen" is het standaardtabblad: daar werkt een docent het meest, en het vervangt de huidige
  startpagina "Cursussen".
- De link naar de Cursusbibliotheek zelf en die van de editor blijven hetzelfde; alleen de oude link naar
  "Cursussen" stuurt door. De videobibliotheek houdt haar link; alleen de naam verandert.
- Zoeken, filteren en sorteren gebeuren op de lijst die al geladen is, zoals nu in de cursusbibliotheek
  (feature 009); er komen geen nieuwe vragen aan de server bij voor filters.
- Sorteren blijft per tabblad zoals nu: "Mijn cursussen" laatst bewerkt eerst, "Overgenomen" op naam,
  "Ontdekken" met de bestaande keuzes (nieuwste publicatie eerst, enzovoort). Er komt geen keuze voor
  sorteren bij in "Mijn cursussen" en "Overgenomen".
- De bestaande keuze "Alle cursussen / Eigen cursussen / Van andere organisaties" in de cursusbibliotheek
  vervalt, omdat de tabbladen die indeling al geven en eigen gedeelde cursussen alleen in "Mijn cursussen"
  staan.
- Het backlogpunt "Eigen cursussen in de cursusbibliotheek tonen, apart van de rest" wordt voor een groot
  deel ingelost door "Mijn cursussen"; het tonen van eigen cursussen aan andere organisaties hoort er niet
  bij.
- "Onthouden tijdens de sessie" geldt per browsertabblad; een nieuw browsertabblad begint bij "Mijn
  cursussen" (of het tabblad uit de link).
- Huisstijl en Quest koppelen blijven aparte menu-items; samenvoegen onder "Instellingen" gebeurt bewust
  niet, omdat de huisstijl misschien verdwijnt.
- De menubalk van de beheerder verandert niet; alleen het menu van een organisatie.
