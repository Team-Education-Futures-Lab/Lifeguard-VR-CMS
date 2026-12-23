# Feature Specification: Klassikale les (CMS-kant)

**Feature Branch**: `Development` (spec-map: `specs/017-classroom-session`)

**Created**: 2026-12-08

**Status**: Draft

**Input**: User description: "Klassikale les (FR-20 in docs/requirements.docx, samen met FR-11-VR van
de Quest-app). Deze spec focust alleen op het bouwen van de CMS-kant. Doel: een cursus klassikaal
kunnen spelen. Eén cursist speelt de cursus op de Quest; de andere mensen in de ruimte (klasgenoten,
docent) doen mee met hun telefoon, op de manier van Kahoot. Het CMS host de les." Met rollen (speler,
meespelers, docent, CMS), het verloop in 7 stappen, meekijken via de castfunctie van de Quest (alleen
uitleg op "Quest koppelen"), randvoorwaarden (internet, uitbreiding Quest-API-contract, AVG,
misbruik, realtime door nginx, lichte telefoonpagina) en zes open punten voor `/speckit-clarify`.
(volledige tekst: zie de opdracht bij `/speckit-specify` van 2026-12-08)

**Bronnen**: `docs/requirements.docx` FR-20 (CMS host een klassikale les) en FR-11-VR (de Quest
start de klassikale les), FR-09-VR (gewoon spelen blijft offline werken), NFR-03 (eenvoudige taal).
Bouwt voort op spec 007 (Quest-API en de pagina "Quest koppelen", contract
`specs/007-quest-api/contracts/quest-api.md`), spec 005 (vragen met vertakkingen en goede
antwoorden), spec 006 (cursusversies) en spec 013 (QR-code en uitleg op "Quest koppelen"). Het ERD
(`docs/Diagrams.simp`) krijgt er gegevens over sessies bij als het plan die in de database bewaart
(zie Dependencies). De Quest-app krijgt later een eigen spec (FR-11-VR).

## Begrippen

- **Klassikale les** (ook: **sessie**): één keer een cursus klassikaal spelen. Begint als de speler
  hem in de bril start en eindigt als de speler stopt, de cursus klaar is of de sessie verloopt.
- **Speler**: de cursist met de Quest op. Hij speelt de cursus en kiest zelf bij elke vraag het
  antwoord waarmee de cursus verdergaat. Er is altijd precies één speler.
- **Meespeler**: iemand in de ruimte die met zijn telefoon meedoet. Anoniem, zonder app en zonder
  account.
- **Docent**: de persoon aan de laptop die op het schoolscherm (digibord, beamer, tv) staat. Hij is in
  het CMS ingelogd als de organisatie.
- **Schoolscherm** (ook: **docentscherm**): de pagina in het CMS die de docent tijdens de les open
  heeft en die de klas ziet.
- **Telefoonpagina**: de webpagina die een meespeler opent na het scannen van de QR-code.
- **Sessiecode**: de korte code waarmee meespelers aan een sessie meedoen. Staat op het schoolscherm,
  als QR-code en als tekst om in te typen. Niet de koppelcode van de Quest en niet de inlogcode van de
  organisatie.
- **Vraagmoment**: de tijd waarin meespelers op één vraag kunnen stemmen. Het opent als de Quest bij
  een vraag komt en sluit na de stemtijd of als de docent op "Stemmen sluiten" drukt.
- **Stemtijd**: hoe lang een vraagmoment standaard openstaat.
- **Uitslag**: per antwoord het percentage van de stemmen, na het sluiten van een vraagmoment.
- **Eindoverzicht**: aan het eind van de les per vraag het percentage van de klas dat goed had en wat
  de speler koos. Alleen te zien op het schoolscherm dat open staat; het wordt niet bewaard.
- **Wachtruimte**: de toestand van een sessie na het starten en vóór "Les starten": meespelers doen
  al mee, de cursus in de bril is nog niet begonnen.

## Beslissingen

Deze punten volgen uit de opdracht of zijn door deze spec ingevuld waar de opdracht niets zei
(gemarkeerd met *voorstel*). De open punten uit de opdracht zijn in `/speckit-clarify` van
2026-12-08 beslist (zie Clarifications).

1. **Eén beslisser.** De meespelers stemmen alleen; het antwoord van de speler in VR bepaalt de route
   door de cursus. Vertakkingen werken zoals bij gewoon spelen.
2. **Elke cursus kan klassikaal.** Er komt geen instelling per cursus en geen aparte publicatie.
3. **De Quest start de sessie**, niet de docent. Het CMS maakt de sessie aan op verzoek van een
   gekoppelde Quest (koppelcode, spec 007) en geeft een sessiecode terug.
4. **Meekijken gaat via de castfunctie van de Quest zelf.** Het CMS bouwt geen videostream; het geeft
   alleen uitleg op "Quest koppelen".
5. **Het contract wordt niet eenzijdig gewijzigd.** Deze spec legt vast wat het contract moet bieden
   (FR-030 t/m FR-036); de precieze vorm wordt in het plan als voorstel uitgewerkt en met de
   Quest-app afgestemd voordat het in `quest-api.md` komt. Het wordt een toevoeging binnen v1
   (bestaande endpoints veranderen niet).
6. **Stemtijd standaard 30 seconden** (bevestigd). De docent kan per sessie kiezen uit
   15, 30, 45 of 60 seconden; de keuze geldt voor de volgende vraagmomenten. "Stemmen sluiten" kan
   altijd eerder.
7. **Stem wijzigen mag niet** (bevestigd): de eerste keuze van een meespeler ligt vast, zoals bij
   Kahoot. "x van y hebben gestemd" telt telefoons, niet klikken.
8. **Nu geen punten en geen ranglijst**, alleen percentages (bevestigd). Daarom ook **geen
   bijnaam**: een meespeler vult niets in en blijft volledig anoniem. Ranglijsten, gebruikersnamen
   en scores komen in de toekomst in een eigen spec; die valt buiten deze feature (FR-060).
9. **Minstens 40 meespelers per sessie** zonder merkbare vertraging, en minstens 10 sessies tegelijk
   op de server. De harde bovengrens per sessie is 100 meespelers (bevestigd).
10. **De docent is ingelogd als de organisatie van de Quest** (bevestigd). Het schoolscherm toont
    alleen sessies van de eigen organisatie. Een laptop zonder login kan een sessie niet openen (de
    sessiecode alleen is genoeg om mee te stemmen, niet om de les te leiden).
11. **De speler wacht op de klas** (bevestigd). Zolang het vraagmoment open is, kan de speler in VR
    nog geen antwoord kiezen; dat kan pas als het vraagmoment gesloten is en de Quest de uitslag
    heeft. De wachttijd is hoogstens de stemtijd; de docent kan eerder sluiten. Heeft de Quest geen
    verbinding, dan wacht hij niet en speelt hij verder als gewone cursus.
12. **Niets bewaren na de les** (bevestigd). Stemmen, meespelers, uitslagen en de sessie zelf
    bestaan alleen zolang de sessie loopt. Het eindoverzicht staat op het schoolscherm dat open is
    als de les eindigt; wordt die pagina gesloten of herladen, dan is het weg.
13. **De les begint pas als de docent op "Les starten" drukt** (bevestigd). Na het starten in de bril
    staat de sessie in de wachtruimte: meespelers doen mee, de Quest toont de sessiecode en wacht.
    Zo mist niemand het begin van de cursus.

## Clarifications

### Session 2026-12-09

- Q: Moeten er instellingen van de webserver van de VPS aangepast worden voor de klassikale les? →
  A: Alleen als het echt nodig is; de rest gaat naar de backlog. Uitgezocht: voor gewoon gebruik is
  niets nodig (Dependencies, FR-037); alleen extra verbindingen voor de volle schaal staan als
  backlog-item, op te pakken als de belastingtest in productie dat laat zien.

### Session 2026-12-08

- Q: Krijgen meespelers punten of een ranglijst zoals bij Kahoot, of zien ze alleen percentages? →
  A: Nu alleen percentages, zonder bijnaam; ranglijsten en gebruikersnamen komen later in een eigen
  spec (Beslissingen 8, FR-060).
- Q: Wie mag het schoolscherm van een sessie openen? → A: Alleen wie in het CMS is ingelogd als de
  organisatie van de Quest (Beslissingen 10, FR-010).
- Q: Wat gebeurt er als de speler in VR al een antwoord kiest terwijl de klas nog stemt? → A: Dat kan
  niet: de Quest laat de speler wachten tot het vraagmoment gesloten is en hij de uitslag heeft
  (Beslissingen 11, FR-027, FR-028, FR-033).
- Q: Hoeveel meespelers moet één sessie minimaal soepel aankunnen? → A: 40, met een harde grens van
  100 per sessie en minstens 10 sessies tegelijk (Beslissingen 9, FR-024, SC-002, SC-003).
- Q: Hoe lang staat een vraag standaard open, en mag de docent dat aanpassen? → A: Standaard 30
  seconden; de docent kiest per sessie 15, 30, 45 of 60 (Beslissingen 6, FR-014).
- Q: Begint de cursus in de bril meteen, of wacht de Quest tot de docent op "Les starten" drukt? →
  A: De Quest wacht in de wachtruimte tot de docent op "Les starten" drukt (Beslissingen 13, FR-006,
  FR-030a).
- Q: Mag een meespeler zijn stem wijzigen zolang het vraagmoment open is? → A: Nee, de eerste keuze
  telt (Beslissingen 7, FR-021, FR-023).
- Q: Hoe lang blijft het eindoverzicht van een les bewaard? → A: Niet: alles wordt gewist zodra de
  les eindigt; het eindoverzicht is alleen te zien op het schoolscherm dat dan open staat
  (Beslissingen 12, FR-016, FR-052).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Klassikaal stemmen op een vraag (Priority: P1)

Een speler start in de bril "Klassikaal spelen" bij een gedownloade cursus. De docent opent op de
laptop aan het digibord de sessie in het CMS; het schoolscherm toont een QR-code en de sessiecode.
Twintig leerlingen scannen de QR-code en zien op hun telefoon "Wacht tot de les begint…"; de teller op
het schoolscherm loopt op naar 20. De docent drukt op "Les starten" en de cursus begint in de bril;
de telefoons tonen "Kijk mee…". De Quest komt bij een vraag: de telefoons tonen 2–4 grote gekleurde
knoppen, het schoolscherm toont de vraag, de timer en "12 van 20 hebben gestemd". Na de stemtijd (of
na "Stemmen sluiten") ziet iedereen per antwoord het percentage, ook de speler in de bril. De speler
kiest in VR zijn antwoord; de telefoons en het schoolscherm tonen welk antwoord goed was.

**Why this priority**: Dit is de kern van FR-20: zonder sessie, meedoen en stemmen is er geen
klassikale les. Alle andere stories bouwen hierop voort.

**Independent Test**: Zonder echte Quest, met een testhulpmiddel dat de Quest-kant van het contract
nabootst (sessie starten, vraag openen, antwoord van de speler doorgeven): start een sessie, open het
schoolscherm, doe met drie telefoons (of browsers) mee, open een vraag, stem, sluit de stemming en
controleer de percentages op het schoolscherm, op de telefoons en in het antwoord aan de "Quest".

**Acceptance Scenarios**:

1. **Given** een gekoppelde Quest met een gedownloade cursus, **When** de Quest het CMS om een sessie
   vraagt, **Then** krijgt hij een sessiecode terug en staat de sessie bij de organisatie van die
   Quest klaar om geopend te worden.
2. **Given** een lopende sessie, **When** de docent (ingelogd als die organisatie) het schoolscherm
   opent, **Then** ziet hij de naam van de cursus, de QR-code, de sessiecode als tekst en het aantal
   meespelers (eerst 0).
3. **Given** het schoolscherm toont de QR-code, **When** een meespeler hem met de camera van zijn
   telefoon scant en de link opent, **Then** doet hij mee zonder iets in te vullen en loopt de teller
   op het schoolscherm binnen 2 seconden met 1 op.
4. **Given** een meespeler die de QR-code niet kan scannen, **When** hij de telefoonpagina opent en
   de sessiecode intypt, **Then** doet hij net zo mee als na scannen.
4a. **Given** de sessie staat in de wachtruimte, **When** de docent op "Les starten" drukt, **Then**
   hoort de Quest binnen 2 seconden dat hij mag beginnen en gaan de telefoons van "Wacht tot de les
   begint…" naar "Kijk mee…". Vóór die klik begint de cursus in de bril niet.
5. **Given** er is geen vraagmoment open, **When** een meespeler naar zijn telefoon kijkt, **Then**
   ziet hij "Kijk mee…".
6. **Given** de Quest meldt dat hij bij een vraag is, **When** het vraagmoment opent, **Then** tonen
   de telefoons binnen 2 seconden de 2–4 antwoorden als grote gekleurde knoppen (met letter A–D en de
   antwoordtekst), en toont het schoolscherm de vraagtekst, de antwoorden, een aflopende timer en
   "x van y hebben gestemd".
7. **Given** een open vraagmoment, **When** een meespeler een antwoord kiest, **Then** ziet hij dat
   zijn stem is ontvangen en loopt "x van y" op het schoolscherm op; hij ziet niet hoe anderen
   stemmen.
8. **Given** een open vraagmoment, **When** de stemtijd om is of de docent op "Stemmen sluiten"
   drukt, **Then** kunnen er geen stemmen meer bij, en tonen het schoolscherm, de telefoons en de
   Quest per antwoord het percentage van de uitgebrachte stemmen.
9. **Given** de uitslag is getoond, **When** de speler in VR een antwoord kiest, **Then** tonen het
   schoolscherm en de telefoons welk antwoord (of welke antwoorden) goed was, welk antwoord de speler
   koos en de feedback van de vraag als die er is; daarna gaan de telefoons terug naar "Kijk mee…".
10. **Given** een meespeler heeft al gestemd, **When** hij in hetzelfde vraagmoment nog een keer
    probeert te kiezen, **Then** kan dat niet: de andere knoppen zijn niet meer te kiezen, zijn eerste
    keuze telt en "x van y" blijft gelijk.

---

### User Story 2 - Eindoverzicht en afsluiten van de les (Priority: P2)

Aan het eind van de cursus (of als de speler stopt) toont het schoolscherm per vraag hoeveel procent
van de klas goed had en wat de speler koos. De docent bespreekt dat met de klas. Daarna is de
sessiecode niet meer bruikbaar.

**Why this priority**: Het eindoverzicht maakt de les compleet en geeft de docent stof voor de
nabespreking; stemmen per vraag (P1) werkt ook zonder.

**Independent Test**: Speel met het testhulpmiddel een sessie met drie vraagmomenten, beëindig de
sessie vanaf de "Quest" en controleer het eindoverzicht op het schoolscherm, het eindscherm op de
telefoons en dat de sessiecode daarna geweigerd wordt.

**Acceptance Scenarios**:

1. **Given** een sessie met afgeronde vraagmomenten, **When** de Quest de sessie beëindigt, **Then**
   toont het schoolscherm per vraag (in de volgorde waarin ze gespeeld zijn) de vraagtekst, het
   percentage meespelers dat een goed antwoord koos en het antwoord van de speler (goed of fout).
2. **Given** de sessie is beëindigd, **When** een meespeler naar zijn telefoon kijkt, **Then** ziet
   hij "De les is afgelopen" en kan hij niets meer doen.
3. **Given** de sessie is beëindigd, **When** iemand de sessiecode of de QR-code daarna gebruikt,
   **Then** meldt de telefoonpagina dat deze les niet (meer) bestaat.
4. **Given** het schoolscherm toont het eindoverzicht, **When** de docent de pagina sluit of
   herlaadt, **Then** is het eindoverzicht weg en staat de sessie niet meer in het CMS; er is niets
   van bewaard.
5. **Given** de docent wil eerder stoppen, **When** hij op het schoolscherm op "Les beëindigen" drukt
   en bevestigt, **Then** eindigt de sessie zoals hierboven en hoort de Quest bij zijn volgende
   contact dat de sessie voorbij is (de speler speelt dan verder als gewone cursus).

---

### User Story 3 - Docent bedient het vraagmoment (Priority: P2)

De docent wil het tempo van de les bepalen: hij kiest hoe lang een vraag openstaat en sluit de
stemming eerder als iedereen gestemd heeft.

**Why this priority**: Maakt de les prettig te leiden, maar de standaardstemtijd werkt ook zonder.

**Independent Test**: Verander op het schoolscherm de stemtijd naar 15 seconden, open een vraag met
het testhulpmiddel en controleer dat de timer bij 15 begint; open nog een vraag en sluit hem met
"Stemmen sluiten" na 3 seconden.

**Acceptance Scenarios**:

1. **Given** een lopende sessie, **When** de docent de stemtijd op 15, 30, 45 of 60 seconden zet,
   **Then** gebruiken alle volgende vraagmomenten die tijd (een vraagmoment dat al open is houdt zijn
   tijd).
2. **Given** een open vraagmoment, **When** de docent op "Stemmen sluiten" drukt, **Then** sluit het
   vraagmoment direct, ook als de timer nog loopt.
3. **Given** alle meespelers hebben gestemd, **When** de timer nog loopt, **Then** blijft het
   vraagmoment open tot de tijd om is of de docent sluit, en toont het schoolscherm duidelijk
   "Iedereen heeft gestemd".

---

### User Story 4 - Uitleg over casten op "Quest koppelen" (Priority: P3)

Een docent die voor het eerst een klassikale les geeft, leest op het tabblad "Quest koppelen" hoe hij
het beeld van de Quest op het schoolscherm krijgt en wat hij kan doen als dat niet lukt.

**Why this priority**: Nodig om mee te kijken, maar er wordt niets voor gebouwd behalve tekst, en
de stemfunctie werkt ook zonder meekijken.

**Independent Test**: Open "Quest koppelen" en controleer dat de uitleg de punten uit FR-040 noemt,
in eenvoudige taal (NFR-03), en dat de bestaande koppelcode, QR-code en uitleg van spec 013
ongewijzigd werken.

**Acceptance Scenarios**:

1. **Given** het tabblad "Quest koppelen", **When** de docent het opent, **Then** vindt hij een
   apart, in- en uitklapbaar blok "Beeld van de Quest op het schoolscherm" met stappen voor casten
   naar een tv of Chromecast en naar de laptop via de castpagina van Meta in de browser.
2. **Given** het blok over casten, **When** de docent "Lukt het niet?" leest, **Then** staat daar dat
   schoolwifi casten vaak blokkeert en welke alternatieven er zijn (de hotspot van een telefoon, of
   de Quest met een USB-kabel aan de laptop).
3. **Given** de uitleg noemt de castpagina van Meta, **When** de docent op de link klikt, **Then**
   opent die in een nieuw tabblad.

---

### User Story 5 - Verbinding valt weg (Priority: P3)

Tijdens de les valt de wifi van de Quest weg. De speler speelt gewoon verder; de klas ziet op het
schoolscherm dat de bril geen verbinding meer heeft. Komt de verbinding terug, dan doet de Quest weer
mee bij de volgende vraag.

**Why this priority**: Robuustheid; de les mag niet vastlopen, maar het hoofdpad werkt zonder.

**Independent Test**: Laat het testhulpmiddel na het openen van de sessie een tijd niets sturen en
controleer de melding op het schoolscherm; laat het daarna weer een vraag openen en controleer dat de
sessie gewoon verdergaat.

**Acceptance Scenarios**:

1. **Given** een lopende sessie, **When** het CMS 30 seconden niets van de Quest hoort, **Then** toont
   het schoolscherm "De bril heeft geen verbinding" en blijven de telefoons op "Kijk mee…" (of op de
   uitslag die al getoond werd).
2. **Given** de Quest had geen verbinding, **When** hij binnen 15 minuten weer een vraag meldt,
   **Then** verdwijnt de melding en gaat de sessie verder met die vraag.
3. **Given** de Quest heeft 15 minuten geen contact gehad, **When** die tijd om is, **Then** eindigt
   het CMS de sessie zelf (zoals in User Story 2) en kan de Quest hem niet meer gebruiken.
4. **Given** een open vraagmoment, **When** de Quest de verbinding verliest, **Then** sluit het
   vraagmoment gewoon na de stemtijd en blijft de uitslag op het schoolscherm staan; het antwoord van
   de speler wordt dan niet getoond.

---

### Edge Cases

- **De Quest heeft een oudere versie van de cursus gedownload**: de sessie gebruikt de vragen en
  antwoorden van precies de versie die de Quest speelt (die bestaat nog in de versiegeschiedenis),
  niet de nieuwste.
- **Een vraag waarvan geen antwoord goed is gemarkeerd**: de uitslag toont alleen de percentages; bij
  "goed antwoord" staat niets en het eindoverzicht toont voor die vraag "geen goed antwoord".
- **Meer dan één goed antwoord**: alle goede antwoorden worden als goed getoond; een meespeler had
  het goed als hij één van de goede antwoorden koos.
- **Dezelfde vraag komt twee keer langs** (een route loopt terug): elk bezoek is een eigen
  vraagmoment en een eigen regel in het eindoverzicht.
- **Een vraag die een einde is** (geen antwoord verbonden, spec 005): wordt gewoon als vraagmoment
  gespeeld; daarna beëindigt de Quest de sessie.
- **De speler wil al kiezen terwijl de klas nog stemt**: de Quest laat hem wachten tot het
  vraagmoment gesloten is (hoogstens de stemtijd); het schoolscherm toont dat de speler wacht
  (FR-012), zodat de docent eerder kan sluiten als iedereen gestemd heeft.
- **Niemand stemt**: de uitslag toont "Niemand heeft gestemd" in plaats van percentages (geen deling
  door nul); in het eindoverzicht staat bij die vraag "–".
- **Een meespeler doet mee tijdens een open vraagmoment**: hij ziet direct de knoppen en mag nog
  stemmen; "y" in "x van y" loopt op.
- **Een meespeler sluit zijn telefoon of verliest verbinding**: hij telt niet meer mee in "y" zodra
  het CMS hem 30 seconden niet heeft gehoord; een al uitgebrachte stem blijft tellen. Opent hij de
  pagina weer (zelfde browser), dan doet hij verder als dezelfde meespeler.
- **Een meespeler opent de link in een tweede tabblad of herlaadt**: dat is dezelfde meespeler
  (zelfde browser); hij krijgt geen tweede stem.
- **Een meespeler wist zijn browsergegevens of gebruikt een privévenster**: hij kan opnieuw meedoen
  als nieuwe meespeler. Dit misbruik is beperkt door de limieten (FR-024) en is aanvaard: zonder
  accounts kan het CMS dat niet helemaal voorkomen.
- **De sessie is vol (100 meespelers)**: een nieuwe meespeler ziet "Deze les is vol".
- **Iemand probeert sessiecodes te raden**: na te veel foute codes vanaf hetzelfde adres krijgt hij
  een tijdje geen nieuwe pogingen (FR-024); de melding zegt niet of een code bestaat maar vol is.
- **De docent opent het schoolscherm op twee laptops**: beide tonen hetzelfde en kunnen beide
  "Stemmen sluiten"; de eerste klik telt.
- **De docent opent het schoolscherm niet of drukt nooit op "Les starten"**: de Quest blijft in de
  wachtruimte; de speler kan in VR stoppen en de cursus gewoon spelen (dat regelt de Quest-app-spec),
  waarna de Quest de sessie beëindigt.
- **De docent drukt op "Les starten" zonder meespelers**: dat mag; wie later meedoet, doet mee vanaf
  het volgende vraagmoment.
- **De docent sluit per ongeluk het schoolscherm tijdens de les**: opnieuw openen toont de actuele
  stand (FR-017); alleen na het einde van de les is het eindoverzicht dan weg.
- **Meerdere Quests van dezelfde organisatie starten tegelijk een sessie**: het CMS toont de docent
  een lijst met de lopende sessies (cursusnaam, starttijd en sessiecode); de Quest toont de
  sessiecode ook in de bril, zodat de docent de juiste kiest.
- **De Quest start een nieuwe sessie terwijl er nog een van hem loopt**: de oude sessie wordt
  beëindigd.
- **Een les duurt heel lang**: een sessie eindigt uiterlijk 3 uur na de start.
- **De Quest wordt ontkoppeld** (koppelcode vernieuwd): verzoeken voor de sessie krijgen
  `401 relink_required`; de sessie eindigt na 15 minuten zonder contact.
- **De cursus is intussen ingetrokken of niet meer zichtbaar voor de organisatie**: een lopende
  sessie gaat door met de versie die de Quest speelt; een nieuwe sessie starten wordt geweigerd
  zoals bij downloaden (`404 not_found`).
- **Iemand scant de QR-code na afloop**: "Deze les is afgelopen of bestaat niet."
- **Schermlezer of kleurenblindheid**: de knoppen hebben naast een kleur ook een letter (A–D) en de
  antwoordtekst; kleur is nooit de enige aanwijzing.
- **Langzame telefoon of zwakke verbinding**: de telefoonpagina toont "Verbinding maken…" en herstelt
  zich zelf zodra het netwerk terug is; een stem die niet is aangekomen wordt niet als "ontvangen"
  getoond.

## Requirements *(mandatory)*

### Functional Requirements

**Sessie**

- **FR-001**: Het CMS MUST op verzoek van een gekoppelde Quest een sessie aanmaken voor een cursus en
  versie die die Quest mag downloaden (zelfde zichtbaarheid als `GET /courses/:courseId`), en een
  sessiecode teruggeven. Er is geen instelling per cursus.
- **FR-002**: De sessiecode MUST uit 6 cijfers bestaan, uniek zijn onder alle lopende sessies en na
  het einde van de sessie ongeldig worden. Een telefoon die nog een pagina van een oude sessie open
  heeft, MUST NOT in een nieuwe sessie met dezelfde code terechtkomen.
- **FR-003**: Een sessie MUST bij de organisatie van de Quest horen. Een Quest heeft hoogstens één
  lopende sessie; een nieuwe sessie van dezelfde Quest beëindigt de vorige.
- **FR-004**: Een sessie MUST eindigen als (a) de Quest hem beëindigt, (b) de docent op "Les
  beëindigen" drukt en bevestigt, (c) het CMS 15 minuten niets van de Quest hoorde, of (d) 3 uur na
  de start. Na het einde kan niemand meer meedoen of stemmen.
- **FR-005**: De sessie MUST de vragen en antwoorden (tekst, volgorde A–D, welke goed zijn, feedback)
  gebruiken van de cursusversie die de Quest speelt.
- **FR-006**: Na het starten MUST een sessie in de wachtruimte staan. Meespelers kunnen dan al
  meedoen. De cursus begint pas als de docent op het schoolscherm op "Les starten" drukt; de Quest
  MUST dat binnen 2 seconden te weten kunnen komen (FR-030a). Vraagmomenten kunnen pas na het starten
  geopend worden.

**Schoolscherm (docent)**

- **FR-010**: Een ingelogde gebruiker van een organisatie MUST in het CMS een pagina "Klassikale les"
  kunnen openen met de lopende sessies van de eigen organisatie (cursusnaam, starttijd, sessiecode).
  Beëindigde sessies staan er niet in. Is er precies één lopende sessie, dan opent het
  schoolscherm daarvan direct. Sessies van andere organisaties MUST NOT zichtbaar zijn.
- **FR-011**: Het schoolscherm MUST tonen: de naam van de cursus, een QR-code met een link naar de
  telefoonpagina met de sessiecode, de sessiecode als grote tekst met het webadres om hem in te
  typen, het aantal meespelers dat nu meedoet en, in de wachtruimte, de knop "Les starten". Alles MUST vanaf achter in een klaslokaal leesbaar
  zijn (grote letters, schermvullend te maken).
- **FR-012**: Tijdens een open vraagmoment MUST het schoolscherm de vraagtekst, de 2–4 antwoorden in
  dezelfde kleuren en letters als op de telefoons, een aflopende timer, "x van y hebben gestemd" en
  een knop "Stemmen sluiten" tonen, met de melding dat de speler wacht tot de stemming sluit. Het
  MUST NOT tussentijds tonen hoe er gestemd wordt.
- **FR-013**: Na het sluiten MUST het schoolscherm per antwoord het percentage van de uitgebrachte
  stemmen tonen (afgerond op hele procenten) en het aantal stemmen. Zodra de speler gekozen heeft,
  MUST het tonen welk antwoord goed was, welk antwoord de speler koos en de feedback van de vraag
  (als die er is).
- **FR-014**: De docent MUST de stemtijd per sessie kunnen kiezen uit 15, 30, 45 en 60 seconden
  (standaard 30). Een wijziging geldt vanaf het volgende vraagmoment.
- **FR-015**: Het schoolscherm MUST een melding tonen als het CMS 30 seconden niets van de Quest
  hoorde ("De bril heeft geen verbinding"), en die weer weghalen zodra de Quest zich meldt.
- **FR-016**: Aan het eind MUST het schoolscherm het eindoverzicht tonen: per gespeeld vraagmoment
  de vraagtekst, het percentage meespelers dat een goed antwoord koos en het antwoord van de speler
  met goed/fout. Het overzicht blijft staan zolang die pagina open is; het CMS MUST het na het einde
  niet bewaren, dus na sluiten of herladen is het weg. Een schoolscherm dat pas na het einde
  geopend wordt, toont alleen "Deze les is afgelopen".
- **FR-017**: Het schoolscherm MUST zichzelf bijwerken zonder herladen; herladen of later openen MUST
  de actuele stand tonen (ook midden in een vraagmoment).

**Telefoonpagina (meespeler)**

- **FR-020**: De telefoonpagina MUST zonder inloggen, account, app of persoonlijke gegevens werken. De
  meespeler doet mee door de QR-code te scannen of de sessiecode in te typen; hij vult verder niets
  in.
- **FR-021**: De telefoonpagina MUST per toestand tonen: "Wacht tot de les begint…" (wachtruimte),
  "Kijk mee…" (geen vraag open), de knoppen (vraag open), "Je stem is ontvangen" met de gekozen knop
  (na stemmen; de keuze ligt vast), de uitslag
  met percentages (vraag gesloten), het goede antwoord, de keuze van de speler en of de eigen keuze
  goed was (na de keuze van de speler), en "De les is afgelopen".
- **FR-022**: De knoppen MUST groot zijn (samen het grootste deel van het scherm), elk een eigen kleur
  hebben plus een letter A–D en de antwoordtekst. De vraagtekst staat op het schoolscherm; de
  telefoon MAY hem ook tonen als er ruimte is.
- **FR-023**: Een meespeler MUST hoogstens één geldige stem per vraagmoment hebben. De eerste keuze
  ligt vast: een volgende keuze in hetzelfde vraagmoment MUST geweigerd worden (ook na herladen of
  vanuit een tweede tabblad). Na het sluiten MUST elke stem geweigerd worden.
- **FR-024**: Het CMS MUST misbruik beperken met: hoogstens 100 meespelers per sessie; een limiet op
  het aantal keer meedoen en foute sessiecodes per netwerkadres per minuut; een limiet op het aantal
  stemverzoeken per meespeler per minuut; en een vaste maximale omvang van elk bericht. De meldingen
  MUST NOT verraden of een geraden code bestaat.
- **FR-025**: De telefoonpagina MUST licht zijn en werken in de laatste twee hoofdversies van Safari
  (iOS) en Chrome (Android), staand en liggend, ook op een trage mobiele verbinding.
- **FR-026**: Een meespeler die de pagina herlaadt of terugkomt in dezelfde browser MUST als dezelfde
  meespeler verdergaan (geen dubbele telling, zijn stem blijft staan).

**Vraagmoment**

- **FR-027**: Een vraagmoment MUST openen zodra de Quest meldt dat hij bij een vraag is, en sluiten
  bij het eerste van: de stemtijd is om, de docent drukt op "Stemmen sluiten", of de sessie eindigt.
  Er is hoogstens één open vraagmoment per sessie; meldt de Quest een nieuwe vraag terwijl er een
  open is, dan sluit het vorige eerst.
- **FR-028**: De speler wacht op de klas: de Quest MUST het kiezen van een antwoord pas toestaan als
  het vraagmoment gesloten is en hij de uitslag heeft (vast te leggen in het contract en de
  Quest-app-spec). Het CMS MUST de Quest daarvoor laten weten wanneer het vraagmoment sluit en wat de
  uitslag is (FR-032). Komt er toch een keuze van de speler binnen terwijl het vraagmoment open is
  (bijvoorbeeld door een verschil in klokken), dan MUST het CMS het vraagmoment eerst sluiten en de
  keuze daarna verwerken, zodat de les nooit vastloopt.
- **FR-029**: Het percentage per antwoord MUST berekend worden over de uitgebrachte stemmen van dat
  vraagmoment (niet over het aantal meespelers). Zonder stemmen toont het CMS "Niemand heeft
  gestemd".

**Uitbreiding Quest-API-contract** (vast te leggen in `specs/007-quest-api/contracts/quest-api.md`
na afstemming met de Quest-app; een toevoeging binnen v1, met dezelfde koppelcode-authenticatie en
foutvorm)

- **FR-030a**: *Wachten op de docent*: de Quest kan te weten komen of de docent op "Les starten"
  heeft gedrukt (door te vragen of doordat het CMS het doorstuurt; het plan kiest).
- **FR-030**: *Sessie starten*: de Quest geeft de cursus en de versie die hij speelt; het CMS geeft de
  sessiecode, een sessie-id en de standaardstemtijd terug. Fouten zoals bij de bestaande endpoints
  (`401 relink_required`, `404 not_found`).
- **FR-031**: *Vraag openen*: de Quest geeft het id van de vraag (onderdeel) uit die versie; het CMS
  opent een vraagmoment en geeft de sluittijd terug. Een vraag die niet in die versie bestaat geeft
  een fout.
- **FR-032**: *Uitslag ophalen*: de Quest kan de stand van het lopende of laatst gesloten
  vraagmoment opvragen: open of gesloten, resterende tijd, aantal meespelers en stemmen, en na het
  sluiten per antwoord-id het percentage en aantal. De Quest MUST de uitslag binnen 2 seconden na het
  sluiten kunnen hebben (door te vragen of doordat het CMS hem doorstuurt; het plan kiest).
- **FR-033**: *Antwoord van de speler doorgeven*: de Quest geeft het gekozen antwoord-id door nadat
  het vraagmoment gesloten is (FR-028); het CMS toont de keuze op het schoolscherm en de telefoons.
  Het contract beschrijft dat de Quest de antwoorden in VR pas vrijgeeft na het sluiten, en dat hij
  zonder verbinding niet wacht.
- **FR-034**: *Sessie beëindigen*: de Quest beëindigt de sessie (einde cursus of gestopt).
- **FR-035**: Elk sessieverzoek van de Quest telt als teken van leven (FR-015, FR-004c). Antwoordt het
  CMS dat de sessie voorbij is, dan MUST de Quest gewoon als normale cursus verder kunnen spelen; het
  contract beschrijft die foutcode.
- **FR-036**: De bestaande endpoints en velden van het contract MUST NOT veranderen; de Quest-app die
  geen klassikale les kent, werkt ongewijzigd.

**Realtime en bereikbaarheid**

- **FR-037**: Het schoolscherm en de telefoons MUST wijzigingen (nieuwe meespeler, vraag open, stem
  geteld, uitslag, keuze speler, einde) binnen 2 seconden zien zonder herladen. De verbinding MUST
  werken via de webserver van de VPS en de nginx van het CMS, lokaal en in productie
  (yonder.lifeguardvr.nl), en zichzelf herstellen na een korte onderbreking.
- **FR-038**: Gewoon spelen op de Quest MUST zonder internet blijven werken (FR-09-VR). Niets in deze
  feature mag het downloaden of offline spelen van een cursus afhankelijk maken van het CMS.

**Uitleg over casten**

- **FR-040**: Het tabblad "Quest koppelen" MUST een in- en uitklapbaar blok krijgen "Beeld van de
  Quest op het schoolscherm" in eenvoudige taal (NFR-03), met: (a) stappen om vanuit de Quest te
  casten naar een tv of Chromecast; (b) stappen om te casten naar de laptop via de castpagina van Meta
  in de browser, met een link die in een nieuw tabblad opent; (c) "Lukt het niet?": schoolwifi
  blokkeert casten vaak; probeer de hotspot van een telefoon voor Quest en laptop, of sluit de Quest
  met een USB-kabel aan op de laptop. De bestaande inhoud van spec 013 blijft ongewijzigd. Het blok noemt
  de website niet "CMS" (gewijzigd door spec 025).

**Privacy (AVG)**

- **FR-050**: Het CMS MUST NOT persoonsgegevens van meespelers vragen of bewaren: geen naam, bijnaam,
  e-mail of telefoonnummer. Een meespeler wordt alleen herkend aan een willekeurige, tijdelijke
  sleutel in zijn browser die alleen voor die sessie geldt.
- **FR-051**: Stemmen MUST NOT aan personen gekoppeld kunnen worden, ook niet door de docent: het
  schoolscherm en het eindoverzicht tonen alleen aantallen en percentages.
- **FR-052**: Losse stemmen, meespelers en hun sleutels MUST bij het einde van de sessie verwijderd
  worden, net als de sessie, de vraagmomenten en de uitslagen: na het einde van een les bewaart het
  CMS er niets van. Netwerkadressen die voor de limieten (FR-024) worden gebruikt, MUST
  NOT langer bewaard worden dan nodig voor die limiet en MUST NOT in het eindoverzicht komen.
- **FR-053**: De telefoonpagina MUST een korte zin tonen dat meedoen anoniem is en dat er niets van de
  meespeler bewaard wordt. Er worden geen cookies of trackers van derden gebruikt.

**Afbakening**

- **FR-060**: Punten, scores, ranglijsten, bijnamen en gebruikersnamen voor meespelers vallen buiten
  deze feature; ze komen later in een eigen spec. Deze feature MUST NOT er alvast iets van bewaren of
  tonen.

### Key Entities *(include if feature involves data)*

- **Klassikale sessie**: één klassikale les. Hoort bij één organisatie, één gekoppelde Quest en één
  cursusversie. Heeft een sessiecode, een stemtijd, een status (lopend, beëindigd), starttijd,
  laatste contact met de Quest. Status: wachtruimte, gestart. Wordt bij het einde verwijderd.
- **Vraagmoment**: één keer stemmen op één vraag in een sessie. Verwijst naar het vraag-onderdeel van
  de cursusversie, heeft een volgnummer, openings- en sluittijd, hoe het sloot (tijd, docent, speler,
  einde) en het antwoord van de speler (of geen).
- **Meespeler**: een anonieme deelnemer aan één sessie, herkend aan een tijdelijke willekeurige
  sleutel; geen persoonsgegevens. Bestaat alleen zolang de sessie loopt.
- **Stem**: de eerste (en enige) keuze van één meespeler in één vraagmoment (een antwoord-id). Bestaat alleen
  zolang de sessie loopt.
- **Uitslag** (per vraagmoment): per antwoord het aantal stemmen en het percentage, en het percentage
  goed. Bestaat alleen zolang de sessie loopt.
- Bestaand en alleen gelezen: **Organisatie** (met koppelcode, spec 007), **Cursusversie** met
  vraag-onderdelen en antwoorden (spec 005/006).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Een meespeler doet binnen 20 seconden na het zien van de QR-code mee (scannen, link
  openen, "Kijk mee…" zien), zonder iets in te typen.
- **SC-002**: Met 40 meespelers in één sessie zien alle telefoons de knoppen binnen 2 seconden nadat
  de Quest een vraag meldt, en ziet de Quest de uitslag binnen 2 seconden na het sluiten, in minstens
  19 van de 20 vraagmomenten.
- **SC-003**: Met 10 sessies van elk 40 meespelers tegelijk blijven SC-002 en het gewone gebruik van
  het CMS (cursus bewerken, video's bekijken) zonder merkbare vertraging werken.
- **SC-004**: In een test met 40 meespelers die elk meerdere keren klikken, herladen en een tweede
  tabblad openen, telt het CMS per vraagmoment nooit meer stemmen dan meespelers en nooit meer dan één
  stem per browser.
- **SC-005**: In productie (yonder.lifeguardvr.nl) werkt een volledige les van begin tot eind via
  de echte webserver en nginx, op ten minste één iPhone en één Android-telefoon, en herstelt de
  verbinding zich binnen 10 seconden na een korte onderbreking van de wifi van een telefoon.
- **SC-006**: Een docent zonder technische kennis kan na het lezen van de uitleg op "Quest koppelen"
  zeggen welke twee manieren van casten er zijn en wat hij doet als het op schoolwifi niet lukt.
- **SC-007**: Direct na het einde van een sessie is er in het CMS (pagina's en opslag) niets meer van
  die sessie te vinden, behalve op een schoolscherm dat nog open staat;
  op geen enkel moment is een stem tot een persoon of telefoonnummer te herleiden.
- **SC-008**: Een docent die het voor het eerst doet, leidt een les van 5 vragen met 20 meespelers
  zonder hulp, en in een korte enquête vindt minstens 80% van de meespelers het meedoen "makkelijk".

## Assumptions

- Quest, telefoons en laptop hebben tijdens een klassikale les internet en kunnen de server bereiken;
  ze hoeven niet op hetzelfde netwerk te zitten.
- De Quest-app (eigen spec, FR-11-VR) bouwt de knop "Klassikaal spelen", toont de sessiecode in de
  bril, meldt vragen, toont de percentages en geeft het antwoord van de speler door, volgens het
  contract dat uit FR-030 t/m FR-036 volgt. Tot die app er is, wordt de CMS-kant getest met een
  testhulpmiddel dat de Quest nabootst.
- De docent gebruikt een gewone laptop met een recente desktopbrowser, aangesloten op een
  schoolscherm; de telefoonpagina is voor telefoons, het schoolscherm niet.
- Het webadres op het schoolscherm is kort genoeg om over te typen (bijvoorbeeld het adres van het CMS
  met een korte vaste route); de precieze vorm kiest het plan.
- De castfunctie en de castpagina van Meta bestaan zoals nu; als Meta die verandert, wordt alleen de
  uitleg aangepast.
- Er komen nu geen punten, ranglijst, bijnamen, geluid of muziek bij (Beslissingen 8, FR-060);
  ranglijsten en gebruikersnamen volgen later in een eigen spec.
- De limieten 15 minuten zonder contact en 3 uur per sessie zijn voorstellen die niet apart bevestigd
  zijn; ze kunnen later wijzigen zonder de opzet te veranderen.

## Dependencies

- **Quest-app**: afstemming van de contractuitbreiding (FR-030 t/m FR-036) voordat
  `quest-api.md` wordt bijgewerkt; de knopnaam "Klassikaal spelen" en wat de Quest toont horen in de
  Quest-app-spec.
- **Webserver van de VPS** (beheerd door de eigenaar van de VPS, niet in dit project): voor een
  klassikale les is daar **niets nodig**. De bestaande instellingen (HTTP/1.1, time-out 300 s) zijn
  genoeg en de buffering zet het CMS zelf per verbinding uit (FR-037, plan research R19). Meer
  verbindingen toestaan voor de volle schaal (10 sessies × 100 meespelers) staat in
  `docs/backlog.md` en wordt alleen gevraagd als een belastingtest in productie laat zien dat het
  nodig is.
- **ERD**: als het plan sessies, vraagmomenten of uitslagen in de database bewaart, MUST het ERD
  (`docs/Diagrams.simp`) worden bijgewerkt (constitutie, "Bronnen en domeinregels").
- **Requirements**: FR-20 en FR-11-VR staan al in `docs/requirements.docx`; afwijkingen die bij
  clarify ontstaan worden daar ook verwerkt.
