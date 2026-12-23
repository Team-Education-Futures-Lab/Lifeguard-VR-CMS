# Feature Specification: Cursusoverzicht – elke cursus als dezelfde kaart, met thumbnail en logo van de organisatie

**Feature Branch**: `Development` (spec-map: `specs/015-course-overview-cards`)

**Created**: 2026-12-08

**Status**: Draft

**Input**: User description: "Spec 015: Cursusoverzicht – elke cursus als dezelfde kaart, met thumbnail en
logo van de organisatie. De pagina "Cursussen" toont eigen en overgenomen cursussen nu heel verschillend:
een eigen cursus is een dunne tekstregel, een overgenomen cursus (spec 010) heeft een thumbnail, een pil
"Overgenomen van <organisatie>" en "Op de Quest: versie N · datum", met veel lege ruimte. Gewenste kaart,
van links naar rechts in één brede, niet te hoge kaart: (1) thumbnail met daaronder titel (met label
360°/Plat) en herkomst; (2) logo van de organisatie van wie de cursus is, anders het standaardlogo (het
NRZ-logo); (3) wat er op de Quest staat plus de meldingen die er nu al staan; (4) de beschrijving,
afgekapt. Meer mag als het rustig blijft (NFR-03). Gedrag (klikken, secties, sortering, lege staten,
verwijderen, data-test-attributen) blijft hetzelfde. Eigen cursussen krijgen een thumbnail in de lijst;
de lijst van overgenomen cursussen krijgt het logo van de eigenaar. Standaardlogo wordt het NRZ-logo; kijk
ook naar de NRZ-stylesheet, die wordt de nieuwe standaard voor het project. Niet in deze spec: de
cursusbibliotheek, het venster van een overgenomen cursus, de editor, de Quest-API. Succescriteria: dezelfde
kaartindeling en hoogte voor eigen cursus, eigen kopie en overgenomen cursus; in één blik van wie, wat op de
Quest en waarover; op 1280 px vier onderdelen naast elkaar, smal onder elkaar."

**Bronnen**: `docs/Requirements.docx` FR-04 (huisstijl: logo en kleuren per organisatie), FR-02-VR
(vervangende afbeelding zonder thumbnail op de Quest), FR-12 (delen en overnemen), NFR-03 (eenvoudige
taal, docenten zonder technische kennis). Bouwt voort op feature 001 (organisaties, huisstijl), feature 004
(cursusoverzicht), feature 006 (publicatiestatus, live versie), feature 008 (thumbnail per cursus: de
thumbnail van de eerste video op de route), feature 009 (beschikbaarheid), feature 010 (overgenomen
cursussen, meldingen over nieuwe versies en ingetrokken cursussen), feature 011 (eigen kopie, "Gebaseerd
op …") en feature 012 (360° en plat). `docs/backlog.md`: "Cursusoverzicht: eigen en overgenomen cursussen
in dezelfde opmaak", "Iconen voor eigen, overgenomen en aangepaste cursussen" en "UI en standaardlogo's
afstemmen op NRZ". NRZ-huisstijl: `docs/NRZ stylesheet/` (logobestanden, "Kleurgebruik – B2B" en de
HEX-codes).

## Begrippen

- **Kaart**: de weergave van één cursus op de pagina "Cursussen". Elke cursus, van welke soort ook, krijgt
  dezelfde kaart.
- **Soort cursus**: *eigen cursus* (door de eigen organisatie gemaakt), *eigen kopie* (een eigen cursus die
  gebaseerd is op een overgenomen cursus, feature 011) of *overgenomen cursus* (een verwijzing naar de
  cursus van een andere organisatie, feature 010).
- **Eigenaar**: de organisatie van wie de cursus is. Bij een eigen cursus en een eigen kopie is dat de eigen
  organisatie; bij een overgenomen cursus de organisatie die hem gemaakt heeft.
- **Herkomst**: de korte tekst die zegt waar een cursus vandaan komt: "Eigen", "Gebaseerd op <cursus> van
  <organisatie>" of "Overgenomen van <organisatie>".
- **Standaardhuisstijl**: het logo en de kleuren die gelden voor een organisatie zonder eigen logo of eigen
  kleuren, en op de pagina's waar nog geen organisatie bekend is (inloggen, beheer). Nu Yonder; met deze
  feature de huisstijl van de NRZ.

## Clarifications

### Session 2026-12-08

- Q: Hoe ver moet de NRZ-huisstijl in deze spec gaan: alleen het standaardlogo, of ook de
  standaardkleuren? → A: Standaardlogo én standaardkleuren worden NRZ (hoofdkleur #0E4194, tweede kleur
  #009FE3), overal: inloggen, beheer, organisaties zonder eigen huisstijl en de kaart (User Story 4,
  FR-019, FR-020).
- Q: Welke thumbnail krijgt een eigen cursus die gepubliceerd is en daarna in het concept gewijzigd? → A:
  De thumbnail van de versie die op de Quest staat; zonder gepubliceerde versie die van het concept
  (User Story 2, FR-013).
- Q: Welke extra gegevens komen op de kaart, naast de vier hoofdonderdelen? → A: Elke kaart toont klein
  "N video's · N vragen" (bij een overgenomen cursus van de gekozen versie); alleen eigen cursussen en
  eigen kopieën tonen ook "bewerkt … geleden", de beschikbaarheid en de verwijderknop (FR-006). Later
  gewijzigd door spec 024: "bewerkt … geleden" vervalt.
- Q: Welke versie van het NRZ-logo komt op de kleine plekken (logovak op de kaart, vierkant logo in de
  navigatie)? → A: Op kleine plekken alleen het schild, uitgesneden uit het aangeleverde logo; op de
  inlogpagina's het volledige logo met tekst (FR-019).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Elke cursus als dezelfde kaart (Priority: P1)

Een docent opent de pagina "Cursussen". Elke cursus, eigen of overgenomen, staat er als een brede, niet te
hoge kaart met dezelfde indeling: links de thumbnail met daaronder de naam (met label 360°/Plat) en de
herkomst, dan het logo van de eigenaar, dan wat er op de Quest staat met eventuele meldingen, en rechts
de beschrijving. De docent ziet zo per cursus in één blik van wie hij is, wat er op de Quest staat en waar
hij over gaat.

**Why this priority**: Dit is de kern van de feature en lost het probleem uit de handmatige test van spec
010 op: eigen en overgenomen cursussen zien er nu heel verschillend uit en een overgenomen cursus laat veel
lege ruimte.

**Independent Test**: Met een organisatie die een eigen cursus, een eigen kopie en een overgenomen cursus
heeft: open "Cursussen" op een scherm van 1280 px breed. Alle drie de kaarten hebben dezelfde vier
onderdelen op dezelfde plek en dezelfde hoogte; klikken werkt zoals voorheen.

**Acceptance Scenarios**:

1. **Given** een eigen cursus, **When** de docent de pagina "Cursussen" opent, **Then** staat de cursus in
   een kaart met (van links naar rechts) de thumbnail met naam, label 360°/Plat en herkomst "Eigen", het
   logo van de eigen organisatie, de publicatiestatus ("Concept", "Gepubliceerd" of gepubliceerd met
   wijzigingen, zonder versienummer en datum; gewijzigd door spec 024) en de beschrijving.
2. **Given** een eigen kopie (feature 011), **When** de docent de pagina opent, **Then** heeft de kaart
   dezelfde indeling, met als herkomst "Gebaseerd op <cursus> van <organisatie>" en het logo van de eigen
   organisatie.
3. **Given** een overgenomen cursus (feature 010), **When** de docent de pagina opent, **Then** heeft de
   kaart dezelfde indeling, met als herkomst "Overgenomen van <organisatie>", het logo van die organisatie
   (zonder versienummer en datum; gewijzigd door spec 024) en dezelfde meldingen als nu (nieuwe versie beschikbaar, ingetrokken of
   geen nieuwe versies meer), plus klein het aantal video's en vragen van de gekozen versie.
4. **Given** de herkomst van een kaart, **When** de docent ernaar kijkt, **Then** staat er naast de tekst
   een icoon dat per soort verschilt (eigen, eigen kopie, overgenomen), op dezelfde plek op elke kaart.
5. **Given** kaarten van verschillende soorten op dezelfde pagina, **When** de docent ze vergelijkt,
   **Then** zijn ze even hoog en staan de onderdelen op dezelfde horizontale plek.
6. **Given** een lange beschrijving, **When** de kaart getoond wordt, **Then** staat de beschrijving
   afgekapt op hoogstens drie regels, en ziet de docent de volledige tekst als hij er met de muis op staat
   of de kaart met het toetsenbord kiest.
7. **Given** een eigen cursus of eigen kopie, **When** de docent op de kaart klikt, **Then** opent de
   editor van die cursus, zoals nu.
8. **Given** een overgenomen cursus, **When** de docent op de kaart klikt, **Then** opent het venster van
   de overgenomen cursus, zoals nu.
9. **Given** een eigen cursus of eigen kopie, **When** de docent op de verwijderknop op de kaart klikt,
   **Then** krijgt hij dezelfde bevestiging als nu en gaat de editor niet open.

---

### User Story 2 - Thumbnail voor elke cursus (Priority: P1)

Elke kaart begint met een afbeelding van de cursus, zodat docenten cursussen op het oog herkennen. Een
overgenomen cursus had die al; een eigen cursus en een eigen kopie krijgen hem nu ook. Is er geen video in
de cursus, dan staat er een vervangende afbeelding, net als op de Quest.

**Why this priority**: Zonder thumbnail bij eigen cursussen kan de kaart niet dezelfde indeling hebben; de
thumbnail is ook wat de cursus op de Quest herkenbaar maakt.

**Independent Test**: Maak een eigen cursus met een video op de route, een eigen cursus zonder video's en
publiceer er één. Op "Cursussen" toont elke kaart de verwachte afbeelding of de vervangende afbeelding.

**Acceptance Scenarios**:

1. **Given** een gepubliceerde eigen cursus, **When** de kaart getoond wordt, **Then** is de thumbnail die
   van de versie die op de Quest staat (feature 008: de eerste video op de route van die versie), dezelfde
   afbeelding die de Quest toont.
2. **Given** een eigen cursus die nooit gepubliceerd is of is ingetrokken, met een video op de route van
   het concept, **When** de kaart getoond wordt, **Then** is de thumbnail die van de eerste video op de
   route van het concept.
3. **Given** een cursus zonder video op de route (in de versie die getoond wordt), **When** de kaart getoond
   wordt, **Then** staat op de plek van de thumbnail een vervangende afbeelding, even groot als een
   thumbnail, zodat de kaart dezelfde indeling en hoogte houdt.
4. **Given** een overgenomen cursus, **When** de kaart getoond wordt, **Then** is de thumbnail die van de
   gekozen versie, zoals nu.
5. **Given** een thumbnail die niet geladen kan worden, **When** de kaart getoond wordt, **Then** staat de
   vervangende afbeelding er en blijft de kaart even hoog.

---

### User Story 3 - Logo van de eigenaar op de kaart (Priority: P2)

Op elke kaart staat het logo van de organisatie van wie de cursus is. Een docent ziet zo zonder te lezen of
een cursus van de eigen organisatie is of van een andere, en van welke.

**Why this priority**: Maakt het verschil tussen eigen en overgenomen cursussen in één oogopslag
zichtbaar; de herkomsttekst (User Story 1) zegt het al, maar minder snel.

**Independent Test**: Organisatie A met een eigen logo deelt een cursus; organisatie B zonder eigen logo
neemt hem over en maakt ook een eigen cursus. Op de pagina "Cursussen" van B staat bij de overgenomen
cursus het logo van A en bij de eigen cursus het standaardlogo.

**Acceptance Scenarios**:

1. **Given** een eigen cursus of eigen kopie van een organisatie met een eigen logo, **When** de kaart
   getoond wordt, **Then** staat het eigen logo erop.
2. **Given** een overgenomen cursus van een eigenaar met een eigen logo, **When** de kaart getoond wordt,
   **Then** staat het logo van de eigenaar erop, met de naam van de eigenaar als alternatieve tekst.
3. **Given** een organisatie (eigen of eigenaar) zonder eigen logo, **When** de kaart getoond wordt,
   **Then** staat het standaardlogo (NRZ) erop.
4. **Given** een eigenaar die zijn logo verwijdert of wijzigt, **When** de ontvanger de pagina opnieuw
   opent, **Then** ziet hij het nieuwe logo of het standaardlogo.
5. **Given** een eigenaar die door de beheerder verwijderd is, **When** de ontvanger de pagina opent,
   **Then** staat het standaardlogo op de kaart.

---

### User Story 4 - NRZ als standaardhuisstijl (Priority: P2)

De NRZ is de eindstakeholder. Het standaardlogo en de standaardkleuren worden die van de NRZ: overal waar
nu het Yonder-logo of de Yonder-kleuren als standaard staan, staan voortaan het NRZ-logo en de NRZ-kleuren.
Organisaties met een eigen logo of eigen kleuren houden die.

**Why this priority**: Het standaardlogo is nodig voor de kaart (User Story 3); de product owner wil dat
de NRZ-huisstijl de nieuwe standaard van het project wordt, en het is vreemd als de kaart het NRZ-logo
toont en de rest van het CMS het Yonder-logo.

**Independent Test**: Open de inlogpagina, de beheeromgeving en het CMS van een organisatie zonder eigen
huisstijl: overal staat het NRZ-logo en worden de NRZ-kleuren gebruikt. Bij een organisatie met een eigen
logo en kleuren is niets veranderd.

**Acceptance Scenarios**:

1. **Given** de inlogpagina voor organisaties of voor de beheerder, **When** iemand hem opent, **Then**
   staat het NRZ-logo erop.
2. **Given** de beheeromgeving, **When** de beheerder hem opent, **Then** staat het NRZ-logo in de
   navigatie.
3. **Given** een organisatie zonder eigen logo, **When** een docent het CMS opent, **Then** staat het
   NRZ-logo in de navigatie, in de huisstijlinstellingen (als standaardlogo) en op de kaarten van haar
   eigen cursussen.
4. **Given** een organisatie zonder eigen kleuren, **When** een docent het CMS opent, **Then** worden de
   NRZ-kleuren gebruikt: donkerblauw (#0E4194) als hoofdkleur en lichtblauw (#009FE3) als tweede kleur.
5. **Given** een organisatie met een eigen logo en eigen kleuren, **When** een docent het CMS opent,
   **Then** ziet ze haar eigen logo en kleuren, zoals nu.
6. **Given** de huisstijlinstellingen, **When** een docent op "Standaard" terugzet (logo of kleuren),
   **Then** krijgt ze het NRZ-logo en de NRZ-kleuren.

---

### User Story 5 - Ook op een smal scherm leesbaar (Priority: P3)

Op een smal scherm (tablet staand, telefoon) staan de onderdelen van de kaart onder elkaar in plaats van
naast elkaar, zonder dat tekst over elkaar loopt of buiten de kaart valt.

**Why this priority**: Docenten werken vooral op een laptop of pc; een smal scherm moet werken, maar is
niet de hoofdsituatie.

**Independent Test**: Open "Cursussen" op 375 px en 768 px breed: elke kaart is leesbaar, alle
onderdelen staan erop en niets loopt buiten de kaart.

**Acceptance Scenarios**:

1. **Given** een scherm van 1280 px breed of breder, **When** de pagina getoond wordt, **Then** staan de
   vier onderdelen van elke kaart naast elkaar.
2. **Given** een smal scherm, **When** de pagina getoond wordt, **Then** lopen de onderdelen onder elkaar,
   in dezelfde volgorde, en blijven de verwijderknop en de meldingen zichtbaar en te bedienen.

---

### Edge Cases

- **Cursus zonder beschrijving** (oude gegevens of een overgenomen versie zonder beschrijving): het
  beschrijvingsvak blijft leeg en de kaart houdt dezelfde indeling en hoogte.
- **Zeer lange naam of organisatienaam**: wordt afgekapt met een beletselteken, volledig in een tooltip;
  de kaart wordt er niet hoger van.
- **Logo met een afwijkende vorm** (heel breed, heel hoog, transparant): past binnen een vast vak zonder
  vervormd of afgesneden te worden.
- **Logo dat niet geladen kan worden**: het standaardlogo wordt getoond.
- **Eigenaar verwijderd** (feature 010, Clarifications): standaardlogo, en de herkomsttekst en meldingen
  zoals nu ("bestaat niet meer").
- **Eigen cursus gepubliceerd met wijzigingen in het concept**: de thumbnail is die van de versie op de
  Quest, ook als het concept een andere eerste video heeft; de status zegt dat er wijzigingen zijn.
- **Eigen cursus met alleen vragen of een eerste video die zacht verwijderd is**: de thumbnail volgt
  dezelfde regel als op de Quest (feature 008); is er geen afbeelding, dan de vervangende afbeelding.
- **Veel cursussen** (tientallen): de pagina blijft vlot laden en scrollen; afbeeldingen die nog niet in
  beeld zijn hoeven niet direct geladen te worden.
- **Lege staten, laden, fout**: "Cursussen laden…", de foutmelding met "Opnieuw", en de lege staat met de
  verwijzing naar de cursusbibliotheek werken zoals nu.

## Requirements *(mandatory)*

### Functional Requirements

**Kaart**

- **FR-001**: Het systeem MUST elke cursus op de pagina "Cursussen" (eigen cursus, eigen kopie en
  overgenomen cursus) tonen als een kaart met dezelfde indeling: (1) thumbnail met daaronder naam, label
  360°/Plat en herkomst; (2) logo van de eigenaar; (3) Quest-status en meldingen; (4) beschrijving.
- **FR-002**: Op een scherm breder dan 900 px MUST kaarten van alle soorten op dezelfde pagina even hoog
  zijn, en MUST elk onderdeel op elke kaart dezelfde breedte en plek hebben. Smaller lopen de onderdelen
  onder elkaar (User Story 5) en mag de hoogte per kaart verschillen.
- **FR-003** *(gewijzigd door spec 027: zichtbaar zijn alleen het icoon en de naam van de organisatie; de betekenis is er voor schermlezers)*: De herkomst MUST per soort een tekst en een icoon tonen: "Eigen" bij een eigen cursus,
  "Gebaseerd op <cursus> van <organisatie>" bij een eigen kopie (feature 011), "Overgenomen van
  <organisatie>" bij een overgenomen cursus (feature 010). Het icoon MUST per soort verschillen en op elke
  kaart op dezelfde plek staan; de betekenis MUST ook als tekst beschikbaar zijn (niet alleen als icoon).
- **FR-004**: Het onderdeel status MUST per soort tonen: bij eigen cursussen en eigen kopieën de
  publicatiestatus (feature 006, inclusief "gepubliceerd met wijzigingen"); bij overgenomen cursussen de
  bestaande meldingen (nieuwe versie beschikbaar, ingetrokken, geen nieuwe versies meer). Versienummer,
  datum en het type op de Quest MUST NOT op de kaart staan (gewijzigd door spec 024, FR-018).
- **FR-005**: De beschrijving MUST afgekapt worden op hoogstens drie regels; de volledige tekst MUST
  beschikbaar zijn via een tooltip (muis en toetsenbordfocus).
- **FR-006**: Elke kaart MUST daarnaast klein het aantal video's en vragen tonen ("N video's · N
  vragen"); bij een overgenomen cursus die van de gekozen versie. De kaart van een eigen cursus en een
  eigen kopie MUST bovendien de beschikbaarheid (Privé, Selectief of Publiek) tonen, ook bij een concept,
  en de verwijderknop. "Bewerkt … geleden" MUST NOT meer op de kaart staan (gewijzigd door spec 024,
  FR-011 en FR-018). De aantallen MUST rustig en klein getoond worden, zodat de vier hoofdonderdelen de aandacht houden (NFR-03).
- **FR-007**: De kaart MUST een eigen, herbruikbaar onderdeel zijn dat niet afhangt van de pagina
  "Cursussen", zodat hij later in de cursusbibliotheek en de editor gebruikt kan worden.

**Gedrag dat hetzelfde blijft**

- **FR-008**: Een klik op de kaart van een eigen cursus of eigen kopie MUST de editor openen; een klik op
  de kaart van een overgenomen cursus MUST het venster van de overgenomen cursus openen. De kaart MUST met
  het toetsenbord te kiezen en te openen zijn.
- **FR-009**: De verwijderknop MUST dezelfde bevestiging tonen als nu en MUST NOT de editor openen. Hij
  MUST zichtbaar zijn bij toetsenbordfocus en op een aanraakscherm.
- **FR-010**: Eigen cursussen (met eigen kopieën) en "Overgenomen cursussen" MUST aparte secties blijven,
  met dezelfde sortering als nu; laden, foutmelding met "Opnieuw" en de lege staat MUST werken zoals nu.
- **FR-011**: Bestaande data-test-attributen op deze pagina (`taken-over-section`, `taken-over-row`,
  `taken-over-pill`, `based-on`, `course-availability`, `withdrawn`, `new-version-notice`, `newer-version`,
  `library-hint`, `create-error`) MUST blijven bestaan met dezelfde betekenis, of de e2e-tests van
  features 004, 006, 009, 010, 011 en 012 MUST in dezelfde wijziging worden bijgewerkt.

**Thumbnail**

- **FR-012**: De cursuslijst van de eigen organisatie MUST per cursus een thumbnail bevatten (of
  aangeven dat er geen is), zonder dat het CMS per cursus de hele inhoud hoeft op te halen.
- **FR-013**: De thumbnail van een eigen cursus of eigen kopie MUST die van de versie zijn die op de Quest
  staat (de live versie, feature 008), en als er geen live versie is die van het concept, met dezelfde regel:
  de eerste video op de route.
- **FR-014**: Zonder thumbnail (geen video op de route, of de afbeelding kan niet geladen worden) MUST de
  kaart een vervangende afbeelding tonen, even groot als een thumbnail, in de stijl van de vervangende
  afbeelding op de Quest (FR-02-VR).
- **FR-015**: Thumbnails van eigen cursussen MUST alleen zichtbaar zijn voor de eigen organisatie, met
  dezelfde afscherming als de andere afbeeldingen en video's van die organisatie (feature 001).

**Logo**

- **FR-016**: De lijst van overgenomen cursussen MUST per cursus het logo van de eigenaar bevatten, of
  aangeven dat de eigenaar geen eigen logo heeft of niet meer bestaat.
- **FR-017**: De kaart MUST het logo van de eigenaar tonen in een vast vak, met behoud van verhoudingen; bij
  een eigen cursus en een eigen kopie het logo van de eigen organisatie. Heeft de eigenaar geen eigen logo,
  is hij verwijderd, of kan het logo niet geladen worden, dan MUST het standaardlogo getoond worden.
- **FR-018**: Een wijziging of verwijdering van het logo van de eigenaar MUST zichtbaar zijn zodra de
  ontvanger de pagina opnieuw laadt.

**NRZ als standaardhuisstijl**

- **FR-019**: Het standaardlogo MUST het NRZ-logo zijn (uit `docs/NRZ stylesheet/`), overal waar nu het
  standaardlogo staat: de inlogpagina's voor organisaties en de beheerder, de navigatie van de
  beheeromgeving, de navigatie en de huisstijlinstellingen van een organisatie zonder eigen logo, en de
  kaart. Op kleine plekken (het logovak op de kaart, het vierkante logo in de navigatie) MUST alleen het
  schild getoond worden, uitgesneden uit het aangeleverde logo zonder kleuren of vorm te wijzigen; op de
  inlogpagina's MUST het volledige logo met de tekst "Nationale Raad Zwemveiligheid" staan.
- **FR-020**: De standaardkleuren MUST de NRZ-kleuren zijn: hoofdkleur donkerblauw #0E4194, tweede kleur
  lichtblauw #009FE3. Organisaties zonder eigen kleuren MUST deze automatisch krijgen; organisaties met
  eigen kleuren of een eigen logo MUST hun huisstijl houden.
- **FR-021**: Teksten en knoppen in de standaardhuisstijl MUST goed leesbaar blijven (voldoende contrast
  tussen tekst en achtergrond, op het niveau van WCAG AA).
- **FR-022**: Op de Quest (Quest-API, feature 007) MUST niets veranderen.

### Key Entities *(include if feature involves data)*

- **Cursus in de eigen lijst**: naam, beschrijving, videomodus, publicatiestatus, beschikbaarheid,
  tellers, laatst bewerkt, herkomst ("Gebaseerd op …") en nieuw: een thumbnail (of geen).
- **Overgenomen cursus in de lijst**: naam, beschrijving, gekozen versie, meldingen, thumbnail, eigenaar
  (naam, verwijderd) en nieuw: het logo van de eigenaar (of geen) en het aantal video's en vragen van de
  gekozen versie.
- **Standaardhuisstijl**: het standaardlogo en de standaardkleuren; nu Yonder, voortaan NRZ.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Op de pagina "Cursussen" hebben een eigen cursus, een eigen kopie en een overgenomen cursus
  dezelfde kaartindeling en precies dezelfde hoogte.
- **SC-002**: Op een scherm van 1280 px breed staan alle vier onderdelen van elke kaart naast elkaar; op
  375 px en 768 px breed staan ze onder elkaar en valt er geen tekst buiten de kaart.
- **SC-003**: In een handmatige test kan een docent voor elke kaart binnen 5 seconden zeggen van welke
  organisatie de cursus is, wat er op de Quest staat en waar de cursus over gaat.
- **SC-004**: De kaart blijft compact: op een scherm van 1280 × 800 px staan minstens vier kaarten tegelijk
  volledig in beeld.
- **SC-005**: Op geen enkele pagina van het CMS staat nog het Yonder-logo of een Yonder-kleur als standaard.
- **SC-006**: Alle bestaande e2e-tests van features 004, 006, 009, 010, 011 en 012 slagen, zonder of met
  bijgewerkte selectors.
- **SC-007**: De pagina "Cursussen" met 50 cursussen is even snel bruikbaar als nu (geen merkbare
  vertraging door thumbnails en logo's).

## Assumptions

- **Thumbnail van een eigen cursus**: die van de live versie als die er is (dezelfde afbeelding als op de
  Quest en bij een overgenomen cursus), anders van het concept. Bij "gepubliceerd met wijzigingen" kan het
  concept een andere eerste video hebben; dat zie je in de editor, niet op de kaart.
- **Logo's van andere organisaties tonen mag**: logo's staan nu al openbaar onder `/media/logos/` en de naam
  van de eigenaar staat al bij een overgenomen cursus; een organisatie die deelt, laat zich zien. Logo's zijn
  geen gevoelige gegevens.
- **NRZ-logo**: de bestanden zijn aangeleverd in `docs/NRZ stylesheet/` (`Logo_NRZ_los.png`, staand;
  `Logo_NRZ_los_lang.png`, liggend; `05 Logo_NRZ_RGB_schildwit.png`). Het schild los gebruiken is een keuze
  van de product owner (Clarifications 2026-12-08); de aangeleverde NRZ-documenten tonen het schild steeds
  met de tekst eronder, dus dit wordt bij de NRZ nagevraagd. Welk bronbestand voor het schild en welke variant op de
  inlogpagina's (staand of liggend) wordt in het plan gekozen; het logo wordt niet nagetekend of verkleurd.
- **NRZ-kleuren**: volgens "Kleurgebruik – B2B" zijn rood (#E30613), donkerblauw (#0E4194) en lichtblauw
  (#009FE3) de hoofdkleuren; groen (#6AAC12), geel (#F9DC00) en lichtgrijsblauw (#D2E7EB) zijn
  steunkleuren. In het huidige model (hoofdkleur en tweede kleur) worden donkerblauw en lichtblauw
  gebruikt; rood blijft voor waarschuwingen en verwijderen. Het lettertype van de NRZ valt buiten deze spec.
- **Wat buiten scope blijft van de NRZ-wens**: een volledige redesign van het CMS en de VR-app met Claude
  Studio, en of de huisstijl naar de beheerder gaat (backlog "UI en standaardlogo's afstemmen op NRZ"). Deze
  spec zet alleen de standaardhuisstijl om en maakt de kaart.
- **Buiten scope** (uit de opdracht): de cursusbibliotheek, het venster van een overgenomen cursus en de
  editor (wel hergebruik mogelijk, FR-007); eigen cursussen in de cursusbibliotheek tonen; het kiezen bij
  een nieuwe versie eenvoudiger maken; de Quest-API.
- **Iconen**: deze feature voert de iconen per soort in voor het cursusoverzicht; de cursusbibliotheek en
  de editor volgen bij hun eigen refactor (backlog "Iconen voor eigen, overgenomen en aangepaste
  cursussen").
- Organisaties zonder eigen logo of kleuren hebben die niet opgeslagen; zij volgen dus vanzelf de nieuwe
  standaard. Er hoeft geen bestaande huisstijl omgezet te worden.
