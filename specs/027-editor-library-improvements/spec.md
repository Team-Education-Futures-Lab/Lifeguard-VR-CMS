# Feature Specification: Verbeteringen na de handmatige controle, deel 2

**Feature Branch**: `Development` (spec-map: `specs/027-editor-library-improvements`)

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "Verbeteringen na de handmatige controle, deel 2: cursuseditor en cursusbibliotheek (spec 027)." De
volledige wensen zijn verwerkt in de requirements hieronder.

**Bronnen**: de uitkomst van de handmatige controle in `docs/handmatige-controle-ui-specs.md`. Nummers zoals 5.21 verwijzen naar
dat document. `docs/requirements.docx` NFR-03 (eenvoudige taal). Vervolg op spec 026.

**Indeling**: de user stories staan los van elkaar en zijn apart te bouwen en te testen. US8 wordt pas na goedkeuring van de andere
afgerond.

| Onderdeel | User story | Requirements |
|-----------|------------|--------------|
| Takenlijst in de zijbalk | US1 | FR-001 t/m FR-009 |
| Publiceerknop bij verplaatsen (5.21) | US2 | FR-010 t/m FR-013 |
| Al een aangepaste kopie | US3 | FR-014 t/m FR-020 |
| Herkomst korter | US4 | FR-021 t/m FR-026 |
| Uitleg bij een kopie op Privé (6.10, 6.11) | US5 | FR-027 t/m FR-031 |
| Titelknop en titelmenu (5.25) | US6 | FR-032 t/m FR-035 |
| Eigen blok in "Gaat naar" | US7 | FR-036 t/m FR-038 |
| Administratie | US8 | FR-039 t/m FR-043 |
| Algemeen | alle | FR-044 t/m FR-046 |

**Buiten deze spec**: wat hier niet staat, blijft zoals het is. In het bijzonder:

- Een kopie via "Aanpassen" wordt meteen gepubliceerd, zoals nu.
- Het venster van een al overgenomen cursus krijgt geen melding over een bestaande kopie.
- Andere tooltips houden hun huidige snelheid.

**Past eerder gedrag aan**:

| Feature | Onderdeel | Wat verandert |
|---------|-----------|---------------|
| 005 | FR-022a | In de takenlijst van de zijbalk blijft een opgeloste melding staan met een vinkje. Op het blok en in de lijst in de bovenbalk verdwijnt ze nog steeds. |
| 010 | FR-006 | Bij een overgenomen cursus staat alleen nog de organisatie, zonder "Overgenomen van". |
| 011 | FR-012 | Bij een kopie staat alleen nog de organisatie, niet meer de naam van de oorspronkelijke cursus. |
| 011 | FR-021 | De melding over een bestaande kopie wordt opvallend, en staat ook als label op de kaart. |
| 015 | FR-003 | Kortere herkomst bij een eigen kopie en een overgenomen cursus. |
| 016 | FR-012 | Kortere herkomst bij een gedeelde cursus. |
| 018 | FR-021, FR-023 | Naast het herkomsticoon staat alleen de organisatie; de soort herkomst staat er alleen voor schermlezers bij. |
| 020 | FR-019 | De uitleg bij een kopie verschijnt sneller, en ook bij focus met het toetsenbord. |
| 021 | FR-004 | De plaats van blokken op het canvas is geen inhoud en telt niet mee voor "Niet bijgewerkt". |
| 021 | FR-012 | Geen potlood meer bij de titel. |
| 021 | FR-015, FR-017, FR-018 | Geen beschikbaarheid meer in het titelmenu. |
| 021 | FR-022 | Het titelmenu van een kopie toont alleen het icoon en de organisatie. |
| 022 | FR-015, FR-018 | Het eigen blok staat onderaan in "Gaat naar", met een eigen tooltip. |
| 023 | FR-034 | In de videobibliotheek toont de kaart de beschikbaarheid als knop met icoon en naam. |
| 024 | FR-017 | De uitleg bij een kopie verschijnt sneller, en ook bij focus met het toetsenbord. |
| 024 | FR-019 | Kortere herkomst bij een eigen kopie; een nieuw label bij een gedeelde cursus. |

Bij het bouwen van een onderdeel worden de genoemde eisen in die specs aangepast, met "gewijzigd door spec 027".

## Begrippen

- **Blok**: een videoblok of vraagblok op het canvas van de cursuseditor.
- **Zijbalk**: het paneel dat opent als je een blok kiest.
- **Taak**: een melding over wat er aan een blok nog moet gebeuren, zoals "Kies een video".
- **Takenlijst**: de taken van het open blok, bovenaan in de zijbalk.
- **Inhoudelijke wijziging**: elke wijziging in de titel, de beschrijving, de blokken zelf (soort, video, vraag, antwoorden, goed
  antwoord), de verbindingen of het startonderdeel. De plaats van een blok op het canvas hoort daar niet bij.
- **"Publieke cursussen"**: het tabblad met cursussen die andere organisaties delen. In eerdere specs heet het "Ontdekken".
- **Eigen kopie**: een eigen cursus die met "Aanpassen" uit een overgenomen cursus is gemaakt.
- **Herkomst**: van welke organisatie een cursus komt, met een icoon voor de soort: gedeeld, overgenomen of eigen kopie.

## Clarifications

### Session 2026-12-23

- Q: Moet "Overgenomen van [organisatie]" bij een overgenomen cursus ook alleen het icoon en de naam worden? → A: Ja, overal: op de
  kaart en in het venster van de overgenomen cursus (FR-026).
- Q: Waar is een taak te zien die ontstaat terwijl het blok open is? → A: Alleen in de bovenbalk (en op het blok, zoals nu); in de
  takenlijst pas als die vernieuwd wordt (FR-007).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Taken oplossen zonder dat de zijbalk verspringt (Priority: P1)

Een docent opent een vraagblok met vier taken. De docent vult de vraag in. De taak krijgt een vinkje en de velden blijven precies
staan waar ze stonden, zodat de docent meteen het volgende veld kan aanklikken.

**Why this priority**: elke docent werkt zo aan elk blok. Nu schuift na elke opgeloste taak alles omhoog, onder de muis vandaan.

**Independent Test**: open een leeg vraagblok, los de taken een voor een op en meet de plek van de velden eronder.

**Acceptance Scenarios**:

1. **Given** een open blok met drie taken, **When** de docent er een oplost, **Then** blijven er drie regels staan, heeft de
   opgeloste een vinkje en staat elk veld nog op dezelfde plek.
2. **Given** een taak met een vinkje, **When** het probleem terugkomt, bijvoorbeeld met "Ongedaan maken", **Then** is het vinkje
   weg en staat de taak weer open, op dezelfde regel.
3. **Given** dat alle taken een vinkje hebben, **When** de docent het blok open laat, **Then** blijft de lijst staan.
4. **Given** opgeloste taken, **When** de docent het blok sluit en weer opent, of een ander blok kiest, **Then** toont de lijst
   alleen de taken die dan nog open zijn.
5. **Given** een open blok, **When** de docent een antwoord toevoegt en dat nieuwe taken geeft, **Then** verschijnt er geen regel bij
   in de takenlijst, maar telt het aantal in de bovenbalk de nieuwe taken wel mee.
6. **Given** een open blok met opgeloste en nieuwe taken, **When** publiceren wordt geweigerd omdat de cursus niet klaar is,
   **Then** toont de takenlijst precies de taken die nog open zijn.
7. **Given** een open blok met een opgeloste taak, **When** de docent op "Opslaan" klikt, **Then** blijft de lijst staan en
   verspringt er niets, ook bij een blok dat voor het eerst wordt opgeslagen.

---

### User Story 2 - Een blok verplaatsen zonder te hoeven bijwerken (Priority: P1)

Een docent schuift in een gepubliceerde cursus wat blokken recht. De publiceerknop blijft blauwgroen, want op de VR-bril verandert er
niets.

**Why this priority**: een oranje knop hoort te betekenen dat de VR-brillen achterlopen. Nu klopt dat niet altijd, en publiceert een
docent voor niets.

**Independent Test**: verplaats een blok in een bijgewerkte cursus, sla op, herlaad, en wijzig daarna een vraag.

**Acceptance Scenarios**:

1. **Given** een cursus met "Alles bijgewerkt", **When** de docent een blok verplaatst, **Then** blijft de publiceerknop "Alles
   bijgewerkt / Gepubliceerd" en is "Opslaan" te gebruiken.
2. **Given** die verplaatsing, **When** de docent opslaat en de pagina herlaadt, **Then** staat het blok op de nieuwe plek en is de
   knop nog steeds "Alles bijgewerkt".
3. **Given** een cursus met "Alles bijgewerkt", **When** de docent "Canvas ordenen" kiest, **Then** verandert de publiceerknop niet.
4. **Given** een verplaatst blok, **When** de docent daarna een vraag wijzigt, **Then** wordt de knop meteen "Niet bijgewerkt /
   Bijwerken".
5. **Given** alleen een verplaatst blok dat niet is opgeslagen, **When** de docent naar de cursusbibliotheek gaat, **Then** vraagt het
   systeem of de wijzigingen bewaard moeten worden, zoals nu.

---

### User Story 3 - Zien dat je al een eigen kopie hebt (Priority: P1)

Een docent bekijkt de publieke cursussen. Bij een cursus die de organisatie eerder heeft aangepast, staat een opvallend label. In het
venster leest de docent bij de overneemknop dat er al een kopie is, en wat opnieuw overnemen doet.

**Why this priority**: nu valt de uitleg nauwelijks op, en op de kaart staat niets. Zo krijgt een organisatie twee bijna gelijke
cursussen zonder dat ze het wil.

**Independent Test**: neem een cursus over, kies "Aanpassen", bekijk de kaart en het venster, neem de cursus opnieuw over en
verwijder daarna de kopie.

**Acceptance Scenarios**:

1. **Given** een eigen kopie van een cursus van B, **When** de docent "Publieke cursussen" opent, **Then** heeft de kaart van die
   cursus een label dat zegt dat er al een eigen kopie is, zonder dat de docent de cursus hoeft te openen.
2. **Given** die kaart, **When** de docent haar opent, **Then** staat direct bij de overneemknop een duidelijke melding, zichtbaar
   zonder te scrollen.
3. **Given** die melding, **When** de docent de cursus opnieuw overneemt, **Then** lukt dat zonder extra vraag, verandert de eigen
   kopie niet, en toont de kaart "Al overgenomen".
4. **Given** een kaart met het label, **When** de docent in "Mijn cursussen" de kopie verwijdert en teruggaat, **Then** is het label
   weg, zonder de pagina te verversen.
5. **Given** een cursus zonder eigen kopie, **When** de docent de kaart en het venster bekijkt, **Then** staan het label en de melding
   er niet.

---

### User Story 4 - In één oogopslag van wie een cursus is (Priority: P2)

Een docent ziet op elke kaart het icoon en de naam van de organisatie, zonder "Gedeeld door", "Overgenomen van" of "Gebaseerd op"
ervoor.

**Why this priority**: de naam is wat de docent zoekt, en die wordt nu vaak afgekapt door de tekst ervoor.

**Independent Test**: bekijk een publieke cursus, een overgenomen cursus en een eigen kopie op de kaart, in het venster en in het
titelmenu, en wijs de naam aan.

**Acceptance Scenarios**:

1. **Given** een publieke cursus van B, **When** de docent de kaart of het venster bekijkt, **Then** staan er het icoon en de naam van
   B, zonder "Gedeeld door".
2. **Given** een afgekapte naam, **When** de docent hem aanwijst, **Then** verschijnt alleen de volledige naam.
3. **Given** een publieke cursus, **When** de docent op de kaart of in het venster op de naam klikt, **Then** toont de lijst alleen
   cursussen van die organisatie, zoals nu.
4. **Given** een eigen kopie van een cursus van B, **When** de docent de kaart of het titelmenu bekijkt, **Then** staan er het icoon
   van een kopie en de naam van B, zonder "Gebaseerd op" en zonder de naam van de cursus.
5. **Given** een overgenomen cursus van B, **When** de docent de kaart of het venster bekijkt, **Then** staan er het icoon van een
   overgenomen cursus en de naam van B, zonder "Overgenomen van".

---

### User Story 5 - Meteen lezen waarom een kopie op Privé staat (Priority: P2)

Een docent wijst het slotje van een kopie aan en leest vrijwel direct dat een aangepaste cursus niet gedeeld kan worden.

**Why this priority**: een klik doet hier niets. Zonder snelle uitleg lijkt de knop kapot.

**Independent Test**: wijs de knop aan op de kaart en in de bovenbalk van de editor, en ga er met Tab naartoe.

**Acceptance Scenarios**:

1. **Given** de kaart van een kopie, **When** de docent de beschikbaarheid aanwijst, **Then** staat de uitleg er binnen 0,2 seconde.
2. **Given** dezelfde kaart, **When** de docent er met Tab naartoe gaat, **Then** verschijnt de uitleg ook, en verdwijnt hij bij de
   volgende Tab.
3. **Given** dat de uitleg er staat, **When** de docent op de knop klikt, **Then** opent er geen menu en blijft de uitleg staan.
4. **Given** een kopie in de editor, **When** de docent de beschikbaarheid in de bovenbalk aanwijst, **Then** werkt het precies zo.
5. **Given** dat de uitleg er staat, **When** de docent op Escape drukt, **Then** verdwijnt alleen de uitleg.

---

### User Story 6 - Een rustige titel en een korter titelmenu (Priority: P3)

Een docent klikt op de cursustitel en past titel en beschrijving aan. Er is geen potlood, en de beschikbaarheid staat alleen nog in de
bovenbalk.

**Why this priority**: alles werkt al; dit haalt alleen dubbele onderdelen weg.

**Independent Test**: wijs de titel aan, open het menu en wijzig de beschikbaarheid in de bovenbalk.

**Acceptance Scenarios**:

1. **Given** de editor, **When** de docent de titel aanwijst of er met Tab naartoe gaat, **Then** wordt de titel gemarkeerd zoals nu,
   zonder potlood en zonder lege ruimte op die plek.
2. **Given** het open titelmenu, **When** de docent het bekijkt, **Then** staan er titel, beschrijving, versie en "Cursus
   verwijderen", bij een kopie ook de herkomst, en geen beschikbaarheid.
3. **Given** een cursus, **When** de docent de beschikbaarheid in de bovenbalk wijzigt, **Then** werkt dat zoals nu en verandert de
   publiceerknop niet.

---

### User Story 7 - Niet per ongeluk naar hetzelfde blok (Priority: P3)

Een docent opent "Gaat naar" bij een antwoord. Het blok waarin de docent werkt, staat helemaal onderaan, met uitleg.

**Why this priority**: een antwoord terug laten gaan naar dezelfde vraag is soms de bedoeling, maar meestal een vergissing.

**Independent Test**: open "Gaat naar" in een vraagblok dat niet het laatste van de route is.

**Acceptance Scenarios**:

1. **Given** een vraagblok met andere blokken ervoor en erna, **When** de docent "Gaat naar" opent, **Then** staat het eigen blok als
   laatste, en staan de andere in dezelfde volgorde als nu.
2. **Given** die lijst, **When** de docent het eigen blok aanwijst, **Then** staat er "Dit is hetzelfde blok".
3. **Given** die lijst, **When** de docent het eigen blok kiest, **Then** wordt het verbonden, zoals nu.
4. **Given** een videoblok, **When** de docent "Daarna" opent, **Then** staat het eigen blok er niet in, zoals nu.

---

### User Story 8 - Een eerlijke administratie van de controles (Priority: P3)

Wie de documenten leest, ziet welke controles de gebruiker heeft goedgekeurd, en leest stappen die bij de nieuwe werking passen.

**Why this priority**: het verandert niets aan het systeem, maar is nodig om spec 021 en 024 af te sluiten.

**Independent Test**: vergelijk het controledocument en de backlog met FR-039 t/m FR-043.

**Acceptance Scenarios**:

1. **Given** dat de gebruiker een onderdeel nog niet heeft goedgekeurd, **When** iemand de bijbehorende controle bekijkt, **Then**
   staat die nog open.
2. **Given** het gebouwde resultaat, **When** iemand 5.30 en 6.10 volgt, **Then** kloppen de stappen met wat er op het scherm staat.

---

### Edge Cases

**Takenlijst**

- Een blok had bij het openen geen taken: er is geen lijst, en die verschijnt ook niet als er een probleem ontstaat zolang het blok
  open is. Het aantal in de bovenbalk en de melding op het blok tonen het wel meteen.
- Een net toegevoegd blok dat meteen opent: de lijst toont alle taken van dat moment.
- Een antwoord met een open taak wordt verwijderd: die taak geldt als opgelost.
- Een antwoord schuift op van C naar B: een open taak noemt de actuele letter. Een opgeloste taak houdt haar tekst.
- Een taak wordt elders opgelost, bijvoorbeeld met een lijn op het canvas: ook dan komt er een vinkje.
- De docent kiest in de lijst "nog te doen" een taak van het blok dat al open is: dat telt als opnieuw openen.
- De docent klikt op het canvas op het blok dat al open is: dat telt niet als opnieuw openen.
- Publiceren lukt niet door een storing: dat is geen weigering, dus de lijst blijft staan.
- Een taak wordt rood na "Opslaan": alleen de kleur verandert.

**Publiceerknop**

- Een inhoudelijke wijziging wordt teruggedraaid en alleen een verplaatsing blijft over: de knop is weer "Alles bijgewerkt".
- Een nieuw, los blok telt als inhoudelijke wijziging.
- De cursus was al "Niet bijgewerkt": een verplaatsing verandert daar niets aan.
- "Bijwerken" na een wijziging en een verplaatsing: beide worden opgeslagen.
- Een cursus die niet gepubliceerd is: de knop blijft "Niet gepubliceerd / Publiceren".

**Bestaande kopie**

- De cursus is opnieuw overgenomen terwijl er een kopie is: de kaart toont alleen "Al overgenomen", want er valt niets over te nemen.
  Wordt de overgenomen cursus weer verwijderd, dan komt het label van de kopie terug.
- De organisatie heeft meer kopieën van dezelfde cursus: het label staat er één keer.
- De kopie is van de bril gehaald: ze telt mee. Een verwijderde kopie telt niet mee.
- De kopie heeft een andere titel gekregen: ze telt mee.
- Overnemen mislukt: de melding over de kopie en de foutmelding zijn allebei te lezen.

**Herkomst**

- De oorspronkelijke cursus of de organisatie is verwijderd: de laatst bekende naam van de organisatie blijft staan.
- Een naam van de maximale lengte: afgekapt met "…"; het icoon en 360°/Plat blijven zichtbaar.
- Zoeken op de naam van de organisatie blijft werken waar dat nu werkt.

**Uitleg bij een kopie**

- De kaart staat aan de rand van het venster: de uitleg is helemaal te lezen en valt niet achter een andere kaart weg.
- De muis gaat snel over meerdere kopieën: er staat nooit meer dan één uitleg.
- Een aanraakscherm: tikken op de knop toont de uitleg; tikken ernaast haalt hem weg.

**Gaat naar**

- De cursus heeft alleen dit ene vraagblok: het eigen blok staat onder "Geen volgend onderdeel".
- Het eigen blok is al gekozen: het staat nog steeds onderaan, en is gemarkeerd als keuze.

## Requirements *(mandatory)*

### Functional Requirements

**Onderdeel 1: Takenlijst in de zijbalk (US1)**

- **FR-001**: De takenlijst MUST bij het openen van een blok de taken tonen die dan open zijn. Zolang het blok open is, MUST NOT een
  regel verdwijnen, erbij komen of van plaats veranderen, behalve bij FR-005.
- **FR-002**: Een opgeloste taak MUST op haar regel blijven staan met een vinkje, en zichtbaar anders zijn dan een open taak. Dat
  verschil MUST NOT alleen uit kleur bestaan, en MUST ook voor een schermlezer duidelijk zijn.
- **FR-003**: Komt het probleem terug, dan MUST het vinkje verdwijnen en de taak weer als open staan.
- **FR-004**: Het oplossen of terugkomen van een taak MUST NOT de velden en knoppen onder de lijst laten verspringen.
- **FR-005**: De lijst MUST alleen vernieuwd worden als de gebruiker het blok opnieuw opent, een ander blok opent, een taak uit de
  lijst in de bovenbalk kiest, of als publiceren of bijwerken wordt geweigerd omdat de cursus niet klaar is.
- **FR-006**: Opslaan, ook van een nieuw blok, en "Ongedaan maken" MUST NOT de lijst vernieuwen zolang hetzelfde blok open blijft.
- **FR-007**: Een taak die ontstaat terwijl het blok open is, MUST meteen meetellen in het aantal en de lijst in de bovenbalk, en in
  de melding op het blok volgens de regels van nu. In de takenlijst MUST ze pas na vernieuwen staan.
- **FR-008**: De bovenbalk, de meldingen op de blokken en de controle bij publiceren MUST alleen open taken tellen, zoals nu.
- **FR-009**: Na "Opslaan" MUST een open taak rood worden, zoals nu (feature 005, FR-022a). Een opgeloste taak MUST NOT rood zijn.

**Onderdeel 2: Publiceerknop bij verplaatsen (US2; 5.21)**

- **FR-010**: De publiceerknop van een gepubliceerde cursus MUST alleen "Niet bijgewerkt" tonen als er een inhoudelijke wijziging is
  die nog niet op de VR-bril staat, opgeslagen of niet.
- **FR-011**: Blokken verplaatsen, los of met "Canvas ordenen", MUST NOT de toestand van de publiceerknop veranderen, vóór en na
  opslaan en na herladen.
- **FR-012**: Een verplaatsing MUST een niet-opgeslagen wijziging blijven: "Opslaan" is te gebruiken, "Ongedaan maken" werkt, en bij
  weggaan volgt de vraag van nu.
- **FR-013**: Een inhoudelijke wijziging MUST de knop nog steeds meteen op "Niet bijgewerkt" zetten, ook samen met een verplaatsing.

**Onderdeel 3: Al een aangepaste kopie (US3)**

- **FR-014**: Heeft de organisatie minstens één niet verwijderde eigen kopie van een publieke cursus, en heeft ze die cursus nu niet
  overgenomen, dan MUST de kaart in "Publieke cursussen" een label tonen dat dat zegt.
- **FR-015**: Dat label MUST opvallen tussen de andere teksten op de kaart, met een icoon en een eigen vlak, duidelijk te
  onderscheiden zijn van "Al overgenomen", en volledig te lezen zijn. Kaarten MUST even hoog blijven.
- **FR-016**: In het venster van die cursus MUST direct bij de overneemknop een opvallende melding staan, vóór de knop in de
  leesvolgorde en zichtbaar zonder te scrollen. Ze MUST zeggen dat er al een aangepaste kopie is, dat opnieuw overnemen de
  oorspronkelijke cursus ernaast zet, en dat de kopie niet verandert. Ze vervangt de kleine tekst van nu.
- **FR-017**: Opnieuw overnemen MUST met dezelfde ene klik mogelijk blijven, zonder extra vraag, en MUST NOT de kopie veranderen.
- **FR-018**: Is de cursus overgenomen, dan MUST de kaart alleen "Al overgenomen" tonen en MUST de melding uit het venster
  verdwijnen.
- **FR-019**: Het label en de melding MUST elkaar niet tegenspreken, en MUST zonder verversen kloppen nadat de gebruiker een kopie
  maakt of verwijdert, of de cursus overneemt of verwijdert.
- **FR-020**: Dat er een kopie is, MUST alleen de eigen organisatie te zien krijgen. De eigenaar van de cursus MUST NOT iets over
  kopieën te weten komen.

**Onderdeel 4: Herkomst korter (US4)**

- **FR-021**: Bij een publieke cursus MUST op de kaart en in het venster alleen het icoon en de naam van de organisatie staan. "Gedeeld
  door" MUST vervallen.
- **FR-022**: Klikken op die naam MUST blijven filteren op die organisatie, op de kaart en in het venster.
- **FR-023**: Bij een eigen kopie MUST op de kaart en in het titelmenu alleen het icoon van een kopie en de naam van de organisatie van
  het origineel staan. "Gebaseerd op", "van" en de naam van de oorspronkelijke cursus MUST vervallen.
- **FR-024**: Bij aanwijzen van de herkomst uit FR-021, FR-023 en FR-026, icoon of naam, MUST alleen de volledige naam van de
  organisatie verschijnen.
- **FR-025**: Een schermlezer MUST nog steeds horen wat de herkomst betekent (gedeeld door, overgenomen van, of gebaseerd op een
  cursus van), en waar klikken op de naam filtert.
- **FR-026**: Bij een overgenomen cursus MUST op de kaart en in het venster alleen het icoon van een overgenomen cursus en de naam van
  de organisatie staan. "Overgenomen van" MUST vervallen. Klikken op de naam op de kaart MUST blijven filteren. Het label "Al
  overgenomen" en "Overgenomen door …" bij een eigen cursus MUST blijven.

**Onderdeel 5: Uitleg bij een kopie op Privé (US5; 6.10 en 6.11)**

- **FR-027**: De uitleg waarom een kopie op Privé vaststaat, MUST binnen 0,2 seconde na aanwijzen zichtbaar zijn, en meteen bij focus
  met het toetsenbord. Dat geldt op de kaart en in de bovenbalk van de editor. De tekst blijft gelijk.
- **FR-028**: De uitleg MUST blijven staan zolang de knop of de uitleg wordt aangewezen of de knop focus heeft, ook na een klik. Escape
  MUST alleen de uitleg sluiten.
- **FR-029**: De uitleg MUST volledig in beeld staan en MUST NOT iets op de pagina laten verspringen.
- **FR-030**: Er MUST NOT daarnaast een tweede, tragere tooltip verschijnen. Een schermlezer MUST de uitleg één keer voorlezen.
- **FR-031**: Klikken, tikken, Enter en spatie MUST geen menu openen. Tikken op een aanraakscherm MUST de uitleg tonen.

**Onderdeel 6: Titelknop en titelmenu (US6; 5.25)**

- **FR-032**: Bij de cursustitel in de bovenbalk MUST NOT een potlood staan, ook niet bij aanwijzen of focus, en geen lege ruimte
  ervoor. De markering van de titel bij aanwijzen en focus MUST blijven.
- **FR-033**: Het titelmenu MUST NOT de beschikbaarheid tonen of laten wijzigen. Titel, beschrijving, versie, herkomst bij een kopie en
  "Cursus verwijderen" MUST blijven.
- **FR-034**: De knop met de beschikbaarheid in de bovenbalk MUST op elke breedte waarop de editor te gebruiken is, zichtbaar en te
  bedienen zijn, met dezelfde keuzes, vragen en waarschuwingen als nu.
- **FR-035**: Aanpassen en automatisch opslaan van titel en beschrijving MUST NOT veranderen.

**Onderdeel 7: Eigen blok in "Gaat naar" (US7)**

- **FR-036**: Kan in een keuzelijst voor het volgende blok het eigen blok gekozen worden, dan MUST dat als allerlaatste staan. De
  volgorde van de rest MUST gelijk blijven.
- **FR-037**: Die regel MUST bij aanwijzen de tooltip "Dit is hetzelfde blok" tonen. Een schermlezer MUST de naam van het blok en deze
  uitleg krijgen.
- **FR-038**: Het eigen blok MUST te kiezen blijven waar dat nu kan, en MUST NOT erbij komen waar het nu niet kan.

**Onderdeel 8: Administratie (US8)**

- **FR-039**: 5.21, 5.25, 6.10 en 6.11 in `docs/handmatige-controle-ui-specs.md` MUST pas worden afgevinkt als ze gebouwd zijn en de
  gebruiker ze heeft goedgekeurd.
- **FR-040**: De tekst van elke controle die door deze spec verandert, MUST bij de nieuwe werking passen. In elk geval:
  - 5.21: ook dat alleen verplaatsen de publiceerknop niet verandert.
  - 5.23: een inhoudelijke wijziging.
  - 5.25: geen potlood bij de titel.
  - 5.30: de beschikbaarheid wijzigen in de bovenbalk; het titelmenu en het icoon bij de titel vervallen uit de tekst.
  - 6.10: in het titelmenu alleen het icoon en de organisatie; "Privé" vast in de bovenbalk, met snelle uitleg.
  - 6.11: de uitleg verschijnt snel, ook met Tab.
- **FR-041**: Bij een al afgevinkte controle met een nieuwe tekst, zoals 5.23 en 5.30, MUST staan dat de tekst door spec 027 is
  gewijzigd en nog te bevestigen is, tot de gebruiker de nieuwe werking heeft goedgekeurd.
- **FR-042**: `docs/backlog.md` MUST worden bijgewerkt: het onderdeel over spec 027, en bij spec 021 en 024 wat gedaan en wat nog open
  is. Wat op spec 026 wacht, MUST blijven staan tot dat is goedgekeurd.
- **FR-043**: Niets MUST als gecontroleerd worden genoteerd dat niet is gecontroleerd.

**Na feedback: beschikbaarheid in de videobibliotheek**

- **FR-047**: In de videobibliotheek van een organisatie MUST de kaart van een eigen video de beschikbaarheid tonen als volledige knop
  met icoon, naam en pijl, zoals op de cursuskaart. "Eigen" en 360°/Plat ernaast MUST volledig te lezen blijven, ook met een breder lettertype. Bij de beheerder
  blijft het alleen het icoon, want daar heeft de naam van de organisatie de ruimte nodig.

**Algemeen**

- **FR-044**: Alle nieuwe en gewijzigde onderdelen MUST met alleen het toetsenbord te bedienen zijn.
- **FR-045**: Een kopie via "Aanpassen" MUST meteen gepubliceerd blijven worden.
- **FR-046**: De werkwijze voor UI-specs MUST gelden, ook voor de kleine wijziging op de server: eerst het resultaat laten zien en de
  feedback verwerken, en pas na akkoord van de gebruiker de hele testsuite draaien.

### Key Entities

- **Takenlijst van het open blok**: de taken op het moment van openen of vernieuwen, elk open of opgelost. Bestaat alleen zolang het
  blok open is en wordt niet bewaard.
- **Eigen kopie van een publieke cursus**: per publieke cursus of de eigen organisatie er minstens één niet verwijderde kopie van
  heeft. Volgt uit bestaande gegevens.

Er komen geen nieuwe gegevens in de database.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Een docent lost alle taken van een vraagblok met vier lege antwoorden op, terwijl de takenlijst de velden 0 pixels
  verschuift.
- **SC-002**: Na heropenen van een blok toont de takenlijst in 100% van de gevallen precies de taken die nog open zijn.
- **SC-003**: Na 100% van de verplaatsingen, los of met "Canvas ordenen", blijft de publiceerknop gelijk. Na 100% van de inhoudelijke
  wijzigingen aan een bijgewerkte cursus is hij oranje.
- **SC-004**: Bij 100% van de publieke cursussen met een eigen kopie die niet zijn overgenomen, staan het label en de melding er; bij
  alle andere cursussen 0 keer.
- **SC-005**: Een docent ziet zonder een cursus te openen van welke publieke cursussen de organisatie al een eigen kopie heeft.
- **SC-006**: De woorden "Gedeeld door", "Overgenomen van" en "Gebaseerd op" zijn 0 keer te zien in de cursusbibliotheek en de editor.
- **SC-007**: De uitleg bij een kopie staat er binnen 0,2 seconde, met de muis en met het toetsenbord, op beide plekken.
- **SC-008**: In de bovenbalk en het titelmenu samen staat de beschikbaarheid op precies 1 plek: de knop in de bovenbalk.
- **SC-009**: Het eigen blok staat in 100% van de keuzelijsten waarin het voorkomt als laatste.
- **SC-010**: De gebruiker keurt de controles 5.21, 5.25, 6.10 en 6.11 goed.

## Assumptions

- FR-004 gaat over de takenlijst. Velden die zelf iets tonen of verbergen, zoals een foutmelding van de server of "Video weghalen",
  werken zoals nu.
- **6.10** controleerde "Privé" in het titelmenu. Omdat de beschikbaarheid daar weggaat, controleert 6.10 dat voortaan in de bovenbalk.
- De tooltip van de cursustitel noemt de beschikbaarheid nu ook. Die blijft, want alleen het titelmenu is genoemd (feature 021, FR-013).
- "Klikken filtert" geldt niet voor de herkomst van een eigen kopie; die is nu ook niet aan te klikken.
- Zonder tekst ervoor zegt voor ziende gebruikers alleen het icoon of een cursus gedeeld, overgenomen of een kopie is. Dat is
  aanvaard: het tabblad en de andere labels geven die informatie ook.
- Welke cursus het origineel van een kopie is, is daarna nergens in het CMS meer te lezen. Dat volgt uit de wens; de koppeling zelf
  blijft bewaard.
- Voorstel voor de tekst van het label: "Al een eigen kopie". Voorstel voor de melding: "Jullie hebben al een aangepaste kopie van deze
  cursus. Neem je hem opnieuw over, dan komt de oorspronkelijke cursus erbij. Jullie kopie verandert niet." De gebruiker beoordeelt
  beide bij het laten zien.
- De grens van 0,2 seconde is een invulling van "veel sneller"; de gebruiker beoordeelt het gevoel bij het laten zien.
- De tooltip "Dit is hetzelfde blok" vervangt op die regel de volledige naam. De naam van het open blok is in de zijbalk zelf te zien.
- Het controledocument houdt zijn nummering. Nieuwe controles voor deze spec komen in de quickstart van spec 027.
- Deze spec bouwt voort op spec 026. Daarvan staan de goedkeuring en de hele testsuite nog open.
