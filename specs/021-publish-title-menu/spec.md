# Feature Specification: Publiceerknop, titelmenu en terugknop in de cursuseditor

**Feature Branch**: `Development` (spec-map: `specs/021-publish-title-menu`)

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "Topbar van de cursuseditor, deel 2. Vervolg op de eerder gebouwde aanpassing
van de topbar. Nu volgen de publiceerknop, de titelknop met zijn menu en de terugknop. Gebruikers zijn
docenten met enige technische ervaring, geen experts. Het was niet duidelijk dat publiceren een cursus
vrijgeeft op de VR-bril, de publicatie-informatie nam veel ruimte in, titel en beschrijving aanpassen vroeg
een extra pop-up en de terugknop was makkelijk te missen." De volledige wensen (publiceerknop, titelknop,
titelmenu, automatisch opslaan, terugknop, acceptatiecriteria en scope) zijn verwerkt in de requirements
hieronder.

**Bronnen**: `specs/020-editor-topbar` (deel 1); `docs/Requirements.docx` NFR-03 (eenvoudige taal);
`docs/backlog.md`, "UI-refactor van de cursus-editor". Past gedrag aan uit feature 004 (opslaan, naam en
beschrijving, ongedaan maken, de vraag bij het verlaten), 006 (publiceren en onpubliceren), 009 (beschikbaarheid in het
publiceermenu), 011 (herkomst van een eigen kopie), 018 (menu bij de naam, verwijderen vanuit de editor) en
020 (FR-001, FR-006, FR-013, FR-016a, FR-021 en FR-022: de prullenbak, de keuze voor beschikbaarheid bij het
publiceren en het tot nu toe ongewijzigde deel).

## Begrippen

- **Topbar**: de bovenbalk van de cursuseditor.
- **Publiceren**: de cursus op de VR-brillen van de eigen organisatie zetten.
- **Bijwerken**: een cursus die al op de bril staat, vervangen door de nieuwste inhoud (nu "Wijzigingen
  publiceren").
- **Van bril halen**: de cursus niet meer aanbieden op de VR-brillen (nu "Onpubliceren").
- **Beschikbaarheid**: welke organisaties de cursus in de cursusbibliotheek zien: Privé, Selectief of Publiek
  (feature 020).
- **Cursusgegevens**: de titel en de beschrijving. De titel heet nu nog "naam".
- **Blokwijzigingen**: alle andere wijzigingen in de editor, zoals blokken, verbindingen, video's en vragen.
- **Eigen kopie**: een aangepaste kopie van een overgenomen cursus (feature 011); die is nooit te delen.

## Clarifications

### Session 2026-12-23

- Q: Moet er nog een bevestigingsvenster komen na "Publiceren" of "Bijwerken"? → A: Alleen bij "Publiceren", kort en
  zonder keuze voor beschikbaarheid. "Bijwerken" gaat direct (FR-010).
- Q: Mag een docent de beschrijving van een cursus leeg laten? → A: Nee, die blijft verplicht. Een lege beschrijving
  wordt niet opgeslagen en de laatst opgeslagen tekst komt terug als het menu sluit (FR-027).
- Q: Waar ziet een docent in de editor dat een cursus een eigen kopie is? → A: In het titelmenu, met één regel
  "Gebaseerd op … van …" in het onderste deel, alleen bij een kopie (FR-022).
- Q: Wat doen "Ongedaan maken" en "Opnieuw" met een titel of beschrijving die vanzelf is opgeslagen? → A: Niets; ze
  gaan alleen nog over blokwijzigingen. In de tekstvelden werkt Ctrl+Z op de getypte tekst (FR-029a).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Begrijpen en regelen wat er op de bril staat (Priority: P1)

Een docent ziet aan één knop met een VR-bril of de cursus op de bril staat en of die versie nog klopt. Met
dezelfde knop zet de docent de cursus op de bril of werkt die bij, zonder eerst zelf op te slaan.

**Why this priority**: het was niet duidelijk dat publiceren de cursus vrijgeeft op de VR-bril. Dit is de stap
waarmee een cursus de leerlingen bereikt.

**Independent Test**: maak een complete cursus, publiceer hem, wijzig een blok, werk hem bij en haal hem van de
bril. Volg daarbij steeds de knop.

**Acceptance Scenarios**:

1. **Given** een cursus die niet op de bril staat, **When** de docent de topbar bekijkt, **Then** staat er één
   knop met een VR-brilicoon, "Niet gepubliceerd" klein boven "Publiceren", zonder pijltje.
2. **Given** een complete cursus met niet-opgeslagen blokwijzigingen, **When** de docent op "Publiceren" klikt,
   **Then** worden eerst alle wijzigingen opgeslagen en volgt daarna een korte bevestiging, zonder keuze voor
   beschikbaarheid.
3. **Given** een cursus waarvan de nieuwste inhoud op de bril staat, **When** de docent de topbar bekijkt,
   **Then** toont de knop "Alles bijgewerkt" boven "Gepubliceerd", met een lijn en een pijltje, en opent een
   klik waar dan ook op de knop het menu.
4. **Given** die cursus, **When** de docent een blok wijzigt, **Then** toont de knop meteen "Niet bijgewerkt"
   boven "Bijwerken", ook als de wijziging nog niet is opgeslagen.
5. **Given** "Niet bijgewerkt", **When** de docent op "Bijwerken" klikt, **Then** worden de wijzigingen
   opgeslagen, komt de nieuwe versie zonder bevestiging op de bril en staat de knop daarna op "Alles bijgewerkt".
6. **Given** "Niet bijgewerkt", **When** de docent op het pijltje klikt, **Then** opent het menu en wordt er
   niets bijgewerkt.
7. **Given** het menu, **When** de docent het bekijkt, **Then** staat daar alleen "Van bril halen".
8. **Given** het menu, **When** de docent "Van bril halen" kiest en bevestigt, **Then** staat de cursus niet
   meer op de bril en toont de knop "Niet gepubliceerd" met "Publiceren".
9. **Given** opslaan mislukt, **When** de docent op "Publiceren" of "Bijwerken" klikt, **Then** wordt er niets
   gepubliceerd, blijven de wijzigingen in de editor staan en ziet de docent dat opslaan niet lukte.

---

### User Story 2 - Titel en beschrijving direct aanpassen (Priority: P1)

De docent klikt op de titel en past titel en beschrijving meteen in het menu eronder aan. De wijziging wordt
vanzelf opgeslagen en de docent ziet dat kort.

**Why this priority**: de extra pop-up maakte een eenvoudige aanpassing omslachtig, en zonder opslaan ging de
wijziging verloren.

**Independent Test**: wijzig titel en beschrijving via het menu, klik niet op "Opslaan", herlaad de pagina en
controleer dat beide bewaard zijn.

**Acceptance Scenarios**:

1. **Given** de editor, **When** de docent op de titelknop klikt, **Then** opent er een menu onder de knop met
   bovenaan het veld "Titel" en daaronder een groot veld "Beschrijving", beide direct aan te passen.
2. **Given** een leeg beschrijvingsveld, **When** de docent ernaar kijkt, **Then** staat er de voorbeeldtekst
   "Voor wie is deze cursus, welk niveau en hoe lang duurt hij?".
3. **Given** een nieuwe titel, **When** de docent stopt met typen, **Then** wordt de titel vanzelf opgeslagen,
   toont de titelknop hem en ziet de docent kort dat het is opgeslagen.
4. **Given** niet-opgeslagen blokwijzigingen, **When** de titel vanzelf wordt opgeslagen, **Then** blijven de
   blokwijzigingen niet-opgeslagen en blijft "Opslaan" beschikbaar.
5. **Given** een leeggemaakt titelveld, **When** de docent stopt met typen, **Then** wordt er niets opgeslagen
   en staat bij het veld dat een titel nodig is. **When** de docent het menu dan sluit, **Then** staat de laatst
   opgeslagen titel er weer.
6. **Given** een cursus met "Alles bijgewerkt", **When** de docent de titel of beschrijving wijzigt, **Then**
   toont de publiceerknop "Niet bijgewerkt" en verandert er niets op de bril.
7. **Given** opslaan mislukt, **When** de docent een titel heeft ingevuld, **Then** ziet de docent dat het
   mislukte, blijft de ingevulde tekst staan en telt die als niet-opgeslagen wijziging.

---

### User Story 3 - Alles over de cursus op één plek (Priority: P2)

De titelknop laat met een icoon zien wie de cursus ziet. Onderaan het titelmenu staan de beschikbaarheid, de
versie op de bril en een rode knop om de hele cursus te verwijderen.

**Why this priority**: dit maakt de topbar rustiger, maar de beschikbaarheid is ook via de eigen knop te vinden.

**Independent Test**: wijzig de beschikbaarheid eerst via de topbar en daarna via het titelmenu, en controleer
dat alle plekken hetzelfde tonen. Verwijder daarna de cursus via het menu.

**Acceptance Scenarios**:

1. **Given** een cursus die Selectief is, **When** de docent de titelknop bekijkt, **Then** staat vóór de titel
   een gebouw met deelteken in de kleur van Selectief, en noemt de tooltip die beschikbaarheid.
2. **Given** de titelknop, **When** de docent hem aanwijst of er met het toetsenbord heen gaat, **Then**
   verschijnt een potloodicoon zonder dat er iets verschuift.
3. **Given** het titelmenu, **When** de docent op de beschikbaarheid klikt, **Then** verschijnen dezelfde opties
   als bij de beschikbaarheidsknop in de topbar.
4. **Given** een nieuwe keuze op een van beide plekken, **When** die is opgeslagen, **Then** tonen de topbarknop,
   het titelmenu en het icoon in de titelknop meteen dezelfde status.
5. **Given** een cursus die op de bril staat, **When** de docent het titelmenu opent, **Then** staan daar het
   versienummer en de datum en tijd van publicatie.
6. **Given** het titelmenu, **When** de docent op de rode knop "Cursus verwijderen" klikt, **Then** vraagt een
   bevestiging of de hele cursus weg mag, en verdwijnt er niets zolang de docent niet bevestigt.
7. **Given** de topbar, **When** de docent die bekijkt, **Then** staat er geen losse prullenbak meer.
8. **Given** een eigen kopie, **When** de docent het titelmenu opent, **Then** staat de beschikbaarheid op Privé,
   is die niet te wijzigen, met de bestaande uitleg, en is te zien waarop de kopie gebaseerd is.

---

### User Story 4 - Veilig terug naar de cursusbibliotheek (Priority: P2)

Links staat een duidelijke knop "Cursusbibliotheek" met een pijl. Is er nog iets niet opgeslagen, dan kan de
docent dat bij het teruggaan alsnog opslaan.

**Why this priority**: de terugknop was makkelijk te missen, en de huidige vraag biedt geen manier om alsnog op
te slaan.

**Independent Test**: wijzig een blok, klik op "Cursusbibliotheek" en probeer elk van de drie keuzes.

**Acceptance Scenarios**:

1. **Given** de editor, **When** de docent de topbar bekijkt, **Then** staat links een omrande knop met een pijl
   en de tekst "Cursusbibliotheek".
2. **Given** alles is opgeslagen, **When** de docent op die knop klikt, **Then** opent de cursusbibliotheek
   zonder vraag.
3. **Given** niet-opgeslagen wijzigingen, **When** de docent op die knop klikt, **Then** zijn de keuzes "Opslaan
   en terug", "Niet opslaan" en "Annuleren".
4. **Given** die vraag, **When** de docent "Opslaan en terug" kiest, **Then** worden alle wijzigingen opgeslagen
   en opent daarna de cursusbibliotheek. Mislukt het opslaan, dan blijft de docent in de editor, met een melding
   en met de wijzigingen.
5. **Given** die vraag, **When** de docent "Niet opslaan" kiest, **Then** opent de cursusbibliotheek zonder de
   niet-opgeslagen wijzigingen te bewaren.
6. **Given** die vraag, **When** de docent "Annuleren" kiest of op Escape drukt, **Then** blijft de editor zoals
   hij was.

---

### User Story 5 - Een topbar die niet beweegt (Priority: P2)

De knoppen staan direct na de titel en blijven op hun plek, wat de cursus ook voor publicatietoestand heeft. Een heel lange
titel duwt niets uit beeld. (Gewijzigd op 23 december 2026: eerst stonden de knoppen los van de titellengte vast.)

**Why this priority**: verschuivende knoppen leiden tot misklikken. Deel 1 loste dit alleen rechts op.

**Independent Test**: vergelijk de plek van alle knoppen bij een titel van 5 en van 255 tekens, en in de drie
publicatietoestanden.

**Acceptance Scenarios**:

1. **Given** een schermbreedte van 1024, 1280, 1440 of 1920 pixels, **When** de titel 5 of 255 tekens lang is,
   **Then** staan de knoppen links direct na de titel, blijven de knoppen rechts staan en eindigt de lange titel op "…".
2. **Given** een van die breedtes, **When** de cursus van "Niet gepubliceerd" naar "Alles bijgewerkt" en "Niet
   bijgewerkt" gaat, **Then** verschuift er geen knop en wordt de topbar niet hoger.
3. **Given** dezelfde cursus en schermbreedte, **When** de topbar vóór en na deze feature vergeleken wordt,
   **Then** is hij niet hoger geworden.

### Edge Cases

- **Nog open punten bij publiceren of bijwerken**: de wijzigingen worden wel opgeslagen; daarna verschijnt de
  bestaande lijst "Nog niet klaar om te publiceren" en wordt er niets gepubliceerd.
- **Bevestiging of waarschuwing geannuleerd**: er wordt niets gepubliceerd; wat vooraf is opgeslagen, blijft opgeslagen.
- **Na het opslaan is er niets nieuws** (de docent heeft een wijziging teruggedraaid): de knop gaat naar "Alles
  bijgewerkt", zonder nieuwe versie.
- **Van bril halen met niet-opgeslagen wijzigingen**: dat kan; de wijzigingen blijven in de editor staan.
- **Typen terwijl er wordt opgeslagen**: de tekst die daarna getypt is, gaat niet verloren en wordt ook
  opgeslagen. De laatst getypte tekst wint altijd.
- **Teruggaan of publiceren vlak na het typen**: de laatste titel en beschrijving worden eerst opgeslagen.
- **Lege beschrijving**: wordt net als een lege titel niet opgeslagen, omdat elke cursus al een beschrijving
  moet hebben.
- **Titel of beschrijving te lang**: de bestaande grenzen (255 en 1000 tekens) en tellers blijven.
- **Collega heeft intussen gepubliceerd**: het bestaande venster "Cursus is intussen gepubliceerd" verschijnt,
  ook bij automatisch opslaan.
- **Beschikbaarheid beperken en beperkte video's**: de bestaande vragen en waarschuwingen blijven. Wordt daar
  geannuleerd, dan blijft overal de oude status staan.
- **Cursus die nooit gepubliceerd is of van de bril is gehaald**: het titelmenu zegt "Niet gepubliceerd" in
  plaats van een versie met datum.
- **Ongedaan maken na een nieuwe titel**: de laatste blokwijziging wordt teruggedraaid; de nieuwe titel blijft staan.
- **Browsertabblad sluiten of herladen met niet-opgeslagen wijzigingen**: de browser stelt zijn eigen vraag,
  zoals nu.

## Requirements *(mandatory)*

### Functional Requirements

**Publiceerknop**

- **FR-001**: De topbar MUST de publicatiestatus en het publiceren in één compacte knop tonen. De losse status met
  versie en datum en de oude publiceerknop MUST verdwijnen.
- **FR-002**: De knop MUST van links naar rechts een VR-brilicoon tonen en daarnaast de status, klein, boven de
  actie. Tussen icoon en tekst MUST geen lijn staan; vóór het pijltje, als dat er is, wel.
- **FR-003**: De hele knop MUST de kleur van de toestand hebben, los van de huisstijl:

  | Toestand | Status (klein) | Tekst (groot) | Kleur | Tekstkleur |
  |---|---|---|---|---|
  | Niet op de bril | Niet gepubliceerd | Publiceren | #18191c | wit |
  | Nieuwe wijzigingen | Niet bijgewerkt | Bijwerken | #f2a81d | #241800 |
  | Alles bijgewerkt | Alles bijgewerkt | Gepubliceerd | #135a63 | wit |

- **FR-004** *(gewijzigd door spec 027: alleen de plek van een blok wijzigen telt niet)*: Een cursus op de bril MUST "Niet bijgewerkt" tonen zodra de inhoud in de editor afwijkt van de
  versie op de bril, opgeslagen of niet.
- **FR-005**: "Publiceren" en "Bijwerken" MUST eerst alle wijzigingen opslaan. Lukt dat niet, dan MUST er niets
  gepubliceerd worden.
- **FR-006**: Bij "Niet gepubliceerd" MUST de knop geen pijltje en geen menu hebben. Bij "Niet bijgewerkt" MUST de
  knop bijwerken en alleen het pijltje het menu openen. Bij "Alles bijgewerkt" MUST de hele knop het menu openen.
- **FR-007**: Het menu MUST alleen "Van bril halen" bevatten. "Beschikbaarheid wijzigen" MUST uit dit menu
  verdwijnen.
- **FR-008**: "Van bril halen" MUST eerst een korte bevestiging vragen. De bestaande waarschuwingen over andere
  organisaties, ontvangers en niet-beschikbare video's MUST daarin blijven als ze gelden. Daarna MUST de toestand
  "Niet gepubliceerd" zijn.
- **FR-009**: De woorden "Onpubliceren" en "Wijzigingen publiceren" MUST uit de teksten van de editor verdwijnen,
  ook uit vensters en meldingen, en vervangen worden door "Van bril halen" en "Bijwerken".
- **FR-010**: "Publiceren" MUST eerst een korte bevestiging vragen die zegt dat de cursus op de VR-brillen van de
  organisatie komt, en wie hem dan in de cursusbibliotheek ziet. "Bijwerken" MUST NOT een bevestiging vragen. De keuze
  voor beschikbaarheid MUST uit het publiceervenster verdwijnen; publiceren en bijwerken gebruiken de opgeslagen
  beschikbaarheid. De controle op open punten en de waarschuwing over beperkte video's MUST bij beide blijven.

**Titelknop**

> Besluit 2026-12-23: het icoon uit FR-011 en acceptatiescenario 1 van User Story 3 is weggehaald. De beschikbaarheidsknop
> ernaast toont het al; de tooltip noemt de beschikbaarheid nog.

- **FR-011**: De titelknop MUST het beschikbaarheidsicoon (slot, gebouw of wereldbol, elk met deelteken) in de
  kleur van de status tonen, daarna de titel en een pijltje. Dit icoon vervangt het herkomsticoon.
- **FR-012** *(gewijzigd door spec 027: er is geen potlood meer)*: Bij aanwijzen en bij toetsenbordfocus MUST een potloodicoon verschijnen.
- **FR-013**: De tooltip MUST de beschikbaarheid noemen, en ook de volledige titel zodat een afgekapte titel te
  lezen is.
- **FR-014**: Een titel die niet past, MUST worden afgekapt met "…".

**Titelmenu**

- **FR-015** *(gewijzigd door spec 027: zonder beschikbaarheid)*: De titelknop MUST een menu openen dat onder de knop staat, met van boven naar beneden: het veld
  "Titel", een groot veld "Beschrijving", de beschikbaarheid, de versie en "Cursus verwijderen".
- **FR-016**: Titel en beschrijving MUST in het menu zelf aan te passen zijn. "Naam en beschrijving…" en de
  bijbehorende pop-up MUST verdwijnen. Een leeg beschrijvingsveld MUST de voorbeeldtekst "Voor wie is deze cursus,
  welk niveau en hoe lang duurt hij?" tonen.
- **FR-017** *(gewijzigd door spec 027: de beschikbaarheid staat alleen in de topbar)*: De beschikbaarheid MUST een knop met icoon en status zijn, met dezelfde opties, vragen en
  waarschuwingen als de beschikbaarheidsknop in de topbar. Die topbarknop MUST blijven bestaan.
- **FR-018** *(gewijzigd door spec 027: het titelmenu toont geen beschikbaarheid meer)*: De titelknop, het titelmenu en de beschikbaarheidsknop MUST altijd dezelfde, opgeslagen status
  tonen.
- **FR-019**: Van een cursus op de bril MUST het menu het versienummer en de datum en tijd van publicatie tonen;
  anders "Niet gepubliceerd".
- **FR-020**: "Cursus verwijderen" MUST een duidelijk rode knop met een prullenbak zijn. De losse verwijderknop in
  de topbar MUST verdwijnen.
- **FR-021**: Verwijderen MUST altijd een bevestiging vragen die zegt dat de hele cursus wordt verwijderd, met de
  bestaande tekst uit feature 020.
- **FR-022** *(gewijzigd door spec 027: alleen het icoon en de naam van de organisatie; de beschikbaarheid staat alleen in de topbar)*: Bij een eigen kopie MUST het onderste deel van het menu één regel "Gebaseerd op [cursus] van
  [organisatie]" tonen; bij andere cursussen niet. Bij een eigen kopie MUST de beschikbaarheid Privé
  en niet te wijzigen zijn, met de bestaande uitleg.

**Automatisch opslaan**

- **FR-023**: Een wijziging in titel of beschrijving MUST vanzelf worden opgeslagen: uiterlijk 2 seconden na de
  laatste toetsaanslag, en ook bij het verlaten van het veld en het sluiten van het menu.
- **FR-024**: Automatisch opslaan van titel en beschrijving MUST NOT blokwijzigingen opslaan. Die MUST met
  "Opslaan", "Publiceren", "Bijwerken" of "Opslaan en terug" worden opgeslagen.
- **FR-025**: Een gewijzigde beschikbaarheid MUST meteen worden opgeslagen en gelden, zonder opnieuw te
  publiceren, en MUST NOT de publiceerknop op "Niet bijgewerkt" zetten. Van een cursus die niet gepubliceerd is,
  zien andere organisaties nog niets (feature 020).
- **FR-026**: De gebruiker MUST na automatisch opslaan kort zien dat het is opgeslagen, of dat het mislukte. De
  melding MUST ook voor schermlezers bruikbaar zijn en MUST NOT iets laten verschuiven.
- **FR-027**: Een lege titel of beschrijving, ook met alleen spaties, MUST NOT worden opgeslagen, en het veld MUST
  zeggen waarom. Bij het sluiten van het menu MUST de laatst opgeslagen waarde terugkomen.
- **FR-028**: Mislukt automatisch opslaan, dan MUST de tekst in het veld blijven staan, als niet-opgeslagen
  wijziging tellen en bij een volgende wijziging of via "Opslaan" opnieuw opgeslagen worden.
- **FR-029**: Een wijziging in titel of beschrijving van een cursus op de bril MUST de publiceerknop op "Niet
  bijgewerkt" zetten en MUST NOT de versie op de bril veranderen.
- **FR-029a**: "Ongedaan maken" en "Opnieuw" MUST alleen blokwijzigingen terugdraaien of herhalen en MUST NOT de titel of
  beschrijving veranderen. In de velden "Titel" en "Beschrijving" MUST de sneltoets op de getypte tekst werken.

**Terugknop**

- **FR-030**: De terugknop MUST een omrande knop zijn met een pijl en de tekst "Cursusbibliotheek", en naar de
  cursusbibliotheek gaan.
- **FR-031**: Bij niet-opgeslagen wijzigingen MUST de terugknop de keuzes "Opslaan en terug", "Niet opslaan" en
  "Annuleren" geven. Zonder niet-opgeslagen wijzigingen MUST er geen vraag komen.
- **FR-032**: "Opslaan en terug" MUST pas teruggaan als alles is opgeslagen.
- **FR-033**: Verlaat de gebruiker de editor binnen het CMS op een andere manier, zoals via het hoofdmenu of de
  terugknop van de browser, dan MUST dezelfde vraag verschijnen. De eerste keuze heet dan "Opslaan en verlaten" als
  de gebruiker niet naar de cursusbibliotheek gaat.

**Vaste plekken en toegankelijkheid**

- **FR-034**: Vanaf 1024 pixels breed MUST de topbar niet hoger zijn dan vóór deze feature. Een andere
  publicatietoestand, ook tijdens het publiceren, MUST NOT een knop laten verschuiven. De publiceerknop en de
  beschikbaarheidsknop MUST direct na de titel staan; een lange titel MUST NOT een knop uit beeld duwen. De
  publiceerknop, de beschikbaarheidsknop en "Opslaan" MUST even groot zijn.
- **FR-035**: Alle knoppen, velden, menu's en vensters MUST met alleen het toetsenbord te bedienen zijn. Escape MUST
  een menu sluiten en de focus terugzetten op de knop die het opende.
- **FR-036**: Elk icoon met een betekenis of actie zonder zichtbare tekst MUST een toegankelijke naam hebben, ook het
  pijltje bij "Bijwerken".
- **FR-037**: Een status MUST NOT alleen aan kleur te herkennen zijn.

### Key Entities

- **Cursus**: heeft een titel, een beschrijving, een beschikbaarheid, een publicatietoestand en de inhoud in blokken.
- **Publicatietoestand**: niet op de bril, op de bril met nieuwe wijzigingen, of op de bril en alles bijgewerkt.
- **Gepubliceerde versie**: wat er op de bril staat, met een nummer en een moment van publicatie. Verandert alleen
  door te publiceren of bij te werken.
- **Beschikbaarheid**: Privé, Selectief (met gekozen organisaties) of Publiek. Staat los van de publicatietoestand.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In een usabilitytest met minstens 5 docenten zegt minstens 80% vóór het klikken juist dat "Publiceren"
  de cursus op de VR-bril zet.
- **SC-002**: In die test ziet minstens 80% zonder hulp of de bril de nieuwste versie van een cursus heeft.
- **SC-003**: In die test past minstens 80% zonder hulp binnen 30 seconden de titel van een cursus aan.
- **SC-004**: In die test vindt minstens 80% binnen 10 seconden de weg terug naar de cursusbibliotheek.
- **SC-005**: Een gewijzigde titel, beschrijving of beschikbaarheid is na het zien van de opslagmelding in alle
  gevallen bewaard na herladen, zonder op "Opslaan" te klikken.
- **SC-006**: Tussen de drie publicatietoestanden verschuift geen knop meer
  dan 1 pixel bij 1024, 1280, 1440 en 1920 pixels, en is de topbar niet hoger dan vóór deze feature.
- **SC-007**: Alle handelingen uit de user stories lukken met alleen het toetsenbord.
- **SC-008**: Alle functies die niet in deze specificatie veranderen, werken na de wijziging nog.

## Assumptions

- Deel 1 (feature 020) is de basis en is gebouwd.
- **Alleen cursusgegevens en beschikbaarheid slaan vanzelf op.** Voor blokwijzigingen blijft de knop "Opslaan" uit
  deel 1 nodig.
- Het label 360°/Plat blijft staan zoals het is.
- De editor zegt voortaan "Titel" in plaats van "Naam"; het gegeven zelf verandert niet.
- De bevestiging bij verwijderen is gedeeld met "Mijn cursussen" en verandert niet.
- Bestaande tests en handleidingen die oude teksten of plekken noemen, worden bijgewerkt.

**Buiten scope**: de cursus- en videobibliotheek, ook de publicatiestatus en namen daar; de onderdelen uit deel 1 die
hier niet genoemd worden (de knop "Opslaan", "nog te doen", canvas ordenen, en undo en redo voor blokken); automatisch opslaan van
blokwijzigingen; schermen smaller dan 1024 pixels; de Quest-app.
