# Feature Specification: Kleine verbeteringen in de cursus-editor en de bibliotheken

**Feature Branch**: `Development` (spec-map: `specs/018-editor-library-polish`)

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "Kleine verbeteringen in de cursus-editor en de bibliotheken (spec 018). Een
bundel van vijf kleine punten uit docs/backlog.md rond de cursus-editor en de video- en cursusbibliotheek,
zodat het CMS rustiger en duidelijker werkt voor docenten zonder technische kennis (NFR-03): (1) een lange
videonaam duwt de editor naar rechts; (2) de bovenbalk van de editor verspringt bij opslaan; (3) zoeken op
'plat' of '360' vindt niets; (4) een cursus verwijderen vanuit de editor, met dezelfde bevestiging als in
'Mijn cursussen', in een menu en niet als extra knop in de kop; (5) iconen voor eigen, overgenomen en
gekopieerde cursussen ook in de kop van de editor en in de vensters van de bibliotheek, de iconen op de
kaarten groter, en ook een icoon voor eigen en niet-eigen video's, overal hetzelfde icoon. Leg vast waar
het icoon en 'Verwijderen' in de kop komen, zodat de kop niet voller wordt en niet verspringt. Buiten
scope: de volledige UI-refactor van de editor, het opnieuw indelen van het venster van een overgenomen
cursus, de NRZ-redesign en het nalopen van teksten. Bij het afronden de vijf items in docs/backlog.md als
gebouwd markeren en het verouderde item 'Vraag als eindpunt' weghalen."

**Bronnen**: `docs/Requirements.docx` NFR-03 (eenvoudige taal, docenten zonder technische kennis), FR-12
(delen, overnemen en aanpassen; zachte verwijdering), FR-19 (360° en plat). Bouwt voort op feature 004
(cursus-editor, verwijderen), feature 006 (publicatiestatus en publicatiemenu), feature 009
(cursusbibliotheek, het venster van een gedeelde cursus), feature 010 (overgenomen cursussen, het venster
van een overgenomen cursus, ontvangers), feature 011 (eigen kopie, "Gebaseerd op …"), feature 012 (soort
video: 360° of plat, het filter "Soort video"), feature 015 (de kaart met icoon en herkomst) en feature 016
(de tabbladen "Mijn cursussen", "Overgenomen" en "Ontdekken"). `docs/backlog.md`: "Bug: lange videonaam
duwt de cursus-editor naar rechts", "Bug: bovenbalk van de cursus-editor verspringt bij opslaan", "Zoeken
op 'plat' of '360' in de video- en cursusbibliotheek", "Een cursus verwijderen vanuit de editor" en
"Iconen voor eigen, overgenomen en aangepaste cursussen".

## Begrippen

- **Kop**: de bovenbalk van de cursus-editor, met terug, de naam van de cursus, het label 360°/Plat, de
  publicatiestatus en het publicatiemenu, de weergave, ongedaan maken en opnieuw, de controlestatus, de
  melding na opslaan, "Canvas ordenen" en de knop Opslaan.
- **Herkomst**: of een cursus eigen is, een eigen kopie van een overgenomen cursus (feature 011), een
  overgenomen cursus (feature 010) of een cursus die een andere organisatie deelt (feature 016,
  "Ontdekken"); bij een video: of hij van de eigen organisatie is of van een andere organisatie.
- **Herkomsticoon**: het icoon dat de herkomst laat zien. Voor cursussen bestaan ze al op de kaart
  (feature 015/016): gebouw = eigen, kopie = eigen kopie, link = overgenomen, wereldbol = gedeeld door een
  andere organisatie. Deze feature voegt voor video's toe: gebouw = eigen video, wereldbol = video van een
  andere organisatie.
- **Herkomsttekst**: de tekst die bij een herkomsticoon hoort, zoals nu op de kaart: "Eigen", "Gebaseerd op
  <cursus> van <organisatie>", "Overgenomen van <organisatie>", "Gedeeld door <organisatie>"; bij een video
  "Eigen" of de naam van de organisatie.
- **Soort video**: 360° of plat (feature 012). Een cursus heeft de soort van haar video's.
- **Bevestiging bij verwijderen**: het venster "Cursus verwijderen?" dat nu in "Mijn cursussen" verschijnt,
  met de zinnen over de VR-brillen (gepubliceerde cursus), de cursusbibliotheek (gedeelde cursus) en de
  organisaties die de cursus hebben overgenomen.
- **Menu bij de naam**: het menu dat in de editor opent bij een klik op de naam van de cursus (nieuw in
  deze feature), met de herkomst en "Naam en beschrijving…".

## Clarifications

### Session 2026-12-14

- Q: Waar komt "Cursus verwijderen" in de editor, zonder extra knop in de kop? → A: In een menu bij de
  naam: klikken op de naam opent een menu met "Naam en beschrijving…" en, gescheiden, "Cursus
  verwijderen…" (User Story 4, FR-014, "Indeling van de kop").
- Q: Blijft "Gebaseerd op <cursus> van <organisatie>" bij een eigen kopie als tekst in de kop staan? → A:
  Nee: alleen het kopie-icoon met de tekst als tooltip, en de tekst bovenaan het menu bij de naam (User
  Story 5, "Indeling van de kop").

### Wijziging na de handmatige test (2026-12-14)

- "Cursus verwijderen" staat niet in het menu bij de naam, maar als rode prullenbak (icoon, geen tekst)
  in de kop, tussen de knoppen ongedaan maken/opnieuw en de controlestatus. Het menu bij de naam houdt
  de herkomst en "Naam en beschrijving…". Dit vervangt het antwoord op de eerste vraag hierboven; de
  kop krijgt hiermee één knop bij (SC-006 aangepast).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Een lange videonaam blijft binnen zijn vak (Priority: P1)

Een docent werkt in de cursus-editor met een video die een heel lange naam heeft. Overal waar die naam
staat (het paneel naast het canvas, het blok op het canvas, het venster om een onderdeel te bewerken, de
lijstweergave en de videokeuze) blijft de naam binnen zijn eigen vak: hij wordt afgekapt met "…", en de
volledige naam is te zien als de docent de muis erop houdt of een schermlezer gebruikt. Niets anders in de
editor schuift op.

**Why this priority**: dit is een bug die de editor onbruikbaar kan maken: knoppen en velden rechts van het
paneel verdwijnen uit beeld. Het raakt elke docent die een video met een lange naam gebruikt.

**Independent Test**: upload een video met een naam van 200 tekens zonder spaties en een met 200 tekens
met spaties, gebruik ze in een cursus en bekijk elke plek waar de naam staat, in alle drie de weergaven en
op verschillende schermbreedtes.

**Acceptance Scenarios**:

1. **Given** een cursus met een video van 200 tekens zonder spaties, **When** de docent het onderdeel
   selecteert in "Canvas + paneel", **Then** blijft het paneel even breed als bij een korte naam, staat
   de naam afgekapt met "…", en blijft alles rechts ervan op zijn plek en in beeld.
2. **Given** dezelfde cursus, **When** de docent naar het blok op het canvas kijkt, **Then** blijft het blok
   even breed als bij een korte naam en staat de naam afgekapt met "…".
3. **Given** dezelfde cursus in de weergave "Lijst", **When** de docent de lijst bekijkt, **Then** blijft
   elke rij binnen de breedte van het scherm en verschijnt er geen horizontale schuifbalk.
4. **Given** de videokeuze met een video met een lange naam, **When** de docent de keuze opent, **Then**
   blijven alle video's in hun eigen vak, en blijven het label 360°/Plat en de eigenaar van die video
   zichtbaar.
5. **Given** een afgekapte naam, **When** de docent de muis op de naam houdt, **Then** ziet hij de
   volledige naam; een schermlezer leest de volledige naam voor.
6. **Given** een schermbreedte van 1024, 1280, 1440 of 1920 pixels, **When** de docent de scenario's 1–4
   herhaalt, **Then** geldt bij elke breedte hetzelfde.

---

### User Story 2 - De kop verspringt niet bij opslaan (Priority: P1)

Een docent klikt op "Opslaan als concept". Tijdens en na het opslaan verandert de tekst op de knop
("Opslaan…", "Opgeslagen"), verschijnt kort de melding "Concept opgeslagen" of "Opgeslagen, nog N punten
open", en kan de controlestatus veranderen ("nog N punten" of "Cursus is compleet"). Geen van die
wijzigingen verschuift iets in de kop: elk onderdeel van de kop houdt zijn plek en de kop blijft even hoog.

**Why this priority**: dit is een bug die de docent bij elke keer opslaan ziet; knoppen die verspringen
leiden tot misklikken en maken de editor onrustig.

**Independent Test**: meet de plek en grootte van elk onderdeel van de kop vóór, tijdens en na opslaan, en
vóór en na een wijziging die de controlestatus verandert, bij verschillende schermbreedtes.

**Acceptance Scenarios**:

1. **Given** een cursus met niet-opgeslagen wijzigingen, **When** de docent op "Opslaan als concept" klikt,
   **Then** staan tijdens het opslaan en na het opslaan (ook als de melding verschijnt en weer verdwijnt)
   alle onderdelen van de kop op dezelfde plek, even groot, en is de kop even hoog.
2. **Given** een cursus met 3 open punten, **When** de docent het laatste punt oplost en de status
   verandert in "Cursus is compleet", **Then** verschuift niets anders in de kop.
3. **Given** de docent publiceert, **When** het publicatiemenu tijdelijk "Bezig…" toont, **Then** verschuift
   niets anders in de kop.
4. **Given** een schermbreedte van 1024, 1280, 1440 of 1920 pixels, **When** de docent scenario 1 herhaalt,
   **Then** blijft bij die breedte de indeling van de kop gelijk (de kop mag op een smal scherm anders
   ingedeeld zijn dan op een breed scherm, maar verandert niet door opslaan).
5. **Given** een cursus met een lange naam of een eigen kopie met een lange herkomsttekst, **When** de
   docent opslaat, **Then** geldt scenario 1 ook.

---

### User Story 3 - Zoeken op soort video (Priority: P2)

Een docent typt in een zoekveld "plat", "platte", "360" of "360°". Hij krijgt dan de video's of cursussen
van die soort, naast de video's en cursussen waar het woord in de naam, de beschrijving of de organisatie
staat. Dat werkt op elke plek met een zoekveld voor video's of cursussen: de videobibliotheek, de drie
tabbladen van de cursusbibliotheek en de videokeuze in de editor.

**Why this priority**: het filter "Soort video" werkt al, dus dit is een gemak en geen blokkade. Maar een
docent zonder technische kennis typt eerder in het zoekveld dan dat hij een filter zoekt (handmatige test
spec 012).

**Independent Test**: zorg voor een platte en een 360°-video en -cursus met namen zonder "plat" of "360",
typ op elke plek met een zoekveld de vier zoektermen en controleer wat er gevonden wordt.

**Acceptance Scenarios**:

1. **Given** de videobibliotheek met een platte video "Redding bij de pier" en een 360°-video "Strand
   overzicht", **When** de docent "plat" typt, **Then** staat "Redding bij de pier" in de lijst en "Strand
   overzicht" niet.
2. **Given** dezelfde video's, **When** de docent "360" of "360°" typt, **Then** staat "Strand overzicht" in
   de lijst en "Redding bij de pier" niet.
3. **Given** dezelfde video's, **When** de docent "platte" typt, **Then** staat "Redding bij de pier" in de
   lijst.
4. **Given** een 360°-video met de naam "Plattegrond zwembad", **When** de docent "plat" typt, **Then**
   staat ook die video in de lijst (gevonden op de naam).
5. **Given** een platte video met de naam "Duik 360", **When** de docent "360" typt, **Then** staat ook die
   video in de lijst (gevonden op de naam).
6. **Given** het filter "Soort video" staat op "Plat", **When** de docent "360" typt, **Then** staan alleen
   platte video's in de lijst waarvan de naam, beschrijving of organisatie "360" bevat.
7. **Given** de tabbladen "Mijn cursussen", "Overgenomen" en "Ontdekken" met een platte en een 360°-cursus,
   **When** de docent "plat" of "360" typt, **Then** gelden de scenario's 1–6 ook voor cursussen.
8. **Given** de videokeuze in de editor, **When** de docent "plat" of "360" typt, **Then** gelden de
   scenario's 1–6 ook daar.
9. **Given** de docent typt "PLAT" of "360 °" met een spatie, **When** hij zoekt, **Then** werkt dat zoals
   "plat" en "360°" (hoofdletters maken niet uit, zoals nu).

---

### User Story 4 - Een cursus verwijderen vanuit de editor (Priority: P2)

Een docent die een eigen cursus of een eigen kopie open heeft in de editor, wil die cursus verwijderen
zonder eerst terug te gaan naar "Mijn cursussen". Hij klikt in de kop op de rode prullenbak naast de knoppen ongedaan maken en opnieuw. Hij
krijgt precies dezelfde bevestiging als in "Mijn cursussen", met dezelfde zinnen. Na bevestigen is de
cursus (zacht) verwijderd en staat de docent in de cursusbibliotheek op "Mijn cursussen", met de melding
"Cursus verwijderd".

**Why this priority**: verwijderen kan al in "Mijn cursussen", dus dit is een gemak. Het is gevraagd in de
handmatige test van spec 010 (scenario 16).

**Independent Test**: open een eigen cursus en een eigen kopie in de editor, verwijder ze via het menu en
vergelijk de bevestiging woord voor woord met die in "Mijn cursussen" voor dezelfde cursus.

**Acceptance Scenarios**:

1. **Given** een eigen concept dat nooit gepubliceerd is, **When** de docent in de editor "Cursus
   verwijderen" kiest, **Then** verschijnt de bevestiging "Cursus verwijderen?" met dezelfde tekst als in
   "Mijn cursussen" voor die cursus.
2. **Given** een gepubliceerde, gedeelde cursus die twee organisaties hebben overgenomen, **When** de docent
   in de editor "Cursus verwijderen" kiest, **Then** staan in de bevestiging dezelfde zinnen als in "Mijn
   cursussen": over de VR-brillen, de cursusbibliotheek en de twee organisaties die hun versie houden.
3. **Given** de bevestiging, **When** de docent "Verwijderen" kiest, **Then** wordt de cursus zacht
   verwijderd zoals in "Mijn cursussen", komt de docent in de cursusbibliotheek op "Mijn cursussen", staat
   de cursus daar niet meer, is het aantal op het tabblad één lager en ziet hij de melding "Cursus
   verwijderd".
4. **Given** de bevestiging, **When** de docent "Annuleren" kiest of het venster sluit, **Then** blijft hij
   in de editor en is er niets veranderd, ook niet aan niet-opgeslagen wijzigingen.
5. **Given** een eigen kopie van een overgenomen cursus, **When** de docent hem in de editor verwijdert,
   **Then** gebeurt hetzelfde als bij het verwijderen van die kopie in "Mijn cursussen".
6. **Given** een cursus met niet-opgeslagen wijzigingen, **When** de docent de cursus verwijdert, **Then**
   krijgt hij na de bevestiging geen tweede vraag over niet-opgeslagen wijzigingen.
7. **Given** verwijderen mislukt (bijvoorbeeld geen verbinding of de cursus is intussen al verwijderd),
   **When** de docent "Verwijderen" kiest, **Then** blijft hij in de editor en ziet hij dezelfde foutmelding
   als in "Mijn cursussen".
8. **Given** de kop van de editor, **When** de docent ernaar kijkt, **Then** staat tussen opnieuw en de
   controlestatus een rode prullenbak met tooltip "Cursus verwijderen"; tijdens opslaan of publiceren is
   hij uitgeschakeld.
9. **Given** de editor, **When** de docent op de naam klikt en "Naam en beschrijving…" kiest, **Then** opent
   hetzelfde venster als nu bij een klik op de naam.
10. **Given** het menu bij de naam is open, **When** de docent op Escape drukt of buiten het menu klikt,
    **Then** sluit het menu zonder dat er iets gebeurt; het menu is ook met het toetsenbord te bedienen.

---

### User Story 5 - Herkomsticoon in de editor en in de vensters, groter op de kaart (Priority: P3)

Een docent ziet overal in één oogopslag wat voor cursus hij voor zich heeft. In de kop van de editor staat
het herkomsticoon van de cursus (gebouw of kopie) op een vaste plek, direct voor de naam. In het venster
van een cursus in "Ontdekken" en in het venster van een overgenomen cursus staat het icoon met de
herkomsttekst bovenaan op een vaste plek. Op de kaarten in de cursusbibliotheek zijn de herkomsticonen
groter dan nu.

**Why this priority**: de herkomst staat nu al in tekst; het icoon maakt het sneller herkenbaar en
consequenter, maar zonder dit werkt alles nog.

**Independent Test**: open een eigen cursus en een eigen kopie in de editor, open het venster van een
gedeelde cursus in "Ontdekken" en van een overgenomen cursus, en vergelijk icoon en tekst met de kaart van
dezelfde cursus.

**Acceptance Scenarios**:

1. **Given** een eigen cursus open in de editor, **When** de docent naar de kop kijkt, **Then** staat direct
   voor de naam het gebouw-icoon, met "Eigen" als tooltip en voor een schermlezer.
2. **Given** een eigen kopie open in de editor, **When** de docent naar de kop kijkt, **Then** staat op
   dezelfde plek het kopie-icoon, met "Gebaseerd op <cursus> van <organisatie>" als tooltip en voor een
   schermlezer. De tekst "Gebaseerd op …" staat niet meer als losse tekst in de kop; hij staat wel
   bovenaan het menu bij de naam.
3. **Given** het venster van een gedeelde cursus in "Ontdekken", **When** de docent het opent, **Then**
   staat bovenaan het wereldbol-icoon met "Gedeeld door <organisatie>", op dezelfde plek als het icoon in
   het venster van een overgenomen cursus; klikken op de naam van de organisatie filtert de lijst op die
   organisatie, zoals nu.
4. **Given** het venster van een overgenomen cursus, **When** de docent het opent, **Then** staat bovenaan
   het link-icoon met "Overgenomen van <organisatie>".
5. **Given** de kaarten in de drie tabbladen van de cursusbibliotheek, **When** de docent ze bekijkt,
   **Then** zijn de herkomsticonen duidelijk groter dan nu (minstens 18 pixels hoog in plaats van 13) en
   staan ze nog steeds op dezelfde plek, met dezelfde tekst.
6. **Given** een cursus die in de editor, op de kaart en in een venster te zien is, **When** de docent ze
   vergelijkt, **Then** is het icoon overal hetzelfde en staat dezelfde herkomsttekst erbij of in de
   tooltip.

---

### User Story 6 - Herkomsticoon bij video's (Priority: P3)

Een docent ziet bij elke video of hij van de eigen organisatie is of van een andere organisatie, met
hetzelfde icoon als bij cursussen: het gebouw voor een eigen video, de wereldbol voor een video van een
andere organisatie. Het icoon staat op elke plek waar nu "Eigen" of de naam van de organisatie bij een
video staat: de videobibliotheek, het venster van een video en de videokeuze in de editor.

**Why this priority**: de eigenaar staat er nu al in tekst; het icoon maakt video's en cursussen
consequent, maar zonder dit werkt alles nog.

**Independent Test**: bekijk een eigen video en een video van een andere organisatie in de videobibliotheek,
in het venster van de video en in de videokeuze, en vergelijk de iconen met elkaar en met die van
cursussen.

**Acceptance Scenarios**:

1. **Given** de videobibliotheek met een eigen video en een video van "Zwemclub West", **When** de docent
   de lijst bekijkt, **Then** staat bij de eigen video het gebouw-icoon met "Eigen" en bij de andere video
   het wereldbol-icoon met "Zwemclub West".
2. **Given** het venster van die video's, **When** de docent het opent, **Then** staan daar dezelfde iconen
   met dezelfde tekst.
3. **Given** de videokeuze in de editor, **When** de docent de keuze opent, **Then** staan daar dezelfde
   iconen met dezelfde tekst; is er weinig ruimte, dan mag het icoon kleiner zijn, maar het is hetzelfde
   icoon.
4. **Given** de naam van een andere organisatie bij een video in de videobibliotheek, **When** de docent
   erop klikt, **Then** filtert de lijst op die organisatie, zoals nu.

---

### Edge Cases

- **Lange naam zonder spaties**: een naam van één lang woord wordt net zo afgekapt als een naam met spaties;
  er komt geen horizontale schuifbalk.
- **Lange naam van een video die niet meer beschikbaar is**: ook in de waarschuwing en het label "niet meer
  beschikbaar" blijft de naam binnen zijn vak.
- **Lange naam van de cursus of van de organisatie in de herkomsttekst**: in de kop afgekapt met "…", met de
  volledige tekst als tooltip; de kop verspringt niet en loopt niet over.
- **Snel twee keer opslaan**: ook als de melding nog staat terwijl opnieuw opgeslagen wordt, verspringt de
  kop niet.
- **Opslaan mislukt**: de foutmelding verschuift de kop niet (ze verschijnt zoals nu als melding buiten de
  kop of in een vak met vaste ruimte).
- **Zoeken op "graden"**: "360 graden" en "graden" vinden ook 360°-video's en -cursussen.
- **Zoeken op "pl"**: vindt, net als nu bij namen, alles waar "pl" in staat, dus ook alle platte video's
  en cursussen; dat is prima.
- **Cursus zonder video's**: in de cursusbibliotheek telt een cursus zonder video's bij zoeken als dezelfde
  soort als bij het filter "Soort video" (nu: 360°), zodat zoeken en filter nooit iets anders zeggen.
- **Verwijderen tijdens opslaan of publiceren**: zolang de editor opslaat of publiceert, is "Cursus
  verwijderen" niet te kiezen.
- **Cursus intussen gepubliceerd of gedeeld in een ander tabblad**: de bevestiging gebruikt de stand die de
  editor kent; de server voert verwijderen uit volgens dezelfde regels als nu.
- **Overgenomen cursus**: opent niet in de editor (feature 010), dus "Cursus verwijderen" komt daar nooit
  voor. Een overgenomen cursus weghalen blijft gaan zoals nu.
- **Klassikale les**: verwijderen vanuit de editor heeft dezelfde gevolgen voor een klassikale les met deze
  cursus (feature 017) als verwijderen in "Mijn cursussen".
- **Video van een verwijderde of beperkte organisatie**: krijgt het wereldbol-icoon met de naam van de
  organisatie zoals die nu getoond wordt.
- **Beheerder**: de pagina "Video's" in het beheer (feature 014) kent geen eigen organisatie en krijgt
  geen herkomsticoon.

## Indeling van de kop *(vastgelegd voor punt 2, 4 en 5)*

De kop wordt niet voller en verspringt niet. Van links naar rechts, met wat deze feature verandert:

1. **Terug** naar de cursusbibliotheek: ongewijzigd.
2. **Herkomsticoon** (nieuw): direct voor de naam, altijd op dezelfde plek, met vaste breedte; gebouw bij
   een eigen cursus, kopie bij een eigen kopie. Herkomsttekst als tooltip en voor een schermlezer.
3. **Naam van de cursus**, afgekapt met "…" bij een lange naam. Klikken op de naam opent het **menu bij de naam** (nieuw; nu opent die klik direct het venster "Naam
   en beschrijving"):
   - bovenaan, niet klikbaar: het herkomsticoon met de herkomsttekst ("Eigen" of "Gebaseerd op <cursus>
     van <organisatie>");
   - "Naam en beschrijving…": opent het bestaande venster, zoals de klik op de naam nu doet.
4. **"Gebaseerd op …"** bij een eigen kopie: verdwijnt als losse tekst uit de kop; staat als tooltip bij
   het herkomsticoon en bovenaan het menu bij de naam.
5. **Label 360°/Plat**, **publicatiestatus** en **publicatiemenu**: ongewijzigd, behalve dat de knop van het
   publicatiemenu even breed blijft als hij "Bezig…" toont.
6. **Weergave**, **ongedaan maken** en **opnieuw**: ongewijzigd. Direct na opnieuw (nieuw): een rode
   **prullenbak** (alleen icoon, tooltip "Cursus verwijderen") die de bevestiging bij verwijderen opent.
7. **Controlestatus**, **melding na opslaan** en **knop Opslaan**: elk met vaste ruimte, zodat een
   andere tekst, het verschijnen en verdwijnen van de melding en "Opslaan…"/"Opgeslagen" niets verschuiven.
8. **Canvas ordenen**: ongewijzigd.

Er komt één knop bij in de kop: de prullenbak (wijziging na de handmatige test).

## Requirements *(mandatory)*

### Functional Requirements

**Lange videonamen (User Story 1)**

- **FR-001**: Op elke plek in de cursus-editor waar de naam van een video staat (het paneel, het blok op het
  canvas, het venster om een onderdeel te bewerken, de lijstweergave, de videokeuze en de waarschuwingen
  over een video die niet meer beschikbaar is) MUST een te lange naam afgekapt worden met "…" binnen zijn
  eigen vak.
- **FR-002**: Een lange videonaam MUST NOT de breedte van het paneel, een blok, een rij of een keuzevak
  veranderen, en MUST NOT andere onderdelen van de editor verschuiven of uit beeld duwen, bij elke
  schermbreedte vanaf 1024 pixels.
- **FR-003**: Waar een naam afgekapt kan worden, MUST de volledige naam te zien zijn als tooltip bij het
  aanwijzen met de muis en MUST een schermlezer de volledige naam voorlezen.
- **FR-004**: De naam van de cursus en de herkomsttekst in de kop MUST op dezelfde manier afgekapt worden
  (FR-001 t/m FR-003); in het venster "Naam en beschrijving" blijft de naam volledig te lezen en te
  bewerken.

**De kop verspringt niet (User Story 2)**

- **FR-005**: Tijdens en na opslaan MUST elk onderdeel van de kop op dezelfde plek blijven, even groot
  blijven, en MUST de kop even hoog blijven; dat geldt voor de knop Opslaan ("Opslaan als concept",
  "Opslaan…", "Opgeslagen"), de melding na opslaan (verschijnen, tekst, verdwijnen) en de controlestatus.
- **FR-006**: Een verandering van de controlestatus ("nog N punten", "Cursus is compleet") en van de knop
  van het publicatiemenu ("Bezig…") MUST NOT andere onderdelen van de kop verschuiven.
- **FR-007**: De indeling van de kop MAY per schermbreedte verschillen, maar MUST bij een gegeven breedte
  gelijk blijven vóór, tijdens en na opslaan en publiceren.
- **FR-008**: De teksten van de knop, de melding en de controlestatus MUST blijven zoals ze nu zijn
  (teksten nalopen is een aparte ronde).

**Zoeken op soort video (User Story 3)**

- **FR-009**: Het zoekveld van de videobibliotheek, van elk tabblad van de cursusbibliotheek ("Mijn
  cursussen", "Overgenomen", "Ontdekken") en van de videokeuze in de editor MUST naast de naam, de
  beschrijving en de organisatie (waar die nu meedoen) ook de soort video doorzoeken.
- **FR-010**: Voor zoeken MUST een platte video of cursus gevonden worden met "plat" en "platte", en een
  360°-video of -cursus met "360", "360°" en "360 graden", en met elk begin of deel daarvan, net zoals
  zoeken nu op namen werkt (dus ook "pla" of "graden").
- **FR-011**: Zoeken op soort MUST NOT hoofdletters, accenten of een spatie tussen "360" en "°"
  onderscheiden.
- **FR-012**: De soort die bij zoeken telt, MUST dezelfde zijn als de soort die het filter "Soort video"
  gebruikt, ook bij een cursus zonder video's.
- **FR-013**: Zoeken en de filters MUST samen blijven werken zoals nu: een video of cursus staat in de lijst
  als hij aan de zoekterm én aan elk filter voldoet.

**Verwijderen vanuit de editor (User Story 4)**

- **FR-014**: In de editor van een eigen cursus of een eigen kopie MUST de docent "Cursus verwijderen"
  kunnen kiezen met een rode prullenbak (icoon zonder tekst, tooltip en schermlezertekst "Cursus
  verwijderen") in de kop, tussen opnieuw en de controlestatus (zie "Indeling van de kop"). Klikken op de
  naam MUST een menu openen, met bovenaan de herkomst (icoon en tekst, niet klikbaar) en dan "Naam en
  beschrijving…" (het bestaande venster). Het menu MUST met muis en toetsenbord te bedienen zijn en
  sluiten met Escape of een klik erbuiten.
- **FR-015**: De bevestiging bij verwijderen MUST op één plek gemaakt worden en zowel in "Mijn cursussen"
  als in de editor gebruikt worden, met dezelfde titel, dezelfde zinnen (de VR-brillen bij een
  gepubliceerde cursus, de cursusbibliotheek bij een gedeelde cursus, het aantal organisaties dat de
  cursus heeft overgenomen), dezelfde knoppen en dezelfde foutmeldingen.
- **FR-016**: Verwijderen vanuit de editor MUST dezelfde regels volgen als in "Mijn cursussen": alleen eigen
  cursussen en eigen kopieën, zachte verwijdering (FR-12, constitutie principe V), organisaties die de
  cursus hebben overgenomen houden hun versie.
- **FR-017**: Na geslaagd verwijderen MUST de docent in de cursusbibliotheek op "Mijn cursussen" komen, met
  de melding "Cursus verwijderd", zonder een vraag over niet-opgeslagen wijzigingen.
- **FR-018**: Bij annuleren MUST de editor ongewijzigd blijven, inclusief niet-opgeslagen wijzigingen; bij
  een fout MUST de docent in de editor blijven en de foutmelding zien.
- **FR-019**: "Cursus verwijderen" MUST NOT te kiezen zijn zolang de editor opslaat of publiceert.

**Herkomsticonen (User Story 5 en 6)**

- **FR-020**: Elke soort herkomst MUST overal hetzelfde icoon hebben: gebouw = eigen (cursus of video),
  kopie = eigen kopie, link = overgenomen, wereldbol = gedeeld door of van een andere organisatie (cursus
  of video). De grootte MAY per plek verschillen; het icoon niet.
- **FR-021** *(gewijzigd door spec 027: bij een cursus is de zichtbare tekst alleen de naam van de organisatie; een schermlezer hoort ook de betekenis)*: Een herkomsticoon MUST altijd samen met de herkomsttekst getoond worden, als zichtbare tekst
  ernaast of als tooltip, en MUST voor een schermlezer de herkomsttekst hebben.
- **FR-022**: De kop van de editor MUST het herkomsticoon van de cursus tonen op een vaste plek direct voor
  de naam (zie "Indeling van de kop").
- **FR-023** *(gewijzigd door spec 027: de herkomsttekst is alleen de naam van de organisatie)*: Het venster van een gedeelde cursus in "Ontdekken" en het venster van een overgenomen cursus
  MUST het herkomsticoon met de herkomsttekst bovenaan tonen, in beide vensters op dezelfde plek. Wat nu in
  die vensters kan (filteren op de organisatie, overnemen, aanpassen, een nieuwe versie gebruiken) MUST
  blijven werken; de rest van de indeling van die vensters verandert niet.
- **FR-024**: Op de kaarten in de cursusbibliotheek MUST het herkomsticoon minstens 18 pixels hoog zijn (nu
  13), op dezelfde plek en met dezelfde tekst.
- **FR-025**: Bij een video MUST op elke plek waar nu "Eigen" of de naam van de eigenaar staat (de
  videobibliotheek, het venster van een video en de videokeuze in de editor) het gebouw-icoon (eigen) of het
  wereldbol-icoon (andere organisatie) erbij staan, met "Eigen" of de naam van de organisatie als tekst.
- **FR-026**: Klikken op de naam van een andere organisatie bij een video of cursus MUST blijven filteren
  op die organisatie, zoals nu.

**Afronden**

- **FR-027**: Bij het afronden van deze feature MUST `docs/backlog.md` bijgewerkt worden: de vijf items
  ("Bug: lange videonaam duwt de cursus-editor naar rechts", "Bug: bovenbalk van de cursus-editor
  verspringt bij opslaan", "Zoeken op 'plat' of '360' in de video- en cursusbibliotheek", "Een cursus
  verwijderen vanuit de editor" en "Iconen voor eigen, overgenomen en aangepaste cursussen") als gebouwd
  gemarkeerd met een verwijzing naar spec 018, en het verouderde item "Vraag als eindpunt" (al gebouwd,
  FR-16) verwijderd. In "UI-refactor van de cursus-editor" MUST de verwijzing naar de twee bugs en de lijst
  van wat er in de kop staat bijgewerkt worden.

### Key Entities

Deze feature verandert niets aan het datamodel. Ze gebruikt wat er al is:

- **Cursus**: naam, soort video, of hij eigen is, een eigen kopie ("Gebaseerd op") of overgenomen,
  publicatiestatus, beschikbaarheid en het aantal organisaties dat hem heeft overgenomen (voor de
  bevestiging bij verwijderen).
- **Video**: naam, soort video en eigenaar (eigen of een andere organisatie).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Met een videonaam van 200 tekens (met en zonder spaties) verschuift op 4 schermbreedtes (1024,
  1280, 1440 en 1920 pixels) in geen van de weergaven van de editor of in de videokeuze ook maar één
  onderdeel buiten beeld, en verschijnt er geen horizontale schuifbalk.
- **SC-002**: Bij opslaan, bij een verandering van de controlestatus en bij publiceren verschuift geen enkel
  onderdeel van de kop meer dan 1 pixel en verandert de hoogte van de kop niet, op dezelfde 4
  schermbreedtes.
- **SC-003**: Op alle 5 plekken met een zoekveld (videobibliotheek, de drie tabbladen van de
  cursusbibliotheek, de videokeuze) vinden "plat", "platte", "360", "360°" en "360 graden" elk 100% van de
  video's of cursussen van die soort.
- **SC-004**: Een docent kan een open cursus verwijderen en terug zijn op "Mijn cursussen" in 3 klikken of
  minder vanuit de editor (prullenbak, "Verwijderen").
- **SC-005**: Voor 100% van de combinaties (concept, gepubliceerd, gedeeld, met 0, 1 of meer ontvangers;
  eigen cursus of eigen kopie) is de bevestiging in de editor woord voor woord gelijk aan die in "Mijn
  cursussen".
- **SC-006**: Het aantal knoppen en andere onderdelen dat altijd zichtbaar is in de kop is hoogstens één
  groter dan vóór deze feature (de prullenbak), het herkomsticoon niet meegerekend.
- **SC-007**: In een korte test herkennen docenten zonder technische kennis bij 9 van de 10 getoonde
  cursussen en video's (editor, kaart, venster, videobibliotheek, videokeuze) de herkomst aan het icoon
  en de tekst, zonder uitleg.

## Assumptions

- **Plekken van een videonaam**: "de editor" omvat het paneel, het blok op het canvas, het venster om een
  onderdeel te bewerken (weergave "Canvas"), de lijstweergave, de videokeuze en waarschuwingen over een
  video die niet meer beschikbaar is. De videobibliotheek zelf hoort niet bij punt 1, maar als daar
  hetzelfde probleem speelt, wordt het op dezelfde manier opgelost.
- **Schermbreedte**: "bij elke breedte" betekent elke breedte waarvoor de editor nu bedoeld is (vanaf 1024
  pixels); op een smaller scherm mag de kop anders ingedeeld zijn zolang die indeling niet verandert door
  opslaan.
- **Zoekwoorden voor de soort**: "plat", "platte", "360", "360°" en "360 graden"; Engelse woorden ("flat")
  en "video" doen niet mee, omdat "video" anders bijna alles zou vinden.
- **Iconen voor video's**: dezelfde iconen als bij cursussen: gebouw voor een eigen video, wereldbol voor
  een video van een andere organisatie (een video van een andere organisatie is altijd met jou gedeeld,
  algemeen of selectief). Er komen geen nieuwe iconen bij.
- **Plekken van het video-icoon**: alleen waar nu al de eigenaar van een video staat (videobibliotheek,
  venster van een video, videokeuze). Op het canvas, in het paneel en in de lijst van de editor staat nu
  geen eigenaar en komt ook geen icoon, zodat de editor niet voller wordt.
- **Grootte op de kaart**: "het cursusscherm" is de cursusbibliotheek met haar drie tabbladen; daar worden
  de herkomsticonen op de kaarten groter. Op andere plekken mag de grootte afwijken (FR-020).
- **Venster van een gedeelde cursus**: in "Ontdekken" staan alleen cursussen van andere organisaties
  (feature 016), dus dat venster toont altijd de wereldbol met "Gedeeld door <organisatie>"; een cursus die
  al overgenomen is, houdt daar de wereldbol (zoals op de kaart in "Ontdekken").
- **Teksten**: de bestaande teksten (bevestiging bij verwijderen, meldingen, herkomstteksten) blijven
  ongewijzigd; korter verwoorden gebeurt in de aparte ronde "Teksten nalopen in het CMS".
- **Geen wijziging aan de server**: verwijderen gebruikt dezelfde bestaande functie als "Mijn cursussen";
  zoeken en iconen gebeuren met gegevens die de pagina's al hebben. Het API-contract en de Quest-API
  veranderen niet.
- **Buiten scope**: de volledige UI-refactor van de cursus-editor, het opnieuw indelen van het drukke
  venster van een overgenomen cursus, de NRZ-redesign, teksten nalopen en het beheer.
